/**
 * ===================================================
 * To-Do List Pro — Desktop Shell & Shortcuts (desktop.js)
 * ===================================================
 * Connects desktop sidebar, right context panel (quick add,
 * daily stats, mini-calendar), keyboard shortcuts, and
 * Document Picture-in-Picture mini-widget launcher.
 */

const DesktopApp = (() => {
    let pipWindow = null;

    const isInputFocused = () => {
        const el = document.activeElement;
        if (!el) return false;
        const tag = el.tagName.toLowerCase();
        return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
    };

    const getActiveMode = () => {
        if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
            return 'calories';
        }
        if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
            return 'finance';
        }
        return 'todo';
    };

    const syncModeUI = () => {
        const shell = document.getElementById('desktop-shell');
        const mode = getActiveMode();
        const isFinance = mode === 'finance';
        const isCalories = mode === 'calories';
        const isTodo = mode === 'todo';

        if (shell) {
            shell.classList.toggle('finance-mode-active', isFinance);
            shell.classList.toggle('calories-mode-active', isCalories);
        }

        const btnModeTodo = document.getElementById('desktop-mode-todo');
        const btnModeFin = document.getElementById('desktop-mode-finance');
        const btnModeCal = document.getElementById('desktop-mode-calories');
        if (btnModeTodo) btnModeTodo.classList.toggle('active', isTodo);
        if (btnModeFin) btnModeFin.classList.toggle('active', isFinance);
        if (btnModeCal) btnModeCal.classList.toggle('active', isCalories);

        const navTodo = document.getElementById('desktop-nav-todo');
        const navFin = document.getElementById('desktop-nav-finance');
        const navCal = document.getElementById('desktop-nav-calories');
        const catSection = document.getElementById('desktop-cat-section');
        if (navTodo) navTodo.style.display = isTodo ? 'flex' : 'none';
        if (navFin) navFin.style.display = isFinance ? 'flex' : 'none';
        if (navCal) navCal.style.display = isCalories ? 'flex' : 'none';
        if (catSection) catSection.style.display = isTodo ? 'flex' : 'none';

        const ctaBtn = document.getElementById('desktop-btn-add');
        if (ctaBtn) {
            if (isCalories) {
                ctaBtn.innerHTML = '<span>+</span> Додати їжу';
            } else if (isFinance) {
                ctaBtn.innerHTML = '<span>+</span> Нова операція';
            } else {
                const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
                const isHabits = activeTodoBtn && activeTodoBtn.dataset.target === 'view-habits';
                ctaBtn.innerHTML = isHabits ? '<span>+</span> Нова звичка' : '<span>+</span> Нове завдання';
            }
        }
    };

    const syncNavHighlight = () => {
        // Mirror active state from mobile bottom nav buttons
        const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
        if (activeTodoBtn) {
            const target = activeTodoBtn.dataset.target;
            document.querySelectorAll('#desktop-nav-todo .desktop-nav-item').forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.desktopTarget === target);
            });
        }

        const activeFinBtn = document.querySelector('#finance-bottom-nav .fin-nav-btn.active');
        if (activeFinBtn) {
            const target = activeFinBtn.dataset.finTarget;
            document.querySelectorAll('#desktop-nav-finance .desktop-nav-item').forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.desktopFinTarget === target);
            });
        }

        const activeCalBtn = document.querySelector('#calories-bottom-nav .cal-nav-btn.active');
        if (activeCalBtn) {
            const target = activeCalBtn.dataset.calTarget;
            document.querySelectorAll('#desktop-nav-calories .desktop-nav-item').forEach((btn) => {
                btn.classList.toggle('active', btn.dataset.desktopCalTarget === target);
            });
        }

        syncModeUI();
    };

    const refreshSidebarCategories = async () => {
        const listEl = document.getElementById('desktop-sidebar-categories');
        const quickCatSelect = document.getElementById('desktop-quick-cat');
        if (!listEl && !quickCatSelect) return;

        try {
            if (!DB.instance) await DB.init();
            const cats = await DB.categories('readonly', 'getAll');
            cats.sort((a, b) => (a.order || 0) - (b.order || 0));

            if (listEl) {
                const activeCatBtn = document.querySelector('#category-tabs .tab.active');
                const activeCatId = activeCatBtn ? activeCatBtn.dataset.cat : 'all';

                listEl.innerHTML = '';
                const allBtn = document.createElement('button');
                allBtn.className = `desktop-nav-item${activeCatId === 'all' ? ' active' : ''}`;
                allBtn.innerHTML = `<span class="desktop-cat-dot" style="background: var(--primary-color)"></span><span>Всі категорії</span>`;
                allBtn.addEventListener('click', () => selectCategory('all'));
                listEl.appendChild(allBtn);

                for (const c of cats) {
                    const btn = document.createElement('button');
                    btn.className = `desktop-nav-item${activeCatId === c.id ? ' active' : ''}`;
                    btn.innerHTML = `<span class="desktop-cat-dot" style="background: ${c.color || '#b388ff'}"></span><span>${c.emoji ? c.emoji + ' ' : ''}${c.name}</span>`;
                    btn.addEventListener('click', () => selectCategory(c.id));
                    listEl.appendChild(btn);
                }
            }

            if (quickCatSelect) {
                const prevVal = quickCatSelect.value;
                quickCatSelect.innerHTML = cats
                    .map((c) => `<option value="${c.id}">${c.emoji ? c.emoji + ' ' : ''}${c.name}</option>`)
                    .join('');
                if (prevVal && cats.some((c) => c.id === prevVal)) {
                    quickCatSelect.value = prevVal;
                }
            }
        } catch (err) {
            console.warn('[Desktop] Failed to load categories:', err);
        }
    };

    const selectCategory = (catId) => {
        // Ensure we are in Todo List view
        if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
            window.FinanceApp.close();
        }
        if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
            window.CaloriesApp.close();
        }
        syncModeUI();
        const listNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-list"]');
        if (listNav) listNav.click();

        const tabBtn = document.querySelector(`#category-tabs .tab[data-cat="${catId}"]`);
        if (tabBtn) tabBtn.click();
        setTimeout(refreshSidebarCategories, 40);
    };

    const refreshRightPanel = async () => {
        try {
            if (!DB.instance) await DB.init();
            const tasks = await DB.query('readonly', 'getAll');

            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

            let todayActive = 0;
            let overdueCount = 0;
            let completedToday = 0;
            const taskDaysSet = new Set();

            for (const t of tasks) {
                const dueStr = typeof t.dueDate === 'string' && t.dueDate.length >= 10 ? t.dueDate.slice(0, 10) : null;
                if (dueStr && !t.completed) {
                    taskDaysSet.add(dueStr);
                }
                if (t.completed) {
                    let cStr = null;
                    const compTs = t.completionDate || t.completedAt;
                    if (compTs) {
                        const cd = new Date(compTs);
                        cStr = `${cd.getFullYear()}-${String(cd.getMonth() + 1).padStart(2, '0')}-${String(cd.getDate()).padStart(2, '0')}`;
                    }
                    if (dueStr === todayStr || cStr === todayStr) completedToday++;
                } else {
                    if (dueStr === todayStr) todayActive++;
                    else if (dueStr && dueStr < todayStr) overdueCount++;
                }
            }

            const elToday = document.getElementById('desktop-stat-today');
            const elOverdue = document.getElementById('desktop-stat-overdue');
            const elDone = document.getElementById('desktop-stat-done');
            if (elToday) elToday.textContent = String(todayActive);
            if (elOverdue) elOverdue.textContent = String(overdueCount);
            if (elDone) elDone.textContent = String(completedToday);

            // Mirror streak badge
            const streakSrc = document.getElementById('streak-badge');
            const streakDst = document.getElementById('desktop-streak-badge');
            if (streakSrc && streakDst) {
                streakDst.textContent = streakSrc.textContent;
            }

            renderMiniCalendar(now, taskDaysSet);
        } catch (err) {
            console.warn('[Desktop] Right panel refresh failed:', err);
        }
    };

    const renderMiniCalendar = (now, taskDaysSet) => {
        const grid = document.getElementById('desktop-mini-cal');
        const label = document.getElementById('desktop-mini-cal-month');
        if (!grid) return;

        const year = now.getFullYear();
        const month = now.getMonth();
        const monthsUk = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];
        if (label) label.textContent = `${monthsUk[month]} ${year}`;

        const firstDay = new Date(year, month, 1);
        const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        let html = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд']
            .map((d) => `<div class="mini-cal-dow">${d}</div>`)
            .join('');

        for (let i = 0; i < startOffset; i++) {
            html += '<div></div>';
        }

        const todayDay = now.getDate();
        for (let d = 1; d <= daysInMonth; d++) {
            const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const classes = ['mini-cal-day'];
            if (d === todayDay) classes.push('today');
            if (taskDaysSet.has(key)) classes.push('has-tasks');
            html += `<div class="${classes.join(' ')}" data-date="${key}">${d}</div>`;
        }

        grid.innerHTML = html;
        grid.querySelectorAll('.mini-cal-day').forEach((cell) => {
            cell.addEventListener('click', () => {
                const calNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-calendar"]');
                if (calNav) calNav.click();
                syncNavHighlight();
            });
        });
    };

    /**
     * Launch Floating PC Mini-Widget (Document Picture-in-Picture API with popup fallback)
     */
    const openMiniWidget = async () => {
        // Focus existing PiP window if already open
        if (pipWindow && !pipWindow.closed) {
            pipWindow.focus();
            return;
        }

        if ('documentPictureInPicture' in window) {
            try {
                pipWindow = await window.documentPictureInPicture.requestWindow({
                    width: 360,
                    height: 520
                });
                pipWindow.document.title = 'To-Do Віджет';
                pipWindow.document.body.style.margin = '0';
                pipWindow.document.body.style.background = '#060608';
                pipWindow.document.body.style.overflow = 'hidden';

                const iframe = pipWindow.document.createElement('iframe');
                iframe.src = 'widget.html?pip=1';
                iframe.style.width = '100%';
                iframe.style.height = '100vh';
                iframe.style.border = 'none';
                iframe.style.display = 'block';
                pipWindow.document.body.appendChild(iframe);

                pipWindow.addEventListener('pagehide', () => {
                    pipWindow = null;
                });
                return;
            } catch (err) {
                console.warn('[Desktop] Document PiP unavailable, falling back to popup:', err);
            }
        }

        // Fallback: compact standalone popup window
        window.open(
            'widget.html',
            'todo_mini_widget',
            'width=370,height=540,menubar=no,toolbar=no,location=no,status=no'
        );
    };

    const bindEvents = () => {
        // Mode switcher
        const btnTodo = document.getElementById('desktop-mode-todo');
        const btnFin = document.getElementById('desktop-mode-finance');
        const btnCal = document.getElementById('desktop-mode-calories');
        if (btnTodo) {
            btnTodo.addEventListener('click', () => {
                if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
                    window.FinanceApp.close();
                }
                if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
                    window.CaloriesApp.close();
                }
                syncModeUI();
                syncNavHighlight();
            });
        }
        if (btnFin) {
            btnFin.addEventListener('click', () => {
                if (window.FinanceApp && !window.FinanceApp.isActive()) {
                    window.FinanceApp.open();
                }
                syncModeUI();
                syncNavHighlight();
            });
        }
        if (btnCal) {
            btnCal.addEventListener('click', () => {
                if (window.CaloriesApp && !window.CaloriesApp.isActive()) {
                    window.CaloriesApp.open();
                }
                syncModeUI();
                syncNavHighlight();
            });
        }

        // Mirror header finance & calories toggle clicks
        const headerFinBtn = document.getElementById('btn-finance-toggle');
        if (headerFinBtn) {
            headerFinBtn.addEventListener('click', () => setTimeout(() => {
                syncModeUI();
                syncNavHighlight();
            }, 30));
        }
        const headerCalBtn = document.getElementById('btn-calories-toggle');
        if (headerCalBtn) {
            headerCalBtn.addEventListener('click', () => setTimeout(() => {
                syncModeUI();
                syncNavHighlight();
            }, 30));
        }

        // Todo sidebar navigation
        document.querySelectorAll('#desktop-nav-todo .desktop-nav-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.desktopTarget;
                const mobileBtn = document.querySelector(`#todo-bottom-nav .nav-btn[data-target="${target}"]`);
                if (mobileBtn) mobileBtn.click();
                syncNavHighlight();
            });
        });

        // Finance sidebar navigation
        document.querySelectorAll('#desktop-nav-finance .desktop-nav-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.desktopFinTarget;
                const mobileBtn = document.querySelector(`#finance-bottom-nav .fin-nav-btn[data-fin-target="${target}"]`);
                if (mobileBtn) mobileBtn.click();
                syncNavHighlight();
            });
        });

        // Calories sidebar navigation
        document.querySelectorAll('#desktop-nav-calories .desktop-nav-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.desktopCalTarget;
                const mobileBtn = document.querySelector(`#calories-bottom-nav .cal-nav-btn[data-cal-target="${target}"]`);
                if (mobileBtn) mobileBtn.click();
                syncNavHighlight();
            });
        });

        // Primary CTA (+ Нове завдання / + Нова операція / + Додати їжу)
        const ctaBtn = document.getElementById('desktop-btn-add');
        if (ctaBtn) {
            ctaBtn.addEventListener('click', () => {
                const mode = getActiveMode();
                const fabId = mode === 'calories'
                    ? 'calories-fab-add'
                    : (mode === 'finance' ? 'finance-fab-add' : 'fab-add');
                const fab = document.getElementById(fabId);
                if (fab) fab.click();
            });
        }

        // Widget buttons (sidebar + settings)
        const btnSidebarWidget = document.getElementById('desktop-btn-open-widget');
        if (btnSidebarWidget) btnSidebarWidget.addEventListener('click', openMiniWidget);

        const btnSettingsPcWidget = document.getElementById('btn-open-pc-widget');
        if (btnSettingsPcWidget) btnSettingsPcWidget.addEventListener('click', openMiniWidget);

        // Account card in sidebar
        const accCard = document.getElementById('desktop-account-card');
        if (accCard) {
            accCard.addEventListener('click', () => {
                if (window.SyncApp && !window.SyncApp.isLoggedIn()) {
                    window.SyncApp.openAuthSheet('login');
                } else {
                    const settingsNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-settings"]');
                    if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
                        window.FinanceApp.close();
                    }
                    if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
                        window.CaloriesApp.close();
                    }
                    if (settingsNav) settingsNav.click();
                    syncModeUI();
                    syncNavHighlight();
                }
            });
        }

        // Right panel Quick-Add Task form
        const quickForm = document.getElementById('desktop-quick-add-form');
        if (quickForm) {
            quickForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const titleInput = document.getElementById('desktop-quick-title');
                const catSelect = document.getElementById('desktop-quick-cat');
                const title = titleInput?.value.trim() || '';
                if (!title) return;

                const now = new Date();
                const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

                const newTask = {
                    id: Date.now().toString(),
                    title,
                    description: '',
                    categoryId: catSelect?.value || '',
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
                titleInput.value = '';
                window.dispatchEvent(new CustomEvent('app:data-synced', { detail: { source: 'quick-add' } }));
                refreshRightPanel();
            });
        }

        // Keyboard shortcuts on desktop
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const overlay = document.getElementById('overlay');
                if (overlay && overlay.classList.contains('open')) {
                    overlay.click();
                }
                return;
            }

            if (isInputFocused() || e.ctrlKey || e.metaKey || e.altKey) return;

            const key = e.key.toLowerCase();
            const mode = getActiveMode();
            if (key === 'n') {
                e.preventDefault();
                const fabId = mode === 'calories'
                    ? 'calories-fab-add'
                    : (mode === 'finance' ? 'finance-fab-add' : 'fab-add');
                const fab = document.getElementById(fabId);
                if (fab) fab.click();
            } else if (key === '/') {
                e.preventDefault();
                if (mode === 'calories') {
                    const foodsView = document.getElementById('cal-view-foods');
                    if (foodsView && (foodsView.classList.contains('active') || foodsView.style.display !== 'none')) {
                        const calSearch = document.getElementById('cal-foods-search');
                        if (calSearch) calSearch.focus();
                    }
                } else if (mode === 'finance') {
                    const finSearch = document.getElementById('fin-search-input');
                    if (finSearch) finSearch.focus();
                } else {
                    const search = document.getElementById('search-input');
                    if (search) search.focus();
                }
            } else if (key === 'f') {
                e.preventDefault();
                if (window.FinanceApp) {
                    window.FinanceApp.toggle();
                    syncModeUI();
                    syncNavHighlight();
                }
            } else if (key === 'c') {
                e.preventDefault();
                if (window.CaloriesApp) {
                    window.CaloriesApp.toggle();
                    syncModeUI();
                    syncNavHighlight();
                }
            } else if (key === 'w') {
                e.preventDefault();
                openMiniWidget();
            } else if (['1', '2', '3', '4'].includes(key)) {
                e.preventDefault();
                const idx = Number(key) - 1;
                const btns = mode === 'calories'
                    ? document.querySelectorAll('#calories-bottom-nav .cal-nav-btn')
                    : (mode === 'finance'
                        ? document.querySelectorAll('#finance-bottom-nav .fin-nav-btn')
                        : document.querySelectorAll('#todo-bottom-nav .nav-btn'));
                if (btns[idx]) {
                    btns[idx].click();
                    syncNavHighlight();
                }
            }
        });

        // Refresh desktop panel when data changes
        window.addEventListener('app:data-synced', () => {
            refreshSidebarCategories();
            refreshRightPanel();
        });

        // Also refresh after any click inside the main content (task checkbox, etc.)
        document.addEventListener('click', () => {
            setTimeout(() => {
                syncNavHighlight();
                refreshRightPanel();
            }, 120);
        });
    };

    const init = () => {
        bindEvents();
        syncModeUI();
        syncNavHighlight();
        setTimeout(() => {
            refreshSidebarCategories();
            refreshRightPanel();
        }, 250);
    };

    return {
        init,
        openMiniWidget,
        refresh: () => {
            refreshSidebarCategories();
            refreshRightPanel();
            syncModeUI();
            syncNavHighlight();
        }
    };
})();

window.DesktopApp = DesktopApp;

document.addEventListener('DOMContentLoaded', () => {
    DesktopApp.init();
});
