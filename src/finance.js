/**
 * ===================================================
 * DailyFlow — Finance Tracker Module (finance.js)
 * ===================================================
 */

const FinanceApp = (() => {
    // Finance State
    const state = {
        initialized: false,
        active: false,
        activeTab: 'fin-view-overview',
        period: 'month',           // 'month' | 'week' | 'all'
        txTypeFilter: 'all',       // 'all' | 'expense' | 'income'
        txDateFilter: 'month',     // 'today' | 'week' | 'month' | 'all'
        txCatFilter: 'all',        // category id or 'all'
        txSearch: '',
        previousTodoTab: 'view-list',
        previousTodoTitle: 'Завдання',
        categories: [],
        transactions: [],
        budgets: [],
        goals: [],
        donutChart: null,
        trendChart: null,
        openSwipedItem: null,
        archiveOpen: false,
        archiveMonth: 'all',
        archiveType: 'all',
        archiveCat: 'all',
        archiveSearch: ''
    };

    // UI Cache
    const UI = {
        btnToggle: null,
        iconPie: null,
        iconBack: null,
        bottomNav: null,
        fabAdd: null,
        views: {},
        todoBottomNav: null,
        todoFab: null,
        mainTitle: null,
        dateDisplay: null,
        streakBadge: null,
        overlay: null,

        // Overview
        netBalance: null,
        totalIncome: null,
        totalExpense: null,
        chartTotal: null,
        topCategoriesList: null,
        insightsList: null,
        donutCanvas: null,
        trendCanvas: null,
        donutEmpty: null,
        trendEmpty: null,
        periodPills: [],

        // Transactions
        typeTabs: [],
        datePills: [],
        btnDateFilter: null,
        filterBadge: null,
        dateFilterSheet: null,
        closeDateFilterSheet: null,
        dateOptBtns: [],
        catFilterScroll: null,
        txSummary: null,
        txList: null,
        searchInput: null,

        // Budgets & Goals
        budgetOverall: null,
        budgetsList: null,
        goalsList: null,
        btnAddBudget: null,
        btnAddGoal: null,

        // Sheets & Forms
        txSheet: null,
        txForm: null,
        txId: null,
        txTypeToggleExp: null,
        txTypeToggleInc: null,
        txAmount: null,
        catSelectBtn: null,
        catSelectedEmoji: null,
        catSelectedName: null,
        catVal: null,
        catPickerSheet: null,
        closeCatPicker: null,
        catPickerList: null,
        catPickerTitle: null,
        txDesc: null,
        txDate: null,
        txBtnDelete: null,
        txCloseSheet: null,
        txCurrentType: 'expense',
        txSelectedCatId: 'food',

        budgetSheet: null,
        budgetForm: null,
        budgetId: null,
        budgetCatSelect: null,
        budgetLimit: null,
        budgetBtnDelete: null,
        budgetCloseSheet: null,

        goalSheet: null,
        goalForm: null,
        goalId: null,
        goalTitle: null,
        goalTarget: null,
        goalCurrent: null,
        goalDeadline: null,
        goalBtnDelete: null,
        goalCloseSheet: null,

        depositSheet: null,
        depositForm: null,
        depositGoalId: null,
        depositGoalName: null,
        depositAmount: null,
        depositCloseSheet: null,

        // Settings & Categories Manager
        btnOpenCategories: null,
        categoriesSheet: null,
        closeCategoriesSheet: null,
        categoriesList: null,
        tabMgrExpense: null,
        tabMgrIncome: null,
        btnAddCategory: null,
        categoryFormSheet: null,
        closeCategoryFormSheet: null,
        categoryForm: null,
        categoryId: null,
        categoryName: null,
        categoryEmoji: null,
        categoryTypeVal: null,
        categoryFormTypeExp: null,
        categoryFormTypeInc: null,
        categoryColorVal: null,
        categoryColorPicker: null,
        finThemeToggle: null,
        btnResetData: null,

        // Finance Archive
        btnOpenArchive: null,
        settingsArchiveDesc: null,
        archiveSheet: null,
        closeArchiveSheet: null,
        archivePeriodBadge: null,
        archivePeriods: null,
        archiveIncome: null,
        archiveExpense: null,
        archiveBalance: null,
        archiveMeta: null,
        archiveTopSection: null,
        archiveTopLabel: null,
        archiveTopCats: null,
        archiveTypeTabs: [],
        archiveSearch: null,
        archiveSearchClear: null,
        archiveCatChip: null,
        archiveCatChipLabel: null,
        archiveCatChipClear: null,
        archiveList: null
    };

    // Helpers
    const formatCurrency = (val) => {
        const num = Number(val) || 0;
        return new Intl.NumberFormat('uk-UA', {
            minimumFractionDigits: (num % 1 !== 0) ? 2 : 0,
            maximumFractionDigits: 2
        }).format(num) + ' ₴';
    };

    const parseDateParts = (dateStr) => {
        if (!dateStr || typeof dateStr !== 'string') return null;
        const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (!match) return null;
        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);
        if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
        return { year, month, day };
    };

    const getLocalDateISO = (d = new Date()) => {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };

    const getMonthKey = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return 'unknown';
        return `${p.year}-${String(p.month).padStart(2, '0')}`;
    };

    const formatMonthLabel = (monthKey) => {
        if (!monthKey || monthKey === 'unknown') return 'Без дати';
        const parts = monthKey.split('-').map(Number);
        if (parts.length < 2 || !parts[0] || !parts[1]) return monthKey;
        const d = new Date(parts[0], parts[1] - 1, 1);
        const raw = d.toLocaleDateString('uk-UA', { month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    const formatShortDate = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return dateStr || 'Без дати';
        const d = new Date(p.year, p.month - 1, p.day);
        return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' }).replace(/\.$/, '');
    };

    const formatFullDate = (dateStr) => {
        if (isToday(dateStr)) return 'Сьогодні';
        const yest = new Date();
        yest.setDate(yest.getDate() - 1);
        if (dateStr === getLocalDateISO(yest)) return 'Вчора';
        const p = parseDateParts(dateStr);
        if (!p) return dateStr || 'Без дати';
        const d = new Date(p.year, p.month - 1, p.day);
        return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
    };

    const isCurrentMonth = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return false;
        const now = new Date();
        return p.year === now.getFullYear() && p.month === (now.getMonth() + 1);
    };

    const isCurrentWeek = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return false;
        const d = new Date(p.year, p.month - 1, p.day, 12, 0, 0);
        const now = new Date();
        const startOfWeek = new Date(now);
        const day = now.getDay() || 7;
        startOfWeek.setDate(now.getDate() - day + 1);
        startOfWeek.setHours(0, 0, 0, 0);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        endOfWeek.setHours(23, 59, 59, 999);
        return d >= startOfWeek && d <= endOfWeek;
    };

    const isToday = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return false;
        const now = new Date();
        return p.year === now.getFullYear() &&
               p.month === (now.getMonth() + 1) &&
               p.day === now.getDate();
    };

    const isLastMonth = (dateStr) => {
        const p = parseDateParts(dateStr);
        if (!p) return false;
        const now = new Date();
        const lastM = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        return p.year === lastM.getFullYear() && p.month === (lastM.getMonth() + 1);
    };

    // ================= INITIALIZATION =================
    const ensureInitialized = () => {
        if (state.initialized) return;
        cacheDOMElements();
        setupEventListeners();
        state.initialized = true;
    };

    const init = async () => {
        ensureInitialized();
        await loadData();
        if (state.active) {
            renderActiveFinTab();
        }
    };

    const cacheDOMElements = () => {
        UI.btnToggle = document.getElementById('btn-finance-toggle');
        UI.iconPie = document.getElementById('icon-pie-chart');
        UI.iconBack = document.getElementById('icon-back-todo');
        UI.bottomNav = document.getElementById('finance-bottom-nav');
        UI.fabAdd = document.getElementById('finance-fab-add');
        UI.todoBottomNav = document.getElementById('todo-bottom-nav') || document.querySelector('.bottom-nav:not(.finance-bottom-nav):not(.calories-bottom-nav)');
        UI.todoFab = document.getElementById('fab-add');
        UI.mainTitle = document.getElementById('main-title');
        UI.dateDisplay = document.getElementById('date-display');
        UI.streakBadge = document.getElementById('streak-badge');
        UI.overlay = document.getElementById('overlay');

        UI.views = {
            'fin-view-overview': document.getElementById('fin-view-overview'),
            'fin-view-transactions': document.getElementById('fin-view-transactions'),
            'fin-view-budgets': document.getElementById('fin-view-budgets'),
            'fin-view-settings': document.getElementById('fin-view-settings')
        };

        // Overview
        UI.netBalance = document.getElementById('fin-net-balance');
        UI.totalIncome = document.getElementById('fin-total-income');
        UI.totalExpense = document.getElementById('fin-total-expense');
        UI.chartTotal = document.getElementById('fin-chart-total');
        UI.topCategoriesList = document.getElementById('fin-top-categories-list');
        UI.insightsList = document.getElementById('fin-insights-list');
        UI.donutCanvas = document.getElementById('fin-donut-chart');
        UI.trendCanvas = document.getElementById('fin-trend-chart');
        UI.donutEmpty = document.getElementById('fin-donut-empty');
        UI.trendEmpty = document.getElementById('fin-trend-empty');
        UI.periodPills = document.querySelectorAll('.fin-period-pill');

        // Transactions
        UI.typeTabs = document.querySelectorAll('.fin-type-tab');
        UI.datePills = document.querySelectorAll('.fin-date-pill');
        UI.btnDateFilter = document.getElementById('fin-btn-date-filter');
        UI.filterBadge = document.getElementById('fin-filter-badge');
        UI.dateFilterSheet = document.getElementById('fin-date-filter-sheet');
        UI.closeDateFilterSheet = document.getElementById('fin-close-date-filter-sheet');
        UI.dateOptBtns = document.querySelectorAll('.fin-date-opt-btn');
        UI.catFilterScroll = document.getElementById('fin-category-filter-scroll');
        UI.txSummary = document.getElementById('fin-tx-summary');
        UI.txList = document.getElementById('fin-transactions-list');
        UI.searchInput = document.getElementById('fin-search-input');

        // Budgets & Goals
        UI.budgetOverall = document.getElementById('fin-budget-overall');
        UI.budgetsList = document.getElementById('fin-budgets-list');
        UI.goalsList = document.getElementById('fin-goals-list');
        UI.btnAddBudget = document.getElementById('fin-btn-add-budget');
        UI.btnAddGoal = document.getElementById('fin-btn-add-goal');

        // Sheets & Forms
        UI.txSheet = document.getElementById('fin-tx-sheet');
        UI.txForm = document.getElementById('fin-tx-form');
        UI.txId = document.getElementById('fin-tx-id');
        UI.txTypeToggleExp = document.getElementById('fin-toggle-exp');
        UI.txTypeToggleInc = document.getElementById('fin-toggle-inc');
        UI.txAmount = document.getElementById('fin-tx-amount');
        UI.catSelectBtn = document.getElementById('fin-cat-select-btn');
        UI.catSelectedEmoji = document.getElementById('fin-cat-selected-emoji');
        UI.catSelectedName = document.getElementById('fin-cat-selected-name');
        UI.catVal = document.getElementById('fin-tx-category-val');
        UI.catPickerSheet = document.getElementById('fin-cat-picker-sheet');
        UI.closeCatPicker = document.getElementById('fin-close-cat-picker');
        UI.catPickerList = document.getElementById('fin-cat-picker-list');
        UI.catPickerTitle = document.getElementById('fin-cat-picker-title');
        UI.txDesc = document.getElementById('fin-tx-desc');
        UI.txDate = document.getElementById('fin-tx-date');
        UI.txBtnDelete = document.getElementById('fin-btn-delete-tx');
        UI.txCloseSheet = document.getElementById('fin-close-tx-sheet');

        UI.budgetSheet = document.getElementById('fin-budget-sheet');
        UI.budgetForm = document.getElementById('fin-budget-form');
        UI.budgetId = document.getElementById('fin-budget-id');
        UI.budgetCatSelect = document.getElementById('fin-budget-category');
        UI.budgetLimit = document.getElementById('fin-budget-limit');
        UI.budgetBtnDelete = document.getElementById('fin-btn-delete-budget');
        UI.budgetCloseSheet = document.getElementById('fin-close-budget-sheet');

        UI.goalSheet = document.getElementById('fin-goal-sheet');
        UI.goalForm = document.getElementById('fin-goal-form');
        UI.goalId = document.getElementById('fin-goal-id');
        UI.goalTitle = document.getElementById('fin-goal-title');
        UI.goalTarget = document.getElementById('fin-goal-target');
        UI.goalCurrent = document.getElementById('fin-goal-current');
        UI.goalDeadline = document.getElementById('fin-goal-deadline');
        UI.goalBtnDelete = document.getElementById('fin-btn-delete-goal');
        UI.goalCloseSheet = document.getElementById('fin-close-goal-sheet');

        UI.depositSheet = document.getElementById('fin-deposit-sheet');
        UI.depositForm = document.getElementById('fin-deposit-form');
        UI.depositGoalId = document.getElementById('fin-deposit-goal-id');
        UI.depositGoalName = document.getElementById('fin-deposit-goal-name');
        UI.depositAmount = document.getElementById('fin-deposit-amount');
        UI.depositCloseSheet = document.getElementById('fin-close-deposit-sheet');

        // Settings & Categories Manager
        UI.btnOpenCategories = document.getElementById('fin-btn-open-categories');
        UI.categoriesSheet = document.getElementById('fin-categories-sheet');
        UI.closeCategoriesSheet = document.getElementById('fin-close-categories-sheet');
        UI.categoriesList = document.getElementById('fin-categories-list');
        UI.tabMgrExpense = document.getElementById('fin-tab-mgr-expense');
        UI.tabMgrIncome = document.getElementById('fin-tab-mgr-income');
        UI.btnAddCategory = document.getElementById('fin-btn-add-category');
        UI.categoryFormSheet = document.getElementById('fin-category-form-sheet');
        UI.closeCategoryFormSheet = document.getElementById('fin-close-category-form-sheet');
        UI.categoryForm = document.getElementById('fin-category-form');
        UI.categoryId = document.getElementById('fin-category-id');
        UI.categoryName = document.getElementById('fin-category-name');
        UI.categoryEmoji = document.getElementById('fin-category-emoji');
        UI.categoryTypeVal = document.getElementById('fin-category-type-val');
        UI.categoryFormTypeExp = document.getElementById('fin-form-type-exp');
        UI.categoryFormTypeInc = document.getElementById('fin-form-type-inc');
        UI.categoryColorVal = document.getElementById('fin-category-color-val');
        UI.categoryColorPicker = document.getElementById('fin-category-color-picker');
        UI.finThemeToggle = document.getElementById('fin-theme-toggle');
        UI.btnResetData = document.getElementById('fin-btn-reset-data');

        // Finance Archive
        UI.btnOpenArchive = document.getElementById('fin-btn-open-archive');
        UI.settingsArchiveDesc = document.getElementById('fin-settings-archive-desc');
        UI.archiveSheet = document.getElementById('fin-archive-sheet');
        UI.closeArchiveSheet = document.getElementById('fin-close-archive-sheet');
        UI.archivePeriodBadge = document.getElementById('fin-archive-period-badge');
        UI.archivePeriods = document.getElementById('fin-archive-periods');
        UI.archiveIncome = document.getElementById('fin-archive-income');
        UI.archiveExpense = document.getElementById('fin-archive-expense');
        UI.archiveBalance = document.getElementById('fin-archive-balance');
        UI.archiveMeta = document.getElementById('fin-archive-meta');
        UI.archiveTopSection = document.getElementById('fin-archive-top-section');
        UI.archiveTopLabel = document.getElementById('fin-archive-top-label');
        UI.archiveTopCats = document.getElementById('fin-archive-top-cats');
        UI.archiveTypeTabs = document.querySelectorAll('.fin-archive-type-tab');
        UI.archiveSearch = document.getElementById('fin-archive-search');
        UI.archiveSearchClear = document.getElementById('fin-archive-search-clear');
        UI.archiveCatChip = document.getElementById('fin-archive-cat-chip');
        UI.archiveCatChipLabel = document.getElementById('fin-archive-cat-chip-label');
        UI.archiveCatChipClear = document.getElementById('fin-archive-cat-chip-clear');
        UI.archiveList = document.getElementById('fin-archive-list');
    };

    const setupEventListeners = () => {
        // Toggle into / out of Finance
        if (UI.btnToggle) {
            UI.btnToggle.addEventListener('click', () => {
                if (state.active) {
                    closeFinance();
                } else {
                    openFinance();
                }
            });
        }

        // Finance Bottom Navigation
        const finNavBtns = document.querySelectorAll('.fin-nav-btn');
        finNavBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const target = e.currentTarget.getAttribute('data-fin-target');
                finNavBtns.forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
                switchFinTab(target);
            });
        });

        // FAB + Click
        if (UI.fabAdd) {
            UI.fabAdd.addEventListener('click', () => {
                openTxSheet();
            });
        }

        // Period filter pills (Dashboard)
        UI.periodPills.forEach(pill => {
            pill.addEventListener('click', (e) => {
                UI.periodPills.forEach(p => p.classList.remove('active'));
                e.currentTarget.classList.add('active');
                state.period = e.currentTarget.getAttribute('data-period');
                renderOverview();
            });
        });

        // Transaction Type Filter Tabs
        UI.typeTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                UI.typeTabs.forEach(t => t.classList.remove('active'));
                e.currentTarget.classList.add('active');
                state.txTypeFilter = e.currentTarget.getAttribute('data-type');
                renderTransactions();
            });
        });

        // Transaction Date Filter (Item 5)
        if (UI.btnDateFilter) {
            UI.btnDateFilter.addEventListener('click', openDateFilterSheet);
        }
        if (UI.closeDateFilterSheet) {
            UI.closeDateFilterSheet.addEventListener('click', () => {
                if (UI.dateFilterSheet) UI.dateFilterSheet.classList.remove('open');
                if (UI.overlay) UI.overlay.classList.remove('open');
            });
        }
        UI.dateOptBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const dateVal = e.currentTarget.getAttribute('data-date');
                setDateFilter(dateVal);
            });
        });

        // Transaction Search
        if (UI.searchInput) {
            UI.searchInput.addEventListener('input', (e) => {
                state.txSearch = e.target.value.toLowerCase().trim();
                renderTransactions();
            });
        }

        // Transaction Form Type Toggle
        if (UI.txTypeToggleExp) {
            UI.txTypeToggleExp.addEventListener('click', () => setTxFormType('expense'));
        }
        if (UI.txTypeToggleInc) {
            UI.txTypeToggleInc.addEventListener('click', () => setTxFormType('income'));
        }

        // Amount input auto-width listener
        if (UI.txAmount) {
            UI.txAmount.addEventListener('input', () => adjustAmountInputWidth());
        }

        // Category Picker Trigger (Item 3)
        if (UI.catSelectBtn) {
            UI.catSelectBtn.addEventListener('click', openCatPickerSheet);
        }
        if (UI.closeCatPicker) {
            UI.closeCatPicker.addEventListener('click', () => {
                if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
            });
        }

        // Categories Manager & Settings (Item 6 & 8)
        if (UI.btnOpenCategories) {
            UI.btnOpenCategories.addEventListener('click', openCategoriesManagerSheet);
        }
        if (UI.closeCategoriesSheet) {
            UI.closeCategoriesSheet.addEventListener('click', () => {
                if (UI.categoriesSheet) UI.categoriesSheet.classList.remove('open');
                if (UI.overlay) UI.overlay.classList.remove('open');
            });
        }
        if (UI.tabMgrExpense) {
            UI.tabMgrExpense.addEventListener('click', () => {
                currentCatMgrType = 'expense';
                UI.tabMgrExpense.classList.add('active');
                UI.tabMgrIncome.classList.remove('active');
                renderCategoriesManagerList();
            });
        }
        if (UI.tabMgrIncome) {
            UI.tabMgrIncome.addEventListener('click', () => {
                currentCatMgrType = 'income';
                UI.tabMgrIncome.classList.add('active');
                UI.tabMgrExpense.classList.remove('active');
                renderCategoriesManagerList();
            });
        }
        if (UI.btnAddCategory) {
            UI.btnAddCategory.addEventListener('click', openAddCategorySheet);
        }
        if (UI.closeCategoryFormSheet) {
            UI.closeCategoryFormSheet.addEventListener('click', () => {
                if (UI.categoryFormSheet) UI.categoryFormSheet.classList.remove('open');
            });
        }
        if (UI.categoryFormTypeExp) {
            UI.categoryFormTypeExp.addEventListener('click', () => {
                UI.categoryTypeVal.value = 'expense';
                UI.categoryFormTypeExp.classList.add('active');
                UI.categoryFormTypeInc.classList.remove('active');
            });
        }
        if (UI.categoryFormTypeInc) {
            UI.categoryFormTypeInc.addEventListener('click', () => {
                UI.categoryTypeVal.value = 'income';
                UI.categoryFormTypeInc.classList.add('active');
                UI.categoryFormTypeExp.classList.remove('active');
            });
        }
        if (UI.categoryForm) {
            UI.categoryForm.addEventListener('submit', handleCategoryFormSubmit);
        }
        if (UI.finThemeToggle) {
            UI.finThemeToggle.addEventListener('change', () => {
                const nextTheme = UI.finThemeToggle.checked ? 'dark' : 'light';
                if (typeof Utils !== 'undefined' && typeof Utils.applyTheme === 'function') {
                    Utils.applyTheme(nextTheme, { push: true });
                } else {
                    document.body.classList.toggle('light-theme', nextTheme === 'light');
                    localStorage.setItem('theme', nextTheme);
                    if (window.SyncApp) window.SyncApp.schedulePush(800);
                }
            });
        }
        if (UI.btnResetData) {
            UI.btnResetData.addEventListener('click', handleResetData);
        }

        // Finance Archive Listeners
        if (UI.btnOpenArchive) {
            UI.btnOpenArchive.addEventListener('click', openFinanceArchive);
        }
        if (UI.closeArchiveSheet) {
            UI.closeArchiveSheet.addEventListener('click', closeFinanceArchive);
        }
        UI.archiveTypeTabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                state.archiveType = e.currentTarget.getAttribute('data-archive-type') || 'all';
                state.archiveCat = 'all';
                Utils.vibrate(15);
                renderFinanceArchive();
            });
        });
        if (UI.archiveSearch) {
            UI.archiveSearch.addEventListener('input', (e) => {
                state.archiveSearch = e.target.value.toLowerCase().trim();
                renderFinanceArchive();
            });
        }
        if (UI.archiveSearchClear) {
            UI.archiveSearchClear.addEventListener('click', () => {
                state.archiveSearch = '';
                if (UI.archiveSearch) UI.archiveSearch.value = '';
                renderFinanceArchive();
            });
        }
        if (UI.archiveCatChipClear) {
            UI.archiveCatChipClear.addEventListener('click', () => {
                state.archiveCat = 'all';
                renderFinanceArchive();
            });
        }

        // Close Sheets
        if (UI.txCloseSheet) UI.txCloseSheet.addEventListener('click', closeTxSheetOnly);
        if (UI.budgetCloseSheet) UI.budgetCloseSheet.addEventListener('click', closeAllFinanceSheets);
        if (UI.goalCloseSheet) UI.goalCloseSheet.addEventListener('click', closeAllFinanceSheets);
        if (UI.depositCloseSheet) UI.depositCloseSheet.addEventListener('click', closeAllFinanceSheets);

        // Forms Submit & Delete
        if (UI.txForm) UI.txForm.addEventListener('submit', handleTxSubmit);
        if (UI.txBtnDelete) UI.txBtnDelete.addEventListener('click', handleTxDelete);

        if (UI.btnAddBudget) UI.btnAddBudget.addEventListener('click', () => openBudgetSheet());
        if (UI.budgetForm) UI.budgetForm.addEventListener('submit', handleBudgetSubmit);
        if (UI.budgetBtnDelete) UI.budgetBtnDelete.addEventListener('click', handleBudgetDelete);

        if (UI.btnAddGoal) UI.btnAddGoal.addEventListener('click', () => openGoalSheet());
        if (UI.goalForm) UI.goalForm.addEventListener('submit', handleGoalSubmit);
        if (UI.goalBtnDelete) UI.goalBtnDelete.addEventListener('click', handleGoalDelete);

        if (UI.depositForm) UI.depositForm.addEventListener('submit', handleDepositSubmit);

        // Deposit Preset Buttons
        document.querySelectorAll('.fin-preset-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const amt = e.currentTarget.getAttribute('data-amt');
                if (UI.depositAmount) UI.depositAmount.value = amt;
            });
        });

        // Listen for overlay clicks to close finance sheets
        if (UI.overlay) {
            UI.overlay.addEventListener('click', () => {
                closeAllFinanceSheets();
            });
        }

        // Global click or touch to close open swipe actions
        document.addEventListener('click', (e) => {
            if (state.openSwipedItem && !e.target.closest('.fin-tx-item-wrapper')) {
                resetSwipedItem(state.openSwipedItem);
                state.openSwipedItem = null;
            }
        });

        // Close swiped items when transactions container scrolls
        if (UI.views['fin-view-transactions']) {
            UI.views['fin-view-transactions'].addEventListener('scroll', () => {
                if (state.openSwipedItem) {
                    resetSwipedItem(state.openSwipedItem);
                    state.openSwipedItem = null;
                }
            }, { passive: true });
        }
    };

    // ================= DATA LOADING =================
    const loadData = async () => {
        try {
            if (!DB.instance) await DB.init();
            state.categories = await DB.finCategories('readonly', 'getAll');
            state.categories.sort((a, b) => (a.order !== undefined && b.order !== undefined ? a.order - b.order : (a.order !== undefined ? -1 : (b.order !== undefined ? 1 : 0))));
            state.transactions = await DB.transactions('readonly', 'getAll');
            state.budgets = await DB.budgets('readonly', 'getAll');
            state.goals = await DB.savingsGoals('readonly', 'getAll');

            // Sort transactions newest first
            state.transactions.sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
            updateFinanceSettingsArchiveMeta();
        } catch (err) {
            console.error('Error loading finance data:', err);
        }
    };

    const getCategory = (catId) => {
        return state.categories.find(c => c.id === catId) || {
            id: catId || 'other',
            name: 'Інше',
            emoji: '📂',
            color: '#8D6E63',
            type: 'expense'
        };
    };

    // ================= VIEW TOGGLING =================
    const openFinance = async (options = {}) => {
        const { initialTab = 'fin-view-overview', silent = false } = options || {};
        ensureInitialized();

        if (window.CaloriesApp && typeof window.CaloriesApp.isActive === 'function' && window.CaloriesApp.isActive()) {
            window.CaloriesApp.close({ restoreTodo: false, silent: true });
        }

        state.active = true;
        if (!silent) Utils.vibrate(30);

        // Record previous todo view (only when coming from an active Todo tab)
        const activeTodoView = document.querySelector('.tab-view.active:not(.finance-tab-view):not(.calories-tab-view)');
        if (activeTodoView) {
            state.previousTodoTab = activeTodoView.id;
            if (UI.mainTitle) {
                state.previousTodoTitle = UI.mainTitle.textContent;
            }
        }

        // Hide todo views
        document.querySelectorAll('.tab-view:not(.finance-tab-view)').forEach(v => {
            v.style.display = 'none';
            v.classList.remove('active');
        });

        // Hide todo bottom nav and fab
        if (UI.todoBottomNav) UI.todoBottomNav.style.display = 'none';
        if (UI.todoFab) UI.todoFab.style.display = 'none';
        if (UI.streakBadge) UI.streakBadge.style.display = 'none';

        // Update header button to Back icon
        if (UI.iconPie) UI.iconPie.style.display = 'none';
        if (UI.iconBack) UI.iconBack.style.display = 'block';
        if (UI.btnToggle) UI.btnToggle.setAttribute('title', 'Повернутися до завдань');

        // Show finance bottom nav and fab
        if (UI.bottomNav) UI.bottomNav.style.display = 'flex';
        if (UI.fabAdd) UI.fabAdd.style.display = 'flex';

        // Always open specified initial tab (defaults to Overview)
        switchFinTab(initialTab, { silent });

        // Reload data and render
        await loadData();
        renderActiveFinTab();

        if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }
    };

    const closeFinance = (options = {}) => {
        const { restoreTodo = true, targetTodoTab = null, silent = false } = options || {};
        state.active = false;
        if (!silent) Utils.vibrate(20);

        // Hide finance views
        Object.values(UI.views).forEach(v => {
            if (v) {
                v.style.display = 'none';
                v.classList.remove('active');
            }
        });

        // Hide finance bottom nav and fab
        if (UI.bottomNav) UI.bottomNav.style.display = 'none';
        if (UI.fabAdd) UI.fabAdd.style.display = 'none';
        closeAllFinanceSheets();

        // Restore header button icon
        if (UI.iconPie) UI.iconPie.style.display = 'block';
        if (UI.iconBack) UI.iconBack.style.display = 'none';
        if (UI.btnToggle) UI.btnToggle.setAttribute('title', 'Трекер витрат');

        if (!restoreTodo) return;

        if (UI.streakBadge) UI.streakBadge.style.display = 'flex';

        // Show todo bottom nav
        if (UI.todoBottomNav) UI.todoBottomNav.style.display = 'flex';

        if (targetTodoTab) {
            const targetBtn = document.querySelector(`#todo-bottom-nav .nav-btn[data-target="${targetTodoTab}"]`);
            if (targetBtn) {
                targetBtn.click();
                if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
                    window.DesktopApp.refresh();
                }
                return;
            }
        }

        // Restore previous todo tab
        const prevTab = document.getElementById(state.previousTodoTab) || document.getElementById('view-list');
        if (prevTab) {
            prevTab.style.display = 'flex';
            prevTab.classList.add('active');
        }

        // Restore todo fab
        if (UI.todoFab) {
            UI.todoFab.style.display = (state.previousTodoTab === 'view-settings') ? 'none' : 'flex';
        }

        // Restore header title
        if (UI.mainTitle) {
            UI.mainTitle.textContent = state.previousTodoTitle || 'Завдання';
        }

        // Restore Todo date display
        if (UI.dateDisplay) {
            const now = new Date();
            const dateStr = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
            UI.dateDisplay.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
        }

        // Trigger todo list render if needed
        if (window.renderTasks) window.renderTasks();

        if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }
    };

    const switchFinTab = (tabId, opts = {}) => {
        const validTab = UI.views[tabId] ? tabId : 'fin-view-overview';
        state.activeTab = validTab;
        if (!opts.silent) Utils.vibrate(15);

        // Hide all finance views
        Object.values(UI.views).forEach(v => {
            if (v) {
                v.style.display = 'none';
                v.classList.remove('active');
            }
        });

        // Show target view
        const targetView = UI.views[validTab];
        if (targetView) {
            targetView.style.display = 'flex';
            targetView.classList.add('active');
        }

        // Sync finance bottom nav active state
        document.querySelectorAll('#finance-bottom-nav .fin-nav-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-fin-target') === validTab);
        });

        // Update header title based on active finance tab
        if (UI.mainTitle) {
            if (validTab === 'fin-view-overview') UI.mainTitle.textContent = 'Огляд';
            else if (validTab === 'fin-view-transactions') UI.mainTitle.textContent = 'Транзакції';
            else if (validTab === 'fin-view-budgets') UI.mainTitle.textContent = 'Бюджети';
            else if (validTab === 'fin-view-settings') UI.mainTitle.textContent = 'Налаштування';
        }

        // Toggle FAB visibility (hide on settings)
        if (UI.fabAdd) {
            UI.fabAdd.style.display = (validTab === 'fin-view-settings') ? 'none' : 'flex';
        }

        // Update date display to current month
        if (UI.dateDisplay) {
            const now = new Date();
            const monthName = now.toLocaleString('uk-UA', { month: 'long', year: 'numeric' }).replace(/\s*р\.?$/i, '').trim();
            UI.dateDisplay.textContent = monthName.charAt(0).toUpperCase() + monthName.slice(1);
        }

        renderActiveFinTab();

        if (window.DesktopApp && typeof window.DesktopApp.syncNav === 'function') {
            window.DesktopApp.syncNav();
        }
    };

    const renderActiveFinTab = () => {
        if (!state.active) return;
        if (state.activeTab === 'fin-view-overview') renderOverview();
        else if (state.activeTab === 'fin-view-transactions') renderTransactions();
        else if (state.activeTab === 'fin-view-budgets') renderBudgetsAndGoals();
        else if (state.activeTab === 'fin-view-settings') renderFinanceSettings();
    };

    // ================= DASHBOARD (OVERVIEW) =================
    const renderOverview = () => {
        // Filter transactions by period
        let filteredTx = state.transactions;
        if (state.period === 'month') {
            filteredTx = state.transactions.filter(t => isCurrentMonth(t.date));
        } else if (state.period === 'week') {
            filteredTx = state.transactions.filter(t => isCurrentWeek(t.date));
        }

        let incTotal = 0;
        let expTotal = 0;
        const catMap = {};

        filteredTx.forEach(t => {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income') {
                incTotal += amt;
            } else {
                expTotal += amt;
                catMap[t.categoryId] = (catMap[t.categoryId] || 0) + amt;
            }
        });

        const netBalance = incTotal - expTotal;

        // Balance Card
        if (UI.netBalance) {
            const sign = netBalance > 0 ? '+' : '';
            UI.netBalance.textContent = sign + formatCurrency(netBalance);
            UI.netBalance.style.color = netBalance >= 0 ? 'var(--text-primary)' : 'var(--danger-color)';
        }
        if (UI.totalIncome) UI.totalIncome.textContent = '+' + formatCurrency(incTotal);
        if (UI.totalExpense) UI.totalExpense.textContent = '-' + formatCurrency(expTotal);
        if (UI.chartTotal) UI.chartTotal.textContent = formatCurrency(expTotal);

        // Render Donut Chart
        renderDonutChart(catMap, expTotal);

        // Render Trend Chart
        renderTrendChart(filteredTx);

        // Render Top 3 Categories
        renderTopCategories(catMap, expTotal);

        // Render Smart Insights
        renderSmartInsights(incTotal, expTotal, catMap);
    };

    const renderDonutChart = (catMap, totalExp) => {
        if (!UI.donutCanvas) return;

        const catIds = Object.keys(catMap);
        if (catIds.length === 0 || totalExp <= 0) {
            if (UI.donutEmpty) UI.donutEmpty.style.display = 'flex';
            if (state.donutChart) {
                state.donutChart.destroy();
                state.donutChart = null;
            }
            return;
        }

        if (UI.donutEmpty) UI.donutEmpty.style.display = 'none';

        // Sort descending
        catIds.sort((a, b) => catMap[b] - catMap[a]);

        const labels = catIds.map(id => {
            const c = getCategory(id);
            return `${c.emoji} ${c.name}`;
        });
        const data = catIds.map(id => catMap[id]);
        const bgColors = catIds.map(id => getCategory(id).color || '#b388ff');

        if (state.donutChart) state.donutChart.destroy();
        if (typeof Chart === 'undefined') return;

        const ctx = UI.donutCanvas.getContext('2d');
        state.donutChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: bgColors,
                    borderWidth: 2,
                    borderColor: getComputedStyle(document.body).getPropertyValue('--surface-color').trim() || '#13131b',
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '70%',
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            boxWidth: 12,
                            padding: 12,
                            font: { size: 11, family: 'Inter, system-ui' },
                            color: getComputedStyle(document.body).getPropertyValue('--text-primary').trim() || '#fff'
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: (context) => {
                                const val = context.raw || 0;
                                const pct = Math.round((val / totalExp) * 100);
                                return ` ${formatCurrency(val)} (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    };

    const renderTrendChart = (transactions) => {
        if (!UI.trendCanvas) return;

        const expenses = transactions.filter(t => t.type === 'expense');
        if (expenses.length === 0) {
            if (UI.trendEmpty) UI.trendEmpty.style.display = 'flex';
            if (state.trendChart) {
                state.trendChart.destroy();
                state.trendChart = null;
            }
            return;
        }

        if (UI.trendEmpty) UI.trendEmpty.style.display = 'none';

        // Group expenses by date (sorted chronological)
        const dateMap = {};
        expenses.forEach(t => {
            dateMap[t.date] = (dateMap[t.date] || 0) + Number(t.amount);
        });

        const sortedDates = Object.keys(dateMap).sort();
        // Take last 7-10 active days or daily points
        const displayDates = sortedDates.slice(-10);
        const labels = displayDates.map(d => formatShortDate(d));
        const values = displayDates.map(d => dateMap[d]);

        if (state.trendChart) state.trendChart.destroy();
        if (typeof Chart === 'undefined') return;

        const ctx = UI.trendCanvas.getContext('2d');
        const bodyStyle = getComputedStyle(document.body);
        const primaryColor = bodyStyle.getPropertyValue('--primary-color').trim() || '#34d399';
        const accentRgb = bodyStyle.getPropertyValue('--accent-rgb').trim() || '52, 211, 153';

        state.trendChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Витрати',
                    data: values,
                    borderColor: primaryColor,
                    backgroundColor: `rgba(${accentRgb}, 0.14)`,
                    fill: true,
                    tension: 0.35,
                    borderWidth: 2.5,
                    pointBackgroundColor: primaryColor,
                    pointRadius: 4,
                    pointHoverRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            color: getComputedStyle(document.body).getPropertyValue('--text-secondary').trim() || '#8b8b98',
                            font: { size: 10 }
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: getComputedStyle(document.body).getPropertyValue('--border-color').trim() || '#272730'
                        },
                        ticks: {
                            color: getComputedStyle(document.body).getPropertyValue('--text-secondary').trim() || '#8b8b98',
                            font: { size: 10 },
                            callback: (v) => v + ' ₴'
                        }
                    }
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: (context) => ` ${formatCurrency(context.raw)}`
                        }
                    }
                }
            }
        });
    };

    const renderTopCategories = (catMap, totalExp) => {
        if (!UI.topCategoriesList) return;
        UI.topCategoriesList.innerHTML = '';

        const catIds = Object.keys(catMap).sort((a, b) => catMap[b] - catMap[a]).slice(0, 3);
        if (catIds.length === 0 || totalExp <= 0) {
            UI.topCategoriesList.innerHTML = '<div style="color:var(--text-secondary); font-size:13px; text-align:center; padding:12px;">Немає даних про витрати</div>';
            return;
        }

        catIds.forEach(id => {
            const cat = getCategory(id);
            const amt = catMap[id];
            const pct = Math.round((amt / totalExp) * 100);

            const item = document.createElement('div');
            item.className = 'fin-top-item';
            item.innerHTML = `
                <div class="fin-top-row">
                    <div class="fin-top-left">
                        <span>${cat.emoji}</span>
                        <span>${Utils.escapeHTML(cat.name)}</span>
                    </div>
                    <div class="fin-top-right">${formatCurrency(amt)} (${pct}%)</div>
                </div>
                <div class="fin-top-bar-bg">
                    <div class="fin-top-bar-fill" style="width: ${pct}%; background: ${cat.color || 'var(--primary-color)'};"></div>
                </div>
            `;
            UI.topCategoriesList.appendChild(item);
        });
    };

    const renderSmartInsights = (currInc, currExp, catMap) => {
        if (!UI.insightsList) return;
        UI.insightsList.innerHTML = '';

        const insights = [];

        // 1. Top expense category insight
        const sortedCats = Object.keys(catMap).sort((a, b) => catMap[b] - catMap[a]);
        if (sortedCats.length > 0 && currExp > 0) {
            const topCat = getCategory(sortedCats[0]);
            const topAmt = catMap[sortedCats[0]];
            const topPct = Math.round((topAmt / currExp) * 100);
            insights.push({
                type: 'info',
                icon: topCat.emoji,
                text: `Найбільша стаття витрат — <b>${Utils.escapeHTML(topCat.name)}</b>: ${formatCurrency(topAmt)} (${topPct}% від усіх витрат).`
            });
        }

        // 2. Month-over-month comparison
        const lastMonthExpenses = state.transactions
            .filter(t => t.type === 'expense' && isLastMonth(t.date))
            .reduce((sum, t) => sum + Number(t.amount), 0);

        if (lastMonthExpenses > 0 && currExp > 0) {
            const diffPct = Math.round(((currExp - lastMonthExpenses) / lastMonthExpenses) * 100);
            if (diffPct < 0) {
                insights.push({
                    type: 'success',
                    icon: '🎉',
                    text: `Витрати цього місяця на <b>${Math.abs(diffPct)}% менші</b>, ніж минулого місяця. Чудова економія!`
                });
            } else if (diffPct > 0) {
                insights.push({
                    type: 'warning',
                    icon: '📈',
                    text: `Витрати зросли на <b>${diffPct}%</b> у порівнянні з минулим місяцем (${formatCurrency(lastMonthExpenses)}).`
                });
            }
        }

        // 3. Budget warnings check
        const currentMonthExpenses = state.transactions.filter(t => t.type === 'expense' && isCurrentMonth(t.date));
        state.budgets.forEach(b => {
            const spent = currentMonthExpenses
                .filter(t => t.categoryId === b.categoryId)
                .reduce((s, t) => s + Number(t.amount), 0);
            const limit = Number(b.monthlyLimit);
            if (limit > 0) {
                const pct = Math.round((spent / limit) * 100);
                const cat = getCategory(b.categoryId);
                if (pct >= 100) {
                    insights.push({
                        type: 'danger',
                        icon: '🚨',
                        text: `Увага! Перевищено бюджет на <b>${cat.emoji} ${Utils.escapeHTML(cat.name)}</b>: витрачено ${formatCurrency(spent)} з ліміту ${formatCurrency(limit)}!`
                    });
                } else if (pct >= 80) {
                    insights.push({
                        type: 'warning',
                        icon: '⚠️',
                        text: `Бюджет на <b>${cat.emoji} ${Utils.escapeHTML(cat.name)}</b> використано на <b>${pct}%</b>.`
                    });
                }
            }
        });

        // 4. Savings goals progress
        if (state.goals.length > 0) {
            const bestGoal = [...state.goals].sort((a, b) => {
                const pctA = (Number(a.currentAmount) / Number(a.targetAmount));
                const pctB = (Number(b.currentAmount) / Number(b.targetAmount));
                return pctB - pctA;
            })[0];

            if (bestGoal) {
                const cur = Number(bestGoal.currentAmount) || 0;
                const tgt = Number(bestGoal.targetAmount) || 1;
                const pct = Math.min(100, Math.round((cur / tgt) * 100));
                if (pct >= 100) {
                    insights.push({
                        type: 'success',
                        icon: '🏆',
                        text: `Ціль <b>«${Utils.escapeHTML(bestGoal.name)}»</b> досягнута на 100%! Вітаємо!`
                    });
                } else {
                    insights.push({
                        type: 'info',
                        icon: '🎯',
                        text: `Ціль <b>«${Utils.escapeHTML(bestGoal.name)}»</b>: накопичено ${pct}% (${formatCurrency(cur)} з ${formatCurrency(tgt)}).`
                    });
                }
            }
        }

        // If no insights yet
        if (insights.length === 0) {
            insights.push({
                type: 'info',
                icon: '💡',
                text: 'Додавайте доходи та витрати, щоб отримувати автоматичні підказки та аналітику.'
            });
        }

        insights.slice(0, 4).forEach(item => {
            const div = document.createElement('div');
            div.className = `fin-insight-item ${item.type}`;
            div.innerHTML = `
                <span class="fin-insight-icon">${item.icon}</span>
                <span class="fin-insight-text">${item.text}</span>
            `;
            UI.insightsList.appendChild(div);
        });
    };

    // ================= TRANSACTIONS LIST =================
    const renderTransactions = () => {
        renderCategoryFilterScroll();

        let filtered = state.transactions;

        // Type filter
        if (state.txTypeFilter !== 'all') {
            filtered = filtered.filter(t => t.type === state.txTypeFilter);
        }

        // Date filter
        if (state.txDateFilter === 'today') {
            filtered = filtered.filter(t => isToday(t.date));
        } else if (state.txDateFilter === 'week') {
            filtered = filtered.filter(t => isCurrentWeek(t.date));
        } else if (state.txDateFilter === 'month') {
            filtered = filtered.filter(t => isCurrentMonth(t.date));
        }

        // Category filter
        if (state.txCatFilter !== 'all') {
            filtered = filtered.filter(t => t.categoryId === state.txCatFilter);
        }

        // Search query
        if (state.txSearch) {
            filtered = filtered.filter(t => {
                const cat = getCategory(t.categoryId);
                const desc = (t.description || '').toLowerCase();
                const catName = (cat.name || '').toLowerCase();
                const amtStr = t.amount.toString();
                return desc.includes(state.txSearch) || catName.includes(state.txSearch) || amtStr.includes(state.txSearch);
            });
        }

        // Summary bar
        if (UI.txSummary) {
            const totalSum = filtered.reduce((s, t) => s + (t.type === 'income' ? Number(t.amount) : -Number(t.amount)), 0);
            const sumStr = (totalSum >= 0 ? '+' : '') + formatCurrency(totalSum);
            UI.txSummary.textContent = `Показано ${filtered.length} операцій · Баланс: ${sumStr}`;
        }

        // Group by Date
        if (!UI.txList) return;
        UI.txList.innerHTML = '';

        if (filtered.length === 0) {
            UI.txList.innerHTML = `
                <div style="text-align:center; padding:40px 20px; color:var(--text-secondary);">
                    <div style="font-size:36px; margin-bottom:8px;">💳</div>
                    <p style="font-weight:600; color:var(--text-primary); margin-bottom:4px;">Не знайдено жодної операції</p>
                    <p style="font-size:13px;">Спробуйте змінити фільтри або натисніть «+», щоб додати нову</p>
                </div>
            `;
            return;
        }

        const groups = {};
        filtered.forEach(t => {
            const dateKey = t.date || 'Без дати';
            if (!groups[dateKey]) groups[dateKey] = [];
            groups[dateKey].push(t);
        });

        const sortedDateKeys = Object.keys(groups).sort((a, b) => b.localeCompare(a));

        sortedDateKeys.forEach(dateKey => {
            const groupDiv = document.createElement('div');
            groupDiv.className = 'fin-tx-group';

            const groupTitle = formatFullDate(dateKey);

            groupDiv.innerHTML = `<div class="fin-tx-group-title">${groupTitle}</div>`;

            groups[dateKey].forEach(tx => {
                const itemWrapper = renderTransactionItem(tx);
                groupDiv.appendChild(itemWrapper);
            });

            UI.txList.appendChild(groupDiv);
        });
    };

    const renderCategoryFilterScroll = () => {
        if (!UI.catFilterScroll) return;
        UI.catFilterScroll.innerHTML = '';

        // All pill
        const allBtn = document.createElement('button');
        allBtn.className = `fin-cat-pill ${state.txCatFilter === 'all' ? 'active' : ''}`;
        allBtn.textContent = 'Всі категорії';
        allBtn.addEventListener('click', () => {
            state.txCatFilter = 'all';
            renderTransactions();
        });
        UI.catFilterScroll.appendChild(allBtn);

        // List categories relevant to current type filter or all
        const cats = state.categories.filter(c => {
            if (state.txTypeFilter === 'all') return true;
            return c.type === state.txTypeFilter;
        });

        const nameTypes = {};
        if (state.txTypeFilter === 'all') {
            state.categories.forEach(c => {
                const key = (c.name || '').trim().toLowerCase();
                if (!nameTypes[key]) nameTypes[key] = new Set();
                nameTypes[key].add(c.type);
            });
        }

        cats.forEach(c => {
            const btn = document.createElement('button');
            btn.className = `fin-cat-pill ${state.txCatFilter === c.id ? 'active' : ''}`;
            const key = (c.name || '').trim().toLowerCase();
            const isDup = state.txTypeFilter === 'all' && nameTypes[key] && nameTypes[key].size > 1;
            const label = isDup ? `${c.name} (${c.type === 'income' ? 'дох.' : 'витр.'})` : c.name;
            btn.innerHTML = `<span>${c.emoji}</span><span>${Utils.escapeHTML(label)}</span>`;
            btn.addEventListener('click', () => {
                state.txCatFilter = c.id;
                renderTransactions();
            });
            UI.catFilterScroll.appendChild(btn);
        });
    };

    const renderTransactionItem = (tx) => {
        const cat = getCategory(tx.categoryId);
        const isExp = tx.type === 'expense';
        const sign = isExp ? '-' : '+';
        const amountClass = isExp ? 'expense' : 'income';

        const wrapper = document.createElement('div');
        wrapper.className = 'fin-tx-item-wrapper';

        wrapper.innerHTML = `
            <div class="fin-tx-swipe-actions">
                <button type="button" class="fin-swipe-btn fin-swipe-edit" title="Редагувати" aria-label="Редагувати">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </button>
                <button type="button" class="fin-swipe-btn fin-swipe-delete" title="Видалити" aria-label="Видалити">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                </button>
            </div>
            <div class="fin-tx-item" data-id="${tx.id}">
                <div class="fin-tx-left">
                    <div class="fin-tx-badge" style="background: ${cat.color}22; color: ${cat.color};">
                        ${cat.emoji}
                    </div>
                    <div class="fin-tx-info">
                        <span class="fin-tx-cat-name">${Utils.escapeHTML(cat.name)}</span>
                        <span class="fin-tx-desc">${Utils.escapeHTML(tx.description || (isExp ? 'Витрата' : 'Дохід'))}</span>
                    </div>
                </div>
                <div class="fin-tx-right">
                    <div class="fin-tx-amount ${amountClass}">
                        ${sign}${formatCurrency(tx.amount)}
                    </div>
                    <div class="fin-tx-desktop-actions">
                        <button type="button" class="icon-btn fin-desktop-edit-btn" title="Редагувати операцію" aria-label="Редагувати операцію">
                            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                        </button>
                        <button type="button" class="icon-btn fin-desktop-del-btn" title="Видалити операцію" aria-label="Видалити операцію">
                            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </div>
            </div>
        `;

        const itemEl = wrapper.querySelector('.fin-tx-item');
        const editBtn = wrapper.querySelector('.fin-swipe-edit');
        const delBtn = wrapper.querySelector('.fin-swipe-delete');
        const desktopEditBtn = wrapper.querySelector('.fin-desktop-edit-btn');
        const desktopDelBtn = wrapper.querySelector('.fin-desktop-del-btn');

        // Edit button
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            resetSwipedItem(itemEl);
            openTxSheet(tx);
        });

        // Delete button
        delBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            resetSwipedItem(itemEl);
            confirmDeleteTx(tx.id);
        });

        if (desktopEditBtn) {
            desktopEditBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openTxSheet(tx);
            });
        }

        if (desktopDelBtn) {
            desktopDelBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                confirmDeleteTx(tx.id);
            });
        }

        // Click on item opens edit
        itemEl.addEventListener('click', () => {
            if (itemEl.dataset.swiped === 'true') {
                resetSwipedItem(itemEl);
                return;
            }
            openTxSheet(tx);
        });

        // Touch swipe handling for mobile
        setupSwipeListeners(itemEl);

        return wrapper;
    };

    const setupSwipeListeners = (itemEl) => {
        let startX = 0;
        let startY = 0;
        let currentX = 0;
        let isSwiping = false;

        itemEl.addEventListener('touchstart', (e) => {
            if (state.openSwipedItem && state.openSwipedItem !== itemEl) {
                resetSwipedItem(state.openSwipedItem);
                state.openSwipedItem = null;
            }
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            currentX = startX;
            isSwiping = false;
        }, { passive: true });

        itemEl.addEventListener('touchmove', (e) => {
            currentX = e.touches[0].clientX;
            const diffX = currentX - startX;
            const diffY = e.touches[0].clientY - startY;

            if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 12) {
                isSwiping = true;
                if (diffX < 0) { // Swiping left
                    const clampedX = Math.max(-116, diffX);
                    itemEl.style.transform = `translateX(${clampedX}px)`;
                } else if (itemEl.dataset.swiped === 'true' && diffX > 0) {
                    itemEl.style.transform = `translateX(${-116 + diffX}px)`;
                }
            }
        }, { passive: true });

        itemEl.addEventListener('touchend', () => {
            if (!isSwiping) return;
            const diffX = currentX - startX;
            if (diffX < -45) {
                // Swipe left open
                if (state.openSwipedItem && state.openSwipedItem !== itemEl) {
                    resetSwipedItem(state.openSwipedItem);
                }
                itemEl.style.transform = 'translateX(-116px)';
                itemEl.dataset.swiped = 'true';
                state.openSwipedItem = itemEl;
                Utils.vibrate(15);
            } else {
                resetSwipedItem(itemEl);
            }
        });
    };

    const resetSwipedItem = (el) => {
        if (!el) return;
        el.style.transform = 'translateX(0px)';
        el.dataset.swiped = 'false';
    };

    // ================= BUDGETS & GOALS =================
    const renderBudgetsAndGoals = () => {
        renderMonthlyBudgets();
        renderSavingsGoals();
    };

    const renderMonthlyBudgets = () => {
        const currentMonthExpenses = state.transactions.filter(t => t.type === 'expense' && isCurrentMonth(t.date));

        let totalLimit = 0;
        let totalSpentOnBudgets = 0;

        state.budgets.forEach(b => {
            totalLimit += Number(b.monthlyLimit) || 0;
            const spent = currentMonthExpenses
                .filter(t => t.categoryId === b.categoryId)
                .reduce((s, t) => s + Number(t.amount), 0);
            totalSpentOnBudgets += spent;
        });

        // Overall Card
        if (UI.budgetOverall) {
            if (state.budgets.length === 0) {
                UI.budgetOverall.innerHTML = `
                    <div style="text-align:center; padding:12px; color:var(--text-secondary); font-size:13px;">
                        Ліміти ще не встановлено. Натисніть <b>«+ Ліміт»</b>, щоб контролювати витрати на категорії.
                    </div>
                `;
            } else {
                const overallPct = totalLimit > 0 ? Math.round((totalSpentOnBudgets / totalLimit) * 100) : 0;
                let badgeClass = 'ok';
                let badgeText = 'В нормі';
                if (overallPct >= 100) {
                    badgeClass = 'danger';
                    badgeText = '🚨 Перевищено!';
                } else if (overallPct >= 80) {
                    badgeClass = 'warning';
                    badgeText = '⚠️ 80%+';
                }

                UI.budgetOverall.innerHTML = `
                    <div class="fin-budget-header">
                        <span style="font-size:14px; font-weight:700; color:var(--text-primary);">Загальний місячний бюджет</span>
                        <span class="fin-budget-status-badge ${badgeClass}">${badgeText} (${overallPct}%)</span>
                    </div>
                    <div class="fin-top-bar-bg" style="height:8px; margin: 6px 0;">
                        <div class="fin-top-bar-fill" style="width: ${Math.min(100, overallPct)}%; background: ${overallPct >= 100 ? 'var(--danger-color)' : (overallPct >= 80 ? 'var(--warning-color)' : 'var(--primary-color)')};"></div>
                    </div>
                    <div class="fin-budget-row-info">
                        <span>Витрачено: <b>${formatCurrency(totalSpentOnBudgets)}</b></span>
                        <span>Ліміт: <b>${formatCurrency(totalLimit)}</b></span>
                    </div>
                `;
            }
        }

        // List of Category Budgets
        if (!UI.budgetsList) return;
        UI.budgetsList.innerHTML = '';

        if (state.budgets.length === 0) return;

        // Sort by custom order
        state.budgets.sort((a, b) => (a.order !== undefined && b.order !== undefined ? a.order - b.order : 0));

        state.budgets.forEach((b, index) => {
            const cat = getCategory(b.categoryId);
            const spent = currentMonthExpenses
                .filter(t => t.categoryId === b.categoryId)
                .reduce((s, t) => s + Number(t.amount), 0);
            const limit = Number(b.monthlyLimit) || 0;
            const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const remaining = limit - spent;

            let badgeClass = 'ok';
            let badgeText = `${pct}%`;
            if (pct >= 100) {
                badgeClass = 'danger';
                badgeText = `🚨 +${formatCurrency(spent - limit)}`;
            } else if (pct >= 80) {
                badgeClass = 'warning';
                badgeText = `⚠️ ${pct}%`;
            }

            const card = document.createElement('div');
            card.className = 'fin-budget-card';
            card.setAttribute('draggable', 'true');
            card.dataset.budgetId = b.id;

            card.innerHTML = `
                <div class="fin-budget-header">
                    <div class="fin-budget-header-left">
                        <span style="color:var(--text-secondary); cursor:grab; font-size:13px; margin-right:2px;" title="Перетягнути для зміни порядку">⠿</span>
                        <span>${cat.emoji}</span>
                        <span>${Utils.escapeHTML(cat.name)}</span>
                    </div>
                    <span class="fin-budget-status-badge ${badgeClass}">${badgeText}</span>
                </div>
                <div class="fin-top-bar-bg">
                    <div class="fin-top-bar-fill" style="width: ${Math.min(100, pct)}%; background: ${pct >= 100 ? 'var(--danger-color)' : (pct >= 80 ? 'var(--warning-color)' : cat.color || 'var(--primary-color)')};"></div>
                </div>
                <div class="fin-budget-row-info">
                    <span>Витрачено: ${formatCurrency(spent)} з ${formatCurrency(limit)}</span>
                    <span>${remaining >= 0 ? `Залишилось: ${formatCurrency(remaining)}` : 'Переліміт'}</span>
                </div>
            `;

            // HTML5 Drag & Drop (Desktop)
            card.addEventListener('dragstart', (e) => {
                state.draggedBudgetId = b.id;
                card.classList.add('is-dragging');
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', b.id);
            });

            card.addEventListener('dragend', () => {
                card.classList.remove('is-dragging');
                document.querySelectorAll('.fin-budget-card').forEach(c => {
                    c.classList.remove('drag-target-above', 'drag-target-below');
                });
            });

            card.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                const rect = card.getBoundingClientRect();
                const mid = rect.top + rect.height / 2;
                if (e.clientY < mid) {
                    card.classList.add('drag-target-above');
                    card.classList.remove('drag-target-below');
                } else {
                    card.classList.add('drag-target-below');
                    card.classList.remove('drag-target-above');
                }
            });

            card.addEventListener('dragleave', () => {
                card.classList.remove('drag-target-above', 'drag-target-below');
            });

            card.addEventListener('drop', async (e) => {
                e.preventDefault();
                card.classList.remove('drag-target-above', 'drag-target-below');
                const srcId = state.draggedBudgetId || e.dataTransfer.getData('text/plain');
                if (!srcId || srcId === b.id) return;

                const fromIndex = state.budgets.findIndex(item => item.id === srcId);
                const toIndex = state.budgets.findIndex(item => item.id === b.id);
                if (fromIndex < 0 || toIndex < 0) return;

                const [moved] = state.budgets.splice(fromIndex, 1);
                state.budgets.splice(toIndex, 0, moved);

                for (let i = 0; i < state.budgets.length; i++) {
                    state.budgets[i].order = i;
                    await DB.budgets('readwrite', 'put', state.budgets[i]);
                }
                Utils.vibrate(25);
                renderMonthlyBudgets();
            });

            // Touch Drag & Drop (Mobile)
            let touchTimer = null;
            let touchStartY = 0;
            let isTouchDragging = false;

            card.addEventListener('touchstart', (e) => {
                touchStartY = e.touches[0].clientY;
                touchTimer = setTimeout(() => {
                    isTouchDragging = true;
                    state.draggedBudgetId = b.id;
                    card.classList.add('is-dragging');
                    Utils.vibrate(40);
                }, 300);
            }, { passive: true });

            card.addEventListener('touchmove', (e) => {
                if (!isTouchDragging) {
                    if (Math.abs(e.touches[0].clientY - touchStartY) > 10) {
                        clearTimeout(touchTimer);
                    }
                    return;
                }
                e.preventDefault();
                const touchY = e.touches[0].clientY;
                const elUnder = document.elementFromPoint(e.touches[0].clientX, touchY);
                const targetCard = elUnder?.closest('.fin-budget-card');
                document.querySelectorAll('.fin-budget-card').forEach(c => {
                    if (c !== targetCard) c.classList.remove('drag-target-above', 'drag-target-below');
                });
                if (targetCard && targetCard !== card) {
                    const rect = targetCard.getBoundingClientRect();
                    if (touchY < rect.top + rect.height / 2) {
                        targetCard.classList.add('drag-target-above');
                        targetCard.classList.remove('drag-target-below');
                    } else {
                        targetCard.classList.add('drag-target-below');
                        targetCard.classList.remove('drag-target-above');
                    }
                }
            }, { passive: false });

            card.addEventListener('touchend', async (e) => {
                clearTimeout(touchTimer);
                if (!isTouchDragging) return;
                isTouchDragging = false;
                card.classList.remove('is-dragging');

                const touch = e.changedTouches[0];
                const elUnder = document.elementFromPoint(touch.clientX, touch.clientY);
                const targetCard = elUnder?.closest('.fin-budget-card');
                document.querySelectorAll('.fin-budget-card').forEach(c => c.classList.remove('drag-target-above', 'drag-target-below'));

                if (targetCard && targetCard !== card && targetCard.dataset.budgetId) {
                    const srcId = b.id;
                    const tgtId = targetCard.dataset.budgetId;
                    const fromIndex = state.budgets.findIndex(item => item.id === srcId);
                    const toIndex = state.budgets.findIndex(item => item.id === tgtId);
                    if (fromIndex >= 0 && toIndex >= 0) {
                        const [moved] = state.budgets.splice(fromIndex, 1);
                        state.budgets.splice(toIndex, 0, moved);

                        for (let i = 0; i < state.budgets.length; i++) {
                            state.budgets[i].order = i;
                            await DB.budgets('readwrite', 'put', state.budgets[i]);
                        }
                        Utils.vibrate(30);
                        renderMonthlyBudgets();
                    }
                }
            });

            card.addEventListener('click', () => {
                if (isTouchDragging) return;
                openBudgetSheet(b);
            });

            UI.budgetsList.appendChild(card);
        });
    };

    const renderSavingsGoals = () => {
        if (!UI.goalsList) return;
        UI.goalsList.innerHTML = '';

        if (state.goals.length === 0) {
            UI.goalsList.innerHTML = `
                <div style="text-align:center; padding:24px 12px; color:var(--text-secondary); background:var(--surface-color); border-radius:18px; border:1px solid var(--border-color);">
                    <div style="font-size:32px; margin-bottom:6px;">🎯</div>
                    <p style="font-weight:600; color:var(--text-primary); margin-bottom:4px;">Немає цілей заощаджень</p>
                    <p style="font-size:13px;">Створіть ціль на відпустку, гаджет чи авто, щоб відстежувати накопичення!</p>
                </div>
            `;
            return;
        }

        state.goals.forEach(goal => {
            const current = Number(goal.currentAmount) || 0;
            const target = Number(goal.targetAmount) || 1;
            const pct = Math.min(100, Math.round((current / target) * 100));

            let deadlineText = '';
            if (goal.deadline) {
                const dl = new Date(goal.deadline);
                deadlineText = `Дедлайн: ${dl.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', year: 'numeric' })}`;
            }

            const card = document.createElement('div');
            card.className = 'fin-goal-card';
            card.innerHTML = `
                <div class="fin-goal-header">
                    <div>
                        <div class="fin-goal-title">${Utils.escapeHTML(goal.name)}</div>
                        ${deadlineText ? `<div class="fin-goal-deadline">${deadlineText}</div>` : ''}
                    </div>
                    <button type="button" class="icon-btn fin-goal-edit-btn" title="Редагувати" aria-label="Редагувати ціль">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                </div>
                <div class="fin-top-bar-bg" style="height:10px;">
                    <div class="fin-top-bar-fill" style="width: ${pct}%; background: var(--accent-gradient);"></div>
                </div>
                <div class="fin-goal-amounts">
                    <span>${formatCurrency(current)}</span>
                    <span style="color:var(--text-secondary);">${pct}% з ${formatCurrency(target)}</span>
                </div>
                <div class="fin-goal-actions">
                    <button class="fin-btn-deposit" data-goal-id="${goal.id}">+ Поповнити</button>
                </div>
            `;

            card.querySelector('.fin-goal-edit-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                openGoalSheet(goal);
            });

            card.querySelector('.fin-btn-deposit').addEventListener('click', (e) => {
                e.stopPropagation();
                openDepositSheet(goal);
            });

            UI.goalsList.appendChild(card);
        });
    };

    // ================= TRANSACTION FORM / SHEETS =================
    const setTxFormType = (type) => {
        UI.txCurrentType = type;
        if (type === 'expense') {
            UI.txTypeToggleExp.classList.add('active');
            UI.txTypeToggleInc.classList.remove('active');
        } else {
            UI.txTypeToggleInc.classList.add('active');
            UI.txTypeToggleExp.classList.remove('active');
        }

        const cats = state.categories.filter(c => c.type === UI.txCurrentType);
        if (cats.length > 0 && !cats.some(c => c.id === UI.txSelectedCatId)) {
            UI.txSelectedCatId = cats[0].id;
        }
        updateSelectedCategoryDisplay();
    };

    const updateSelectedCategoryDisplay = () => {
        const cat = getCategory(UI.txSelectedCatId);
        if (UI.catSelectedEmoji) UI.catSelectedEmoji.textContent = cat.emoji || '📁';
        if (UI.catSelectedName) UI.catSelectedName.textContent = cat.name || 'Оберіть категорію';
        if (UI.catVal) UI.catVal.value = cat.id;
    };

    const openCatPickerSheet = () => {
        Utils.vibrate(20);
        if (!UI.catPickerSheet || !UI.catPickerList) return;

        if (UI.catPickerTitle) {
            UI.catPickerTitle.textContent = UI.txCurrentType === 'income' ? 'Категорія доходу' : 'Категорія витрати';
        }

        UI.catPickerList.innerHTML = '';
        const cats = state.categories.filter(c => c.type === UI.txCurrentType);

        if (cats.length === 0) {
            UI.catPickerList.innerHTML = '<div style="text-align:center; padding:20px; color:var(--text-secondary);">Категорій не знайдено</div>';
        } else {
            cats.forEach(c => {
                const item = document.createElement('button');
                item.type = 'button';
                item.className = `fin-cat-picker-item ${UI.txSelectedCatId === c.id ? 'active' : ''}`;
                item.innerHTML = `
                    <div class="fin-cat-picker-item-left">
                        <span class="fin-cat-picker-item-emoji">${c.emoji || '📁'}</span>
                        <span class="fin-cat-picker-item-name">${Utils.escapeHTML(c.name)}</span>
                    </div>
                    <span class="fin-cat-picker-item-check">✓</span>
                `;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    UI.txSelectedCatId = c.id;
                    updateSelectedCategoryDisplay();
                    UI.catPickerSheet.classList.remove('open');
                });
                UI.catPickerList.appendChild(item);
            });
        }

        UI.catPickerSheet.classList.add('open');
    };

    const adjustAmountInputWidth = () => {
        if (!UI.txAmount) return;
        const len = (UI.txAmount.value || UI.txAmount.placeholder || '0.00').length;
        UI.txAmount.style.width = `${Math.max(len, 4)}ch`;
    };

    const openTxSheet = (tx = null) => {
        Utils.vibrate(20);
        UI.txForm.reset();

        const todayISO = getLocalDateISO();

        if (tx) {
            document.getElementById('fin-tx-sheet-title').textContent = 'Редагувати операцію';
            UI.txId.value = tx.id;
            UI.txAmount.value = tx.amount;
            UI.txDesc.value = tx.description || '';
            UI.txDate.value = tx.date || todayISO;
            UI.txSelectedCatId = tx.categoryId;
            setTxFormType(tx.type || 'expense');
            updateSelectedCategoryDisplay();
            if (UI.txBtnDelete) UI.txBtnDelete.style.display = 'inline-block';
        } else {
            document.getElementById('fin-tx-sheet-title').textContent = 'Нова операція';
            UI.txId.value = '';
            UI.txAmount.value = '';
            UI.txDesc.value = '';
            UI.txDate.value = todayISO;
            const defaultCat = state.categories.find(c => c.type === 'expense') || { id: 'food' };
            UI.txSelectedCatId = defaultCat.id;
            setTxFormType('expense');
            updateSelectedCategoryDisplay();
            if (UI.txBtnDelete) UI.txBtnDelete.style.display = 'none';
        }

        adjustAmountInputWidth();
        UI.txSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
        setTimeout(() => UI.txAmount.focus(), 250);
    };

    const handleTxSubmit = async (e) => {
        e.preventDefault();
        const amt = parseFloat(UI.txAmount.value);
        if (isNaN(amt) || amt <= 0) {
            Utils.toast('Будь ласка, вкажіть коректну суму', 'warning');
            return;
        }

        const existing = UI.txId.value ? state.transactions.find(t => t.id === UI.txId.value) : null;
        const id = UI.txId.value || Utils.generateId();
        const txObj = {
            id: id,
            type: UI.txCurrentType,
            amount: amt,
            categoryId: UI.txSelectedCatId,
            description: UI.txDesc.value.trim(),
            date: UI.txDate.value || getLocalDateISO(),
            createdAt: existing?.createdAt || Date.now()
        };

        try {
            await DB.transactions('readwrite', 'put', txObj);
            if (UI.txSheet) UI.txSheet.classList.remove('open');
            if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
            await loadData();
            renderActiveFinTab();
            closeTxSheetOnly();

            // Check budget threshold warning if expense
            if (txObj.type === 'expense') {
                checkBudgetThreshold(txObj.categoryId);
            }
        } catch (err) {
            console.error('Failed to save transaction:', err);
        }
    };

    const checkBudgetThreshold = (categoryId) => {
        const budget = state.budgets.find(b => b.categoryId === categoryId);
        if (!budget) return;

        const currentMonthExpenses = state.transactions
            .filter(t => t.type === 'expense' && t.categoryId === categoryId && isCurrentMonth(t.date))
            .reduce((s, t) => s + Number(t.amount), 0);

        const limit = Number(budget.monthlyLimit);
        if (limit > 0) {
            const pct = Math.round((currentMonthExpenses / limit) * 100);
            const cat = getCategory(categoryId);
            if (pct >= 100) {
                Utils.toast(`🚨 Перевищено ліміт на ${cat.emoji} ${cat.name} (${formatCurrency(currentMonthExpenses)} з ${formatCurrency(limit)})`, 'danger');
            } else if (pct >= 80) {
                Utils.toast(`⚠️ Ліміт на ${cat.emoji} ${cat.name} використано на ${pct}% (${formatCurrency(currentMonthExpenses)} з ${formatCurrency(limit)})`, 'warning');
            }
        }
    };

    const handleTxDelete = async () => {
        const id = UI.txId.value;
        if (!id) return;
        const ok = await Utils.confirm({
            title: 'Видалити операцію?',
            text: 'Цю операцію буде видалено без можливості відновлення.'
        });
        if (!ok) return;
        await DB.transactions('readwrite', 'delete', id);
        Utils.vibrate(25);
        Utils.toast('Операцію видалено');
        if (UI.txSheet) UI.txSheet.classList.remove('open');
        if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
        await loadData();
        renderActiveFinTab();
        closeTxSheetOnly();
    };

    const confirmDeleteTx = async (id) => {
        if (!id) return;
        const ok = await Utils.confirm({
            title: 'Видалити операцію?',
            text: 'Цю операцію буде видалено без можливості відновлення.'
        });
        if (!ok) return;
        await DB.transactions('readwrite', 'delete', id);
        Utils.vibrate(25);
        Utils.toast('Операцію видалено');
        await loadData();
        renderActiveFinTab();
    };

    // ================= BUDGET SHEET =================
    const openBudgetSheet = (budget = null) => {
        Utils.vibrate(20);
        UI.budgetForm.reset();

        // Populate categories dropdown with expenses
        if (UI.budgetCatSelect) {
            UI.budgetCatSelect.innerHTML = '';
            state.categories.filter(c => c.type === 'expense').forEach(c => {
                const opt = document.createElement('option');
                opt.value = c.id;
                opt.textContent = `${c.emoji} ${c.name}`;
                UI.budgetCatSelect.appendChild(opt);
            });
        }

        if (budget) {
            document.getElementById('fin-budget-sheet-title').textContent = 'Редагувати бюджет';
            UI.budgetId.value = budget.id;
            UI.budgetCatSelect.value = budget.categoryId;
            UI.budgetLimit.value = budget.monthlyLimit;
            if (UI.budgetBtnDelete) UI.budgetBtnDelete.style.display = 'inline-block';
        } else {
            document.getElementById('fin-budget-sheet-title').textContent = 'Встановити бюджет';
            UI.budgetId.value = '';
            UI.budgetLimit.value = '';
            if (UI.budgetBtnDelete) UI.budgetBtnDelete.style.display = 'none';
        }

        UI.budgetSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const handleBudgetSubmit = async (e) => {
        e.preventDefault();
        const limit = parseFloat(UI.budgetLimit.value);
        if (isNaN(limit) || limit <= 0) return;

        const id = UI.budgetId.value || 'budget_' + UI.budgetCatSelect.value;
        const budgetObj = {
            id: id,
            categoryId: UI.budgetCatSelect.value,
            monthlyLimit: limit,
            updatedAt: Date.now()
        };

        await DB.budgets('readwrite', 'put', budgetObj);
        closeAllFinanceSheets();
        await loadData();
        renderActiveFinTab();
    };

    const handleBudgetDelete = async () => {
        const id = UI.budgetId.value;
        if (!id) return;
        const ok = await Utils.confirm({
            title: 'Видалити бюджет?',
            text: 'Ліміт витрат для цієї категорії буде видалено.'
        });
        if (ok) {
            await DB.budgets('readwrite', 'delete', id);
            closeAllFinanceSheets();
            await loadData();
            renderActiveFinTab();
            Utils.toast('Бюджет видалено');
        }
    };

    // ================= SAVINGS GOAL SHEET =================
    const openGoalSheet = (goal = null) => {
        Utils.vibrate(20);
        UI.goalForm.reset();

        if (goal) {
            document.getElementById('fin-goal-sheet-title').textContent = 'Редагувати ціль';
            UI.goalId.value = goal.id;
            UI.goalTitle.value = goal.name;
            UI.goalTarget.value = goal.targetAmount;
            UI.goalCurrent.value = goal.currentAmount || 0;
            UI.goalDeadline.value = goal.deadline || '';
            if (UI.goalBtnDelete) UI.goalBtnDelete.style.display = 'inline-block';
        } else {
            document.getElementById('fin-goal-sheet-title').textContent = 'Нова ціль заощаджень';
            UI.goalId.value = '';
            UI.goalCurrent.value = 0;
            if (UI.goalBtnDelete) UI.goalBtnDelete.style.display = 'none';
        }

        UI.goalSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const handleGoalSubmit = async (e) => {
        e.preventDefault();
        const target = parseFloat(UI.goalTarget.value);
        const current = parseFloat(UI.goalCurrent.value) || 0;
        const name = UI.goalTitle.value.trim();
        if (!name || isNaN(target) || target <= 0) return;

        const id = UI.goalId.value || Utils.generateId();
        const goalObj = {
            id: id,
            name: name,
            targetAmount: target,
            currentAmount: current,
            deadline: UI.goalDeadline.value || null,
            createdAt: Date.now()
        };

        await DB.savingsGoals('readwrite', 'put', goalObj);
        closeAllFinanceSheets();
        await loadData();
        renderActiveFinTab();
    };

    const handleGoalDelete = async () => {
        const id = UI.goalId.value;
        if (!id) return;
        const ok = await Utils.confirm({
            title: 'Видалити ціль?',
            text: 'Ціль заощаджень буде видалено назавжди.'
        });
        if (ok) {
            await DB.savingsGoals('readwrite', 'delete', id);
            closeAllFinanceSheets();
            await loadData();
            renderActiveFinTab();
            Utils.toast('Ціль видалено');
        }
    };

    // ================= QUICK DEPOSIT SHEET =================
    const openDepositSheet = (goal) => {
        Utils.vibrate(20);
        UI.depositForm.reset();
        UI.depositGoalId.value = goal.id;
        UI.depositGoalName.textContent = `Ціль: «${goal.name}» (зараз: ${formatCurrency(goal.currentAmount || 0)} з ${formatCurrency(goal.targetAmount)})`;
        UI.depositAmount.value = 500;

        UI.depositSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const handleDepositSubmit = async (e) => {
        e.preventDefault();
        const amt = parseFloat(UI.depositAmount.value);
        const goalId = UI.depositGoalId.value;
        if (isNaN(amt) || amt <= 0 || !goalId) return;

        const goal = state.goals.find(g => g.id === goalId);
        if (!goal) return;

        goal.currentAmount = (Number(goal.currentAmount) || 0) + amt;
        await DB.savingsGoals('readwrite', 'put', goal);

        closeAllFinanceSheets();
        await loadData();
        renderActiveFinTab();
    };

    // ================= DATE FILTER SHEET (Item 5) =================
    const openDateFilterSheet = () => {
        Utils.vibrate(20);
        if (!UI.dateFilterSheet) return;
        UI.dateOptBtns.forEach(btn => {
            if (btn.getAttribute('data-date') === state.txDateFilter) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
        UI.dateFilterSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const setDateFilter = (val) => {
        state.txDateFilter = val;
        const labels = {
            today: 'Сьогодні',
            week: 'Тиждень',
            month: 'Місяць',
            all: 'Всі'
        };
        if (UI.filterBadge) {
            UI.filterBadge.textContent = labels[val] || 'Період';
        }
        if (UI.dateFilterSheet) UI.dateFilterSheet.classList.remove('open');
        if (UI.overlay) UI.overlay.classList.remove('open');
        Utils.vibrate(15);
        renderTransactions();
    };

    // ================= FINANCE SETTINGS & CATEGORIES MANAGER (Item 6 & 8) =================
    const FIN_COLOR_PRESETS = ['#b388ff', '#ff80ab', '#ff9e80', '#ffd180', '#ccff90', '#a7ffeb', '#80d8ff', '#82b1ff', '#FF7043', '#26A69A', '#AB47BC', '#66BB6A'];
    let currentCatMgrType = 'expense';

    const renderFinanceSettings = () => {
        syncFinTheme();
        updateFinanceSettingsArchiveMeta();
    };

    const updateFinanceSettingsArchiveMeta = () => {
        if (!UI.settingsArchiveDesc) return;
        const count = state.transactions.length;
        if (count === 0) {
            UI.settingsArchiveDesc.textContent = 'Операцій ще немає';
            return;
        }
        let incTotal = 0;
        let expTotal = 0;
        state.transactions.forEach(t => {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income') incTotal += amt;
            else expTotal += amt;
        });
        UI.settingsArchiveDesc.textContent = `Операцій: ${count} · Витрати: ${formatCurrency(expTotal)} · Доходи: ${formatCurrency(incTotal)}`;
    };

    // ================= FINANCE ARCHIVE SHEET =================
    const openFinanceArchive = () => {
        Utils.vibrate(20);
        state.archiveOpen = true;
        state.archiveMonth = 'all';
        state.archiveType = 'all';
        state.archiveCat = 'all';
        state.archiveSearch = '';
        if (UI.archiveSearch) UI.archiveSearch.value = '';
        if (UI.archiveSearchClear) UI.archiveSearchClear.style.display = 'none';
        renderFinanceArchive();
        if (UI.archiveSheet) UI.archiveSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const closeFinanceArchive = () => {
        state.archiveOpen = false;
        if (UI.txSheet) UI.txSheet.classList.remove('open');
        if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
        if (UI.archiveSheet) UI.archiveSheet.classList.remove('open');
        if (UI.overlay) UI.overlay.classList.remove('open');
    };

    const getArchiveMonthStats = () => {
        const monthCounts = {};
        state.transactions.forEach(t => {
            const key = getMonthKey(t.date);
            monthCounts[key] = (monthCounts[key] || 0) + 1;
        });
        const sortedMonths = Object.keys(monthCounts)
            .filter(k => k !== 'unknown')
            .sort((a, b) => b.localeCompare(a));
        if (monthCounts.unknown) sortedMonths.push('unknown');
        return { monthCounts, sortedMonths };
    };

    const renderArchivePeriods = (sortedMonths, monthCounts) => {
        if (!UI.archivePeriods) return;
        UI.archivePeriods.innerHTML = '';

        const pills = [
            { key: 'all', label: 'Весь час', count: state.transactions.length },
            ...sortedMonths.map(k => ({ key: k, label: formatMonthLabel(k), count: monthCounts[k] }))
        ];

        pills.forEach(p => {
            const btn = document.createElement('button');
            btn.type = 'button';
            const isActive = state.archiveMonth === p.key;
            btn.className = `fin-archive-period-pill${isActive ? ' active' : ''}`;
            btn.setAttribute('data-month', p.key);
            btn.setAttribute('role', 'tab');
            btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
            btn.innerHTML = `<span>${Utils.escapeHTML(p.label)}</span><span class="fin-archive-pill-count">${p.count}</span>`;
            btn.addEventListener('click', () => {
                state.archiveMonth = p.key;
                state.archiveCat = 'all';
                Utils.vibrate(15);
                renderFinanceArchive();
            });
            UI.archivePeriods.appendChild(btn);
        });

        requestAnimationFrame(() => {
            const activePill = UI.archivePeriods.querySelector('.fin-archive-period-pill.active');
            if (activePill && typeof activePill.scrollIntoView === 'function') {
                activePill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
            }
        });
    };

    const renderArchiveSummary = (periodTx, validMonthCount) => {
        let incTotal = 0;
        let expTotal = 0;
        let expCount = 0;

        periodTx.forEach(t => {
            const amt = Number(t.amount) || 0;
            if (t.type === 'income') {
                incTotal += amt;
            } else {
                expTotal += amt;
                expCount++;
            }
        });

        const netBalance = incTotal - expTotal;
        if (UI.archiveIncome) UI.archiveIncome.textContent = '+' + formatCurrency(incTotal);
        if (UI.archiveExpense) UI.archiveExpense.textContent = '-' + formatCurrency(expTotal);
        if (UI.archiveBalance) {
            UI.archiveBalance.textContent = (netBalance > 0 ? '+' : '') + formatCurrency(netBalance);
            UI.archiveBalance.classList.toggle('positive', netBalance > 0);
            UI.archiveBalance.classList.toggle('negative', netBalance < 0);
        }

        if (UI.archiveMeta) {
            if (state.archiveMonth === 'all') {
                const avgPart = validMonthCount > 0
                    ? ` · Сер. витрати/міс: ${formatCurrency(expTotal / validMonthCount)}`
                    : '';
                UI.archiveMeta.textContent = `${periodTx.length} операцій · ${validMonthCount} міс.${avgPart}`;
            } else {
                const avgCheck = expCount > 0
                    ? ` · Сер. чек витрат: ${formatCurrency(expTotal / expCount)}`
                    : '';
                UI.archiveMeta.textContent = `${periodTx.length} операцій${avgCheck}`;
            }
        }
    };

    const renderArchiveTopCategories = (periodTx) => {
        if (!UI.archiveTopSection || !UI.archiveTopCats) return;

        const targetType = state.archiveType === 'income' ? 'income' : 'expense';
        if (UI.archiveTopLabel) {
            UI.archiveTopLabel.textContent = targetType === 'income'
                ? 'Топ категорії доходів'
                : 'Топ категорії витрат';
        }

        const catMap = {};
        let totalAmt = 0;
        periodTx.forEach(t => {
            if (t.type !== targetType) return;
            const amt = Number(t.amount) || 0;
            catMap[t.categoryId] = (catMap[t.categoryId] || 0) + amt;
            totalAmt += amt;
        });

        const sortedCats = Object.keys(catMap)
            .sort((a, b) => catMap[b] - catMap[a])
            .slice(0, 5);

        if (sortedCats.length === 0 || totalAmt <= 0) {
            UI.archiveTopSection.style.display = 'none';
            UI.archiveTopCats.innerHTML = '';
            return;
        }

        UI.archiveTopSection.style.display = 'flex';
        UI.archiveTopCats.innerHTML = '';

        sortedCats.forEach(catId => {
            const cat = getCategory(catId);
            const amt = catMap[catId];
            const pct = Math.round((amt / totalAmt) * 100);
            const isSelected = state.archiveCat === catId;

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `fin-archive-top-item${isSelected ? ' active' : ''}`;
            btn.innerHTML = `
                <div class="fin-archive-top-row">
                    <span class="fin-archive-top-name">
                        <span>${cat.emoji || '📂'}</span>
                        <span>${Utils.escapeHTML(cat.name)}</span>
                    </span>
                    <span class="fin-archive-top-val">${formatCurrency(amt)} <em>(${pct}%)</em></span>
                </div>
                <div class="fin-top-bar-bg">
                    <div class="fin-top-bar-fill" style="width: ${pct}%; background: ${cat.color || 'var(--primary-color)'};"></div>
                </div>
            `;
            btn.addEventListener('click', () => {
                state.archiveCat = isSelected ? 'all' : catId;
                Utils.vibrate(12);
                renderFinanceArchive();
            });
            UI.archiveTopCats.appendChild(btn);
        });
    };

    const createArchiveTxRow = (tx, showDateInMeta) => {
        const cat = getCategory(tx.categoryId);
        const isExp = tx.type === 'expense';
        const sign = isExp ? '-' : '+';
        const descText = tx.description
            ? (showDateInMeta ? `${formatShortDate(tx.date)} · ${tx.description}` : tx.description)
            : (showDateInMeta ? formatShortDate(tx.date) : (isExp ? 'Витрата' : 'Дохід'));

        const row = document.createElement('div');
        row.className = 'fin-archive-tx-item';
        row.innerHTML = `
            <div class="fin-archive-tx-left">
                <div class="fin-archive-tx-badge" style="background: ${cat.color || '#8D6E63'}22; color: ${cat.color || '#8D6E63'};">
                    ${cat.emoji || '📂'}
                </div>
                <div class="fin-archive-tx-info">
                    <span class="fin-archive-tx-cat">${Utils.escapeHTML(cat.name)}</span>
                    <span class="fin-archive-tx-desc">${Utils.escapeHTML(descText)}</span>
                </div>
            </div>
            <div class="fin-archive-tx-right">
                <span class="fin-archive-tx-amount ${isExp ? 'expense' : 'income'}">${sign}${formatCurrency(tx.amount)}</span>
                <div class="fin-archive-tx-actions">
                    <button type="button" class="icon-btn fin-archive-edit-btn" title="Редагувати" aria-label="Редагувати операцію">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                    <button type="button" class="icon-btn fin-archive-del-btn" title="Видалити" aria-label="Видалити операцію">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            </div>
        `;

        row.addEventListener('click', () => openTxSheet(tx));
        row.querySelector('.fin-archive-edit-btn').addEventListener('click', (e) => {
            e.stopPropagation();
            openTxSheet(tx);
        });
        row.querySelector('.fin-archive-del-btn').addEventListener('click', async (e) => {
            e.stopPropagation();
            const ok = await Utils.confirm({
                title: 'Видалити операцію?',
                text: 'Видалити цю операцію з історії?'
            });
            if (ok) {
                await DB.transactions('readwrite', 'delete', tx.id);
                Utils.vibrate(25);
                await loadData();
                renderActiveFinTab();
                renderFinanceArchive();
                Utils.toast('Операцію видалено');
            }
        });

        return row;
    };

    const renderArchiveList = (filteredTx) => {
        if (!UI.archiveList) return;
        UI.archiveList.innerHTML = '';

        if (state.transactions.length === 0) {
            UI.archiveList.innerHTML = `
                <div class="fin-archive-empty">
                    <div class="fin-archive-empty-icon">🗂️</div>
                    <p class="fin-archive-empty-title">Фінансова історія порожня</p>
                    <p class="fin-archive-empty-sub">Додавайте доходи й витрати, щоб переглядати їх за будь-який місяць або за весь час</p>
                </div>
            `;
            return;
        }

        if (filteredTx.length === 0) {
            UI.archiveList.innerHTML = `
                <div class="fin-archive-empty">
                    <div class="fin-archive-empty-icon">🔍</div>
                    <p class="fin-archive-empty-title">За обраними фільтрами операцій не знайдено</p>
                    <p class="fin-archive-empty-sub">Спробуйте змінити період, категорію або пошуковий запит</p>
                    <button type="button" class="fin-btn-secondary fin-archive-reset-btn">Скинути фільтри</button>
                </div>
            `;
            const resetBtn = UI.archiveList.querySelector('.fin-archive-reset-btn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    state.archiveType = 'all';
                    state.archiveCat = 'all';
                    state.archiveSearch = '';
                    if (UI.archiveSearch) UI.archiveSearch.value = '';
                    renderFinanceArchive();
                });
            }
            return;
        }

        const isAllMonths = state.archiveMonth === 'all';
        const groups = {};
        filteredTx.forEach(tx => {
            const key = isAllMonths ? getMonthKey(tx.date) : (tx.date || 'unknown');
            if (!groups[key]) groups[key] = [];
            groups[key].push(tx);
        });

        const sortedKeys = Object.keys(groups).sort((a, b) => {
            if (a === 'unknown') return 1;
            if (b === 'unknown') return -1;
            return b.localeCompare(a);
        });

        sortedKeys.forEach(groupKey => {
            const items = groups[groupKey];
            let gInc = 0;
            let gExp = 0;
            items.forEach(tx => {
                const amt = Number(tx.amount) || 0;
                if (tx.type === 'income') gInc += amt;
                else gExp += amt;
            });

            const groupEl = document.createElement('div');
            groupEl.className = 'fin-archive-group';

            const titleText = isAllMonths ? formatMonthLabel(groupKey) : formatFullDate(groupKey);
            let totalsHtml = '';
            if (gExp > 0) totalsHtml += `<span class="fin-archive-group-exp">-${formatCurrency(gExp)}</span>`;
            if (gInc > 0) totalsHtml += `<span class="fin-archive-group-inc">+${formatCurrency(gInc)}</span>`;

            groupEl.innerHTML = `
                <div class="fin-archive-group-header">
                    <span class="fin-archive-group-title">${Utils.escapeHTML(titleText)}</span>
                    <span class="fin-archive-group-totals">${totalsHtml}</span>
                </div>
            `;

            items.forEach(tx => {
                groupEl.appendChild(createArchiveTxRow(tx, isAllMonths));
            });

            UI.archiveList.appendChild(groupEl);
        });
    };

    const renderFinanceArchive = () => {
        const { monthCounts, sortedMonths } = getArchiveMonthStats();
        if (state.archiveMonth !== 'all' && !monthCounts[state.archiveMonth]) {
            state.archiveMonth = 'all';
        }

        renderArchivePeriods(sortedMonths, monthCounts);

        if (UI.archivePeriodBadge) {
            UI.archivePeriodBadge.textContent = state.archiveMonth === 'all'
                ? 'Весь час'
                : formatMonthLabel(state.archiveMonth);
        }

        const periodTx = state.archiveMonth === 'all'
            ? state.transactions
            : state.transactions.filter(t => getMonthKey(t.date) === state.archiveMonth);

        const validMonthCount = sortedMonths.filter(k => k !== 'unknown').length;
        renderArchiveSummary(periodTx, validMonthCount);
        renderArchiveTopCategories(periodTx);

        UI.archiveTypeTabs.forEach(tab => {
            tab.classList.toggle('active', tab.getAttribute('data-archive-type') === state.archiveType);
        });

        if (UI.archiveCatChip && UI.archiveCatChipLabel) {
            if (state.archiveCat !== 'all') {
                const cat = getCategory(state.archiveCat);
                UI.archiveCatChipLabel.textContent = `Категорія: ${cat.emoji || '📂'} ${cat.name}`;
                UI.archiveCatChip.style.display = 'inline-flex';
            } else {
                UI.archiveCatChip.style.display = 'none';
            }
        }

        if (UI.archiveSearchClear) {
            UI.archiveSearchClear.style.display = state.archiveSearch ? 'inline-flex' : 'none';
        }

        let filtered = periodTx;
        if (state.archiveType !== 'all') {
            filtered = filtered.filter(t => t.type === state.archiveType);
        }
        if (state.archiveCat !== 'all') {
            filtered = filtered.filter(t => t.categoryId === state.archiveCat);
        }
        if (state.archiveSearch) {
            filtered = filtered.filter(t => {
                const cat = getCategory(t.categoryId);
                const desc = (t.description || '').toLowerCase();
                const catName = (cat.name || '').toLowerCase();
                const amtStr = String(t.amount || '');
                const dateRaw = (t.date || '').toLowerCase();
                const dateShort = formatShortDate(t.date).toLowerCase();
                const dateFull = formatFullDate(t.date).toLowerCase();
                return desc.includes(state.archiveSearch) ||
                    catName.includes(state.archiveSearch) ||
                    amtStr.includes(state.archiveSearch) ||
                    dateRaw.includes(state.archiveSearch) ||
                    dateShort.includes(state.archiveSearch) ||
                    dateFull.includes(state.archiveSearch);
            });
        }

        renderArchiveList(filtered);
    };

    const syncFinTheme = () => {
        if (UI.finThemeToggle) {
            UI.finThemeToggle.checked = !document.body.classList.contains('light-theme');
        }
    };

    const openCategoriesManagerSheet = () => {
        Utils.vibrate(20);
        renderCategoriesManagerList();
        UI.categoriesSheet.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    let finCatDraggingEl = null;
    let finCatPlaceholder = null;
    let finCatDragStartY = 0;
    let finCatDragStartTop = 0;

    const startFinCatDrag = (e, li, initialX, initialY) => {
        if (e.target && e.target.closest && e.target.closest('.icon-btn')) return;
        if (e.cancelable && e.preventDefault) e.preventDefault();

        finCatDraggingEl = li;
        const rect = li.getBoundingClientRect();
        finCatDragStartY = initialY !== undefined ? initialY : (e.type === 'touchstart' || (e.touches && e.touches[0]) ? e.touches[0].clientY : e.clientY);
        finCatDragStartTop = rect.top;

        finCatPlaceholder = document.createElement('li');
        finCatPlaceholder.className = 'todo-item placeholder';
        finCatPlaceholder.style.height = `${rect.height}px`;

        li.parentNode.insertBefore(finCatPlaceholder, li);

        li.classList.add('is-dragging');
        li.style.position = 'fixed';
        li.style.width = `${rect.width}px`;
        li.style.top = `${rect.top}px`;
        li.style.left = `${rect.left}px`;
        li.style.zIndex = '10000';
        li.style.transition = 'none';
        li.style.pointerEvents = 'none';

        const appContainer = document.querySelector('.app-container') || document.body;
        appContainer.appendChild(li);

        document.addEventListener('mousemove', onFinCatDragMove, { passive: false });
        document.addEventListener('touchmove', onFinCatDragMove, { passive: false });
        document.addEventListener('mouseup', onFinCatDragEnd);
        document.addEventListener('touchend', onFinCatDragEnd);
        document.addEventListener('touchcancel', onFinCatDragEnd);
    };

    const onFinCatDragMove = (e) => {
        if (!finCatDraggingEl) return;
        if (e.cancelable) e.preventDefault();
        const clientY = e.type.startsWith('touch') ? (e.touches && e.touches[0] ? e.touches[0].clientY : 0) : e.clientY;
        const clientX = e.type.startsWith('touch') ? (e.touches && e.touches[0] ? e.touches[0].clientX : 0) : e.clientX;

        const deltaY = clientY - finCatDragStartY;
        finCatDraggingEl.style.top = `${finCatDragStartTop + deltaY}px`;

        const elUnder = document.elementFromPoint(clientX, clientY);
        if (!elUnder) return;
        const targetLi = elUnder.closest('#fin-categories-list li.todo-item:not(.is-dragging)');
        if (targetLi && targetLi !== finCatPlaceholder) {
            const rect = targetLi.getBoundingClientRect();
            const mid = rect.top + rect.height / 2;
            if (clientY < mid) {
                targetLi.parentNode.insertBefore(finCatPlaceholder, targetLi);
            } else {
                targetLi.parentNode.insertBefore(finCatPlaceholder, targetLi.nextSibling);
            }
        }
    };

    const onFinCatDragEnd = async () => {
        if (!finCatDraggingEl) return;

        document.removeEventListener('mousemove', onFinCatDragMove);
        document.removeEventListener('touchmove', onFinCatDragMove);
        document.removeEventListener('mouseup', onFinCatDragEnd);
        document.removeEventListener('touchend', onFinCatDragEnd);
        document.removeEventListener('touchcancel', onFinCatDragEnd);

        if (finCatPlaceholder && finCatPlaceholder.parentNode) {
            finCatPlaceholder.parentNode.insertBefore(finCatDraggingEl, finCatPlaceholder);
            finCatPlaceholder.remove();
        }

        finCatDraggingEl.classList.remove('is-dragging');
        finCatDraggingEl.style.position = '';
        finCatDraggingEl.style.width = '';
        finCatDraggingEl.style.top = '';
        finCatDraggingEl.style.left = '';
        finCatDraggingEl.style.zIndex = '';
        finCatDraggingEl.style.transition = '';
        finCatDraggingEl.style.pointerEvents = '';

        const listItems = Array.from(UI.categoriesList.querySelectorAll('li.todo-item:not(.placeholder)'));
        if (DB.instance && listItems.length > 0) {
            const tx = DB.instance.transaction(['finCategories'], 'readwrite');
            const store = tx.objectStore('finCategories');
            for (let i = 0; i < listItems.length; i++) {
                const catId = listItems[i].getAttribute('data-id');
                const catObj = state.categories.find(c => c.id === catId);
                if (catObj) {
                    catObj.order = i * 1000;
                    store.put(catObj);
                }
            }
            await new Promise((res, rej) => {
                tx.oncomplete = res;
                tx.onerror = () => rej(tx.error);
            });
        }

        finCatDraggingEl = null;
        finCatPlaceholder = null;

        await loadData();
        renderCategoriesManagerList();
        renderActiveFinTab();
    };

    const renderCategoriesManagerList = () => {
        if (!UI.categoriesList) return;
        UI.categoriesList.innerHTML = '';
        const cats = state.categories.filter(c => c.type === currentCatMgrType);

        if (cats.length === 0) {
            UI.categoriesList.innerHTML = '<li style="text-align:center; padding:20px; color:var(--text-secondary); list-style:none;">Немає категорій</li>';
            return;
        }

        cats.forEach(cat => {
            const li = document.createElement('li');
            li.className = 'todo-item';
            li.setAttribute('data-id', cat.id);
            li.style.borderLeft = `4px solid ${cat.color || '#b388ff'}`;
            li.style.padding = '12px 16px';
            li.style.display = 'flex';
            li.style.alignItems = 'center';
            li.style.justifyContent = 'space-between';
            li.style.cursor = 'grab';

            // Drag handling (both touch long-press and desktop mouse)
            let touchTimer = null;
            let touchMoved = false;

            const onTouchStart = (e) => {
                if (e.target.closest('.icon-btn')) return;
                touchMoved = false;
                const touch = e.touches[0];
                const cx = touch ? touch.clientX : 0;
                const cy = touch ? touch.clientY : 0;

                touchTimer = setTimeout(() => {
                    if (touchMoved) return;
                    Utils.vibrate(50);
                    startFinCatDrag(e, li, cx, cy);
                }, 350);
            };

            const cancelTouch = () => {
                if (touchTimer) {
                    clearTimeout(touchTimer);
                    touchTimer = null;
                }
            };

            li.addEventListener('touchstart', onTouchStart, { passive: true });
            li.addEventListener('touchmove', () => {
                touchMoved = true;
                cancelTouch();
            }, { passive: true });
            li.addEventListener('touchend', cancelTouch);
            li.addEventListener('touchcancel', cancelTouch);

            // Desktop Mouse drag
            li.addEventListener('mousedown', (e) => {
                if (e.target.closest('.icon-btn') || e.button !== 0) return;
                const startX = e.clientX;
                const startY = e.clientY;

                const onInitialMouseMove = (me) => {
                    const dist = Math.hypot(me.clientX - startX, me.clientY - startY);
                    if (dist > 5) {
                        cleanupMouseInit();
                        startFinCatDrag(me, li, startX, startY);
                    }
                };

                const cleanupMouseInit = () => {
                    document.removeEventListener('mousemove', onInitialMouseMove);
                    document.removeEventListener('mouseup', cleanupMouseInit);
                };

                document.addEventListener('mousemove', onInitialMouseMove);
                document.addEventListener('mouseup', cleanupMouseInit);
            });

            li.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px; pointer-events:none;">
                    <span style="font-size:22px;">${cat.emoji || '📁'}</span>
                    <span style="font-weight:600; font-size:15px; color:var(--text-primary);">${Utils.escapeHTML(cat.name)}</span>
                </div>
                <div class="task-actions" style="display:flex; align-items:center; gap:6px;">
                    <button class="icon-btn fin-edit-cat-btn" data-id="${cat.id}" title="Редагувати" style="padding:6px;">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="icon-btn fin-del-cat-btn" data-id="${cat.id}" title="Видалити" style="color:var(--danger-color); padding:6px;">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"></polyline>
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                        </svg>
                    </button>
                </div>
            `;

            const editBtn = li.querySelector('.fin-edit-cat-btn');
            const delBtn = li.querySelector('.fin-del-cat-btn');

            ['mousedown', 'touchstart', 'mouseup', 'touchend', 'click'].forEach(evt => {
                editBtn.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
                delBtn.addEventListener(evt, (e) => e.stopPropagation(), { passive: true });
            });

            editBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                openEditCategorySheet(cat);
            });

            delBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                await deleteFinanceCategory(cat.id);
            });

            UI.categoriesList.appendChild(li);
        });
    };

    const openEditCategorySheet = (cat) => {
        Utils.vibrate(20);
        UI.categoryForm.reset();
        UI.categoryId.value = cat.id;
        UI.categoryName.value = cat.name;
        UI.categoryEmoji.value = cat.emoji || '📁';
        UI.categoryTypeVal.value = cat.type || currentCatMgrType;
        if ((cat.type || currentCatMgrType) === 'expense') {
            UI.categoryFormTypeExp.classList.add('active');
            UI.categoryFormTypeInc.classList.remove('active');
        } else {
            UI.categoryFormTypeInc.classList.add('active');
            UI.categoryFormTypeExp.classList.remove('active');
        }
        UI.categoryColorVal.value = cat.color || FIN_COLOR_PRESETS[0];
        const titleEl = document.getElementById('fin-category-form-title');
        if (titleEl) titleEl.textContent = 'Редагувати категорію';
        renderFinColorPicker();
        UI.categoryFormSheet.classList.add('open');
    };

    const openAddCategorySheet = () => {
        Utils.vibrate(20);
        UI.categoryForm.reset();
        UI.categoryId.value = '';
        UI.categoryTypeVal.value = currentCatMgrType;
        if (currentCatMgrType === 'expense') {
            UI.categoryFormTypeExp.classList.add('active');
            UI.categoryFormTypeInc.classList.remove('active');
        } else {
            UI.categoryFormTypeInc.classList.add('active');
            UI.categoryFormTypeExp.classList.remove('active');
        }
        UI.categoryColorVal.value = FIN_COLOR_PRESETS[0];
        const titleEl = document.getElementById('fin-category-form-title');
        if (titleEl) titleEl.textContent = 'Створити категорію';
        renderFinColorPicker();
        UI.categoryFormSheet.classList.add('open');
    };

    const renderFinColorPicker = () => {
        if (!UI.categoryColorPicker) return;
        UI.categoryColorPicker.innerHTML = '';
        FIN_COLOR_PRESETS.forEach(hex => {
            const circle = document.createElement('div');
            circle.className = `color-option ${UI.categoryColorVal.value === hex ? 'selected' : ''}`;
            circle.style.backgroundColor = hex;
            circle.addEventListener('click', () => {
                UI.categoryColorVal.value = hex;
                UI.categoryColorPicker.querySelectorAll('.color-option').forEach(c => c.classList.remove('selected'));
                circle.classList.add('selected');
            });
            UI.categoryColorPicker.appendChild(circle);
        });
    };

    const handleCategoryFormSubmit = async (e) => {
        e.preventDefault();
        const name = UI.categoryName.value.trim();
        if (!name) return;
        const id = UI.categoryId.value || ('fin_cat_' + Date.now());
        const emoji = UI.categoryEmoji.value.trim() || '📁';
        const color = UI.categoryColorVal.value || '#b388ff';
        const type = UI.categoryTypeVal.value || currentCatMgrType;

        const existingCat = UI.categoryId.value ? state.categories.find(c => c.id === id) : null;
        let order;
        if (existingCat && existingCat.order !== undefined) {
            order = existingCat.order;
        } else {
            const sameTypeCats = state.categories.filter(c => c.type === type);
            const maxOrder = sameTypeCats.reduce((max, c) => Math.max(max, c.order ?? 0), 0);
            order = maxOrder + 1000;
        }

        const newCat = { id, name, emoji, color, type, order };
        await DB.finCategories('readwrite', 'put', newCat);
        await loadData();
        renderCategoriesManagerList();
        renderActiveFinTab();
        Utils.vibrate(25);
        UI.categoryFormSheet.classList.remove('open');
    };

    const deleteFinanceCategory = async (id) => {
        const cat = state.categories.find(c => c.id === id);
        const name = cat ? cat.name : '';
        const ok = await Utils.confirm({
            title: 'Видалити категорію?',
            text: `Категорія «${name}» буде видалена.`
        });
        if (ok) {
            await DB.finCategories('readwrite', 'delete', id);
            await loadData();
            renderCategoriesManagerList();
            renderActiveFinTab();
            Utils.vibrate(25);
            Utils.toast('Категорію видалено');
        }
    };

    const handleResetData = async () => {
        const ok = await Utils.confirm({
            title: 'Очистити історію?',
            text: 'Справді видалити всі записи про операції? Бюджети та цілі збережуться.'
        });
        if (ok) {
            const txs = await DB.transactions('readonly', 'getAll');
            for (const tx of txs) {
                await DB.transactions('readwrite', 'delete', tx.id);
            }
            await loadData();
            renderActiveFinTab();
            Utils.toast('Історію операцій очищено.');
        }
    };

    const closeTxSheetOnly = () => {
        if (UI.txSheet) UI.txSheet.classList.remove('open');
        if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
        if (state.archiveOpen) {
            if (UI.overlay) UI.overlay.classList.add('open');
            renderFinanceArchive();
        } else {
            closeAllFinanceSheets();
        }
    };

    const closeAllFinanceSheets = () => {
        state.archiveOpen = false;
        if (UI.txSheet) UI.txSheet.classList.remove('open');
        if (UI.budgetSheet) UI.budgetSheet.classList.remove('open');
        if (UI.goalSheet) UI.goalSheet.classList.remove('open');
        if (UI.depositSheet) UI.depositSheet.classList.remove('open');
        if (UI.dateFilterSheet) UI.dateFilterSheet.classList.remove('open');
        if (UI.catPickerSheet) UI.catPickerSheet.classList.remove('open');
        if (UI.categoriesSheet) UI.categoriesSheet.classList.remove('open');
        if (UI.categoryFormSheet) UI.categoryFormSheet.classList.remove('open');
        if (UI.archiveSheet) UI.archiveSheet.classList.remove('open');
        if (UI.overlay && state.active) {
            UI.overlay.classList.remove('open');
        }
    };

    // Reload finance data on cloud sync
    window.addEventListener('app:data-synced', async () => {
        try {
            await loadData();
            if (state.active) {
                renderActiveFinTab();
            }
            if (state.archiveOpen) {
                renderFinanceArchive();
            }
        } catch (err) {
            console.error('[Finance] Reload after sync failed:', err);
        }
    });

    // Public API
    return {
        init,
        open: openFinance,
        close: (opts) => closeFinance(opts),
        toggle: () => (state.active ? closeFinance() : openFinance()),
        render: renderActiveFinTab,
        isActive: () => state.active,
        switchTab: switchFinTab,
        openArchive: openFinanceArchive
    };
})();

window.FinanceApp = FinanceApp;

// Initialize when DOM and DB are ready
if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            FinanceApp.init();
        }, 150);
    });
} else {
    setTimeout(() => {
        FinanceApp.init();
    }, 150);
}
