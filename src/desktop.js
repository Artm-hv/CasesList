/**
 * ===================================================
 * DailyFlow — Desktop Shell & Shortcuts (desktop.js)
 * ===================================================
 * Manages the 2-column desktop navigation rail, workspace switching,
 * inline quick-add, collapsible day context drawer, keyboard shortcuts
 * modal, and Document Picture-in-Picture mini-widget launcher.
 */

const DesktopApp = (() => {
    let pipWindow = null;
    let clickSyncTimer = null;
    const PANEL_STORAGE_KEY = 'desktop_panel_open';
    const DEFAULT_WORKSPACE_KEY = 'default_workspace';
    const MOBILE_SWITCHER_VIEWS = new Set([
        'view-list',
        'view-settings',
        'fin-view-overview',
        'fin-view-settings',
        'cal-view-diary',
        'cal-view-profile'
    ]);

    const getDefaultWorkspace = () => {
        const val = localStorage.getItem(DEFAULT_WORKSPACE_KEY);
        return ['todo', 'finance', 'calories'].includes(val) ? val : 'todo';
    };

    const syncDefaultWorkspaceUI = () => {
        const current = getDefaultWorkspace();
        document.querySelectorAll('[data-default-workspace-opt]').forEach((btn) => {
            const opt = btn.getAttribute('data-default-workspace-opt');
            const active = opt === current;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-checked', active ? 'true' : 'false');
        });
    };

    const setDefaultWorkspace = (mode) => {
        const valid = ['todo', 'finance', 'calories'].includes(mode) ? mode : 'todo';
        localStorage.setItem(DEFAULT_WORKSPACE_KEY, valid);
        syncDefaultWorkspaceUI();
        if (window.SyncApp && typeof window.SyncApp.schedulePush === 'function') {
            window.SyncApp.schedulePush(800);
        }
    };

    const getActiveViewId = (mode) => {
        if (mode === 'finance') {
            const activeFinBtn = document.querySelector('#finance-bottom-nav .fin-nav-btn.active');
            return activeFinBtn?.dataset.finTarget
                || document.querySelector('.finance-tab-view.active')?.id
                || 'fin-view-overview';
        }
        if (mode === 'calories') {
            const activeCalBtn = document.querySelector('#calories-bottom-nav .cal-nav-btn.active');
            return activeCalBtn?.dataset.calTarget
                || document.querySelector('.calories-tab-view.active')?.id
                || 'cal-view-diary';
        }
        const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
        return activeTodoBtn?.dataset.target
            || document.querySelector('.tab-view.active:not(.finance-tab-view):not(.calories-tab-view)')?.id
            || 'view-list';
    };

    const syncMobileSwitcherVisibility = () => {
        const switcher = document.getElementById('mobile-mode-switch');
        if (!switcher) return;
        const activeViewId = getActiveViewId(getActiveMode());
        switcher.classList.toggle('is-hidden', !MOBILE_SWITCHER_VIEWS.has(activeViewId));
    };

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

    const applyPanelState = (isOpen) => {
        const shell = document.getElementById('desktop-shell');
        const toggleBtn = document.getElementById('desktop-btn-toggle-panel');
        if (shell) shell.classList.toggle('panel-open', Boolean(isOpen));
        if (toggleBtn) {
            toggleBtn.classList.toggle('active', Boolean(isOpen));
            toggleBtn.setAttribute('aria-pressed', isOpen ? 'true' : 'false');
        }
    };

    const toggleRightPanel = (forceState) => {
        const shell = document.getElementById('desktop-shell');
        if (!shell) return;
        const next = typeof forceState === 'boolean' ? forceState : !shell.classList.contains('panel-open');
        localStorage.setItem(PANEL_STORAGE_KEY, next ? '1' : '0');
        applyPanelState(next);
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

        document.body.classList.toggle('mode-todo', isTodo);
        document.body.classList.toggle('mode-finance', isFinance);
        document.body.classList.toggle('mode-calories', isCalories);

        const btnModeTodo = document.getElementById('desktop-mode-todo');
        const btnModeFin = document.getElementById('desktop-mode-finance');
        const btnModeCal = document.getElementById('desktop-mode-calories');
        if (btnModeTodo) btnModeTodo.classList.toggle('active', isTodo);
        if (btnModeFin) btnModeFin.classList.toggle('active', isFinance);
        if (btnModeCal) btnModeCal.classList.toggle('active', isCalories);

        const mTodo = document.getElementById('mobile-mode-todo');
        const mFin = document.getElementById('mobile-mode-finance');
        const mCal = document.getElementById('mobile-mode-calories');
        if (mTodo) {
            mTodo.classList.toggle('active', isTodo);
            mTodo.setAttribute('aria-selected', isTodo ? 'true' : 'false');
        }
        if (mFin) {
            mFin.classList.toggle('active', isFinance);
            mFin.setAttribute('aria-selected', isFinance ? 'true' : 'false');
        }
        if (mCal) {
            mCal.classList.toggle('active', isCalories);
            mCal.setAttribute('aria-selected', isCalories ? 'true' : 'false');
        }

        syncMobileSwitcherVisibility();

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
            let text = '+ Нове завдання';
            if (isCalories) {
                text = '+ Додати їжу';
            } else if (isFinance) {
                text = '+ Нова операція';
            } else {
                const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
                const isHabits = activeTodoBtn && activeTodoBtn.dataset.target === 'view-habits';
                text = isHabits ? '+ Нова звичка' : '+ Нове завдання';
            }
            const labelEl = ctaBtn.querySelector('.desktop-cta-label');
            if (labelEl) {
                const [plus, ...rest] = text.split(' ');
                labelEl.innerHTML = `<span>${plus}</span> ${rest.join(' ')}`;
            } else {
                ctaBtn.innerHTML = text;
            }
        }
    };

    const syncNavHighlight = () => {
        const mode = getActiveMode();

        const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
        const todoTarget = activeTodoBtn ? activeTodoBtn.dataset.target : 'view-list';
        document.querySelectorAll('#desktop-nav-todo .desktop-nav-item').forEach((btn) => {
            btn.classList.toggle('active', mode === 'todo' && btn.dataset.desktopTarget === todoTarget);
        });

        const isTodoListActive = mode === 'todo' && todoTarget === 'view-list';
        const activeCatBtn = document.querySelector('#category-tabs .tab.active');
        const activeCatId = activeCatBtn ? activeCatBtn.dataset.cat : 'all';
        document.querySelectorAll('#desktop-sidebar-categories .desktop-cat-item').forEach((btn) => {
            const catId = btn.dataset.catId;
            btn.classList.toggle('active', isTodoListActive && catId === activeCatId);
        });

        const globalSettingsBtn = document.getElementById('desktop-nav-settings');
        if (globalSettingsBtn) {
            globalSettingsBtn.classList.toggle('active', mode === 'todo' && todoTarget === 'view-settings');
        }

        const activeFinBtn = document.querySelector('#finance-bottom-nav .fin-nav-btn.active');
        if (activeFinBtn) {
            const target = activeFinBtn.dataset.finTarget;
            document.querySelectorAll('#desktop-nav-finance .desktop-nav-item').forEach((btn) => {
                btn.classList.toggle('active', mode === 'finance' && btn.dataset.desktopFinTarget === target);
            });
        }

        const activeCalBtn = document.querySelector('#calories-bottom-nav .cal-nav-btn.active');
        if (activeCalBtn) {
            const target = activeCalBtn.dataset.calTarget;
            document.querySelectorAll('#desktop-nav-calories .desktop-nav-item').forEach((btn) => {
                btn.classList.toggle('active', mode === 'calories' && btn.dataset.desktopCalTarget === target);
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
            const [cats, tasks] = await Promise.all([
                DB.categories('readonly', 'getAll'),
                DB.query('readonly', 'getAll')
            ]);
            cats.sort((a, b) => (a.order || 0) - (b.order || 0));

            const now = new Date();
            const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
            const catCounts = new Map();
            let totalVisibleActive = 0;

            for (const t of tasks) {
                if (t.completed) continue;
                if (t.dueDate) {
                    const dStr = t.dueDate.split('T')[0];
                    if (dStr > todayStr) continue;
                }
                totalVisibleActive++;
                if (t.categoryId) {
                    catCounts.set(t.categoryId, (catCounts.get(t.categoryId) || 0) + 1);
                }
            }

            const activeTodoBtn = document.querySelector('#todo-bottom-nav .nav-btn.active');
            const isTodoListActive = getActiveMode() === 'todo' && (!activeTodoBtn || activeTodoBtn.dataset.target === 'view-list');
            const activeCatBtn = document.querySelector('#category-tabs .tab.active');
            const activeCatId = activeCatBtn ? activeCatBtn.dataset.cat : 'all';

            if (listEl) {
                listEl.innerHTML = '';

                const allBtn = document.createElement('button');
                allBtn.type = 'button';
                allBtn.dataset.catId = 'all';
                allBtn.className = `desktop-nav-item desktop-cat-item${isTodoListActive && activeCatId === 'all' ? ' active' : ''}`;
                allBtn.innerHTML = `
                    <span class="desktop-cat-left">
                        <span class="desktop-cat-dot" style="background: var(--primary-color)"></span>
                        <span class="desktop-cat-name">Всі категорії</span>
                    </span>
                    <span class="desktop-cat-count">${totalVisibleActive}</span>
                `;
                allBtn.addEventListener('click', () => selectCategory('all'));
                listEl.appendChild(allBtn);

                for (const c of cats) {
                    const count = catCounts.get(c.id) || 0;
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.dataset.catId = c.id;
                    btn.className = `desktop-nav-item desktop-cat-item${isTodoListActive && activeCatId === c.id ? ' active' : ''}`;
                    btn.innerHTML = `
                        <span class="desktop-cat-left">
                            <span class="desktop-cat-dot" style="background: ${c.color || '#b388ff'}"></span>
                            <span class="desktop-cat-name">${Utils.escapeHTML(c.name)}</span>
                        </span>
                        <span class="desktop-cat-count">${count}</span>
                    `;
                    btn.addEventListener('click', () => selectCategory(c.id));
                    listEl.appendChild(btn);
                }
            }

            if (quickCatSelect) {
                const prevVal = quickCatSelect.value;
                quickCatSelect.innerHTML = `<option value="">Без категорії</option>` + cats
                    .map((c) => `<option value="${c.id}">${Utils.escapeHTML(c.name)}</option>`)
                    .join('');
                if (activeCatId && activeCatId !== 'all' && cats.some((c) => c.id === activeCatId)) {
                    quickCatSelect.value = activeCatId;
                } else if (prevVal && cats.some((c) => c.id === prevVal)) {
                    quickCatSelect.value = prevVal;
                }
            }
        } catch (err) {
            console.warn('[Desktop] Failed to load categories:', err);
        }
    };

    const selectCategory = (catId) => {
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

        const quickCatSelect = document.getElementById('desktop-quick-cat');
        if (quickCatSelect) {
            quickCatSelect.value = catId === 'all' ? '' : catId;
        }
        setTimeout(() => {
            refreshSidebarCategories();
            syncNavHighlight();
        }, 40);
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
            let completedTotal = 0;
            const taskDaysSet = new Set();
            const upcoming = [];

            for (const t of tasks) {
                const dueStr = typeof t.dueDate === 'string' && t.dueDate.length >= 10 ? t.dueDate.slice(0, 10) : null;
                if (dueStr && !t.completed) {
                    taskDaysSet.add(dueStr);
                }
                if (t.completed) {
                    completedTotal++;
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

                    if (dueStr) {
                        upcoming.push({ ...t, dueStr, isOverdue: dueStr < todayStr });
                    }
                }
            }

            const elToday = document.getElementById('desktop-stat-today');
            const elOverdue = document.getElementById('desktop-stat-overdue');
            const elDone = document.getElementById('desktop-stat-done');
            const elArchiveCount = document.getElementById('desktop-completed-count');
            if (elToday) elToday.textContent = String(todayActive);
            if (elOverdue) elOverdue.textContent = String(overdueCount);
            if (elDone) elDone.textContent = String(completedToday);
            if (elArchiveCount) elArchiveCount.textContent = String(completedTotal);

            renderMiniCalendar(now, taskDaysSet);
            renderUpcomingList(upcoming, todayStr);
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
        const startOffset = (firstDay.getDay() + 6) % 7;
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
            html += `<div class="${classes.join(' ')}" data-date="${key}" title="Відкрити ${key} у календарі">${d}</div>`;
        }

        grid.innerHTML = html;
        grid.querySelectorAll('.mini-cal-day').forEach((cell) => {
            cell.addEventListener('click', () => {
                const dateStr = cell.getAttribute('data-date');
                if (window.TodoApp && typeof window.TodoApp.openCalendarDate === 'function') {
                    window.TodoApp.openCalendarDate(dateStr);
                } else {
                    const calNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-calendar"]');
                    if (calNav) calNav.click();
                }
                syncNavHighlight();
            });
        });
    };

    const renderUpcomingList = (upcoming, todayStr) => {
        const listEl = document.getElementById('desktop-upcoming-list');
        if (!listEl) return;

        upcoming.sort((a, b) => a.dueStr.localeCompare(b.dueStr));
        const items = upcoming.slice(0, 5);

        if (items.length === 0) {
            listEl.innerHTML = '<div class="desktop-upcoming-empty">Немає запланованих дедлайнів</div>';
            return;
        }

        listEl.innerHTML = items.map((t) => {
            const dateLabel = t.dueStr === todayStr ? 'Сьогодні' : Utils.formatDateTime(t.dueStr);
            return `
                <button type="button" class="desktop-upcoming-item" data-upcoming-date="${t.dueStr}" title="${Utils.escapeHTML(t.title)}">
                    <span class="desktop-upcoming-title">${Utils.escapeHTML(t.title)}</span>
                    <span class="desktop-upcoming-date${t.isOverdue ? ' overdue' : ''}">${Utils.escapeHTML(dateLabel)}</span>
                </button>
            `;
        }).join('');

        listEl.querySelectorAll('.desktop-upcoming-item').forEach((btn) => {
            btn.addEventListener('click', () => {
                const dateStr = btn.getAttribute('data-upcoming-date');
                if (window.TodoApp && typeof window.TodoApp.openCalendarDate === 'function') {
                    window.TodoApp.openCalendarDate(dateStr);
                    syncNavHighlight();
                }
            });
        });
    };

    const openShortcutsModal = () => {
        const modal = document.getElementById('shortcuts-modal');
        const overlay = document.getElementById('overlay');
        if (!modal) return;
        const isOpen = modal.classList.contains('open');
        if (isOpen) {
            closeShortcutsModal();
        } else {
            modal.classList.add('open');
            if (overlay) overlay.classList.add('open');
        }
    };

    const closeShortcutsModal = () => {
        const modal = document.getElementById('shortcuts-modal');
        const overlay = document.getElementById('overlay');
        if (modal) modal.classList.remove('open');
        if (overlay && !document.querySelector('.bottom-sheet.open, .custom-confirm.open')) {
            overlay.classList.remove('open');
        }
    };

    const openGlobalSettings = () => {
        if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
            window.FinanceApp.close();
        }
        if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
            window.CaloriesApp.close();
        }
        const settingsNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-settings"]');
        if (settingsNav) settingsNav.click();
        syncModeUI();
        syncNavHighlight();
    };

    /**
     * Launch Floating PC Mini-Widget (Document Picture-in-Picture API with popup fallback)
     */
    const openMiniWidget = async () => {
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
                pipWindow.document.title = 'DailyFlow Віджет';
                pipWindow.document.body.style.margin = '0';
                pipWindow.document.body.style.background = document.body.classList.contains('light-theme') ? '#f5f5f8' : '#08080e';
                pipWindow.document.body.style.overflow = 'hidden';

                const iframe = pipWindow.document.createElement('iframe');
                iframe.src = 'widget.html?pip=1&v=3';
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

        window.open(
            'widget.html?v=3',
            'todo_mini_widget',
            'width=370,height=540,menubar=no,toolbar=no,location=no,status=no'
        );
    };

    const ensureModalCloseButtonTitles = () => {
        document.querySelectorAll('.sheet-header .icon-btn').forEach((btn) => {
            if (!btn.getAttribute('title')) btn.setAttribute('title', 'Закрити (Esc)');
            if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', 'Закрити');
        });
    };

    const switchMode = (targetMode) => {
        if (targetMode === 'todo') {
            const finActive = window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive();
            const calActive = window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive();
            if (finActive) {
                window.FinanceApp.close({ targetTodoTab: 'view-list' });
            } else if (calActive) {
                window.CaloriesApp.close({ targetTodoTab: 'view-list' });
            } else if (window.TodoApp && typeof window.TodoApp.switchTab === 'function') {
                window.TodoApp.switchTab('view-list');
            } else {
                const listBtn = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-list"]');
                if (listBtn) listBtn.click();
            }
        } else if (targetMode === 'finance') {
            if (window.FinanceApp) {
                if (window.FinanceApp.isActive()) {
                    window.FinanceApp.switchTab('fin-view-overview');
                } else {
                    window.FinanceApp.open({ initialTab: 'fin-view-overview' });
                }
            }
        } else if (targetMode === 'calories') {
            if (window.CaloriesApp) {
                if (window.CaloriesApp.isActive()) {
                    window.CaloriesApp.switchTab('cal-view-diary');
                } else {
                    window.CaloriesApp.open({ initialTab: 'cal-view-diary' });
                }
            }
        }
        syncModeUI();
        syncNavHighlight();
    };

    const bindEvents = () => {
        // Mode switcher (Desktop sidebar + Mobile header)
        const modeBindings = [
            ['desktop-mode-todo', 'todo'],
            ['desktop-mode-finance', 'finance'],
            ['desktop-mode-calories', 'calories'],
            ['mobile-mode-todo', 'todo'],
            ['mobile-mode-finance', 'finance'],
            ['mobile-mode-calories', 'calories']
        ];
        modeBindings.forEach(([id, mode]) => {
            const el = document.getElementById(id);
            if (el) {
                el.addEventListener('click', () => switchMode(mode));
            }
        });

        // Default startup workspace picker (synced across all 3 settings views)
        document.querySelectorAll('[data-default-workspace-opt]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const mode = btn.getAttribute('data-default-workspace-opt');
                setDefaultWorkspace(mode);
                if (typeof Utils !== 'undefined' && typeof Utils.vibrate === 'function') {
                    Utils.vibrate(15);
                }
            });
        });

        // Make entire "Темна тема" settings row clickable in all 3 workspaces
        ['theme-toggle', 'fin-theme-toggle', 'cal-theme-toggle'].forEach((id) => {
            const checkbox = document.getElementById(id);
            const row = checkbox?.closest('.settings-item');
            if (!checkbox || !row) return;
            row.classList.add('is-clickable-row');
            row.addEventListener('click', (e) => {
                if (e.target.closest('label.switch') || e.target === checkbox) return;
                checkbox.checked = !checkbox.checked;
                checkbox.dispatchEvent(new Event('change', { bubbles: true }));
            });
        });

        // Mirror header finance & calories toggle clicks (mobile path)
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

        // Global Settings utility in sidebar footer
        const globalSettingsBtn = document.getElementById('desktop-nav-settings');
        if (globalSettingsBtn) {
            globalSettingsBtn.addEventListener('click', openGlobalSettings);
        }

        // Manage Categories shortcut in sidebar
        const btnCatManage = document.getElementById('desktop-btn-cat-manage');
        if (btnCatManage) {
            btnCatManage.addEventListener('click', () => {
                if (window.TodoApp && typeof window.TodoApp.openCategories === 'function') {
                    window.TodoApp.openCategories();
                }
            });
        }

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

        // Archive button in Todo summary strip
        const btnArchive = document.getElementById('desktop-btn-open-history');
        if (btnArchive) {
            btnArchive.addEventListener('click', () => {
                if (window.TodoApp && typeof window.TodoApp.openHistory === 'function') {
                    window.TodoApp.openHistory();
                }
            });
        }

        // Collapsible right panel toggles & calendar link
        const btnTogglePanel = document.getElementById('desktop-btn-toggle-panel');
        const btnClosePanel = document.getElementById('desktop-btn-close-panel');
        const btnOpenCal = document.getElementById('desktop-btn-open-calendar');
        if (btnTogglePanel) btnTogglePanel.addEventListener('click', () => toggleRightPanel());
        if (btnClosePanel) btnClosePanel.addEventListener('click', () => toggleRightPanel(false));
        if (btnOpenCal) {
            btnOpenCal.addEventListener('click', () => {
                const calNav = document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-calendar"]');
                if (calNav) calNav.click();
                syncNavHighlight();
            });
        }

        // Shortcuts modal triggers
        const btnHeaderShortcuts = document.getElementById('desktop-btn-header-shortcuts');
        const btnCloseShortcuts = document.getElementById('close-shortcuts-modal');
        if (btnHeaderShortcuts) btnHeaderShortcuts.addEventListener('click', openShortcutsModal);
        if (btnCloseShortcuts) btnCloseShortcuts.addEventListener('click', closeShortcutsModal);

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
                    openGlobalSettings();
                }
            });
        }

        // Inline Quick-Add Task form
        const quickForm = document.getElementById('desktop-quick-add-form');
        if (quickForm) {
            quickForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const titleInput = document.getElementById('desktop-quick-title');
                const catSelect = document.getElementById('desktop-quick-cat');
                const title = titleInput?.value.trim() || '';
                if (!title) {
                    if (titleInput) titleInput.focus();
                    return;
                }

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
                if (window.TodoApp && typeof window.TodoApp.refreshList === 'function') {
                    await window.TodoApp.refreshList();
                } else {
                    window.dispatchEvent(new CustomEvent('app:data-synced', { detail: { source: 'quick-add' } }));
                }
                refreshRightPanel();
                refreshSidebarCategories();
            });
        }

        // Quick-add "Детальніше" button opens full task modal pre-filled
        const quickExpandBtn = document.getElementById('desktop-quick-expand');
        if (quickExpandBtn) {
            quickExpandBtn.addEventListener('click', () => {
                const titleInput = document.getElementById('desktop-quick-title');
                const catSelect = document.getElementById('desktop-quick-cat');
                const draftTitle = titleInput?.value.trim() || '';
                const draftCat = catSelect?.value ?? '';
                if (titleInput) titleInput.value = '';
                if (window.TodoApp && typeof window.TodoApp.openNewTask === 'function') {
                    window.TodoApp.openNewTask({ title: draftTitle, categoryId: draftCat });
                } else {
                    const fab = document.getElementById('fab-add');
                    if (fab) fab.click();
                }
            });
        }

        // Keyboard shortcuts on desktop
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const confirmModal = document.getElementById('custom-confirm');
                if (confirmModal && confirmModal.classList.contains('open')) {
                    e.preventDefault();
                    document.getElementById('confirm-no')?.click();
                    return;
                }

                if (isInputFocused()) {
                    document.activeElement.blur();
                    if (!document.querySelector('.bottom-sheet.open, .shortcuts-modal.open, .modal-overlay.open')) {
                        return;
                    }
                }

                if (document.getElementById('fin-cat-picker-sheet')?.classList.contains('open')) {
                    document.getElementById('fin-close-cat-picker')?.click();
                    return;
                }
                if (
                    document.getElementById('fin-tx-sheet')?.classList.contains('open') &&
                    document.getElementById('fin-archive-sheet')?.classList.contains('open')
                ) {
                    document.getElementById('fin-close-tx-sheet')?.click();
                    return;
                }
                if (document.getElementById('fin-category-form-sheet')?.classList.contains('open')) {
                    document.getElementById('fin-close-category-form-sheet')?.click();
                    return;
                }
                if (document.getElementById('category-form-sheet')?.classList.contains('open')) {
                    document.getElementById('close-category-form-sheet')?.click();
                    return;
                }
                if (document.getElementById('cal-food-detail-sheet')?.classList.contains('open')) {
                    document.getElementById('cal-close-food-detail-sheet')?.click();
                    return;
                }

                closeShortcutsModal();
                const overlay = document.getElementById('overlay');
                if (overlay && overlay.classList.contains('open')) {
                    overlay.click();
                }
                return;
            }

            if (isInputFocused() || e.ctrlKey || e.metaKey || e.altKey) return;

            const anyModalOpen = Boolean(document.querySelector('.bottom-sheet.open, .custom-confirm.open, .modal-overlay.open'));
            const shortcutsOpen = Boolean(document.getElementById('shortcuts-modal')?.classList.contains('open'));

            if (e.key === '?') {
                if (anyModalOpen) return;
                e.preventDefault();
                openShortcutsModal();
                return;
            }

            const key = e.key.toLowerCase();
            const mode = getActiveMode();

            if (key === '/') {
                if (document.getElementById('fin-archive-sheet')?.classList.contains('open')) {
                    e.preventDefault();
                    document.getElementById('fin-archive-search')?.focus();
                    return;
                }
                if (anyModalOpen || shortcutsOpen) return;
                e.preventDefault();
                if (mode === 'calories') {
                    if (getActiveViewId('calories') !== 'cal-view-foods') {
                        document.querySelector('#calories-bottom-nav .cal-nav-btn[data-cal-target="cal-view-foods"]')?.click();
                        syncNavHighlight();
                    }
                    setTimeout(() => document.getElementById('cal-foods-search')?.focus(), 40);
                } else if (mode === 'finance') {
                    if (getActiveViewId('finance') !== 'fin-view-transactions') {
                        document.querySelector('#finance-bottom-nav .fin-nav-btn[data-fin-target="fin-view-transactions"]')?.click();
                        syncNavHighlight();
                    }
                    setTimeout(() => document.getElementById('fin-search-input')?.focus(), 40);
                } else {
                    if (getActiveViewId('todo') !== 'view-list') {
                        document.querySelector('#todo-bottom-nav .nav-btn[data-target="view-list"]')?.click();
                        syncNavHighlight();
                    }
                    setTimeout(() => document.getElementById('search-input')?.focus(), 40);
                }
                return;
            }

            if (anyModalOpen || shortcutsOpen) return;

            if (key === 'n') {
                e.preventDefault();
                const fabId = mode === 'calories'
                    ? 'calories-fab-add'
                    : (mode === 'finance' ? 'finance-fab-add' : 'fab-add');
                const fab = document.getElementById(fabId);
                if (fab) fab.click();
            } else if (key === 'f') {
                e.preventDefault();
                switchMode(mode === 'finance' ? 'todo' : 'finance');
            } else if (key === 'c') {
                e.preventDefault();
                switchMode(mode === 'calories' ? 'todo' : 'calories');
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
            syncDefaultWorkspaceUI();
            refreshSidebarCategories();
            refreshRightPanel();
        });

        // Debounced nav/metrics sync on interaction
        document.addEventListener('click', () => {
            clearTimeout(clickSyncTimer);
            clickSyncTimer = setTimeout(() => {
                syncNavHighlight();
            }, 90);
        });
    };

    const init = () => {
        ensureModalCloseButtonTitles();
        applyPanelState(localStorage.getItem(PANEL_STORAGE_KEY) === '1');
        bindEvents();
        syncDefaultWorkspaceUI();

        const pinned = getDefaultWorkspace();
        if (pinned === 'finance' && window.FinanceApp && typeof window.FinanceApp.open === 'function') {
            window.FinanceApp.open({ initialTab: 'fin-view-overview', silent: true });
        } else if (pinned === 'calories' && window.CaloriesApp && typeof window.CaloriesApp.open === 'function') {
            window.CaloriesApp.open({ initialTab: 'cal-view-diary', silent: true });
        }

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
        openShortcutsModal,
        toggleRightPanel,
        syncNav: () => {
            syncModeUI();
            syncNavHighlight();
        },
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
