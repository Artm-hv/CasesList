/**
 * ===================================================
 * To-Do List Pro — Compact PC Mini-Widget (widget.js)
 * ===================================================
 * Reads & updates today's + overdue tasks directly via IndexedDB
 * and syncs instantaneously with the main app (BroadcastChannel)
 * and cloud account (SyncApp).
 */

(function () {
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('todo_sync_channel') : null;

    const applyTheme = () => {
        const theme = localStorage.getItem('theme') || 'dark';
        document.body.classList.toggle('light-theme', theme === 'light');
    };

    const getTodayStr = () => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    };

    const formatHeaderDate = () => {
        const el = document.getElementById('widget-date');
        if (!el) return;
        el.textContent = new Date().toLocaleDateString('uk-UA', {
            weekday: 'short',
            day: 'numeric',
            month: 'long'
        });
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
        let totalToday = 0;

        for (const t of tasks) {
            const dueStr = typeof t.dueDate === 'string' && t.dueDate.length >= 10 ? t.dueDate.slice(0, 10) : null;
            const isDueToday = dueStr === todayStr;
            const isOverdue = Boolean(dueStr && dueStr < todayStr && !t.completed);

            if (t.completed) {
                let compStr = null;
                const compTs = t.completionDate || t.completedAt;
                if (compTs) {
                    const cd = new Date(compTs);
                    compStr = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(cd.getDate()).padStart(2, '0')}`;
                }
                if (isDueToday || compStr === todayStr) {
                    completedToday++;
                    totalToday++;
                }
                continue;
            }

            if (isDueToday) totalToday++;

            if (isOverdue || isDueToday) {
                activeItems.push({
                    ...t,
                    isOverdue,
                    catObj: catMap.get(t.categoryId || t.category)
                });
            }
        }

        activeItems.sort((a, b) => {
            if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
            const pa = priorityRank[a.priority] ?? 1;
            const pb = priorityRank[b.priority] ?? 1;
            if (pa !== pb) return pa - pb;
            return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
        });

        const overdueCount = activeItems.filter((t) => t.isOverdue).length;
        const pct = totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

        const pill = document.getElementById('widget-overdue-pill');
        if (pill) {
            pill.style.display = overdueCount > 0 ? 'inline-block' : 'none';
            pill.textContent = `${overdueCount} простроч.`;
        }

        const countEl = document.getElementById('widget-progress-count');
        const pctEl = document.getElementById('widget-progress-pct');
        const fillEl = document.getElementById('widget-progress-fill');
        if (countEl) countEl.textContent = `${completedToday} / ${totalToday} виконано`;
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
            checkBtn.addEventListener('click', async () => {
                li.classList.add('completing');
                checkBtn.textContent = '✓';
                checkBtn.style.background = 'var(--primary)';
                const updated = {
                    ...item,
                    completed: true,
                    completionDate: Date.now(),
                    updatedAt: Date.now()
                };
                delete updated.isOverdue;
                delete updated.catObj;
                await DB.query('readwrite', 'put', updated);
                if (channel) channel.postMessage({ type: 'db-updated', ts: Date.now() });
                setTimeout(renderWidget, 180);
            });

            const body = document.createElement('div');
            body.className = 'widget-task-body';

            const titleDiv = document.createElement('div');
            titleDiv.className = 'widget-task-title';
            titleDiv.textContent = item.title;

            const metaDiv = document.createElement('div');
            metaDiv.className = 'widget-task-meta';
            const parts = [];
            if (item.catObj) {
                parts.push(`<span>${item.catObj.emoji ? item.catObj.emoji + ' ' : ''}${item.catObj.name}</span>`);
            }
            if (item.isOverdue) {
                parts.push(`<span class="overdue-tag">Прострочено (${item.dueDate.slice(5, 10)})</span>`);
            } else if (!item.allDay && item.dueDate && item.dueDate.includes('T')) {
                parts.push(`<span>⏰ ${item.dueDate.slice(11, 16)}</span>`);
            }
            metaDiv.innerHTML = parts.join(' • ');

            body.appendChild(titleDiv);
            body.appendChild(metaDiv);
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
                const todayStr = getTodayStr();
                const newTask = {
                    id: Date.now().toString(),
                    title,
                    description: '',
                    categoryId: 'personal',
                    priority: 'medium',
                    dueDate: todayStr,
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
        if (channel) {
            channel.onmessage = (e) => {
                if (e.data && e.data.type === 'db-updated') {
                    renderWidget();
                }
            };
        }
    });
})();
