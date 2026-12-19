/**
 * Main Application logic
 */
document.addEventListener('DOMContentLoaded', () => {
    // UI References
    const UI = {
        mainTitle: document.getElementById('main-title'),
        views: document.querySelectorAll('.tab-view'),
        navBtns: document.querySelectorAll('.nav-btn'),
        list: {
            active: document.getElementById('active-tasks'),
            completed: document.getElementById('completed-tasks')
        },
        fab: document.getElementById('fab-add'),
        sheet: document.getElementById('bottom-sheet'),
        overlay: document.getElementById('overlay'),
        form: document.getElementById('task-form'),
        search: document.getElementById('search-input'),
        progress: {
            text: document.getElementById('daily-progress-text'),
            bar: document.getElementById('daily-progress-bar')
        },
        history: {
            sheet: document.getElementById('history-sheet'),
            close: document.getElementById('close-history-sheet'),
            btn: document.getElementById('btn-open-history'),
            count: document.getElementById('settings-completed-count')
        },
        categoryTabs: document.querySelectorAll('.tab'),
        inputs: {
            id: document.getElementById('task-id'),
            title: document.getElementById('task-title'),
            category: document.getElementById('task-category'),
            priority: document.getElementById('task-priority'),
            date: document.getElementById('task-date'),
            allDay: document.getElementById('task-all-day'),
            recurrence: document.getElementById('task-recurrence'),
            desc: document.getElementById('task-desc')
        },
        cal: {
            prev: document.getElementById('cal-prev'),
            next: document.getElementById('cal-next'),
            title: document.getElementById('cal-month-title'),
            grid: document.getElementById('calendar-grid'),
            viewBtns: document.querySelectorAll('.cal-view-btn'),
            agenda: document.getElementById('calendar-agenda'),
            container: document.getElementById('view-calendar')
        },
        subtasks: {
            list: document.getElementById('subtasks-list'),
            input: document.getElementById('new-subtask-input'),
            addBtn: document.getElementById('add-subtask-btn')
        },
        daily: {
            sheet: document.getElementById('daily-tasks-sheet'),
            list: document.getElementById('daily-tasks-list'),
            title: document.getElementById('daily-sheet-title'),
            close: document.getElementById('close-daily-sheet')
        },
        gamification: {
            streakBadge: document.getElementById('streak-badge'),
            btnAnalytics: document.getElementById('btn-analytics'),
            modalAnalytics: document.getElementById('analytics-modal'),
            closeAnalytics: document.getElementById('close-analytics')
        },
        habits: {
            table: document.getElementById('habits-table'),
            weeklyDonuts: document.getElementById('habits-weekly-donuts'),
            linePath: document.getElementById('habits-line-path'),
            lineFill: document.getElementById('habits-line-fill'),
            donutRing: document.getElementById('habits-donut-ring'),
            donutPct: document.getElementById('habits-donut-pct'),
            monthTitle: document.getElementById('habits-month-title'),
            prev: document.getElementById('habits-prev-month'),
            next: document.getElementById('habits-next-month'),
            addBtn: document.getElementById('btn-add-habit'),
            sheet: document.getElementById('habit-sheet'),
            form: document.getElementById('habit-form'),
            sheetTitle: document.getElementById('habit-sheet-title'),
            closeSheet: document.getElementById('close-habit-sheet'),
            inputId: document.getElementById('habit-id'),
            inputTitle: document.getElementById('habit-title'),
            inputEmoji: document.getElementById('habit-emoji'),
            deleteBtn: document.getElementById('habit-delete-btn')
        },
        confirm: {
            modal: document.getElementById('custom-confirm'),
            title: document.getElementById('confirm-title'),
            text: document.getElementById('confirm-text'),
            no: document.getElementById('confirm-no'),
            yes: document.getElementById('confirm-yes')
        },
        settings: {
            themeToggle: document.getElementById('theme-toggle'),
            notificationsToggle: document.getElementById('notifications-toggle'),
            btnOpenCategories: document.getElementById('btn-open-categories')
        },
        categories: {
            sheet: document.getElementById('categories-sheet'),
            formSheet: document.getElementById('category-form-sheet'),
            form: document.getElementById('category-form'),
            name: document.getElementById('category-name'),
            emoji: document.getElementById('category-emoji'),
            colorValue: document.getElementById('category-color-value'),
            colorPicker: document.getElementById('category-color-picker'),
            list: document.getElementById('categories-list'),
            close: document.getElementById('close-categories-sheet'),
            closeFormSheet: document.getElementById('close-category-form-sheet'),
            id: document.getElementById('category-id'),
            cancelBtn: document.getElementById('category-cancel-btn'),
            btnAddCategory: document.getElementById('btn-add-category')
        }
    };

    // Dynamic upgrade for cached index.html (polyline/polygon -> path for Bezier curves support)
    if (UI.habits.linePath && UI.habits.linePath.tagName.toLowerCase() !== 'path') {
        const oldPath = UI.habits.linePath;
        const newPath = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        newPath.id = oldPath.id;
        newPath.setAttribute('fill', 'none');
        newPath.setAttribute('stroke', 'var(--primary-color)');
        newPath.setAttribute('stroke-width', '2');
        newPath.setAttribute('stroke-linecap', 'round');
        newPath.setAttribute('stroke-linejoin', 'round');
        oldPath.parentNode.replaceChild(newPath, oldPath);
        UI.habits.linePath = newPath;
    }
    if (UI.habits.lineFill && UI.habits.lineFill.tagName.toLowerCase() !== 'path') {
        const oldFill = UI.habits.lineFill;
        const newFill = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        newFill.id = oldFill.id;
        newFill.setAttribute('fill', 'rgba(179,136,255,0.15)');
        oldFill.parentNode.replaceChild(newFill, oldFill);
        UI.habits.lineFill = newFill;
    }

    // Audio System
    const AudioSystem = {
        ctx: null,
        buffer: null,
        init: function () {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) return;
            this.ctx = new AudioContext();

            if (typeof SOUND_B64 !== 'undefined') {
                try {
                    const b64Data = SOUND_B64.split(',')[1];
                    const binary = window.atob(b64Data);
                    const bytes = new Uint8Array(binary.length);
                    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

                    this.ctx.decodeAudioData(bytes.buffer, (buffer) => {
                        this.buffer = buffer;
                    }, (e) => console.log('Audio decode error', e));

                    const unlock = () => {
                        if (this.ctx.state === 'suspended') this.ctx.resume();
                        document.body.removeEventListener('click', unlock);
                        document.body.removeEventListener('touchend', unlock);
                    };
                    document.body.addEventListener('click', unlock);
                    document.body.addEventListener('touchend', unlock);
                } catch (e) { console.log('Audio init error', e); }
            }
        },
        play: function () {
            if (!this.ctx || !this.buffer) return;
            if (this.ctx.state === 'suspended') this.ctx.resume();
            const source = this.ctx.createBufferSource();
            source.buffer = this.buffer;
            source.connect(this.ctx.destination);
            source.start(0);
        }
    };

    AudioSystem.init();

    // Theme System
    const initTheme = () => {
        const savedTheme = localStorage.getItem('theme');
        if (typeof Utils !== 'undefined' && typeof Utils.applyTheme === 'function') {
            Utils.applyTheme(savedTheme === 'light' ? 'light' : 'dark');
            return;
        }
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            if (UI.settings.themeToggle) UI.settings.themeToggle.checked = false;
        } else {
            document.body.classList.remove('light-theme');
            if (UI.settings.themeToggle) UI.settings.themeToggle.checked = true;
        }
    };

    if (UI.settings.themeToggle) {
        UI.settings.themeToggle.addEventListener('change', () => {
            const nextTheme = UI.settings.themeToggle.checked ? 'dark' : 'light';
            if (typeof Utils !== 'undefined' && typeof Utils.applyTheme === 'function') {
                Utils.applyTheme(nextTheme, { push: true });
            } else {
                document.body.classList.toggle('light-theme', nextTheme === 'light');
                localStorage.setItem('theme', nextTheme);
                if (window.SyncApp) window.SyncApp.schedulePush(800);
            }
        });
    }
    initTheme();

    // Application State
    const state = {
        search: '',
        category: CONFIG.CATEGORIES.ALL,
        activeView: CONFIG.VIEWS.LIST,
        calDate: new Date(),
        calView: 'month',
        habitsDate: new Date(),
        draggingEl: null,
        placeholder: null,
        dragStartY: 0,
        dragStartTop: 0,
        autoScrollInterval: null,
        lastClientX: 0,
        lastClientY: 0,
        modalSubtasks: [],
        categories: []
    };

    // ================= HELPER FUNCTIONS =================

    const showConfirm = (title, text, onConfirm) => {
        Utils.confirm({ title, text }).then((ok) => {
            if (ok && typeof onConfirm === 'function') onConfirm();
        });
    };

    const updateTodoDateDisplay = () => {
        if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) return;
        if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) return;
        const el = document.getElementById('date-display');
        if (!el) return;
        const now = new Date();
        const dateStr = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
        el.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
    };

    const updateStreaks = async () => {
        const tasks = await DB.query('readonly', 'getAll');
        const completedTasks = tasks.filter(t => t.completed && t.completionDate);
        if (completedTasks.length === 0) { UI.gamification.streakBadge.innerHTML = '🔥 0'; return; }

        let dates = [...new Set(completedTasks.map(t => new Date(t.completionDate).toLocaleDateString('en-CA')))].sort().reverse();
        let streak = 0;
        const todayStr = new Date().toLocaleDateString('en-CA');
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toLocaleDateString('en-CA');

        let currentDateToCheck = dates.includes(todayStr) ? todayStr : (dates.includes(yesterdayStr) ? yesterdayStr : null);
        if (!currentDateToCheck) { UI.gamification.streakBadge.innerHTML = '🔥 0'; return; }
        let dCheck = new Date(currentDateToCheck);
        while (dates.includes(dCheck.toLocaleDateString('en-CA'))) { streak++; dCheck.setDate(dCheck.getDate() - 1); }
        UI.gamification.streakBadge.innerHTML = `🔥 ${streak}`;
    };

    if (UI.gamification.streakBadge) {
        UI.gamification.streakBadge.addEventListener('click', () => {
            openAnalytics();
        });
        UI.gamification.streakBadge.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openAnalytics();
            }
        });
    }

    let chartInstance = null;
    const openAnalytics = async () => {
        UI.gamification.modalAnalytics.classList.add('open');
        UI.overlay.classList.add('open');

        const tasks = await DB.query('readonly', 'getAll');
        const dataObj = {}; const labels = [];
        const today = new Date(); today.setHours(0, 0, 0, 0);

        for (let i = 6; i >= 0; i--) {
            const d = new Date(today);
            d.setDate(d.getDate() - i);
            labels.push(d.toLocaleDateString('uk-UA', { weekday: 'short' }));
            dataObj[d.toLocaleDateString('en-CA')] = 0;
        }

        tasks.forEach(t => {
            if (t.completed && t.completionDate) {
                const tDate = new Date(t.completionDate).toLocaleDateString('en-CA');
                if (dataObj[tDate] !== undefined) dataObj[tDate]++;
            }
        });

        const ctx = document.getElementById('analytics-chart').getContext('2d');
        if (chartInstance) chartInstance.destroy();

        if (typeof Chart !== 'undefined') {
            const cs = getComputedStyle(document.body);
            const tickColor = cs.getPropertyValue('--text-secondary').trim() || '#8b8b98';
            const gridColor = cs.getPropertyValue('--border-color').trim() || 'rgba(128,128,140,0.15)';
            const barColor = cs.getPropertyValue('--primary-color').trim() || CONFIG.COLORS.PRIMARY;
            chartInstance = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels: labels,
                    datasets: [{
                        label: 'Виконано',
                        data: Object.values(dataObj),
                        backgroundColor: barColor,
                        borderRadius: 8
                    }]
                },
                options: {
                    responsive: true,
                    scales: {
                        y: { beginAtZero: true, ticks: { stepSize: 1, color: tickColor }, grid: { color: gridColor } },
                        x: { ticks: { color: tickColor }, grid: { display: false } }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }
    };

    // ================= EVENT LISTENERS =================

    UI.navBtns.forEach(btn => btn.addEventListener('click', (e) => {
        const targetId = e.currentTarget.getAttribute('data-target');
        UI.navBtns.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');

        UI.views.forEach(v => { v.style.display = 'none'; v.classList.remove('active'); });
        const view = document.getElementById(targetId);
        view.style.display = 'flex';
        view.classList.add('active');

        const titles = {
            [CONFIG.VIEWS.LIST]: 'Завдання',
            [CONFIG.VIEWS.CALENDAR]: 'Календар',
            [CONFIG.VIEWS.HABITS]: 'Звички',
            [CONFIG.VIEWS.SETTINGS]: 'Налаштування'
        };
        if (UI.mainTitle) UI.mainTitle.textContent = titles[targetId] || 'Завдання';

        state.activeView = targetId;
        UI.fab.style.display = (targetId === CONFIG.VIEWS.SETTINGS) ? 'none' : 'flex';
        updateTodoDateDisplay();

        if (window.DesktopApp && typeof window.DesktopApp.syncNav === 'function') {
            window.DesktopApp.syncNav();
        }

        if (targetId === CONFIG.VIEWS.CALENDAR) renderCalendar();
        if (targetId === CONFIG.VIEWS.HABITS) renderHabits();
        if (targetId === CONFIG.VIEWS.LIST) renderList();
    }));

    if (UI.search) UI.search.addEventListener('input', (e) => {
        state.search = e.target.value.toLowerCase().trim();
        renderList();
    });

    UI.categoryTabs.forEach(tab => tab.addEventListener('click', (e) => {
        UI.categoryTabs.forEach(t => t.classList.remove('active'));
        e.target.classList.add('active');
        state.category = e.target.getAttribute('data-cat');
        renderList();
    }));

    if (UI.inputs.allDay) {
        UI.inputs.allDay.addEventListener('change', () => {
            const val = UI.inputs.date.value;
            if (UI.inputs.allDay.checked) {
                UI.inputs.date.type = 'date';
                if (val && val.includes('T')) {
                    UI.inputs.date.value = val.split('T')[0];
                }
            } else {
                UI.inputs.date.type = 'datetime-local';
                if (val && !val.includes('T')) {
                    UI.inputs.date.value = val + 'T12:00';
                }
            }
        });
    }

    // Form Handling
    const openSheet = (task = null, datePreset = null, titlePreset = '', categoryPreset = null) => {
        if (task) {
            document.getElementById('sheet-title').textContent = 'Редагувати завдання';
            UI.inputs.id.value = task.id; UI.inputs.title.value = task.title;
            UI.inputs.desc.value = task.description || '';
            UI.inputs.category.value = task.categoryId || '';
            UI.inputs.priority.value = task.priority || CONFIG.PRIORITIES.MEDIUM;
            UI.inputs.recurrence.value = task.recurrence || CONFIG.RECURRENCE.NONE;
            state.modalSubtasks = task.subtasks ? [...task.subtasks] : [];

            const isAllDay = task.dueDate && !task.dueDate.includes('T');
            if (UI.inputs.allDay) {
                UI.inputs.allDay.checked = !!isAllDay;
                UI.inputs.date.type = isAllDay ? 'date' : 'datetime-local';
            }
            UI.inputs.date.value = task.dueDate || '';
        } else {
            document.getElementById('sheet-title').textContent = 'Нове завдання';
            UI.form.reset(); UI.inputs.id.value = '';
            if (titlePreset) UI.inputs.title.value = titlePreset;
            if (categoryPreset !== null && categoryPreset !== undefined) {
                UI.inputs.category.value = categoryPreset;
            } else {
                UI.inputs.category.value = state.category !== CONFIG.CATEGORIES.ALL ? state.category : '';
            }
            
            if (UI.inputs.allDay) {
                UI.inputs.allDay.checked = false;
                UI.inputs.date.type = 'datetime-local';
            }

            if (datePreset) { 
                if (UI.inputs.allDay) {
                    UI.inputs.allDay.checked = true;
                    UI.inputs.date.type = 'date';
                    UI.inputs.date.value = datePreset;
                } else {
                    UI.inputs.date.value = datePreset + 'T12:00'; 
                }
            }
            state.modalSubtasks = [];
        }
        renderModalSubtasks();
        UI.sheet.classList.add('open');
        UI.overlay.classList.add('open');
        UI.daily.sheet.classList.remove('open');
        if (UI.inputs.title) setTimeout(() => UI.inputs.title.focus(), 100);
    };
    const autoSaveTaskSubtasks = async () => {
        let id = UI.inputs.id.value;
        let existingTask = null;
        if (id) {
            existingTask = await DB.query('readonly', 'get', id);
        }

        const t = UI.inputs.title.value.trim() || 'Без назви';
        if (!id) {
            id = Date.now().toString();
            UI.inputs.id.value = id;
            const sheetTitle = document.getElementById('sheet-title');
            if (sheetTitle) sheetTitle.textContent = 'Редагувати завдання';
        }

        const dueDateChanged = existingTask && existingTask.dueDate !== UI.inputs.date.value;
        let notifications = existingTask ? (existingTask.notifications || []) : [];

        // Recalculate relative notifications when dueDate changes
        if (dueDateChanged && notifications.length > 0 && UI.inputs.date.value) {
            notifications = notifications.map(notif => {
                if (notif.type === 'relative') {
                    let baseTime;
                    const newDate = UI.inputs.date.value;
                    if (newDate.includes('T')) {
                        baseTime = new Date(newDate).getTime();
                    } else {
                        const [y, m, d] = newDate.split('-').map(Number);
                        baseTime = new Date(y, m - 1, d, 9, 0, 0).getTime();
                    }
                    const triggerTime = baseTime - (notif.offsetMinutes * 60 * 1000);
                    if (triggerTime > Date.now()) {
                        return { ...notif, absoluteTime: new Date(triggerTime).toISOString().slice(0, 16) };
                    }
                    return null; // Remove expired notifications
                }
                return notif;
            }).filter(Boolean);
        }

        const task = {
            id: id,
            title: t,
            description: UI.inputs.desc.value.trim(),
            dueDate: UI.inputs.date.value,
            completed: existingTask ? existingTask.completed : false,
            categoryId: UI.inputs.category.value,
            priority: UI.inputs.priority.value,
            recurrence: UI.inputs.recurrence.value,
            subtasks: state.modalSubtasks,
            order: existingTask ? existingTask.order : Date.now(),
            notified: existingTask ? (existingTask.dueDate === UI.inputs.date.value ? existingTask.notified : false) : false,
            notifications: notifications,
            completionDate: existingTask ? existingTask.completionDate : null
        };

        await DB.query('readwrite', 'put', task);
        syncReminderToBackend(task);
        renderList();
        renderCalendar();
    };

    const renderModalSubtasks = () => {
        UI.subtasks.list.innerHTML = '';
        state.modalSubtasks.forEach((sub, index) => {
            const li = document.createElement('li');
            li.className = `modal-subtask-item ${sub.completed ? 'completed' : ''}`;
            li.innerHTML = `
                <div class="sub-check"></div>
                <span>${Utils.escapeHTML(sub.title)}</span>
                <button type="button" class="remove-sub-btn" aria-label="Видалити підзавдання" title="Видалити підзавдання"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            `;
            li.querySelector('.sub-check').onclick = async () => {
                sub.completed = !sub.completed;
                renderModalSubtasks();
                await autoSaveTaskSubtasks();
            };
            li.querySelector('.remove-sub-btn').onclick = async () => {
                state.modalSubtasks.splice(index, 1);
                renderModalSubtasks();
                await autoSaveTaskSubtasks();
            };
            UI.subtasks.list.appendChild(li);
        });
    };

    const addSubtaskFromModal = async () => {
        const val = UI.subtasks.input.value.trim();
        if (!val) return;
        state.modalSubtasks.push({ id: Date.now().toString(), title: val, completed: false });
        UI.subtasks.input.value = '';
        renderModalSubtasks();
        await autoSaveTaskSubtasks();
        
        // Auto scroll to the bottom of the subtasks list
        setTimeout(() => {
            if (UI.subtasks.list) {
                UI.subtasks.list.scrollTo({
                    top: UI.subtasks.list.scrollHeight,
                    behavior: 'smooth'
                });
            }
        }, 30);
    };

    UI.subtasks.addBtn.addEventListener('click', addSubtaskFromModal);
    UI.subtasks.input.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            addSubtaskFromModal();
        }
    });

    UI.fab.addEventListener('click', () => {
        if (state.activeView === CONFIG.VIEWS.HABITS) {
            openHabitSheet();
        } else {
            openSheet();
        }
    });

    const closeAllModals = () => {
        UI.sheet.classList.remove('open');
        UI.gamification.modalAnalytics?.classList.remove('open');
        UI.daily.sheet.classList.remove('open');
        UI.history.sheet?.classList.remove('open');
        UI.habits.sheet?.classList.remove('open');
        UI.categories.sheet?.classList.remove('open');
        UI.categories.formSheet?.classList.remove('open');
        UI.confirm.modal.classList.remove('open');
        document.getElementById('notifications-sheet')?.classList.remove('open');
        document.getElementById('sleep-calc-sheet')?.classList.remove('open');
        document.getElementById('fin-tx-sheet')?.classList.remove('open');
        document.getElementById('fin-budget-sheet')?.classList.remove('open');
        document.getElementById('fin-goal-sheet')?.classList.remove('open');
        document.getElementById('fin-deposit-sheet')?.classList.remove('open');
        document.getElementById('fin-date-filter-sheet')?.classList.remove('open');
        document.getElementById('fin-cat-picker-sheet')?.classList.remove('open');
        document.getElementById('fin-categories-sheet')?.classList.remove('open');
        document.getElementById('fin-category-form-sheet')?.classList.remove('open');
        document.getElementById('fin-archive-sheet')?.classList.remove('open');
        document.getElementById('shortcuts-modal')?.classList.remove('open');
        UI.overlay.classList.remove('open');
    };

    // ================= CATEGORIES LOGIC =================

    const loadCategories = async () => {
        state.categories = await DB.categories('readonly', 'getAll');
        state.categories.sort((a, b) => (a.order || 0) - (b.order || 0));
    };

    const renderCategoryTabs = () => {
        const tabsContainer = document.getElementById('category-tabs');
        if (!tabsContainer) return;

        let html = `<button class="tab ${state.category === CONFIG.CATEGORIES.ALL ? 'active' : ''}" data-cat="all">Всі</button>`;
        
        state.categories.forEach(cat => {
            html += `<button class="tab ${state.category === cat.id ? 'active' : ''}" data-cat="${cat.id}">${cat.emoji || ''} ${cat.name}</button>`;
        });
        
        tabsContainer.innerHTML = html;

        tabsContainer.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                tabsContainer.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
                e.target.classList.add('active');
                state.category = e.target.getAttribute('data-cat');
                renderList();
            });
        });
    };

    const populateTaskCategorySelect = () => {
        const select = UI.inputs.category;
        if (!select) return;
        
        let html = '<option value="">Без категорії</option>';
        state.categories.forEach(cat => {
            html += `<option value="${cat.id}">${cat.emoji || ''} ${cat.name}</option>`;
        });
        select.innerHTML = html;
    };

    const PRESETS_COLORS = ['#b388ff', '#69f0ae', '#ffb74d', '#ff5252', '#64b5f6', '#ff4081'];

    const renderColorPicker = () => {
        const container = UI.categories.colorPicker;
        if (!container) return;
        container.innerHTML = '';
        const currentVal = UI.categories.colorValue.value || PRESETS_COLORS[0];
        
        // Render preset options
        PRESETS_COLORS.forEach(color => {
            const opt = document.createElement('div');
            opt.className = `color-option ${color.toLowerCase() === currentVal.toLowerCase() ? 'selected' : ''}`;
            opt.style.backgroundColor = color;
            opt.onclick = () => {
                UI.categories.colorValue.value = color;
                container.querySelectorAll('.color-option').forEach(el => el.classList.remove('selected'));
                opt.classList.add('selected');
                
                // Reset custom color picker display
                const customOpt = container.querySelector('.custom-color-option');
                if (customOpt) {
                    customOpt.classList.remove('selected');
                    customOpt.style.borderColor = 'rgba(255,255,255,0.3)';
                    customOpt.style.boxShadow = '0 2px 5px rgba(0,0,0,0.3)';
                    const svg = customOpt.querySelector('.custom-color-icon');
                    if (svg) {
                        svg.setAttribute("stroke", "white");
                        svg.querySelectorAll("circle").forEach(c => c.setAttribute("fill", "white"));
                    }
                }
            };
            container.appendChild(opt);
        });

        // Render custom color picker option
        const isPreset = PRESETS_COLORS.some(c => c.toLowerCase() === currentVal.toLowerCase());
        
        const customOpt = document.createElement('div');
        customOpt.className = `color-option custom-color-option ${!isPreset ? 'selected' : ''}`;
        customOpt.style.position = 'relative';
        customOpt.style.display = 'flex';
        customOpt.style.alignItems = 'center';
        customOpt.style.justifyContent = 'center';
        customOpt.style.backgroundColor = 'transparent';
        
        if (!isPreset) {
            customOpt.style.borderColor = currentVal;
            customOpt.style.boxShadow = `0 0 12px ${currentVal}`;
        } else {
            customOpt.style.borderColor = 'rgba(255,255,255,0.3)';
            customOpt.style.boxShadow = '0 2px 5px rgba(0,0,0,0.3)';
        }

        // Add hidden color input inside
        const colorInput = document.createElement('input');
        colorInput.type = 'color';
        colorInput.value = isPreset ? '#ffffff' : currentVal;
        colorInput.style.position = 'absolute';
        colorInput.style.top = '0';
        colorInput.style.left = '0';
        colorInput.style.width = '100%';
        colorInput.style.height = '100%';
        colorInput.style.opacity = '0';
        colorInput.style.cursor = 'pointer';

        const svgNS = "http://www.w3.org/2000/svg";
        const svg = document.createElementNS(svgNS, "svg");
        svg.setAttribute("viewBox", "0 0 24 24");
        svg.setAttribute("width", "16");
        svg.setAttribute("height", "16");
        svg.setAttribute("fill", "none");
        
        const strokeColor = !isPreset ? currentVal : "white";
        svg.setAttribute("stroke", strokeColor);
        svg.setAttribute("stroke-width", "2.5");
        svg.setAttribute("stroke-linecap", "round");
        svg.setAttribute("stroke-linejoin", "round");
        svg.style.filter = "drop-shadow(0 1px 1.5px rgba(0,0,0,0.4))";
        svg.style.pointerEvents = "none";
        svg.style.transition = "stroke 0.2s, fill 0.2s";
        svg.classList.add("custom-color-icon");

        const path1 = document.createElementNS(svgNS, "path");
        path1.setAttribute("d", "M12 22C17.52 22 22 17.52 22 12S17.52 2 12 2 2 6.48 2 12c0 1.25.43 2.4 1.15 3.32C5.1 18.2 6 18.9 6 20c0 1.1.9 2 2 2h4Z");
        svg.appendChild(path1);

        const circleColor = !isPreset ? currentVal : "white";
        const points = [
            {cx: "7.5", cy: "10.5"},
            {cx: "11.5", cy: "7.5"},
            {cx: "16.5", cy: "9.5"},
            {cx: "15.5", cy: "14.5"}
        ];
        points.forEach(pt => {
            const circle = document.createElementNS(svgNS, "circle");
            circle.setAttribute("cx", pt.cx);
            circle.setAttribute("cy", pt.cy);
            circle.setAttribute("r", "1.5");
            circle.setAttribute("fill", circleColor);
            svg.appendChild(circle);
        });

        colorInput.oninput = (e) => {
            const newColor = e.target.value;
            UI.categories.colorValue.value = newColor;
            
            // Highlight custom option
            container.querySelectorAll('.color-option').forEach(el => el.classList.remove('selected'));
            customOpt.classList.add('selected');
            customOpt.style.borderColor = newColor;
            customOpt.style.boxShadow = `0 0 12px ${newColor}`;
            
            svg.setAttribute("stroke", newColor);
            svg.querySelectorAll("circle").forEach(c => c.setAttribute("fill", newColor));
        };

        customOpt.appendChild(colorInput);
        customOpt.appendChild(svg);
        container.appendChild(customOpt);
    };

    const closeCategoryFormSheet = () => {
        UI.categories.formSheet?.classList.remove('open');
        if (UI.categories.sheet && !UI.categories.sheet.classList.contains('open')) {
            UI.overlay.classList.remove('open');
        }
    };

    const openCategoryFormSheetForCreate = () => {
        const titleEl = document.getElementById('category-form-title');
        if (titleEl) titleEl.innerText = 'Створити категорію';
        UI.categories.form.reset();
        UI.categories.id.value = '';
        UI.categories.colorValue.value = PRESETS_COLORS[0];
        UI.categories.cancelBtn.style.display = 'none';
        renderColorPicker();
        UI.categories.formSheet.classList.add('open');
    };

    const openCategoriesSheet = () => {
        renderCategoriesList();
        UI.categories.sheet.classList.add('open');
        UI.overlay.classList.add('open');
    };

    const renderCategoriesList = () => {
        const container = UI.categories.list;
        if (!container) return;
        container.innerHTML = '';
        
        state.categories.forEach(cat => {
            const li = document.createElement('li');
            li.className = 'todo-item';
            li.setAttribute('data-cat-id', cat.id);
            li.style.borderLeft = `4px solid ${cat.color}`;
            li.style.padding = '12px 16px';
            li.style.cursor = 'grab';

            let dragTimer;
            const startLongPress = (e) => {
                if (e.target.closest('.icon-btn')) return;
                
                dragTimer = setTimeout(() => {
                    if ('vibrate' in navigator) navigator.vibrate(50);
                    startCatDrag(e, li);
                }, 500);
            };

            const cancelLongPress = () => clearTimeout(dragTimer);

            li.addEventListener('mousedown', startLongPress);
            li.addEventListener('touchstart', startLongPress, { passive: true });
            
            li.addEventListener('mouseup', cancelLongPress);
            li.addEventListener('mouseleave', cancelLongPress);
            li.addEventListener('touchend', cancelLongPress);
            li.addEventListener('touchmove', cancelLongPress);
            
            const deleteBtn = `
                <button class="icon-btn delete-cat-btn" aria-label="Delete" style="margin-left:8px;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                    </svg>
                </button>
            `;

            li.innerHTML = `
                <span style="font-size:20px; margin-right:8px;">${cat.emoji || ''}</span>
                <span style="flex:1; font-weight:600; color:var(--text-primary);">${Utils.escapeHTML(cat.name)}</span>
                <div class="task-actions" style="display:flex; flex-direction:row; align-items:center; gap:8px;">
                    <button class="icon-btn edit-cat-btn" aria-label="Edit">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    ${deleteBtn}
                </div>
            `;

            const editBtnEl = li.querySelector('.edit-cat-btn');
            const deleteBtnEl = li.querySelector('.delete-cat-btn');

            const stopProp = (e) => e.stopPropagation();
            
            // Isolate buttons from list dragging events
            ['mousedown', 'touchstart', 'mouseup', 'touchend', 'click'].forEach(event => {
                editBtnEl.addEventListener(event, stopProp, { passive: true });
                deleteBtnEl.addEventListener(event, stopProp, { passive: true });
            });

            editBtnEl.onclick = (e) => {
                e.stopPropagation();
                const titleEl = document.getElementById('category-form-title');
                if (titleEl) titleEl.innerText = 'Редагувати категорію';
                UI.categories.id.value = cat.id;
                UI.categories.name.value = cat.name;
                UI.categories.emoji.value = cat.emoji || '';
                UI.categories.colorValue.value = cat.color;
                UI.categories.cancelBtn.style.display = 'block';
                renderColorPicker();
                UI.categories.formSheet.classList.add('open');
            };

            deleteBtnEl.onclick = (e) => {
                e.stopPropagation();
                showConfirm('Видалити категорію?', `Категорія «${cat.name}» буде видалена.`, async () => {
                    await DB.categories('readwrite', 'delete', cat.id);
                    
                    if (state.category === cat.id) {
                        state.category = CONFIG.CATEGORIES.ALL;
                    }

                    const allTasks = await DB.query('readonly', 'getAll');
                    for (let t of allTasks) {
                        if (t.categoryId === cat.id) {
                            t.categoryId = '';
                            await DB.query('readwrite', 'put', t);
                        }
                    }

                    await loadCategories();
                    renderCategoryTabs();
                    populateTaskCategorySelect();
                    renderCategoriesList();
                    renderList();
                });
            };

            container.appendChild(li);
        });
    };

    let catDraggingEl = null;
    let catPlaceholder = null;
    let catDragStartY = 0;
    let catDragStartTop = 0;

    const startCatDrag = (e, li) => {
        if (e.target.closest('.icon-btn')) return;
        if (e.type === 'touchstart') e.preventDefault();

        catDraggingEl = li;
        const rect = li.getBoundingClientRect();
        catDragStartY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
        catDragStartTop = rect.top;

        catPlaceholder = document.createElement('li');
        catPlaceholder.className = 'todo-item placeholder';
        catPlaceholder.style.height = `${rect.height}px`;
        catPlaceholder.style.opacity = '0';

        li.parentNode.insertBefore(catPlaceholder, li);

        li.classList.add('is-dragging');
        li.style.position = 'fixed';
        li.style.width = `${rect.width}px`;
        li.style.top = `${rect.top}px`;
        li.style.left = `${rect.left}px`;
        li.style.zIndex = '1000';
        li.style.transition = 'none';

        // Append to app-container to completely bypass containing blocks of the transformed bottom sheet
        const appContainer = document.querySelector('.app-container') || document.body;
        appContainer.appendChild(li);

        document.addEventListener('mousemove', onCatDragMove, { passive: false });
        document.addEventListener('touchmove', onCatDragMove, { passive: false });
        document.addEventListener('mouseup', onCatDragEnd);
        document.addEventListener('touchend', onCatDragEnd);
    };

    const onCatDragMove = (e) => {
        if (!catDraggingEl) return;
        e.preventDefault();
        const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
        const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;

        const deltaY = clientY - catDragStartY;
        catDraggingEl.style.top = `${catDragStartTop + deltaY}px`;

        catDraggingEl.style.visibility = 'hidden';
        const elUnder = document.elementFromPoint(clientX, clientY);
        catDraggingEl.style.visibility = 'visible';

        if (!elUnder) return;
        const targetLi = elUnder.closest('#categories-list li.todo-item:not(.is-dragging)');
        if (targetLi && targetLi !== catPlaceholder) {
            const rect = targetLi.getBoundingClientRect();
            const mid = rect.top + rect.height / 2;
            if (clientY < mid) {
                targetLi.parentNode.insertBefore(catPlaceholder, targetLi);
            } else {
                targetLi.parentNode.insertBefore(catPlaceholder, targetLi.nextSibling);
            }
        }
    };

    const onCatDragEnd = async () => {
        if (!catDraggingEl) return;

        document.removeEventListener('mousemove', onCatDragMove);
        document.removeEventListener('touchmove', onCatDragMove);
        document.removeEventListener('mouseup', onCatDragEnd);
        document.removeEventListener('touchend', onCatDragEnd);

        if (catPlaceholder && catPlaceholder.parentNode) {
            catPlaceholder.parentNode.insertBefore(catDraggingEl, catPlaceholder);
            catPlaceholder.remove();
        }

        catDraggingEl.classList.remove('is-dragging');
        catDraggingEl.style = '';

        const listItems = Array.from(UI.categories.list.querySelectorAll('li.todo-item'));
        const categories = await DB.categories('readonly', 'getAll');
        
        const writeTx = DB.instance.transaction(['categories'], 'readwrite');
        const writeStore = writeTx.objectStore('categories');

        for (let i = 0; i < listItems.length; i++) {
            const catId = listItems[i].getAttribute('data-cat-id');
            const catObj = categories.find(c => c.id === catId);
            if (catObj) {
                catObj.order = i * 1000;
                writeStore.put(catObj);
            }
        }

        writeTx.oncomplete = async () => {
            await loadCategories();
            renderCategoryTabs();
            populateTaskCategorySelect();
            renderCategoriesList();
            renderList();
        };

        catDraggingEl = null;
        catPlaceholder = null;
    };

    // ================= NOTIFICATIONS SYSTEM =================

    const VAPID_PUBLIC_KEY = 'BHBe-YRqDi2cQaoqkpZAqf9hNSgRgGS3AeI6scvchU6OED4MEoxVrelcl9KFgsnTRPnIV7XHIAuCZZl6TKmswOQ';

    function urlB64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding).replace(/\-/g, '+').replace(/_/g, '/');
        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);
        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }

    let currentSubId = localStorage.getItem('push_sub_id') || null;

    /**
     * Subscribe to Web Push and send to backend
     */
    async function subscribeUserToPush() {
        if (!('serviceWorker' in navigator) || !('PushManager' in window)) return false;
        
        try {
            const reg = await navigator.serviceWorker.ready;
            const sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlB64ToUint8Array(VAPID_PUBLIC_KEY)
            });
            
            // Send subscription to backend
            const res = await fetch('/api/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subscription: sub })
            });
            
            if (res.ok) {
                const data = await res.json();
                currentSubId = data.subId;
                localStorage.setItem('push_sub_id', currentSubId);
                return true;
            }
        } catch (e) {
            console.error('Failed to subscribe to push', e);
        }
        return false;
    }

    /**
     * Sync task with backend reminder API
     */
    const syncReminderToBackend = async (task, isDelete = false) => {
        if (!currentSubId) return; // Not subscribed
        
        try {
            if (isDelete || task.completed || !task.notifications || task.notifications.length === 0) {
                // Delete reminder
                await fetch(`/api/reminder?taskId=${task.id}`, { method: 'DELETE' });
            } else {
                // Add/Update reminder
                await fetch('/api/reminder', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        taskId: task.id,
                        title: task.title,
                        body: task.description || 'Дедлайн настав! Час завершити завдання.',
                        notifications: task.notifications,
                        subId: currentSubId
                    })
                });
            }
        } catch (e) {
            console.error('Failed to sync reminder', e);
        }
    };

    /**
     * Update all tasks to backend (used on initial subscribe)
     */
    const syncAllReminders = async () => {
        const tasks = await DB.query('readonly', 'getAll');
        for (const task of tasks) {
            if (!task.completed && task.dueDate) {
                await syncReminderToBackend(task);
            }
        }
    };

    const initNotifications = () => {
        if (!UI.settings.notificationsToggle) return;

        if (typeof Notification === 'undefined' || !('serviceWorker' in navigator)) {
            UI.settings.notificationsToggle.disabled = true;
            UI.settings.notificationsToggle.checked = false;
            const desc = UI.settings.notificationsToggle.closest('.settings-item')?.querySelector('.settings-item-desc');
            if (desc) {
                desc.textContent = 'Не підтримується цим браузером';
            }
            return;
        }

        const isEnabled = localStorage.getItem('notifications_enabled') === 'true';
        UI.settings.notificationsToggle.checked = isEnabled && Notification.permission === 'granted';

        UI.settings.notificationsToggle.addEventListener('change', async () => {
            if (UI.settings.notificationsToggle.checked) {
                if (Notification.permission === 'default') {
                    const permission = await Notification.requestPermission();
                    if (permission === 'granted') {
                        const success = await subscribeUserToPush();
                        if (success) {
                            localStorage.setItem('notifications_enabled', 'true');
                            UI.settings.notificationsToggle.checked = true;
                            await syncAllReminders();
                        } else {
                            UI.settings.notificationsToggle.checked = false;
                            Utils.toast('Помилка підписки на push-сповіщення.', 'danger');
                        }
                    } else {
                        localStorage.setItem('notifications_enabled', 'false');
                        UI.settings.notificationsToggle.checked = false;
                        Utils.toast('Будь ласка, дозвольте сповіщення у налаштуваннях вашого браузера.', 'warning');
                    }
                } else if (Notification.permission === 'granted') {
                    const success = await subscribeUserToPush();
                    if (success) {
                        localStorage.setItem('notifications_enabled', 'true');
                        await syncAllReminders();
                    } else {
                        UI.settings.notificationsToggle.checked = false;
                        Utils.toast('Помилка підписки на push-сповіщення.', 'danger');
                    }
                } else {
                    localStorage.setItem('notifications_enabled', 'false');
                    UI.settings.notificationsToggle.checked = false;
                    Utils.toast('Сповіщення заблоковано в браузері. Змініть налаштування сайту для їх увімкнення.', 'warning');
                }
            } else {
                localStorage.setItem('notifications_enabled', 'false');
            }
        });
    };

    document.getElementById('close-sheet').addEventListener('click', closeAllModals);
    UI.overlay.addEventListener('click', closeAllModals);

    if (UI.history.btn) {
        UI.history.btn.addEventListener('click', () => {
            UI.history.sheet.classList.add('open');
            UI.overlay.classList.add('open');
        });
        UI.history.close.addEventListener('click', closeAllModals);
    }

    if (UI.gamification.btnAnalytics) {
        UI.gamification.btnAnalytics.addEventListener('click', openAnalytics);
        UI.gamification.closeAnalytics.addEventListener('click', closeAllModals);
    }

    if (UI.settings.btnOpenCategories) {
        UI.settings.btnOpenCategories.addEventListener('click', openCategoriesSheet);
    }
    if (UI.categories.close) {
        UI.categories.close.addEventListener('click', closeAllModals);
    }
    if (UI.categories.btnAddCategory) {
        UI.categories.btnAddCategory.addEventListener('click', openCategoryFormSheetForCreate);
    }
    if (UI.categories.closeFormSheet) {
        UI.categories.closeFormSheet.addEventListener('click', closeCategoryFormSheet);
    }
    if (UI.categories.cancelBtn) {
        UI.categories.cancelBtn.addEventListener('click', () => {
            UI.categories.form.reset();
            UI.categories.id.value = '';
            UI.categories.cancelBtn.style.display = 'none';
            renderColorPicker();
            closeCategoryFormSheet();
        });
    }
    if (UI.categories.form) {
        UI.categories.form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const id = UI.categories.id.value;
            let existingCat = null;
            if (id) {
                existingCat = state.categories.find(c => c.id === id);
            }

            const name = UI.categories.name.value.trim();
            if (!name) return;
            const emoji = UI.categories.emoji.value.trim() || '📁';
            const color = UI.categories.colorValue.value;
            const catId = id || 'cat_' + Date.now().toString();

            const order = existingCat ? (existingCat.order || 0) : (state.categories.length > 0 ? Math.max(...state.categories.map(c => c.order || 0)) + 1000 : 1000);

            const cat = { id: catId, name, emoji, color, order };
            await DB.categories('readwrite', 'put', cat);
            
            UI.categories.form.reset();
            UI.categories.id.value = '';
            UI.categories.cancelBtn.style.display = 'none';
            closeCategoryFormSheet();
            
            await loadCategories();
            renderCategoryTabs();
            populateTaskCategorySelect();
            renderCategoriesList();
            renderList();
        });
    }

    UI.form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const t = UI.inputs.title.value.trim();
        if (!t) return;

        let existingTask = null;
        if (UI.inputs.id.value) {
            existingTask = await DB.query('readonly', 'get', UI.inputs.id.value);
        }

        const dueDateChanged = existingTask && existingTask.dueDate !== UI.inputs.date.value;
        let notifications = existingTask ? (existingTask.notifications || []) : [];

        // Recalculate relative notifications when dueDate changes
        if (dueDateChanged && notifications.length > 0 && UI.inputs.date.value) {
            notifications = notifications.map(notif => {
                if (notif.type === 'relative') {
                    let baseTime;
                    const newDate = UI.inputs.date.value;
                    if (newDate.includes('T')) {
                        baseTime = new Date(newDate).getTime();
                    } else {
                        const [y, m, d] = newDate.split('-').map(Number);
                        baseTime = new Date(y, m - 1, d, 9, 0, 0).getTime();
                    }
                    const triggerTime = baseTime - (notif.offsetMinutes * 60 * 1000);
                    if (triggerTime > Date.now()) {
                        return { ...notif, absoluteTime: new Date(triggerTime).toISOString().slice(0, 16) };
                    }
                    return null; // Remove expired notifications
                }
                return notif;
            }).filter(Boolean);
        }

        const task = {
            id: UI.inputs.id.value || Date.now().toString(),
            title: t,
            description: UI.inputs.desc.value.trim(),
            dueDate: UI.inputs.date.value,
            completed: existingTask ? existingTask.completed : false,
            categoryId: UI.inputs.category.value,
            priority: UI.inputs.priority.value,
            recurrence: UI.inputs.recurrence.value,
            subtasks: state.modalSubtasks,
            order: existingTask ? existingTask.order : Date.now(),
            notified: existingTask ? (existingTask.dueDate === UI.inputs.date.value ? existingTask.notified : false) : false,
            notifications: notifications,
            completionDate: existingTask ? existingTask.completionDate : null
        };

        await DB.query('readwrite', 'put', task);
        syncReminderToBackend(task);
        closeAllModals();
        renderList();
        renderCalendar();
    });

    // ================= RENDERING LOGIC =================

    const renderSubtasksInline = (task) => {
        if (!task.subtasks || task.subtasks.length === 0) return '';
        
        const total = task.subtasks.length;
        
        let html = '';
        
        if (total > 0) {
            html += `<ul class="subtasks-inline-list">`;
            task.subtasks.forEach((sub, index) => {
                html += `
                    <li class="${sub.completed ? 'completed' : ''}" data-index="${index}">
                        <div class="sub-check-mini"></div>
                        <span>${Utils.escapeHTML(sub.title)}</span>
                    </li>
                `;
            });
            html += `</ul>`;
        }
        return html;
    };

    const renderList = async () => {
        const listActive = document.getElementById('view-list')?.classList.contains('active');
        if (!listActive && state.activeView !== CONFIG.VIEWS.LIST && state.activeView !== CONFIG.VIEWS.SETTINGS) return;

        let tasks = await DB.query('readonly', 'getAll');
        const priorityWeight = {
            'high': 3,
            'medium': 2,
            'low': 1
        };
        tasks.sort((a, b) => {
            const pA = priorityWeight[a.priority] || 2;
            const pB = priorityWeight[b.priority] || 2;
            if (pA !== pB) {
                return pB - pA;
            }
            return (b.order || 0) - (a.order || 0);
        });

        const todayStr = new Date().toLocaleDateString('en-CA');
        let todayTotal = 0; let todayDone = 0;

        UI.list.active.innerHTML = '';
        if (UI.list.completed) UI.list.completed.innerHTML = '';

        const compTasks = [];
        let cCount = 0;

        tasks.forEach(task => {
            if (task.dueDate && task.dueDate.startsWith(todayStr)) {
                todayTotal++;
                if (task.completed) todayDone++;
            }

            if (task.completed) {
                compTasks.push(task);
                cCount++;
                return;
            }

            if (task.dueDate) {
                const dateStr = task.dueDate.split('T')[0];
                if (dateStr > todayStr) return; // Hide future tasks from the active list
            }

            if (state.search && !task.title.toLowerCase().includes(state.search) && !(task.description && task.description.toLowerCase().includes(state.search))) return;
            if (state.category !== CONFIG.CATEGORIES.ALL && task.categoryId !== state.category) return;

            UI.list.active.appendChild(createTaskLi(task));
        });

        // Empty state for active list
        if (UI.list.active.children.length === 0) {
            const hasFilters = Boolean(state.search) || state.category !== CONFIG.CATEGORIES.ALL;
            const emptyLi = document.createElement('li');
            emptyLi.className = 'todo-empty-state';
            emptyLi.innerHTML = hasFilters
                ? `<div class="todo-empty-state-icon">🔍</div><div class="todo-empty-state-title">За цим фільтром завдань не знайдено</div><div class="todo-empty-state-sub">Спробуйте змінити пошуковий запит або обрати іншу категорію.</div>`
                : `<div class="todo-empty-state-icon">✨</div><div class="todo-empty-state-title">Активних завдань на сьогодні немає</div><div class="todo-empty-state-sub"><span class="empty-hint-desktop">Додайте нове завдання вище або натисніть <b>N</b>.</span><span class="empty-hint-mobile">Натисніть кнопку <b>+</b> внизу, щоб додати завдання.</span></div>`;
            UI.list.active.appendChild(emptyLi);
        }

        // Progress
        const pct = todayTotal > 0 ? Math.round((todayDone / todayTotal) * 100) : 0;
        if (UI.progress.text) UI.progress.text.textContent = pct + '%';
        if (UI.progress.bar) UI.progress.bar.style.width = pct + '%';
        const desktopPctEl = document.getElementById('desktop-progress-pct');
        const desktopBarEl = document.getElementById('desktop-progress-bar');
        if (desktopPctEl) desktopPctEl.textContent = pct + '%';
        if (desktopBarEl) desktopBarEl.style.width = pct + '%';

        // Completed
        if (UI.list.completed) {
            const compByDate = {};
            compTasks.sort((a, b) => (b.completionDate || 0) - (a.completionDate || 0)).forEach(t => {
                let cdStr = 'Раніше';
                if (t.completionDate) {
                    const cdDateStr = new Date(t.completionDate).toLocaleDateString('en-CA');
                    const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
                    if (cdDateStr === todayStr) cdStr = 'Сьогодні';
                    else if (cdDateStr === yesterday.toLocaleDateString('en-CA')) cdStr = 'Вчора';
                    else cdStr = new Date(t.completionDate).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
                }
                if (!compByDate[cdStr]) compByDate[cdStr] = [];
                compByDate[cdStr].push(t);
            });

            for (const dateStr in compByDate) {
                const div = document.createElement('div'); div.className = 'date-divider'; div.textContent = dateStr;
                UI.list.completed.appendChild(div);
                compByDate[dateStr].forEach(task => {
                    UI.list.completed.appendChild(createTaskLi(task));
                });
            }
        }

        if (UI.history.count) UI.history.count.textContent = cCount;
        const desktopCompletedCountEl = document.getElementById('desktop-completed-count');
        if (desktopCompletedCountEl) desktopCompletedCountEl.textContent = String(cCount);
        await updateStreaks();
        if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }
    };

    const createTaskLi = (task, isCalendar = false) => {
        const li = document.createElement('li');
        li.className = `todo-item ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', task.id);

        const todayStr = new Date().toLocaleDateString('en-CA');
        let overdueClass = '';
        if (!task.completed && task.dueDate) {
            if (!task.dueDate.includes('T')) {
                if (task.dueDate < todayStr) overdueClass = 'overdue';
            } else {
                if (new Date(task.dueDate) < new Date()) overdueClass = 'overdue';
            }
        }
        const catObj = state.categories.find(c => c.id === task.categoryId);
        const catHtml = catObj ? `<span class="category-tag" style="background: ${catObj.color}18; color: ${catObj.color};">${catObj.emoji ? catObj.emoji + ' ' : ''}${Utils.escapeHTML(catObj.name)}</span>` : '';
        const hasSubtasks = Array.isArray(task.subtasks) && task.subtasks.length > 0;
        const subDone = hasSubtasks ? task.subtasks.filter(s => s.completed).length : 0;
        const subBadgeHtml = hasSubtasks ? `<span class="todo-subtask-badge" title="Підпункти">☑ ${subDone}/${task.subtasks.length}</span>` : '';
        const hasNotifs = Array.isArray(task.notifications) && task.notifications.length > 0;

        const metaHtml = (task.dueDate || catObj || hasSubtasks) ? `
            <div class="todo-meta-row">
                ${subBadgeHtml}
                ${catHtml}
                ${task.dueDate ? `<div class="todo-meta ${overdueClass}">🗓️ ${Utils.formatDateTime(task.dueDate)}${task.recurrence && task.recurrence !== CONFIG.RECURRENCE.NONE ? ' 🔄' : ''}</div>` : ''}
            </div>
        ` : '';

        li.innerHTML = `
            <div class="checkbox" title="${task.completed ? 'Повернути в активні' : 'Позначити виконаним'}" role="checkbox" aria-checked="${task.completed ? 'true' : 'false'}"></div>
            <div class="task-content">
                <div class="todo-row-head">
                    <span class="todo-title"><div class="priority-dot prio-${task.priority || CONFIG.PRIORITIES.MEDIUM}"></div>${Utils.escapeHTML(task.title)}</span>
                    ${metaHtml}
                </div>
                ${task.description ? `<p class="todo-desc">${Utils.escapeHTML(task.description)}</p>` : ''}
                ${renderSubtasksInline(task)}
            </div>
            <div class="task-actions">
                ${!task.completed ? `<button class="icon-btn bell-btn${hasNotifs ? ' has-notifs' : ''}" title="${hasNotifs ? 'Сповіщення налаштовано' : 'Нагадування'}" aria-label="Нагадування"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${hasNotifs ? 'var(--primary-color)' : 'currentColor'}" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg></button>` : ''}
                <button class="icon-btn edit-btn" title="Редагувати" aria-label="Редагувати"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg></button>
                <button class="icon-btn delete-btn" title="Видалити" aria-label="Видалити"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg></button>
            </div>
        `;

        li.querySelector('.checkbox').addEventListener('click', async () => {
            if (li.dataset.toggling === '1') return;
            li.dataset.toggling = '1';
            try {
                const wasCompleted = task.completed;
                task.completed = !task.completed;

                if (!wasCompleted) {
                    AudioSystem.play();
                    task.completionDate = Date.now();

                    const validRecurrences = [CONFIG.RECURRENCE.DAILY, CONFIG.RECURRENCE.WEEKLY, CONFIG.RECURRENCE.MONTHLY];
                    if (task.recurrence && validRecurrences.includes(task.recurrence) && !task.cloned) {
                        task.cloned = true;
                        const now = new Date();
                        const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                        const isAllDay = !task.dueDate || !task.dueDate.includes('T');
                        let nextDate = null;

                        if (task.dueDate) {
                            if (isAllDay) {
                                const [y, m, day] = task.dueDate.split('-').map(Number);
                                nextDate = new Date(y, m - 1, day);
                            } else {
                                nextDate = new Date(task.dueDate);
                            }
                        }
                        if (!nextDate || isNaN(nextDate.getTime())) {
                            nextDate = new Date(todayMidnight);
                        }

                        const stepNext = (d) => {
                            if (task.recurrence === CONFIG.RECURRENCE.DAILY) d.setDate(d.getDate() + 1);
                            else if (task.recurrence === CONFIG.RECURRENCE.WEEKLY) d.setDate(d.getDate() + 7);
                            else if (task.recurrence === CONFIG.RECURRENCE.MONTHLY) d.setMonth(d.getMonth() + 1);
                        };

                        stepNext(nextDate);
                        while (new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate()) <= todayMidnight) {
                            stepNext(nextDate);
                        }

                        const nextDueDate = isAllDay
                            ? Utils.formatDateISO(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate())
                            : new Date(nextDate.getTime() - nextDate.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

                        const clone = {
                            ...task,
                            id: Utils.generateId(),
                            dueDate: nextDueDate,
                            allDay: isAllDay,
                            subtasks: Array.isArray(task.subtasks) ? task.subtasks.map(s => ({ ...s, completed: false })) : [],
                            completed: false,
                            cloned: false,
                            notified: false,
                            completionDate: null
                        };
                        await DB.query('readwrite', 'put', clone);
                    }
                } else {
                    task.completionDate = null;
                    task.cloned = false;
                }

                await DB.query('readwrite', 'put', task);
                syncReminderToBackend(task);
                await renderList();
                renderCalendar();
            } finally {
                delete li.dataset.toggling;
            }
        });

        // Subtasks inline toggle
        li.querySelectorAll('.subtasks-inline-list li').forEach(subLi => {
            subLi.addEventListener('click', async (e) => {
                e.stopPropagation();
                const index = parseInt(subLi.getAttribute('data-index'));
                task.subtasks[index].completed = !task.subtasks[index].completed;
                
                // If all subtasks are completed, should we complete the main task? 
                // Maybe not automatically, but let's update DB and re-render.
                await DB.query('readwrite', 'put', task);
                renderList();
            });
        });

        if (!task.completed) {
            const bellBtn = li.querySelector('.bell-btn');
            if (bellBtn) {
                bellBtn.addEventListener('click', () => {
                    openNotificationsSheet(task);
                });
            }
        }

        li.querySelector('.edit-btn').addEventListener('click', () => openSheet(task));

        li.querySelector('.delete-btn').addEventListener('click', () => {
            li.classList.add('deleting');
            setTimeout(async () => {
                await DB.query('readwrite', 'delete', task.id);
                syncReminderToBackend(task, true);
                renderList();
                renderCalendar();
            }, 300);
        });

        if (!isCalendar) {
            let dragTimer;
            const startLongPress = (e) => {
                if (task.completed) return;
                if (e.target.closest('.checkbox, .icon-btn')) return;
                
                dragTimer = setTimeout(() => {
                    if ('vibrate' in navigator) navigator.vibrate(50);
                    startDrag(e, li);
                }, 500);
            };

            const cancelLongPress = () => clearTimeout(dragTimer);

            li.addEventListener('mousedown', startLongPress);
            li.addEventListener('touchstart', startLongPress, { passive: true });
            
            li.addEventListener('mouseup', cancelLongPress);
            li.addEventListener('mouseleave', cancelLongPress);
            li.addEventListener('touchend', cancelLongPress);
            li.addEventListener('touchmove', cancelLongPress);
        }

        return li;
    };

    // ================= DRAG AND DROP =================

    const startDrag = (e, li) => {
        if (li.classList.contains('completed')) return;
        if (e.type === 'touchstart') e.preventDefault();

        state.draggingEl = li;
        const rect = li.getBoundingClientRect();
        state.dragStartY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
        state.dragStartTop = rect.top;

        state.placeholder = document.createElement('li');
        state.placeholder.className = 'todo-item placeholder';
        state.placeholder.style.height = `${rect.height}px`;
        state.placeholder.style.opacity = '0';

        li.parentNode.insertBefore(state.placeholder, li);

        li.classList.add('is-dragging');
        li.style.position = 'fixed';
        li.style.width = `${rect.width}px`;
        li.style.top = `${rect.top}px`;
        li.style.left = `${rect.left}px`;
        li.style.transition = 'none';

        document.addEventListener('mousemove', onDragMove, { passive: false });
        document.addEventListener('touchmove', onDragMove, { passive: false });
        document.addEventListener('mouseup', onDragEnd);
        document.addEventListener('touchend', onDragEnd);
    };

    const handleOverlap = (clientX, clientY) => {
        if (!state.draggingEl) return;
        state.draggingEl.style.visibility = 'hidden';
        const elUnder = document.elementFromPoint(clientX, clientY);
        state.draggingEl.style.visibility = 'visible';

        if (!elUnder) return;
        const targetLi = elUnder.closest('li.todo-item:not(.is-dragging):not(.completed)');
        if (targetLi && targetLi !== state.placeholder) {
            const rect = targetLi.getBoundingClientRect();
            const mid = rect.top + rect.height / 2;
            if (clientY < mid) {
                targetLi.parentNode.insertBefore(state.placeholder, targetLi);
            } else {
                targetLi.parentNode.insertBefore(state.placeholder, targetLi.nextSibling);
            }
        }
    };

    const onDragMove = (e) => {
        if (!state.draggingEl) return;
        e.preventDefault();
        state.lastClientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
        state.lastClientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;

        const deltaY = state.lastClientY - state.dragStartY;
        state.draggingEl.style.top = `${state.dragStartTop + deltaY}px`;

        handleOverlap(state.lastClientX, state.lastClientY);

        const contentEl = state.draggingEl.closest('.content');
        if (contentEl) {
            const rect = contentEl.getBoundingClientRect();
            const threshold = 100;
            if (state.lastClientY < rect.top + threshold) {
                startAutoScroll(-1, contentEl);
            } else if (state.lastClientY > rect.bottom - threshold) {
                startAutoScroll(1, contentEl);
            } else {
                stopAutoScroll();
            }
        }
    };

    const startAutoScroll = (direction, contentEl) => {
        if (state.autoScrollInterval) return;
        state.autoScrollInterval = setInterval(() => {
            contentEl.scrollTop += direction * 15;
            handleOverlap(state.lastClientX, state.lastClientY);
        }, 16);
    };

    const stopAutoScroll = () => {
        if (state.autoScrollInterval) {
            clearInterval(state.autoScrollInterval);
            state.autoScrollInterval = null;
        }
    };

    const onDragEnd = async () => {
        if (!state.draggingEl) return;

        stopAutoScroll();

        document.removeEventListener('mousemove', onDragMove);
        document.removeEventListener('touchmove', onDragMove);
        document.removeEventListener('mouseup', onDragEnd);
        document.removeEventListener('touchend', onDragEnd);

        state.placeholder.parentNode.insertBefore(state.draggingEl, state.placeholder);
        state.placeholder.remove();

        state.draggingEl.classList.remove('is-dragging');
        state.draggingEl.style = '';

        const listItems = Array.from(UI.list.active.querySelectorAll('li.todo-item'));
        const index = listItems.indexOf(state.draggingEl);
        const taskId = state.draggingEl.getAttribute('data-id');

        const tasks = await DB.query('readonly', 'getAll');
        const taskObj = tasks.find(t => t.id === taskId);

        if (taskObj) {
            const prevLi = listItems[index - 1];
            const nextLi = listItems[index + 1];

            const prevTask = prevLi ? tasks.find(t => t.id === prevLi.getAttribute('data-id')) : null;
            const nextTask = nextLi ? tasks.find(t => t.id === nextLi.getAttribute('data-id')) : null;

            let targetPriority = taskObj.priority || CONFIG.PRIORITIES.MEDIUM;
            let newOrder = Date.now();

            if (prevTask && nextTask) {
                if (prevTask.priority === nextTask.priority) {
                    targetPriority = prevTask.priority;
                    newOrder = ((prevTask.order || 0) + (nextTask.order || 0)) / 2;
                } else {
                    // Boundary case: dropped between two different priorities.
                    if (taskObj.priority === nextTask.priority) {
                        targetPriority = nextTask.priority;
                        newOrder = (nextTask.order || 0) + 1000;
                    } else {
                        targetPriority = prevTask.priority;
                        newOrder = (prevTask.order || 0) - 1000;
                    }
                }
            } else if (prevTask) {
                targetPriority = prevTask.priority;
                newOrder = (prevTask.order || 0) - 1000;
            } else if (nextTask) {
                targetPriority = nextTask.priority;
                newOrder = (nextTask.order || 0) + 1000;
            }

            taskObj.priority = targetPriority;
            taskObj.order = newOrder;
            await DB.query('readwrite', 'put', taskObj);
            renderList();
        }

        state.draggingEl = null;
        state.placeholder = null;
    };

    window.addEventListener('blur', onDragEnd);
    document.addEventListener('visibilitychange', () => { if (document.hidden) onDragEnd(); });

    // ================= CALENDAR =================

    const renderCalendar = async () => {
        if (state.activeView !== CONFIG.VIEWS.CALENDAR) return;

        // Immediately hide old content to prevent flickering/layout shift during async IndexedDB queries
        if (UI.cal.grid) {
            UI.cal.grid.style.opacity = '0';
            UI.cal.grid.classList.remove('cal-fade-in');
        }
        if (UI.cal.agenda) {
            UI.cal.agenda.style.opacity = '0';
            UI.cal.agenda.classList.remove('cal-fade-in');
        }

        UI.cal.container.classList.remove('cal-view-month', 'cal-view-week', 'cal-view-day');
        UI.cal.container.classList.add(`cal-view-${state.calView}`);

        if (state.calView === 'month') await renderMonthView();
        else if (state.calView === 'week') await renderWeekView();
        else if (state.calView === 'day') await renderDayView();

        // Trigger premium slide-up fade-in animation with the fresh new content
        if (UI.cal.grid) {
            UI.cal.grid.style.opacity = '';
            void UI.cal.grid.offsetWidth; // Force reflow
            UI.cal.grid.classList.add('cal-fade-in');
        }
        if (UI.cal.agenda) {
            UI.cal.agenda.style.opacity = '';
            void UI.cal.agenda.offsetWidth; // Force reflow
            UI.cal.agenda.classList.add('cal-fade-in');
        }
    };

    const renderMonthView = async () => {
        const y = state.calDate.getFullYear(); const m = state.calDate.getMonth();
        const firstDay = new Date(y, m, 1).getDay();
        const emptyCells = firstDay === 0 ? 6 : firstDay - 1;
        const daysInMonth = new Date(y, m + 1, 0).getDate();

        const startStr = Utils.formatDateISO(y, m, 1);
        const endStr = Utils.formatDateISO(y, m, daysInMonth) + 'T23:59:59';

        // Fetch data first
        const allTasks = await DB.query('readonly', 'getAll');
        const calTasks = allTasks.filter(t => t.dueDate && t.dueDate >= startStr && t.dueDate <= endStr && !t.completed);

        // Update UI in one go
        const rawMonth = new Date(y, m).toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
        UI.cal.title.textContent = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
        UI.cal.grid.innerHTML = '';
        UI.cal.agenda.innerHTML = '';

        for (let i = 0; i < emptyCells; i++) {
            const d = document.createElement('div'); d.className = 'calendar-day empty';
            UI.cal.grid.appendChild(d);
        }

        const todayStr = Utils.formatDateISO(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

        for (let i = 1; i <= daysInMonth; i++) {
            const ds = Utils.formatDateISO(y, m, i);
            const dBtn = document.createElement('div');
            dBtn.className = 'calendar-day'; dBtn.setAttribute('data-date', ds);
            if (ds === todayStr) dBtn.classList.add('today');
            dBtn.innerHTML = `<span>${i}</span><div class="cal-dots-area"></div>`;

            const dsTasks = calTasks.filter(t => t.dueDate.startsWith(ds));
            const dotsArea = dBtn.querySelector('.cal-dots-area');
            dsTasks.slice(0, 4).forEach(t => {
                const dot = document.createElement('div');
                dot.className = `cal-dot prio-${t.priority || CONFIG.PRIORITIES.MEDIUM}`;
                dotsArea.appendChild(dot);
            });
            if (dsTasks.length > 4) {
                const dot = document.createElement('div'); dot.className = 'cal-dot'; dot.style.fontSize = '8px'; dot.textContent = '+';
                dotsArea.appendChild(dot);
            }

            attachDayEvents(dBtn, ds, dsTasks, y, m, i);
            UI.cal.grid.appendChild(dBtn);
        }
    };

    const renderWeekView = async () => {
        const startOfWeek = new Date(state.calDate);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);

        // Fetch data first
        const allTasks = await DB.query('readonly', 'getAll');

        // Update UI in one go
        UI.cal.grid.innerHTML = '';
        UI.cal.agenda.innerHTML = '';
        UI.cal.title.textContent = `${startOfWeek.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' })} - ${new Date(startOfWeek.getTime() + 6 * 86400000).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim()}`;
        const todayStr = Utils.formatDateISO(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());
        const weekTasks = [];

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            const ds = Utils.formatDateISO(d.getFullYear(), d.getMonth(), d.getDate());

            const dBtn = document.createElement('div');
            dBtn.className = 'calendar-day'; dBtn.setAttribute('data-date', ds);
            if (ds === todayStr) dBtn.classList.add('today');
            if (ds === Utils.formatDateISO(state.calDate.getFullYear(), state.calDate.getMonth(), state.calDate.getDate())) dBtn.classList.add('selected');

            dBtn.innerHTML = `<span>${d.getDate()}</span><div class="cal-dots-area"></div>`;

            const dsTasks = allTasks.filter(t => t.dueDate && t.dueDate.startsWith(ds) && !t.completed);
            weekTasks.push({ date: d, tasks: dsTasks });

            const dotsArea = dBtn.querySelector('.cal-dots-area');
            dsTasks.slice(0, 4).forEach(t => {
                const dot = document.createElement('div');
                dot.className = `cal-dot prio-${t.priority || CONFIG.PRIORITIES.MEDIUM}`;
                dotsArea.appendChild(dot);
            });

            dBtn.addEventListener('click', async () => {
                state.calDate = new Date(d);
                await renderCalendar();
                const target = document.getElementById(`agenda-day-${ds}`);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
            UI.cal.grid.appendChild(dBtn);
        }

        renderAgenda(weekTasks);
    };

    const renderDayView = async () => {
        const ds = Utils.formatDateISO(state.calDate.getFullYear(), state.calDate.getMonth(), state.calDate.getDate());
        
        // Fetch data first
        const allTasks = await DB.query('readonly', 'getAll');

        // Update UI in one go
        UI.cal.grid.innerHTML = '';
        UI.cal.agenda.innerHTML = '';
        UI.cal.title.textContent = state.calDate.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
        const dsTasks = allTasks.filter(t => t.dueDate && t.dueDate.startsWith(ds) && !t.completed);

        const startOfWeek = new Date(state.calDate);
        const day = startOfWeek.getDay();
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1);
        startOfWeek.setDate(diff);

        for (let i = 0; i < 7; i++) {
            const d = new Date(startOfWeek);
            d.setDate(startOfWeek.getDate() + i);
            const dds = Utils.formatDateISO(d.getFullYear(), d.getMonth(), d.getDate());

            const dBtn = document.createElement('div');
            dBtn.className = 'calendar-day';
            if (dds === ds) dBtn.classList.add('selected');
            if (dds === Utils.formatDateISO(new Date().getFullYear(), new Date().getMonth(), new Date().getDate())) dBtn.classList.add('today');

            dBtn.innerHTML = `<span>${d.getDate()}</span><div class="cal-dots-area"></div>`;

            const dayTasks = allTasks.filter(t => t.dueDate && t.dueDate.startsWith(dds) && !t.completed);
            const dotsArea = dBtn.querySelector('.cal-dots-area');
            dayTasks.slice(0, 4).forEach(t => {
                const dot = document.createElement('div');
                dot.className = `cal-dot prio-${t.priority || CONFIG.PRIORITIES.MEDIUM}`;
                dotsArea.appendChild(dot);
            });

            dBtn.addEventListener('click', async () => {
                state.calDate = new Date(d);
                await renderCalendar();
                const target = document.getElementById(`agenda-day-${dds}`);
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
            UI.cal.grid.appendChild(dBtn);
        }

        renderAgenda([{ date: state.calDate, tasks: dsTasks }]);
    };

    const renderAgenda = (dayGroups) => {
        if (dayGroups.every(g => g.tasks.length === 0)) {
            UI.cal.agenda.innerHTML = '<div class="agenda-empty">На цей період завдань немає</div>';
            return;
        }

        dayGroups.forEach(group => {
            if (group.tasks.length === 0) return;

            const groupDiv = document.createElement('div');
            groupDiv.className = 'agenda-day-group';
            const ds = Utils.formatDateISO(group.date.getFullYear(), group.date.getMonth(), group.date.getDate());
            groupDiv.id = `agenda-day-${ds}`;

            const header = document.createElement('div');
            header.className = 'agenda-day-header';
            const dateLabel = group.date.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', weekday: 'long' });
            header.textContent = dateLabel.charAt(0).toUpperCase() + dateLabel.slice(1);

            groupDiv.appendChild(header);
            group.tasks.forEach(task => groupDiv.appendChild(createTaskLi(task, true)));
            UI.cal.agenda.appendChild(groupDiv);
        });
    };

    const attachDayEvents = (dBtn, ds, dsTasks, y, m, i) => {
        let pressTimer;
        dBtn.addEventListener('touchstart', () => {
            pressTimer = setTimeout(() => {
                openSheet(null, ds);
                Utils.vibrate();
            }, 600);
        }, { passive: true });
        dBtn.addEventListener('touchmove', () => clearTimeout(pressTimer));
        dBtn.addEventListener('touchend', () => clearTimeout(pressTimer));
        dBtn.addEventListener('mousedown', () => { pressTimer = setTimeout(() => openSheet(null, ds), 600); });
        dBtn.addEventListener('mouseup', () => clearTimeout(pressTimer));
        dBtn.addEventListener('mouseleave', () => clearTimeout(pressTimer));

        dBtn.addEventListener('click', (e) => {
            if (e.detail === 1) {
                state.calDate = new Date(y, m, i);
                state.calView = 'day';
                UI.cal.viewBtns.forEach(b => {
                    if (b.getAttribute('data-view') === 'day') {
                        b.classList.add('active');
                    } else {
                        b.classList.remove('active');
                    }
                });
                renderCalendar();
            }
        });
    };

    const renderDailyTasks = (dsTasks, ds) => {
        UI.daily.list.innerHTML = '';
        if (dsTasks.length === 0) { UI.daily.list.innerHTML = '<p style="text-align:center;color:var(--text-secondary);font-size:14px;padding: 10px;">Немає завдань. Створіть нове.</p>'; return; }
        dsTasks.forEach(t => {
            const li = document.createElement('li'); li.className = 'todo-item';
            li.innerHTML = `<div class="priority-dot prio-${t.priority}"></div> <span style="flex:1;font-size:15px;color:var(--text-primary);">${Utils.escapeHTML(t.title)}</span>`;
            UI.daily.list.appendChild(li);
        });
    };

    UI.cal.prev.addEventListener('click', () => {
        if (state.calView === 'month') state.calDate.setMonth(state.calDate.getMonth() - 1);
        else if (state.calView === 'week') state.calDate.setDate(state.calDate.getDate() - 7);
        else state.calDate.setDate(state.calDate.getDate() - 1);
        renderCalendar();
    });
    UI.cal.next.addEventListener('click', () => {
        if (state.calView === 'month') state.calDate.setMonth(state.calDate.getMonth() + 1);
        else if (state.calView === 'week') state.calDate.setDate(state.calDate.getDate() + 7);
        else state.calDate.setDate(state.calDate.getDate() + 1);
        renderCalendar();
    });

    UI.cal.viewBtns.forEach(btn => btn.addEventListener('click', (e) => {
        UI.cal.viewBtns.forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        state.calView = e.target.getAttribute('data-view');
        renderCalendar();
    }));

    UI.daily.close.addEventListener('click', () => {
        UI.daily.sheet.classList.remove('open');
        UI.overlay.classList.remove('open');
        renderCalendar();
    });

    // ================= HABITS =================

    const WK_COLORS = ['#b388ff', '#69f0ae', '#ffb74d', '#ff5252', '#64b5f6'];
    const DAY_NAMES = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
    const DONUT_R = 15, DONUT_C = 2 * Math.PI * DONUT_R;
    const WK_R = 12, WK_C = 2 * Math.PI * WK_R;

    const dayKey = d => `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;

    const renderHabits = async () => {
        if (state.activeView !== CONFIG.VIEWS.HABITS) return;

        const y = state.habitsDate.getFullYear(), m = state.habitsDate.getMonth();
        const dim = new Date(y, m + 1, 0).getDate();
        const now = new Date();
        const isCurrentMonth = now.getFullYear() === y && now.getMonth() === m;
        const isPastMonth = y < now.getFullYear() || (y === now.getFullYear() && m < now.getMonth());
        const isFutureMonth = y > now.getFullYear() || (y === now.getFullYear() && m > now.getMonth());
        const todayD = isCurrentMonth ? now.getDate() : -1;
        const rawTitle = new Date(y, m).toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
        let titleText = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
        if (window.innerWidth < 768) {
            const abbreviations = {
                'Січень': 'Січ.',
                'Лютий': 'Лют.',
                'Березень': 'Бер.',
                'Квітень': 'Квіт.',
                'Травень': 'Трав.',
                'Червень': 'Черв.',
                'Липень': 'Лип.',
                'Серпень': 'Серп.',
                'Вересень': 'Вер.',
                'Жовтень': 'Жовт.',
                'Листопад': 'Лист.',
                'Грудень': 'Груд.'
            };
            const match = titleText.match(/^([А-Яа-яЄєІіЇїҐґ]+)\s+(.+)$/);
            if (match) {
                const monthName = match[1];
                const rest = match[2];
                if (abbreviations[monthName]) {
                    titleText = `${abbreviations[monthName]} ${rest}`;
                }
            }
        }
        UI.habits.monthTitle.textContent = titleText;

        const getWeeks = (y, m) => {
            const daysInMonth = new Date(y, m + 1, 0).getDate();
            const weeks = [];
            for (let start = 1; start <= daysInMonth; start += 7) {
                const end = Math.min(start + 6, daysInMonth);
                const wk = [];
                for (let d = start; d <= end; d++) wk.push(d);
                weeks.push(wk);
            }
            return weeks;
        };
        const weeks = getWeeks(y, m);
        const habits = (await DB.habits('readonly', 'getAll')) || [];
        const tbl = UI.habits.table;
        tbl.innerHTML = '';

        if (!habits.length) {
            tbl.classList.add('is-empty');
            tbl.style.gridTemplateColumns = '1fr';
            tbl.innerHTML = '<div class="ht-empty" style="cursor:pointer;"><div class="ht-empty-icon">📋</div><p>Поки немає звичок.<br>Додайте першу!</p></div>';
            const emptyBox = tbl.querySelector('.ht-empty');
            if (emptyBox) emptyBox.addEventListener('click', () => openHabitSheet());
            if (UI.habits.linePath) UI.habits.linePath.setAttribute('d', '');
            if (UI.habits.lineFill) UI.habits.lineFill.setAttribute('d', '');
            if (UI.habits.donutRing) UI.habits.donutRing.style.strokeDashoffset = DONUT_C;
            if (UI.habits.donutPct) UI.habits.donutPct.textContent = '0%';
            if (UI.habits.weeklyDonuts) UI.habits.weeklyDonuts.innerHTML = '';
            return;
        }
        tbl.classList.remove('is-empty');

        const nameColW = window.innerWidth >= 960 ? 172 : (window.innerWidth >= 768 ? 180 : 130);
        tbl.style.gridTemplateColumns = `${nameColW}px repeat(${dim}, minmax(24px, 1fr)) 46px 58px`;

        const nameH = document.createElement('div'); nameH.className = 'ht-name-hd'; nameH.textContent = 'ЩОДЕННІ ЗВИЧКИ';
        nameH.style.gridColumn = '1'; nameH.style.gridRow = '1 / 3'; tbl.appendChild(nameH);

        let colIdx = 2;
        const weekColRanges = [];
        weeks.forEach((wk, wi) => {
            const start = colIdx, end = colIdx + wk.length;
            weekColRanges.push({ start, end, days: wk });
            const lbl = document.createElement('div'); lbl.className = `ht-wk-label wk-${wi + 1}`;
            lbl.textContent = wk.length < 3 ? `Т. ${wi + 1}` : `ТИЖДЕНЬ ${wi + 1}`;
            lbl.style.gridColumn = `${start} / ${end}`; lbl.style.gridRow = '1'; tbl.appendChild(lbl);
            colIdx = end;
        });

        const goalH = document.createElement('div'); goalH.className = 'ht-goal-hd'; goalH.textContent = 'ЦІЛЬ';
        goalH.style.gridColumn = `${dim + 2}`; goalH.style.gridRow = '1 / 3'; tbl.appendChild(goalH);
        const progH = document.createElement('div'); progH.className = 'ht-prog-hd'; progH.textContent = 'ПРОГРЕС';
        progH.style.gridColumn = `${dim + 3}`; progH.style.gridRow = '1 / 3'; tbl.appendChild(progH);

        for (let d = 1; d <= dim; d++) {
            const dow = new Date(y, m, d).getDay() || 7;
            const dh = document.createElement('div'); dh.className = 'ht-day-hd';
            if (d === todayD) dh.classList.add('today-hdr');
            dh.innerHTML = `${DAY_NAMES[dow - 1]}<span class="dn">${d}</span>`;
            dh.style.gridColumn = `${d + 1}`; dh.style.gridRow = '2'; tbl.appendChild(dh);
        }

        const dailyData = {}; for (let d = 1; d <= dim; d++) dailyData[d] = { done: 0, total: habits.length };
        const weekStats = weeks.map(() => ({ done: 0, total: 0 }));
        let overallDone = 0;
        let overallPossible = 0;

        habits.forEach((h, hi) => {
            const rowNum = hi + 3;
            const nc = document.createElement('div'); nc.className = 'ht-name-cell';
            nc.innerHTML = `<span class="ht-emoji">${h.emoji || '📌'}</span><span class="ht-title">${Utils.escapeHTML(h.title)}</span>`;
            nc.addEventListener('click', () => openHabitSheet(h));
            nc.style.gridColumn = '1'; nc.style.gridRow = `${rowNum}`; tbl.appendChild(nc);

            let done = 0, possible = 0;
            for (let d = 1; d <= dim; d++) {
                const dk = dayKey(new Date(y, m, d)); const on = h.days && h.days[dk];
                const cell = document.createElement('div'); cell.className = 'ht-ck-cell';
                const ck = document.createElement('div');
                let cls = 'ht-ck'; if (on) cls += ' on';
                if (isFutureMonth) {
                    cls += ' future';
                } else if (isPastMonth) {
                    cls += ' past';
                } else if (d === todayD) {
                    cls += ' today-active';
                } else if (d < todayD) {
                    cls += ' past';
                } else {
                    cls += ' future';
                }
                ck.className = cls; if (d === todayD) ck.addEventListener('click', () => toggleHabitDay(h.id, dk));
                cell.appendChild(ck); cell.style.gridColumn = `${d + 1}`; cell.style.gridRow = `${rowNum}`; tbl.appendChild(cell);
                if (isPastMonth || (isCurrentMonth && d <= todayD)) { 
                    possible++; 
                    overallPossible++;
                    if (on) {
                        done++; 
                        overallDone++;
                    } 
                }
                if (on) dailyData[d].done++;
                const wi = weeks.findIndex(wk => wk.includes(d));
                if (wi >= 0) { 
                    weekStats[wi].total++; 
                    if (on) weekStats[wi].done++; 
                }
            }
            const gc = document.createElement('div'); gc.className = 'ht-goal-cell'; gc.textContent = dim;
            gc.style.gridColumn = `${dim + 2}`; gc.style.gridRow = `${rowNum}`; tbl.appendChild(gc);
            const pc = document.createElement('div'); pc.className = 'ht-prog-cell';
            const pct = possible > 0 ? Math.round(done / possible * 100) : 0;
            pc.innerHTML = `<span>${done}/${possible}</span><div class="ht-mini-bar"><div class="ht-mini-fill" style="width:${pct}%"></div></div>`;
            pc.style.gridColumn = `${dim + 3}`; pc.style.gridRow = `${rowNum}`; tbl.appendChild(pc);
        });

        const chartVals = [];

        let maxDay = dim;
        if (isFutureMonth) {
            maxDay = 0;
        } else if (!isPastMonth && todayD !== -1) {
            maxDay = todayD;
        }

        for (let d = 1; d <= maxDay; d++) {
            const dd = dailyData[d];
            const v = dd.total > 0 ? Math.round(dd.done / dd.total * 100) : 0;
            chartVals.push(v);
        }

        const svgW = 400, svgH = 50, pad = 2;
        if (chartVals.length === 0) {
            if (UI.habits.linePath) UI.habits.linePath.setAttribute('d', '');
            if (UI.habits.lineFill) UI.habits.lineFill.setAttribute('d', '');
        } else {
            const points = chartVals.map((v, i) => {
                const x = pad + (i / Math.max(dim - 1, 1)) * (svgW - 2 * pad);
                const y = svgH - pad - (v / 100) * (svgH - 2 * pad);
                return { x, y };
            });

            const getBezierPath = (pts) => {
                if (pts.length === 0) return '';
                if (pts.length === 1) return `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
                let d = `M ${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
                for (let i = 0; i < pts.length - 1; i++) {
                    const p0 = pts[i];
                    const p1 = pts[i + 1];
                    const cpX1 = p0.x + (p1.x - p0.x) / 2;
                    const cpY1 = p0.y;
                    const cpX2 = p0.x + (p1.x - p0.x) / 2;
                    const cpY2 = p1.y;
                    d += ` C ${cpX1.toFixed(1)},${cpY1.toFixed(1)} ${cpX2.toFixed(1)},${cpY2.toFixed(1)} ${p1.x.toFixed(1)},${p1.y.toFixed(1)}`;
                }
                return d;
            };

            const pathD = getBezierPath(points);
            if (UI.habits.linePath) UI.habits.linePath.setAttribute('d', pathD);
            if (UI.habits.lineFill) {
                const endX = pad + ((chartVals.length - 1) / Math.max(dim - 1, 1)) * (svgW - 2 * pad);
                const fillD = `${pathD} L ${endX.toFixed(1)},${svgH} L ${pad.toFixed(1)},${svgH} Z`;
                UI.habits.lineFill.setAttribute('d', fillD);
            }
        }


        const overallPct = overallPossible > 0 ? Math.round(overallDone / overallPossible * 100) : 0;
        if (UI.habits.donutPct) UI.habits.donutPct.textContent = overallPct + '%';
        if (UI.habits.donutRing) UI.habits.donutRing.style.strokeDashoffset = DONUT_C - (overallPct / 100) * DONUT_C;

        UI.habits.weeklyDonuts.innerHTML = '';
        weeks.forEach((wk, wi) => {
            const ws = weekStats[wi]; const wpct = ws.total > 0 ? Math.round(ws.done / ws.total * 100) : 0;
            const color = WK_COLORS[wi % WK_COLORS.length]; const offset = WK_C - (wpct / 100) * WK_C;
            const item = document.createElement('div'); item.className = 'hw-item';
            item.innerHTML = `<div class="hw-ring-wrap"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="${WK_R}" fill="none" stroke="var(--progress-bg, rgba(128,128,140,0.14))" stroke-width="3"/><circle cx="18" cy="18" r="${WK_R}" fill="none" stroke="${color}" stroke-width="3" stroke-dasharray="${WK_C.toFixed(1)} ${WK_C.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" stroke-linecap="round" transform="rotate(-90 18 18)" style="transition:stroke-dashoffset .5s"/></svg><span class="hw-pct">${wpct}%</span></div><div class="hw-label">Тиж.${wi + 1}</div><div class="hw-counts">${ws.done}/${ws.total}</div>`;
            UI.habits.weeklyDonuts.appendChild(item);
        });

        // Automatically scroll to the current day/week if in the current month, else scroll to start
        setTimeout(() => {
            const wrap = document.querySelector('.ht-table-wrap');
            if (wrap) {
                const activeHeader = wrap.querySelector('.today-hdr');
                if (activeHeader) {
                    activeHeader.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                } else {
                    wrap.scrollLeft = 0;
                }
            }
        }, 50);
    };

    const toggleHabitDay = async (id, dk) => {
        const h = await DB.habits('readonly', 'get', id);
        if (!h) return;
        if (!h.days) h.days = {}; h.days[dk] = !h.days[dk];
        await DB.habits('readwrite', 'put', h);
        renderHabits();
    };

    const openHabitSheet = (habit = null) => {
        if (habit) {
            UI.habits.sheetTitle.textContent = 'Редагувати звичку';
            UI.habits.inputId.value = habit.id; UI.habits.inputTitle.value = habit.title;
            UI.habits.inputEmoji.value = habit.emoji || '';
            UI.habits.deleteBtn.style.display = 'flex';
        } else {
            UI.habits.sheetTitle.textContent = 'Нова звичка';
            UI.habits.form.reset(); UI.habits.inputId.value = '';
            UI.habits.deleteBtn.style.display = 'none';
        }
        UI.habits.sheet.classList.add('open'); UI.overlay.classList.add('open');
    };

    if (UI.habits.addBtn) UI.habits.addBtn.addEventListener('click', () => openHabitSheet());
    if (UI.habits.closeSheet) UI.habits.closeSheet.addEventListener('click', closeAllModals);

    if (UI.habits.form) UI.habits.form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const title = UI.habits.inputTitle.value.trim(); if (!title) return;
        const id = UI.habits.inputId.value;
        let existing = null; if (id) existing = await DB.habits('readonly', 'get', id);
        const habit = { id: id || Date.now().toString(), title, emoji: UI.habits.inputEmoji.value.trim() || '📌', days: existing ? existing.days : {}, createdAt: existing ? existing.createdAt : Date.now() };
        await DB.habits('readwrite', 'put', habit);
        closeAllModals();
        renderHabits();
    });

    if (UI.habits.deleteBtn) {
        UI.habits.deleteBtn.addEventListener('click', () => {
            const id = UI.habits.inputId.value;
            if (!id) return;
            showConfirm('Видалити звичку?', 'Всі дані про виконання цієї звички будуть видалені назавжди.', async () => {
                await DB.habits('readwrite', 'delete', id);
                closeAllModals();
                renderHabits();
            });
        });
    }

    if (UI.habits.prev) UI.habits.prev.addEventListener('click', () => { 
        state.habitsDate.setMonth(state.habitsDate.getMonth() - 1); 
        renderHabits(); 
    });
    if (UI.habits.next) UI.habits.next.addEventListener('click', () => { 
        state.habitsDate.setMonth(state.habitsDate.getMonth() + 1); 
        renderHabits(); 
    });

    // Emoji input fields utility for clean user interaction (focus/blur)
    const setupEmojiInput = (input, defaultEmoji) => {
        if (!input) return;
        input.addEventListener('focus', () => {
            input.dataset.tempPlaceholder = input.placeholder || '';
            input.dataset.tempValue = input.value || '';
            
            input.placeholder = '';
            if (input.value === defaultEmoji || input.value === '') {
                input.value = '';
            } else {
                input.select();
            }
        });

        input.addEventListener('blur', () => {
            if (input.dataset.tempPlaceholder !== undefined) {
                input.placeholder = input.dataset.tempPlaceholder;
            }
            if (input.value.trim() === '') {
                if (input.dataset.tempValue) {
                    input.value = input.dataset.tempValue;
                } else {
                    input.value = '';
                }
            }
        });
    };

    setupEmojiInput(UI.categories.emoji, '📁');
    setupEmojiInput(UI.habits.inputEmoji, '📌');

    window.addEventListener('resize', () => {
        if (state.activeView === CONFIG.VIEWS.HABITS) {
            renderHabits();
        }
    });

    // ================= NOTIFICATIONS LOGIC =================
    
    const openNotificationsSheet = (task) => {
        state.currentNotifTask = task;
        if (!task.notifications) task.notifications = [];
        renderNotificationsList();
        const sheet = document.getElementById('notifications-sheet');
        if (sheet) sheet.classList.add('open');
        UI.overlay.classList.add('open');
    };

    const closeNotifSheet = () => {
        const sheet = document.getElementById('notifications-sheet');
        if (sheet) sheet.classList.remove('open');
        state.currentNotifTask = null;
        if (UI.sheet && !UI.sheet.classList.contains('open')) {
            UI.overlay.classList.remove('open');
        }
    };

    const renderNotificationsList = () => {
        const container = document.getElementById('notif-list-container');
        if (!container || !state.currentNotifTask) return;
        container.innerHTML = '';
        const task = state.currentNotifTask;
        
        if (!task.notifications || task.notifications.length === 0) {
            container.innerHTML = '<div style="color: var(--text-secondary); font-size: 13px; text-align: center; padding: 10px;">Немає активних сповіщень</div>';
            return;
        }

        task.notifications.forEach((notif, index) => {
            const item = document.createElement('div');
            item.className = 'notif-item';
            
            let timeStr = 'Невідомо';
            if (notif.absoluteTime) {
                const dateObj = new Date(notif.absoluteTime + 'Z');
                timeStr = dateObj.toLocaleString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
            }

            let typeLabel = '';
            if (notif.type === 'relative') {
                if (notif.offsetMinutes === 0) typeLabel = 'В момент дедлайну';
                else if (notif.offsetMinutes === 1440) typeLabel = 'За 1 день';
                else if (notif.offsetMinutes % 1440 === 0) typeLabel = `За ${notif.offsetMinutes / 1440} дн`;
                else if (notif.offsetMinutes === 60) typeLabel = 'За 1 годину';
                else if (notif.offsetMinutes % 60 === 0) typeLabel = `За ${notif.offsetMinutes / 60} год`;
                else typeLabel = `За ${notif.offsetMinutes} хв`;
            } else {
                typeLabel = 'Кастомний час';
            }

            item.innerHTML = `
                <div>
                    <div style="font-weight: 600;">${typeLabel}</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">${timeStr}</div>
                </div>
                <button type="button" class="remove-notif-btn" data-index="${index}" aria-label="Видалити нагадування" title="Видалити нагадування"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            `;
            container.appendChild(item);
        });

        container.querySelectorAll('.remove-notif-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                const index = parseInt(e.currentTarget.getAttribute('data-index'));
                task.notifications.splice(index, 1);
                await DB.query('readwrite', 'put', task);
                syncReminderToBackend(task);
                renderNotificationsList();
                renderList();
            });
        });
    };

    const addNotification = async (type, offsetMinutes = 0, absoluteTimeStr = null) => {
        const task = state.currentNotifTask;
        if (!task) return;
        if (!task.notifications) task.notifications = [];

        let absoluteTime = absoluteTimeStr;
        
        if (type === 'relative') {
            if (!task.dueDate) {
                Utils.toast('Спочатку встановіть дедлайн для завдання, щоб додавати відносні сповіщення.', 'warning');
                return;
            }
            let baseTime;
            if (task.dueDate.includes('T')) {
                baseTime = new Date(task.dueDate).getTime();
            } else {
                // All-day event -> remind at 09:00 on that day
                const [y, m, d] = task.dueDate.split('-').map(Number);
                baseTime = new Date(y, m - 1, d, 9, 0, 0).getTime();
            }
            const triggerTime = baseTime - (offsetMinutes * 60 * 1000);
            if (triggerTime <= Date.now()) {
                Utils.toast('Цей час вже минув!', 'warning');
                return;
            }
            absoluteTime = new Date(triggerTime).toISOString().slice(0, 16);
        } else {
            if (!absoluteTime) return;
            const triggerTime = new Date(absoluteTime).getTime();
            if (triggerTime <= Date.now()) {
                Utils.toast('Вибраний час вже минув!', 'warning');
                return;
            }
            absoluteTime = new Date(triggerTime).toISOString().slice(0, 16);
        }

        task.notifications.push({
            id: 'n_' + Date.now() + Math.random().toString(36).substr(2, 5),
            type,
            offsetMinutes,
            absoluteTime // Stored as UTC string
        });

        await DB.query('readwrite', 'put', task);
        syncReminderToBackend(task);
        renderNotificationsList();
        renderList();
    };

    document.querySelectorAll('.notif-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            const mins = parseInt(e.currentTarget.getAttribute('data-notif-type'));
            addNotification('relative', mins);
        });
    });

    const addCustomNotifBtn = document.getElementById('add-custom-notif-btn');
    if (addCustomNotifBtn) {
        addCustomNotifBtn.addEventListener('click', () => {
            const timeVal = document.getElementById('notif-custom-time').value;
            if (timeVal) {
                addNotification('absolute', 0, timeVal);
                document.getElementById('notif-custom-time').value = '';
            }
        });
    }

    const closeNotifBtn = document.getElementById('close-notif-sheet');
    if (closeNotifBtn) {
        closeNotifBtn.addEventListener('click', closeNotifSheet);
    }

    // ================= SLEEP CALCULATOR =================

    const openSleepCalc = () => {
        const now = new Date();
        const pad = (n) => n.toString().padStart(2, '0');

        // Display current time
        const currentTimeEl = document.getElementById('sleep-calc-current-time');
        if (currentTimeEl) {
            currentTimeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
        }

        // Calculate wake-up times: current + 15 min (falling asleep) + sleep duration
        const FALL_ASLEEP_MINUTES = 15;
        const sleepCycles = [
            { hours: 6, id: 'sleep-time-6' },
            { hours: 7.5, id: 'sleep-time-7' },
            { hours: 9, id: 'sleep-time-9' }
        ];

        sleepCycles.forEach(cycle => {
            const totalMinutes = FALL_ASLEEP_MINUTES + (cycle.hours * 60);
            const wakeTime = new Date(now.getTime() + totalMinutes * 60 * 1000);
            const el = document.getElementById(cycle.id);
            if (el) {
                el.textContent = `${pad(wakeTime.getHours())}:${pad(wakeTime.getMinutes())}`;
            }
        });

        // Open sheet
        const sheet = document.getElementById('sleep-calc-sheet');
        if (sheet) {
            sheet.classList.add('open');
            UI.overlay.classList.add('open');
        }
    };

    const closeSleepCalc = () => {
        const sheet = document.getElementById('sleep-calc-sheet');
        if (sheet) {
            sheet.classList.remove('open');
            UI.overlay.classList.remove('open');
        }
    };

    const sleepCalcBtn = document.getElementById('btn-sleep-calc');
    if (sleepCalcBtn) {
        sleepCalcBtn.addEventListener('click', openSleepCalc);
    }

    const closeSleepCalcBtn = document.getElementById('close-sleep-calc');
    if (closeSleepCalcBtn) {
        closeSleepCalcBtn.addEventListener('click', closeSleepCalc);
    }


    // BOOTSTRAP
    // Register Service Worker for background notifications
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js').then((reg) => {
            console.log('[App] Service Worker registered, scope:', reg.scope);
        }).catch((err) => {
            console.warn('[App] Service Worker registration failed:', err);
        });
    }

    window.renderTasks = () => {
        updateTodoDateDisplay();
        return renderList();
    };

    window.TodoApp = {
        refreshList: () => renderList(),
        openNewTask: (opts = {}) => openSheet(null, opts.datePreset || null, opts.title || '', opts.categoryId ?? null),
        openCalendarDate: (dateStr) => {
            if (dateStr) {
                const parts = dateStr.split('-').map(Number);
                if (parts.length === 3 && !parts.some(isNaN)) {
                    state.calDate = new Date(parts[0], parts[1] - 1, parts[2]);
                }
            }
            state.calView = 'day';
            UI.cal.viewBtns.forEach(b => {
                b.classList.toggle('active', b.getAttribute('data-view') === 'day');
            });
            const calNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-calendar"]');
            if (calNav) calNav.click();
        },
        openHistory: () => {
            if (UI.history.sheet) {
                UI.history.sheet.classList.add('open');
                UI.overlay.classList.add('open');
            }
        },
        openAnalytics: () => openAnalytics(),
        openCategories: () => openCategoriesSheet(),
        updateDateDisplay: () => updateTodoDateDisplay(),
        switchTab: (targetId) => {
            const btn = document.querySelector(`#todo-bottom-nav .nav-btn[data-target="${targetId}"]`);
            if (btn) btn.click();
        }
    };

    DB.init().then(async () => {
        updateTodoDateDisplay();
        await loadCategories();
        renderCategoryTabs();
        populateTaskCategorySelect();
        initNotifications();
        await renderList();
        renderCalendar();
        if (window.SyncApp) {
            window.SyncApp.init();
        }
    });

    window.addEventListener('app:data-synced', async () => {
        try {
            await loadCategories();
            renderCategoryTabs();
            populateTaskCategorySelect();
            renderList();
            renderCalendar();
            if (typeof renderHabits === 'function') {
                renderHabits();
            }
        } catch (err) {
            console.error('[App] Re-render after sync failed:', err);
        }
    });
});
