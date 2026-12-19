/**
 * ===================================================
 * DailyFlow — Compact PC Mini-Widget (widget.js)
 * ===================================================
 * Displays ALL active (uncompleted) tasks — overdue, today,
 * undated, and scheduled — directly via IndexedDB and syncs
 * instantaneously with the main app (BroadcastChannel) and cloud.
 */

(function () {
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('todo_sync_channel') : null;

    const escapeHTML = (str) => String(str || '').replace(/[&<>'"]/g, (t) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        "'": '&#39;',
        '"': '&quot;'
    }[t] || t));

    const applyTheme = () => {
        const theme = localStorage.getItem('theme') || 'dark';
        const isLight = theme === 'light';
        document.body.classList.toggle('light-theme', isLight);
        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            metaTheme.setAttribute('content', isLight ? '#f5f5f8' : '#08080e');
        }
    };

    const getTodayStr = () => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };

    const formatShortDate = (dateStr) => {
        if (!dateStr || dateStr.length < 10) return '';
        const parts = dateStr.slice(0, 10).split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return dateStr.slice(5, 10);
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
    };

    const formatHeaderDate = () => {
        const el = document.getElementById('widget-date');
        if (!el) return;
        const raw = new Date().toLocaleDateString('uk-UA', {
            weekday: 'short',
            day: 'numeric',
            month: 'long'
        });
        el.textContent = raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    const stripTransient = (task) => {
        const clean = { ...task };
        delete clean.isOverdue;
        delete clean.isDueToday;
        delete clean.isFuture;
        delete clean.isUndated;
        delete clean.groupRank;
        delete clean.dueStr;
        delete clean.catObj;
        return clean;
    };

    const spawnRecurringClone = async (task) => {
        if (!task.recurrence || task.recurrence === 'none' || task.cloned) return;
        const now = new Date();
        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const isAllDay = task.allDay !== undefined
            ? Boolean(task.allDay)
            : !(typeof task.dueDate === 'string' && task.dueDate.includes('T'));

        let nextDate = null;
        if (task.dueDate) {
            if (isAllDay) {
                const [y, m, d] = task.dueDate.slice(0, 10).split('-').map(Number);
                nextDate = new Date(y, m - 1, d);
            } else {
                nextDate = new Date(task.dueDate);
            }
        }
        if (!nextDate || isNaN(nextDate.getTime())) {
            nextDate = new Date(todayMidnight);
        }

        const stepNext = (d) => {
            if (task.recurrence === 'daily') d.setDate(d.getDate() + 1);
            else if (task.recurrence === 'weekly') d.setDate(d.getDate() + 7);
            else if (task.recurrence === 'monthly') d.setMonth(d.getMonth() + 1);
        };

        stepNext(nextDate);
        while (new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()) <= todayMidnight) {
            stepNext(nextDate);
        }

        const nextDueDate = isAllDay
            ? `${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}-${String(nextDate.getDate()).padStart(2, '0')}`
            : new Date(nextDate.getTime() - nextDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

        const clone = {
            ...stripTransient(task),
            id: Date.now().toString() + Math.random().toString(36).slice(2, 7),
            dueDate: nextDueDate,
            allDay: isAllDay,
            subtasks: Array.isArray(task.subtasks) ? task.subtasks.map((s) => ({ ...s, completed: false })) : [],
            completed: false,
            cloned: false,
            notified: false,
            completionDate: null,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };
        await DB.query('readwrite', 'put', clone);
        task.cloned = true;
    };

    const renderWidget = async () => {
        applyTheme();
        formatHeaderDate();

        if (!DB.instance) await DB.init();
        const [tasks, categories] = await Promise.all([
            DB.query('readonly', 'getAll'),
            DB.categories('readonly', 'getAll')
        ]);

        const catMap = new Map(categories.map((c) => [c.id, c]));
        const todayStr = getTodayStr();
        const priorityRank = { high: 0, medium: 1, low: 2 };

        const activeItems = [];
        let completedToday = 0;

        for (const t of tasks) {
            const dueStr = typeof t.dueDate === 'string' && t.dueDate.length >= 10 ? t.dueDate.slice(0, 10) : null;

            if (t.completed) {
                let compStr = null;
                const compTs = t.completionDate || t.completedAt;
                if (compTs) {
                    const cd = new Date(compTs);
                    compStr = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(cd.getDate()).padStart(2, '0')}`;
                }
                if (compStr === todayStr) {
                    completedToday++;
                }
                continue;
            }

            const isOverdue = Boolean(dueStr && dueStr < todayStr);
            const isDueToday = dueStr === todayStr;
            const isFuture = Boolean(dueStr && dueStr > todayStr);
            const isUndated = !dueStr;
            const groupRank = isOverdue ? 0 : (isDueToday ? 1 : (isUndated ? 2 : 3));

            activeItems.push({
                ...t,
                dueStr,
                isOverdue,
                isDueToday,
                isFuture,
                isUndated,
                groupRank,
                catObj: catMap.get(t.categoryId || t.category)
            });
        }

        activeItems.sort((a, b) => {
            if (a.groupRank !== b.groupRank) return a.groupRank - b.groupRank;
            if (a.groupRank === 3) {
                const cmp = String(a.dueStr || '').localeCompare(String(b.dueStr || ''));
                if (cmp !== 0) return cmp;
                const pa = priorityRank[a.priority] ?? 1;
                const pb = priorityRank[b.priority] ?? 1;
                if (pa !== pb) return pa - pb;
                return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
            }
            const pa = priorityRank[a.priority] ?? 1;
            const pb = priorityRank[b.priority] ?? 1;
            if (pa !== pb) return pa - pb;
            if (a.dueDate && b.dueDate) {
                const cmp = String(a.dueDate).localeCompare(String(b.dueDate));
                if (cmp !== 0) return cmp;
            }
            return (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0);
        });

        const overdueCount = activeItems.filter((t) => t.isOverdue).length;
        const totalTracked = activeItems.length + completedToday;
        const pct = totalTracked > 0 ? Math.round((completedToday / totalTracked) * 100) : 0;

        const pill = document.getElementById('widget-overdue-pill');
        if (pill) {
            pill.style.display = overdueCount > 0 ? 'inline-block' : 'none';
            pill.textContent = `${overdueCount} простроч.`;
        }

        const countEl = document.getElementById('widget-progress-count');
        const pctEl = document.getElementById('widget-progress-pct');
        const fillEl = document.getElementById('widget-progress-fill');
        if (countEl) countEl.textContent = `Активних: ${activeItems.length} • Виконано сьогодні: ${completedToday}`;
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (fillEl) fillEl.style.width = `${pct}%`;

        const listEl = document.getElementById('widget-task-list');
        const emptyEl = document.getElementById('widget-empty');
        if (!listEl) return;

        listEl.innerHTML = '';
        if (activeItems.length === 0) {
            if (emptyEl) emptyEl.style.display = 'block';
            return;
        }
        if (emptyEl) emptyEl.style.display = 'none';

        for (const item of activeItems) {
            const li = document.createElement('li');
            li.className = `widget-task-item${item.isOverdue ? ' overdue' : ''}`;

            const checkBtn = document.createElement('button');
            checkBtn.type = 'button';
            checkBtn.className = 'widget-check';
            checkBtn.title = 'Виконати';
            checkBtn.setAttribute('aria-label', `Позначити «${item.title}» виконаним`);
            checkBtn.addEventListener('click', async () => {
                if (checkBtn.disabled) return;
                checkBtn.disabled = true;
                li.classList.add('completing');
                checkBtn.textContent = '✓';
                checkBtn.style.background = 'var(--primary)';

                try {
                    const updated = stripTransient(item);
                    updated.completed = true;
                    updated.completionDate = Date.now();
                    updated.updatedAt = Date.now();
                    await spawnRecurringClone(updated);
                    await DB.query('readwrite', 'put', updated);
                    if (channel) channel.postMessage({ type: 'db-updated', ts: Date.now() });
                } finally {
                    setTimeout(renderWidget, 180);
                }
            });

            const body = document.createElement('div');
            body.className = 'widget-task-body';

            const titleDiv = document.createElement('div');
            titleDiv.className = 'widget-task-title';
            titleDiv.textContent = item.title;

            const parts = [];
            if (item.catObj) {
                const emoji = item.catObj.emoji ? `${escapeHTML(item.catObj.emoji)} ` : '';
                parts.push(`<span>${emoji}${escapeHTML(item.catObj.name)}</span>`);
            }
            if (item.isOverdue) {
                parts.push(`<span class="overdue-tag">Прострочено (${escapeHTML(formatShortDate(item.dueStr))})</span>`);
            } else if (item.isDueToday) {
                const hasTime = !item.allDay && item.dueDate && item.dueDate.includes('T');
                parts.push(`<span>${hasTime ? '⏰ ' + escapeHTML(item.dueDate.slice(11, 16)) : 'Сьогодні'}</span>`);
            } else if (item.isFuture) {
                const hasTime = !item.allDay && item.dueDate && item.dueDate.includes('T');
                const timeSuffix = hasTime ? `, ${escapeHTML(item.dueDate.slice(11, 16))}` : '';
                parts.push(`<span class="future-tag">📅 ${escapeHTML(formatShortDate(item.dueStr))}${timeSuffix}</span>`);
            } else {
                parts.push('<span class="undated-tag">Без дати</span>');
            }

            body.appendChild(titleDiv);
            if (parts.length > 0) {
                const metaDiv = document.createElement('div');
                metaDiv.className = 'widget-task-meta';
                metaDiv.innerHTML = parts.join(' • ');
                body.appendChild(metaDiv);
            }

            li.appendChild(checkBtn);
            li.appendChild(body);
            listEl.appendChild(li);
        }
    };

    document.addEventListener('DOMContentLoaded', async () => {
        await DB.init();
        if (window.SyncApp) {
            window.SyncApp.init();
        }
        await renderWidget();

        const form = document.getElementById('widget-quick-form');
        const input = document.getElementById('widget-quick-input');
        if (form && input) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const title = input.value.trim();
                if (!title) return;
                const newTask = {
                    id: Date.now().toString() + Math.random().toString(36).slice(2, 6),
                    title,
                    description: '',
                    categoryId: '',
                    priority: 'medium',
                    dueDate: '',
                    allDay: true,
                    recurrence: 'none',
                    subtasks: [],
                    notifications: [],
                    notified: false,
                    completed: false,
                    completionDate: null,
                    createdAt: Date.now(),
                    updatedAt: Date.now(),
                    order: Date.now()
                };
                await DB.query('readwrite', 'put', newTask);
                input.value = '';
                if (channel) channel.postMessage({ type: 'db-updated', ts: Date.now() });
                await renderWidget();
            });
        }

        const btnRefresh = document.getElementById('widget-btn-refresh');
        if (btnRefresh) {
            btnRefresh.addEventListener('click', async () => {
                if (window.SyncApp && window.SyncApp.isLoggedIn()) {
                    await window.SyncApp.pull({ silent: false });
                }
                await renderWidget();
            });
        }

        window.addEventListener('app:data-synced', renderWidget);
        window.addEventListener('storage', (e) => {
            if (e.key === 'theme') applyTheme();
        });
        if (channel) {
            channel.onmessage = (e) => {
                if (e.data && e.data.type === 'db-updated') {
                    renderWidget();
                }
            };
        }
    });
})();
