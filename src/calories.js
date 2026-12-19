/* =========================================================
   CALORIES TRACKER MODULE («Таблиця калорійності» inspired)
   Independent 3rd mode alongside Todo & Finance
   ========================================================= */

const CaloriesApp = (() => {
    // ================= FALLBACK DATA & HELPERS =================
    const FALLBACK_MEALS = [
        { id: 'breakfast', name: 'Сніданок', emoji: '🌅', recommendedPct: 25 },
        { id: 'snack1', name: 'Перекус 1', emoji: '🍎', recommendedPct: 10 },
        { id: 'lunch', name: 'Обід', emoji: '🍲', recommendedPct: 30 },
        { id: 'snack2', name: 'Полуденок', emoji: '🥨', recommendedPct: 10 },
        { id: 'dinner', name: 'Вечеря', emoji: '🍽️', recommendedPct: 20 },
        { id: 'late', name: 'Пізня вечеря', emoji: '🌙', recommendedPct: 5 }
    ];

    const FALLBACK_PROFILE = {
        id: 'default',
        sex: 'male',
        age: 25,
        height: 178,
        weight: 75,
        targetWeight: 72,
        activityLevel: 1.55,
        goalType: 'maintain',
        formula: 'mifflin',
        macroPreset: 'balanced',
        kcalGoal: 2450,
        proteinGoal: 184,
        fatGoal: 82,
        carbsGoal: 245,
        fiberGoal: 30,
        waterGoal: 2500,
        addBurnedToGoal: true,
        favorites: [],
        recentFoodIds: []
    };

    const getData = () => window.CaloriesData || {};
    const getCalc = () => window.CaloriesCalc || {};

    const getMealsList = () => {
        const d = getData();
        return Array.isArray(d.MEALS) && d.MEALS.length ? d.MEALS : FALLBACK_MEALS;
    };

    const getCategoriesList = () => {
        const d = getData();
        return Array.isArray(d.FOOD_CATEGORIES) ? d.FOOD_CATEGORIES : [];
    };

    const getBuiltinFoods = () => {
        const d = getData();
        return Array.isArray(d.FOODS) ? d.FOODS : [];
    };

    const getActivitiesCatalog = () => {
        const d = getData();
        return Array.isArray(d.ACTIVITIES) ? d.ACTIVITIES : [];
    };

    const getMacroPresetsMap = () => {
        const d = getData();
        if (d.MACRO_PRESETS && typeof d.MACRO_PRESETS === 'object') return d.MACRO_PRESETS;
        return {
            balanced: { name: 'Збалансований (30/30/40)', pPct: 30, fPct: 30, cPct: 40 },
            cut: { name: 'Схуднення (35/25/40)', pPct: 35, fPct: 25, cPct: 40 },
            bulk: { name: 'Набір маси (30/20/50)', pPct: 30, fPct: 20, cPct: 50 },
            lowcarb: { name: 'Низьковуглеводний (35/45/20)', pPct: 35, fPct: 45, cPct: 20 }
        };
    };

    const getActivityLevelsArray = () => {
        const d = getData();
        const raw = d.ACTIVITY_LEVELS;
        if (Array.isArray(raw)) {
            return raw.map(item => ({
                value: Number(item.value ?? item.multiplier ?? item.id ?? 1.55),
                label: item.label || item.name || String(item.value),
                desc: item.desc || item.description || ''
            }));
        }
        if (raw && typeof raw === 'object') {
            return Object.entries(raw).map(([k, v]) => ({
                value: Number(v.value ?? v.multiplier ?? k),
                label: v.label || v.name || String(k),
                desc: v.desc || v.description || ''
            }));
        }
        return [
            { value: 1.2, label: 'Мінімальна (сидячий спосіб життя)', desc: '' },
            { value: 1.375, label: 'Легка (1–3 тренування/тиждень)', desc: '' },
            { value: 1.55, label: 'Помірна (3–5 тренувань/тиждень)', desc: '' },
            { value: 1.725, label: 'Висока (6–7 тренувань/тиждень)', desc: '' },
            { value: 1.9, label: 'Дуже висока (щоденні інтенсивні)', desc: '' }
        ];
    };

    const getGoalTypesArray = () => {
        const d = getData();
        const raw = d.GOAL_TYPES;
        if (Array.isArray(raw)) {
            return raw.map(item => ({
                id: item.id || item.key || 'maintain',
                label: item.label || item.name || item.id,
                pct: Number(item.pct ?? item.deltaPct ?? item.modifier ?? 0)
            }));
        }
        if (raw && typeof raw === 'object') {
            return Object.entries(raw).map(([k, v]) => ({
                id: v.id || k,
                label: v.label || v.name || k,
                pct: Number(v.pct ?? v.deltaPct ?? v.modifier ?? 0)
            }));
        }
        return [
            { id: 'lose_fast', label: 'Швидке схуднення (−20%)', pct: -20 },
            { id: 'lose', label: 'Плавне схуднення (−15%)', pct: -15 },
            { id: 'maintain', label: 'Підтримка ваги (0%)', pct: 0 },
            { id: 'gain', label: 'Помірний набір (+10%)', pct: 10 },
            { id: 'gain_fast', label: 'Активний набір (+15%)', pct: 15 }
        ];
    };

    const escapeHTML = (str) => {
        if (typeof Utils !== 'undefined' && typeof Utils.escapeHTML === 'function') {
            return Utils.escapeHTML(String(str ?? ''));
        }
        return String(str ?? '').replace(/[&<>'"]/g, t => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
        }[t] || t));
    };

    const vibrate = (ms = 20) => {
        if (typeof Utils !== 'undefined' && typeof Utils.vibrate === 'function') Utils.vibrate(ms);
    };

    const genId = (prefix = 'cal') => {
        if (typeof Utils !== 'undefined' && typeof Utils.generateId === 'function') {
            return `${prefix}_${Utils.generateId()}`;
        }
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    };

    const formatLocalDate = (dateObj = new Date()) => {
        const y = dateObj.getFullYear();
        const m = String(dateObj.getMonth() + 1).padStart(2, '0');
        const d = String(dateObj.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    };

    const parseLocalDate = (dateStr) => {
        if (!dateStr || typeof dateStr !== 'string') return new Date();
        const parts = dateStr.split('-').map(Number);
        if (parts.length !== 3 || parts.some(isNaN)) return new Date();
        return new Date(parts[0], parts[1] - 1, parts[2]);
    };

    const shiftDateStr = (dateStr, deltaDays) => {
        const d = parseLocalDate(dateStr);
        d.setDate(d.getDate() + deltaDays);
        return formatLocalDate(d);
    };

    const formatDateHuman = (dateStr) => {
        const todayStr = formatLocalDate(new Date());
        const yesterdayStr = shiftDateStr(todayStr, -1);
        const tomorrowStr = shiftDateStr(todayStr, 1);
        const d = parseLocalDate(dateStr);
        const short = d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
        if (dateStr === todayStr) return `Сьогодні, ${short}`;
        if (dateStr === yesterdayStr) return `Вчора, ${short}`;
        if (dateStr === tomorrowStr) return `Завтра, ${short}`;
        const wd = d.toLocaleDateString('uk-UA', { weekday: 'short' });
        return `${wd.charAt(0).toUpperCase() + wd.slice(1)}, ${short}`;
    };

    const getDefaultMealByTime = () => {
        const h = new Date().getHours();
        if (h >= 5 && h < 11) return 'breakfast';
        if (h >= 11 && h < 13) return 'snack1';
        if (h >= 13 && h < 16) return 'lunch';
        if (h >= 16 && h < 18) return 'snack2';
        if (h >= 18 && h < 21) return 'dinner';
        return 'late';
    };

    const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
    const round0 = (n) => Math.round(Number(n) || 0);

    const calcNutrition = (food, grams) => {
        const g = Math.max(0, Number(grams) || 0);
        const calc = getCalc();
        if (typeof calc.calcNutritionForGrams === 'function') {
            return calc.calcNutritionForGrams(food, g);
        }
        const f = g / 100;
        return {
            kcal: Math.round((Number(food.kcal) || 0) * f),
            protein: round1((Number(food.protein) || 0) * f),
            fat: round1((Number(food.fat) || 0) * f),
            carbs: round1((Number(food.carbs) || 0) * f),
            fiber: round1((Number(food.fiber) || 0) * f),
            sugar: round1((Number(food.sugar) || 0) * f)
        };
    };

    const calcActKcal = (met, weightKg, minutes) => {
        const calc = getCalc();
        if (typeof calc.calcActivityKcal === 'function') {
            return calc.calcActivityKcal(met, weightKg, minutes);
        }
        return Math.max(0, Math.round((Number(met) || 0) * (Number(weightKg) || 70) * ((Number(minutes) || 0) / 60)));
    };

    const calcPlan = (profileLike) => {
        const calc = getCalc();
        if (typeof calc.calcRecommendedPlan === 'function') {
            return calc.calcRecommendedPlan(profileLike);
        }
        const w = Math.max(20, Number(profileLike.weight) || 70);
        const h = Math.max(100, Number(profileLike.height) || 175);
        const a = Math.max(10, Number(profileLike.age) || 25);
        const sex = profileLike.sex === 'female' ? 'female' : 'male';
        const bmr = Math.round(sex === 'male' ? (10 * w + 6.25 * h - 5 * a + 5) : (10 * w + 6.25 * h - 5 * a - 161));
        const tdee = Math.round(bmr * (Number(profileLike.activityLevel) || 1.55));
        const goalInfo = getGoalTypesArray().find(g => g.id === profileLike.goalType) || { pct: 0 };
        const kcalGoal = Math.max(1200, Math.round(tdee * (1 + goalInfo.pct / 100)));
        const preset = getMacroPresetsMap()[profileLike.macroPreset] || getMacroPresetsMap().balanced;
        const bmiVal = round1(w / ((h / 100) ** 2));
        return {
            bmr,
            tdee,
            kcalGoal,
            proteinGoal: Math.round((kcalGoal * preset.pPct) / 400),
            fatGoal: Math.round((kcalGoal * preset.fPct) / 900),
            carbsGoal: Math.round((kcalGoal * preset.cPct) / 400),
            fiberGoal: 30,
            waterGoal: Math.round((w * 33) / 50) * 50,
            bmi: bmiVal,
            bmiCategory: bmiVal < 18.5 ? 'Недостатня вага' : bmiVal < 25 ? 'Норма' : bmiVal < 30 ? 'Надмірна вага' : 'Ожиріння',
            idealWeightMin: Math.round(18.5 * ((h / 100) ** 2)),
            idealWeightMax: Math.round(24.9 * ((h / 100) ** 2)),
            estDaysToGoal: null,
            estDateStr: '—'
        };
    };

    const calcBMIInfo = (weightKg, heightCm) => {
        const calc = getCalc();
        if (typeof calc.calcBMI === 'function') {
            return calc.calcBMI(weightKg, heightCm);
        }
        const w = Number(weightKg) || 0;
        const h = Number(heightCm) || 0;
        if (w <= 0 || h <= 0) return { value: 0, label: '—', status: 'normal' };
        const val = round1(w / ((h / 100) ** 2));
        if (val < 18.5) return { value: val, label: 'Дефіцит', status: 'underweight' };
        if (val < 25) return { value: val, label: 'Норма', status: 'normal' };
        if (val < 30) return { value: val, label: 'Надлишок', status: 'overweight' };
        return { value: val, label: 'Ожиріння', status: 'obese' };
    };

    // ================= STATE =================
    const state = {
        initialized: false,
        active: false,
        activeTab: 'cal-view-diary',
        previousTodoTab: 'view-list',
        previousTodoTitle: 'Завдання',

        selectedDate: formatLocalDate(new Date()),
        collapsedMeals: {},
        expandedEmptyMeals: {},
        showExtraMeals: false,
        sheetRegionOpen: false,

        // Loaded from DB
        profile: { ...FALLBACK_PROFILE },
        entries: [],
        customFoods: [],
        waterLogs: [],
        activities: [],
        bodyLogs: [],

        // Foods catalog state
        foodsTab: 'all',
        foodsCategory: 'all',
        foodRegion: 'all',
        foodsQuery: '',
        onlineFoodsCatalog: [],
        onlineLoadingCatalog: false,

        // Add Food Sheet state
        sheetMeal: 'breakfast',
        sheetTab: 'all',
        sheetFoodRegion: 'all',
        sheetQuery: '',
        onlineFoodsSheet: [],
        onlineLoadingSheet: false,

        // Custom food sheet return-to-diary meal
        customFoodReturnMeal: null,

        // Detail Sheet state
        detailFood: null,
        detailEntryId: null,
        detailSelectedServingLabel: '100 г',

        // Recipe Builder state
        recipeIngredients: [],
        recipeEditingId: null,

        // Activity Picker state
        actSearch: '',
        selectedActivity: null,

        // Stats state
        statsDays: 7,
        statsTab: 'nutrition',

        // Profile state
        profileTab: 'goals',
        draftPreset: 'balanced'
    };

    const charts = {
        kcal: null,
        macro: null,
        weight: null
    };

    // Cached DOM refs
    const UI = {};

    const $ = (id) => document.getElementById(id);

    const cacheDOM = () => {
        // Global shell
        UI.btnToggle = $('btn-calories-toggle');
        UI.iconApple = $('icon-cal-apple');
        UI.iconBack = $('icon-cal-back');
        UI.mainTitle = $('main-title');
        UI.dateDisplay = $('date-display');
        UI.streakBadge = $('streak-badge');
        UI.todoBottomNav = $('todo-bottom-nav') || document.querySelector('.bottom-nav:not(.finance-bottom-nav):not(.calories-bottom-nav)');
        UI.todoFab = $('fab-add');
        UI.overlay = $('overlay');

        // Calories nav & FAB
        UI.bottomNav = $('calories-bottom-nav');
        UI.fabAdd = $('calories-fab-add');
        UI.views = {
            'cal-view-diary': $('cal-view-diary'),
            'cal-view-foods': $('cal-view-foods'),
            'cal-view-stats': $('cal-view-stats'),
            'cal-view-profile': $('cal-view-profile')
        };

        // Diary
        UI.datePrev = $('cal-date-prev');
        UI.dateLabel = $('cal-date-label');
        UI.dateInput = $('cal-date-input');
        UI.dateNext = $('cal-date-next');
        UI.weekStrip = $('cal-week-strip');
        UI.btnDiaryMore = $('cal-btn-diary-more');
        UI.btnToday = $('cal-btn-today');
        UI.btnCopyDay = $('cal-btn-copy-day');
        UI.btnQuickKcal = $('cal-btn-quick-kcal');

        UI.ringProgress = $('cal-ring-progress');
        UI.ringOver = $('cal-ring-over');
        UI.remainingVal = $('cal-remaining-val');
        UI.remainingLabel = $('cal-remaining-label');
        UI.eatenVal = $('cal-eaten-val');
        UI.burnedVal = $('cal-burned-val');
        UI.heroBurnedLine = $('cal-hero-burned-line');
        UI.goalVal = $('cal-goal-val');
        UI.btnDayDetails = $('cal-btn-day-details');
        UI.balanceBadge = $('cal-balance-badge');

        UI.macroPVal = $('cal-macro-p-val');
        UI.macroPBar = $('cal-macro-p-bar');
        UI.macroFVal = $('cal-macro-f-val');
        UI.macroFBar = $('cal-macro-f-bar');
        UI.macroCVal = $('cal-macro-c-val');
        UI.macroCBar = $('cal-macro-c-bar');
        UI.macroFiberVal = $('cal-macro-fiber-val');
        UI.macroFiberBar = $('cal-macro-fiber-bar');
        UI.sugarVal = $('cal-sugar-val');
        UI.mealBreakdownList = $('cal-meal-breakdown-list');

        UI.mealsContainer = $('cal-meals-container');

        UI.waterInfoTrigger = $('cal-water-info-trigger');
        UI.waterVal = $('cal-water-val');
        UI.waterGoal = $('cal-water-goal');
        UI.waterBar = $('cal-water-bar');
        UI.waterMinus = $('cal-water-minus');
        UI.waterPlus250 = $('cal-water-plus-250');
        UI.waterPlus500 = $('cal-water-plus-500');
        UI.waterCustomBtn = $('cal-water-custom-btn');

        UI.activityTotal = $('cal-activity-total');
        UI.btnAddActivity = $('cal-btn-add-activity');
        UI.activitiesList = $('cal-activities-list');

        // Foods View
        UI.foodsSearch = $('cal-foods-search');
        UI.btnOpenFilters = $('cal-btn-open-filters');
        UI.filterDot = $('cal-filter-dot');
        UI.btnOpenCreateMenu = $('cal-btn-open-create-menu');
        UI.activeFiltersBar = $('cal-active-filters-bar');
        UI.btnOnlineSearch = $('cal-btn-online-search');
        UI.btnResetFilters = $('cal-btn-reset-filters');
        UI.btnApplyFilters = $('cal-btn-apply-filters');
        UI.onlineStatus = $('cal-online-status');
        UI.btnNewCustomFood = $('cal-btn-new-custom-food');
        UI.btnNewRecipe = $('cal-btn-new-recipe');
        UI.foodCatSelect = $('cal-food-cat-select');
        UI.foodsList = $('cal-foods-list');

        // Stats View
        UI.statsPanelNutrition = $('cal-stats-panel-nutrition');
        UI.statsPanelBody = $('cal-stats-panel-body');
        UI.statAvgKcal = $('cal-stat-avg-kcal');
        UI.statStreak = $('cal-stat-streak');
        UI.statAvgProtein = $('cal-stat-avg-protein');
        UI.statAvgWater = $('cal-stat-avg-water');
        UI.kcalChart = $('cal-kcal-chart');
        UI.kcalEmpty = $('cal-kcal-empty');
        UI.macroChart = $('cal-macro-chart');
        UI.macroEmpty = $('cal-macro-empty');
        UI.macroLegend = $('cal-macro-legend');
        UI.complianceGrid = $('cal-compliance-grid');
        UI.btnLogWeight = $('cal-btn-log-weight');
        UI.currentWeight = $('cal-current-weight');
        UI.targetWeightDisplay = $('cal-target-weight-display');
        UI.weightDiff = $('cal-weight-diff');
        UI.bmiBadge = $('cal-bmi-badge');
        UI.bmiMarker = $('cal-bmi-marker');
        UI.weightChart = $('cal-weight-chart');
        UI.weightEmpty = $('cal-weight-empty');
        UI.weightHistory = $('cal-weight-history');
        UI.insightsList = $('cal-insights-list');

        // Profile View
        UI.profilePanelGoals = $('cal-profile-panel-goals');
        UI.profilePanelCalc = $('cal-profile-panel-calc');
        UI.profilePanelSettings = $('cal-profile-panel-settings');
        UI.profSumKcalVal = $('cal-prof-sum-kcal-val');
        UI.profSumMacrosText = $('cal-prof-sum-macros-text');
        UI.profileForm = $('cal-profile-form');
        UI.profSex = $('cal-prof-sex');
        UI.profAge = $('cal-prof-age');
        UI.profHeight = $('cal-prof-height');
        UI.profWeight = $('cal-prof-weight');
        UI.profTargetWeight = $('cal-prof-target-weight');
        UI.profActivity = $('cal-prof-activity');
        UI.profGoalType = $('cal-prof-goal-type');
        UI.profFormula = $('cal-prof-formula');
        UI.btnRecalc = $('cal-btn-recalc');

        UI.calcBmr = $('cal-calc-bmr');
        UI.calcTdee = $('cal-calc-tdee');
        UI.calcTarget = $('cal-calc-target');
        UI.calcBmi = $('cal-calc-bmi');
        UI.calcIdealWeight = $('cal-calc-ideal-weight');
        UI.calcEta = $('cal-calc-eta');

        UI.goalKcalInput = $('cal-goal-kcal-input');
        UI.goalPInput = $('cal-goal-p-input');
        UI.goalFInput = $('cal-goal-f-input');
        UI.goalCInput = $('cal-goal-c-input');
        UI.goalFiberInput = $('cal-goal-fiber-input');
        UI.goalWaterInput = $('cal-goal-water-input');
        UI.toggleAddBurned = $('cal-toggle-add-burned');
        UI.btnSaveProfile = $('cal-btn-save-profile');

        UI.themeToggle = $('cal-theme-toggle');
        UI.btnExportJson = $('cal-btn-export-json');
        UI.btnImportJson = $('cal-btn-import-json');
        UI.importFile = $('cal-import-file');
        UI.btnResetData = $('cal-btn-reset-data');

        // Sheets
        UI.addFoodSheet = $('cal-add-food-sheet');
        UI.closeAddFoodSheet = $('cal-close-add-food-sheet');
        UI.addMealSelect = $('cal-add-meal-select');
        UI.sheetFoodSearch = $('cal-sheet-food-search');
        UI.sheetBtnRegionToggle = $('cal-sheet-btn-region-toggle');
        UI.sheetRegionDrawer = $('cal-sheet-region-drawer');
        UI.sheetOnlineBtn = $('cal-sheet-online-btn');
        UI.sheetBtnNewCustom = $('cal-sheet-btn-new-custom');
        UI.sheetFoodTabs = $('cal-sheet-food-tabs');
        UI.sheetFoodList = $('cal-sheet-food-list');

        UI.diaryActionsSheet = $('cal-diary-actions-sheet');
        UI.closeDiaryActionsSheet = $('cal-close-diary-actions-sheet');
        UI.dayDetailsSheet = $('cal-day-details-sheet');
        UI.closeDayDetailsSheet = $('cal-close-day-details-sheet');
        UI.foodsFilterSheet = $('cal-foods-filter-sheet');
        UI.closeFoodsFilterSheet = $('cal-close-foods-filter-sheet');
        UI.createMenuSheet = $('cal-create-menu-sheet');
        UI.closeCreateMenuSheet = $('cal-close-create-menu-sheet');

        UI.foodDetailSheet = $('cal-food-detail-sheet');
        UI.closeFoodDetailSheet = $('cal-close-food-detail-sheet');
        UI.detailTitle = $('cal-detail-title');
        UI.detailFavBtn = $('cal-detail-fav-btn');
        UI.detailEntryId = $('cal-detail-entry-id');
        UI.detailFoodId = $('cal-detail-food-id');
        UI.detailMeal = $('cal-detail-meal');
        UI.detailGrams = $('cal-detail-grams');
        UI.detailServings = $('cal-detail-servings');
        UI.detailPreviewKcal = $('cal-detail-preview-kcal');
        UI.detailPreviewP = $('cal-detail-preview-p');
        UI.detailPreviewF = $('cal-detail-preview-f');
        UI.detailPreviewC = $('cal-detail-preview-c');
        UI.detailPreviewFiber = $('cal-detail-preview-fiber');
        UI.detailDeleteBtn = $('cal-detail-delete-btn');
        UI.detailSaveBtn = $('cal-detail-save-btn');

        UI.quickKcalSheet = $('cal-quick-kcal-sheet');
        UI.closeQuickKcalSheet = $('cal-close-quick-kcal-sheet');
        UI.quickKcalForm = $('cal-quick-kcal-form');
        UI.quickMeal = $('cal-quick-meal');
        UI.quickName = $('cal-quick-name');
        UI.quickKcal = $('cal-quick-kcal');
        UI.quickP = $('cal-quick-p');
        UI.quickF = $('cal-quick-f');
        UI.quickC = $('cal-quick-c');

        UI.customFoodSheet = $('cal-custom-food-sheet');
        UI.closeCustomFoodSheet = $('cal-close-custom-food-sheet');
        UI.customFoodTitle = $('cal-custom-food-title');
        UI.customFoodForm = $('cal-custom-food-form');
        UI.cfId = $('cal-cf-id');
        UI.cfName = $('cal-cf-name');
        UI.cfBrand = $('cal-cf-brand');
        UI.cfBarcode = $('cal-cf-barcode');
        UI.cfRegion = $('cal-cf-region');
        UI.cfAddToDiary = $('cal-cf-add-to-diary');
        UI.cfEmoji = $('cal-cf-emoji');
        UI.cfCategory = $('cal-cf-category');
        UI.cfKcal = $('cal-cf-kcal');
        UI.cfP = $('cal-cf-p');
        UI.cfF = $('cal-cf-f');
        UI.cfC = $('cal-cf-c');
        UI.cfFiber = $('cal-cf-fiber');
        UI.cfSugar = $('cal-cf-sugar');
        UI.cfServingLabel = $('cal-cf-serving-label');
        UI.cfServingGrams = $('cal-cf-serving-grams');
        UI.cfDeleteBtn = $('cal-cf-delete-btn');

        UI.recipeSheet = $('cal-recipe-sheet');
        UI.closeRecipeSheet = $('cal-close-recipe-sheet');
        UI.recipeSheetTitle = $('cal-recipe-sheet-title');
        UI.recipeForm = $('cal-recipe-form');
        UI.recId = $('cal-rec-id');
        UI.recName = $('cal-rec-name');
        UI.recEmoji = $('cal-rec-emoji');
        UI.recIngSearch = $('cal-rec-ing-search');
        UI.recIngResults = $('cal-rec-ing-results');
        UI.recIngList = $('cal-rec-ing-list');
        UI.recFinalWeight = $('cal-rec-final-weight');
        UI.recServings = $('cal-rec-servings');
        UI.recSummary = $('cal-rec-summary');
        UI.recDeleteBtn = $('cal-rec-delete-btn');

        UI.activitySheet = $('cal-activity-sheet');
        UI.closeActivitySheet = $('cal-close-activity-sheet');
        UI.actSearch = $('cal-act-search');
        UI.actList = $('cal-act-list');
        UI.actForm = $('cal-act-form');
        UI.actSelectedName = $('cal-act-selected-name');
        UI.actEmoji = $('cal-act-emoji');
        UI.actMet = $('cal-act-met');
        UI.actMinutes = $('cal-act-minutes');
        UI.actKcalInput = $('cal-act-kcal-input');

        UI.weightSheet = $('cal-weight-sheet');
        UI.closeWeightSheet = $('cal-close-weight-sheet');
        UI.weightForm = $('cal-weight-form');
        UI.wtDate = $('cal-wt-date');
        UI.wtWeight = $('cal-wt-weight');
        UI.wtWaist = $('cal-wt-waist');
        UI.wtChest = $('cal-wt-chest');
        UI.wtHips = $('cal-wt-hips');
        UI.wtNote = $('cal-wt-note');
    };

    // ================= TOAST FEEDBACK =================
    let toastTimer = null;
    const showToast = (msg) => {
        let el = document.getElementById('cal-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'cal-toast';
            el.className = 'cal-toast';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
            el.classList.remove('show');
        }, 2300);
    };

    // ================= DB LOADING =================
    const loadData = async () => {
        try {
            if (typeof DB === 'undefined') return;
            if (!DB.instance) await DB.init();

            const [entries, customFoods, waterLogs, activities, bodyLogs, profiles] = await Promise.all([
                typeof DB.calEntries === 'function' ? DB.calEntries('readonly', 'getAll') : [],
                typeof DB.calCustomFoods === 'function' ? DB.calCustomFoods('readonly', 'getAll') : [],
                typeof DB.calWater === 'function' ? DB.calWater('readonly', 'getAll') : [],
                typeof DB.calActivities === 'function' ? DB.calActivities('readonly', 'getAll') : [],
                typeof DB.calBodyLogs === 'function' ? DB.calBodyLogs('readonly', 'getAll') : [],
                typeof DB.calProfile === 'function' ? DB.calProfile('readonly', 'getAll') : []
            ]);

            state.entries = Array.isArray(entries) ? entries : [];
            state.customFoods = Array.isArray(customFoods) ? customFoods : [];
            state.waterLogs = Array.isArray(waterLogs) ? waterLogs : [];
            state.activities = Array.isArray(activities) ? activities : [];
            state.bodyLogs = Array.isArray(bodyLogs) ? bodyLogs : [];

            const defaultProf = getData().DEFAULT_PROFILE || FALLBACK_PROFILE;
            const savedProf = Array.isArray(profiles) ? profiles.find(p => p && p.id === 'default') || profiles[0] : null;
            state.profile = {
                ...FALLBACK_PROFILE,
                ...defaultProf,
                ...(savedProf || {}),
                id: 'default',
                favorites: Array.isArray(savedProf?.favorites) ? savedProf.favorites : [],
                recentFoodIds: Array.isArray(savedProf?.recentFoodIds) ? savedProf.recentFoodIds : []
            };
            state.draftPreset = state.profile.macroPreset || 'balanced';

            // Sort body logs ascending by date for charts, we reverse when displaying history
            state.bodyLogs.sort((a, b) => (a.date || '').localeCompare(b.date || ''));
        } catch (err) {
            console.error('[Calories] Error loading data:', err);
        }
    };

    const saveProfileToDB = async () => {
        if (typeof DB === 'undefined' || typeof DB.calProfile !== 'function') return;
        if (!DB.instance) await DB.init();
        state.profile.id = 'default';
        await DB.calProfile('readwrite', 'put', state.profile);
    };

    // ================= FOOD CATALOG HELPERS =================
    const getAllLocalFoods = () => {
        const custom = state.customFoods.map(f => ({ ...f, isCustom: true }));
        const builtin = getBuiltinFoods();
        return [...custom, ...builtin];
    };

    const findFoodById = (foodId) => {
        if (!foodId) return null;
        return (
            state.customFoods.find(f => f.id === foodId) ||
            getBuiltinFoods().find(f => f.id === foodId) ||
            state.onlineFoodsCatalog.find(f => f.id === foodId) ||
            state.onlineFoodsSheet.find(f => f.id === foodId) ||
            null
        );
    };

    const isFavorite = (foodId) => {
        return Array.isArray(state.profile.favorites) && state.profile.favorites.includes(foodId);
    };

    const toggleFavorite = async (foodId) => {
        if (!foodId) return;
        vibrate(15);
        const favs = new Set(state.profile.favorites || []);
        if (favs.has(foodId)) {
            favs.delete(foodId);
        } else {
            favs.add(foodId);
        }
        state.profile.favorites = Array.from(favs);
        await saveProfileToDB();
    };

    const recordRecentFood = async (foodId) => {
        if (!foodId) return;
        const list = (state.profile.recentFoodIds || []).filter(id => id !== foodId);
        list.unshift(foodId);
        state.profile.recentFoodIds = list.slice(0, 30);
        await saveProfileToDB();
    };

    const normalizeSearch = (str) => {
        const calc = getCalc();
        if (typeof calc.normalizeSearch === 'function') {
            return calc.normalizeSearch(str);
        }
        const map = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z' };
        return String(str ?? '')
            .toLowerCase()
            .trim()
            .replace(/[ąćęłńóśźż]/g, ch => map[ch] || ch)
            .replace(/['’`ʼ"]/g, '')
            .replace(/\s+/g, ' ');
    };

    const matchesRegion = (food, region) => {
        if (!region || region === 'all') return true;
        const r = food.region || 'ua';
        return r === region;
    };

    const matchesFoodSearch = (food, normalizedQuery) => {
        if (!normalizedQuery) return true;
        const haystack = [
            food.name || '',
            food.brand || '',
            food.barcode || '',
            Array.isArray(food.aliases) ? food.aliases.join(' ') : ''
        ].map(normalizeSearch).join(' ');
        return haystack.includes(normalizedQuery);
    };

    const filterFoodsList = ({ query = '', tab = 'all', category = 'all', region = 'all', onlineResults = [] }) => {
        const nq = normalizeSearch(query);
        const allLocal = getAllLocalFoods();
        let list = [];

        if (tab === 'favorites') {
            const favSet = new Set(state.profile.favorites || []);
            list = allLocal.filter(f => favSet.has(f.id));
        } else if (tab === 'recent') {
            const recentIds = state.profile.recentFoodIds || [];
            const map = new Map(allLocal.map(f => [f.id, f]));
            list = recentIds.map(id => map.get(id)).filter(Boolean);
        } else if (tab === 'custom') {
            list = state.customFoods.filter(f => !f.isRecipe);
        } else if (tab === 'recipes') {
            list = state.customFoods.filter(f => !!f.isRecipe);
        } else {
            list = allLocal;
        }

        if (region && region !== 'all') {
            list = list.filter(f => matchesRegion(f, region));
        }

        if (category && category !== 'all' && tab === 'all') {
            list = list.filter(f => f.category === category);
        }

        if (nq) {
            list = list.filter(f => matchesFoodSearch(f, nq));
        }

        // Prepend online results when present on 'all' tab
        if (onlineResults.length > 0 && tab === 'all') {
            return [...onlineResults, ...list];
        }
        return list;
    };

    // ================= OPEN FOOD FACTS ONLINE SEARCH (PL + WORLD + BARCODE) =================
    const parseOFFProduct = (p, fallbackRegion = 'ua') => {
        if (!p || typeof p !== 'object') return null;
        const name = (
            fallbackRegion === 'pl'
                ? (p.product_name_pl || p.product_name || p.product_name_uk || p.product_name_en || '')
                : (p.product_name_uk || p.product_name || p.product_name_pl || p.product_name_en || '')
        ).trim();
        if (!name) return null;

        const n = p.nutriments || {};
        let kcal = Number(n['energy-kcal_100g'] ?? n['energy-kcal']);
        if (!Number.isFinite(kcal) || kcal <= 0) {
            const kj = Number(n['energy_100g'] ?? n['energy']);
            if (Number.isFinite(kj) && kj > 0) kcal = kj / 4.184;
        }
        if (!Number.isFinite(kcal) || kcal < 0) return null;

        const protein = round1(Number(n.proteins_100g) || 0);
        const fat = round1(Number(n.fat_100g) || 0);
        const carbs = round1(Number(n.carbohydrates_100g) || 0);
        const fiber = round1(Number(n.fiber_100g) || 0);
        const sugar = round1(Number(n.sugars_100g) || 0);

        const servings = [{ label: '100 г', grams: 100 }];
        const sq = parseFloat(p.serving_quantity);
        if (Number.isFinite(sq) && sq > 0 && sq !== 100) {
            servings.push({ label: p.serving_size ? `1 порція (${Math.round(sq)} г)` : '1 порція', grams: Math.round(sq) });
        }

        const brand = (p.brands || '').split(',')[0].trim();
        const barcode = String(p.code || '').trim();
        return {
            id: `off_${barcode || genId('off')}`,
            name,
            brand,
            barcode,
            region: fallbackRegion,
            emoji: '🌐',
            category: 'dishes',
            kcal: Math.round(kcal),
            protein,
            fat,
            carbs,
            fiber,
            sugar,
            gi: null,
            servings,
            isOnline: true
        };
    };

    const fetchWithTimeout = async (url, ms = 8000) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), ms);
        try {
            const res = await fetch(url, { signal: controller.signal });
            clearTimeout(timeoutId);
            return res;
        } catch (err) {
            clearTimeout(timeoutId);
            throw err;
        }
    };

    const searchOnlineFoods = async (query, region = 'all') => {
        const q = (query || '').trim();
        if (!q) return { items: [], error: 'Введіть назву продукту або штрих-код для онлайн-пошуку' };

        const isBarcode = /^\d{8,14}$/.test(q);
        try {
            if (isBarcode) {
                const defaultReg = (region === 'pl' || q.startsWith('590')) ? 'pl' : 'ua';
                const endpoints = [
                    `https://pl.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json`,
                    `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(q)}.json`
                ];
                for (const url of endpoints) {
                    try {
                        const res = await fetchWithTimeout(url, 8000);
                        if (!res.ok) continue;
                        const data = await res.json();
                        if (data && data.status === 1 && data.product) {
                            const parsed = parseOFFProduct(data.product, defaultReg);
                            if (parsed) return { items: [parsed], error: null };
                        }
                    } catch (innerErr) {
                        if (innerErr.name === 'AbortError') throw innerErr;
                    }
                }
                return { items: [], error: null };
            }

            const isPL = region === 'pl';
            const url = isPL
                ? `https://pl.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&lc=pl&cc=pl`
                : `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=15`;

            const res = await fetchWithTimeout(url, 8000);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const products = Array.isArray(data?.products) ? data.products : [];
            const items = [];
            for (const p of products) {
                const parsed = parseOFFProduct(p, isPL ? 'pl' : 'ua');
                if (parsed) items.push(parsed);
            }
            return { items, error: null };
        } catch (err) {
            if (err.name === 'AbortError') {
                return { items: [], error: 'Перевищено час очікування Open Food Facts (8 с).' };
            }
            return { items: [], error: 'Не вдалося виконати онлайн-пошук. Перевірте інтернет.' };
        }
    };

    // ================= POPULATE SELECTS =================
    const populateSelects = () => {
        const meals = getMealsList();
        const mealOptionsHtml = meals.map(m => {
            const label = m.id === 'snack1' ? 'Перекус' : m.name;
            return `<option value="${escapeHTML(m.id)}">${escapeHTML(m.emoji)} ${escapeHTML(label)}</option>`;
        }).join('');

        [UI.addMealSelect, UI.detailMeal, UI.quickMeal].forEach(sel => {
            if (sel && sel.options.length === 0) {
                sel.innerHTML = mealOptionsHtml;
            } else if (sel) {
                // Always ensure valid options
                const currentVal = sel.value;
                sel.innerHTML = mealOptionsHtml;
                if (currentVal) sel.value = currentVal;
            }
        });

        // Custom food categories & Catalog category filter select
        const cats = getCategoriesList();
        if (UI.cfCategory) {
            UI.cfCategory.innerHTML = cats.map(c =>
                `<option value="${escapeHTML(c.id)}">${escapeHTML(c.emoji)} ${escapeHTML(c.name)}</option>`
            ).join('') || '<option value="dishes">🍽️ Готові страви</option>';
        }
        if (UI.foodCatSelect) {
            UI.foodCatSelect.innerHTML = `<option value="all">Усі категорії</option>` + cats.map(c =>
                `<option value="${escapeHTML(c.id)}">${escapeHTML(c.emoji)} ${escapeHTML(c.name)}</option>`
            ).join('');
            UI.foodCatSelect.value = state.foodsCategory || 'all';
        }

        // Profile activity levels
        if (UI.profActivity) {
            const levels = getActivityLevelsArray();
            UI.profActivity.innerHTML = levels.map(l =>
                `<option value="${escapeHTML(l.value)}">${escapeHTML(l.label)}</option>`
            ).join('');
        }

        // Profile goal types
        if (UI.profGoalType) {
            const goals = getGoalTypesArray();
            UI.profGoalType.innerHTML = goals.map(g =>
                `<option value="${escapeHTML(g.id)}">${escapeHTML(g.label)}</option>`
            ).join('');
        }
    };

    // ================= MODE SWITCHING =================
    const open = async (options = {}) => {
        const { initialTab = 'cal-view-diary', silent = false } = options || {};
        if (!state.initialized) {
            state.initialized = true;
            cacheDOM();
            populateSelects();
            bindEvents();
        }
        if (!silent) vibrate(30);

        // Close Finance cleanly first if active
        if (window.FinanceApp && typeof window.FinanceApp.isActive === 'function' && window.FinanceApp.isActive()) {
            window.FinanceApp.close({ restoreTodo: false, silent: true });
        }

        // Record previous active Todo view only if a Todo view is currently active
        const activeTodoView = document.querySelector('.tab-view.active:not(.finance-tab-view):not(.calories-tab-view)');
        if (activeTodoView) {
            state.previousTodoTab = activeTodoView.id || 'view-list';
            if (UI.mainTitle) {
                state.previousTodoTitle = UI.mainTitle.textContent || 'Завдання';
            }
        } else if (!state.previousTodoTab) {
            state.previousTodoTab = 'view-list';
        }

        // Hide Todo views
        document.querySelectorAll('.tab-view:not(.finance-tab-view):not(.calories-tab-view)').forEach(v => {
            v.style.display = 'none';
            v.classList.remove('active');
        });

        // Hide Todo bottom nav, FAB, streak badge
        if (UI.todoBottomNav) UI.todoBottomNav.style.display = 'none';
        if (UI.todoFab) UI.todoFab.style.display = 'none';
        if (UI.streakBadge) UI.streakBadge.style.display = 'none';

        // Update header toggle icon
        if (UI.iconApple) UI.iconApple.style.display = 'none';
        if (UI.iconBack) UI.iconBack.style.display = 'block';
        if (UI.btnToggle) UI.btnToggle.setAttribute('title', 'Повернутися до завдань');

        // Show Calories bottom nav & FAB
        if (UI.bottomNav) UI.bottomNav.style.display = 'flex';
        if (UI.fabAdd) UI.fabAdd.style.display = 'flex';

        state.active = true;

        populateSelects();
        switchTab(initialTab, { skipRender: true });

        await loadData();
        renderActiveTab();

        if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }
    };

    const close = (options = {}) => {
        const { restoreTodo = true, targetTodoTab = null, silent = false } = options || {};
        state.active = false;
        if (!silent) vibrate(20);

        // Hide all 4 calories views
        Object.values(UI.views).forEach(v => {
            if (v) {
                v.style.display = 'none';
                v.classList.remove('active');
            }
        });

        // Hide calories bottom nav & FAB
        if (UI.bottomNav) UI.bottomNav.style.display = 'none';
        if (UI.fabAdd) UI.fabAdd.style.display = 'none';
        closeAllSheets();

        // Restore header toggle icon
        if (UI.iconApple) UI.iconApple.style.display = 'block';
        if (UI.iconBack) UI.iconBack.style.display = 'none';
        if (UI.btnToggle) UI.btnToggle.setAttribute('title', 'Калькулятор калорій');

        if (restoreTodo) {
            if (UI.streakBadge) UI.streakBadge.style.display = 'flex';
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

            const prevId = state.previousTodoTab || 'view-list';
            const prevTab = document.getElementById(prevId) || document.getElementById('view-list');
            if (prevTab) {
                prevTab.style.display = 'flex';
                prevTab.classList.add('active');
            }

            if (UI.todoFab) {
                UI.todoFab.style.display = (prevId === 'view-settings') ? 'none' : 'flex';
            }

            if (UI.mainTitle) {
                UI.mainTitle.textContent = state.previousTodoTitle || 'Завдання';
            }

            if (UI.dateDisplay) {
                const now = new Date();
                const dateStr = now.toLocaleDateString('uk-UA', { weekday: 'long', day: 'numeric', month: 'long' });
                UI.dateDisplay.textContent = dateStr.charAt(0).toUpperCase() + dateStr.slice(1);
            }

            if (typeof window.renderTasks === 'function') {
                window.renderTasks();
            }
        }

        if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }
    };

    const toggle = () => (state.active ? close() : open());

    const switchTab = (tabId, opts = {}) => {
        const valid = UI.views[tabId] ? tabId : 'cal-view-diary';
        state.activeTab = valid;
        if (!opts.skipRender) vibrate(15);

        Object.entries(UI.views).forEach(([id, el]) => {
            if (!el) return;
            if (id === valid) {
                el.style.display = 'flex';
                el.classList.add('active');
            } else {
                el.style.display = 'none';
                el.classList.remove('active');
            }
        });

        // Update bottom nav active state
        if (UI.bottomNav) {
            UI.bottomNav.querySelectorAll('.cal-nav-btn').forEach(btn => {
                const t = btn.getAttribute('data-cal-target');
                btn.classList.toggle('active', t === valid);
            });
        }

        // Update header title
        if (UI.mainTitle) {
            const titles = {
                'cal-view-diary': 'Щоденник',
                'cal-view-foods': 'Продукти',
                'cal-view-stats': 'Статистика',
                'cal-view-profile': 'Профіль і норма'
            };
            UI.mainTitle.textContent = titles[valid] || 'Калорії';
        }

        // Update header subtitle date
        if (UI.dateDisplay) {
            UI.dateDisplay.textContent = valid === 'cal-view-diary'
                ? formatDateHuman(state.selectedDate)
                : `Норма: ${round0(state.profile.kcalGoal)} ккал/день`;
        }

        // FAB visibility (only on diary so it never obscures food cards or settings)
        if (UI.fabAdd) {
            UI.fabAdd.style.display = (valid === 'cal-view-diary') ? 'flex' : 'none';
        }

        if (window.DesktopApp && typeof window.DesktopApp.syncNav === 'function') {
            window.DesktopApp.syncNav();
        } else if (window.DesktopApp && typeof window.DesktopApp.refresh === 'function') {
            window.DesktopApp.refresh();
        }

        if (!opts.skipRender) {
            renderActiveTab();
        }
    };

    const renderActiveTab = () => {
        if (!state.active) return;
        if (state.activeTab === 'cal-view-diary') renderDiary();
        else if (state.activeTab === 'cal-view-foods') renderFoodsView();
        else if (state.activeTab === 'cal-view-stats') renderStatsView();
        else if (state.activeTab === 'cal-view-profile') renderProfileView();
    };

    const refresh = async () => {
        await loadData();
        renderActiveTab();
    };

    // ================= DIARY VIEW =================
    const getDayEntries = (dateStr) => state.entries.filter(e => e.date === dateStr);
    const getDayActivities = (dateStr) => state.activities.filter(a => a.date === dateStr);
    const getDayWater = (dateStr) => {
        const rec = state.waterLogs.find(w => w.id === dateStr || w.date === dateStr);
        return rec ? Math.max(0, Number(rec.ml) || 0) : 0;
    };

    const sumNutrition = (entries) => {
        return entries.reduce((acc, e) => {
            acc.kcal += Number(e.kcal) || 0;
            acc.protein += Number(e.protein) || 0;
            acc.fat += Number(e.fat) || 0;
            acc.carbs += Number(e.carbs) || 0;
            acc.fiber += Number(e.fiber) || 0;
            acc.sugar += Number(e.sugar) || 0;
            return acc;
        }, { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0 });
    };

    const renderWeekStrip = (selectedDate) => {
        if (!UI.weekStrip) return;
        const todayStr = formatLocalDate(new Date());
        const sel = parseLocalDate(selectedDate);
        const dayOfWeek = (sel.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
        const monday = new Date(sel);
        monday.setDate(sel.getDate() - dayOfWeek);

        const shortDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
        const baseGoal = Math.max(500, Number(state.profile.kcalGoal) || 2000);

        let html = '';
        for (let i = 0; i < 7; i++) {
            const d = new Date(monday);
            d.setDate(monday.getDate() + i);
            const dStr = formatLocalDate(d);
            const entries = getDayEntries(dStr);
            const acts = getDayActivities(dStr);
            const burned = acts.reduce((s, a) => s + (Number(a.kcal) || 0), 0);
            const effGoal = baseGoal + (state.profile.addBurnedToGoal ? burned : 0);
            const eaten = Math.round(sumNutrition(entries).kcal);

            let dotCls = 'empty';
            if (entries.length > 0 || eaten > 0) {
                if (eaten > effGoal * 1.08) dotCls = 'over';
                else if (eaten >= effGoal * 0.85) dotCls = 'good';
                else dotCls = 'warn';
            }

            const isSelected = dStr === selectedDate;
            const isToday = dStr === todayStr;
            html += `
                <button type="button" class="cal-week-day ${isSelected ? 'selected' : ''} ${isToday ? 'today' : ''}" data-week-date="${dStr}">
                    <span class="cal-week-wd">${shortDays[i]}</span>
                    <span class="cal-week-num">${d.getDate()}</span>
                    <span class="cal-week-dot ${dotCls}"></span>
                </button>
            `;
        }
        UI.weekStrip.innerHTML = html;
    };

    const renderMealBreakdown = (dayEntries, totalEaten) => {
        if (!UI.mealBreakdownList) return;
        const meals = getMealsList();
        const total = Math.max(0, round0(totalEaten));
        const activeMeals = meals.filter(m => dayEntries.some(e => e.meal === m.id));
        if (!activeMeals.length) {
            UI.mealBreakdownList.innerHTML = '<div class="cal-breakdown-row"><span class="cal-breakdown-left" style="color: var(--text-secondary);">Ще немає прийомів їжі за цей день</span></div>';
            return;
        }
        UI.mealBreakdownList.innerHTML = activeMeals.map(meal => {
            const mKcal = round0(sumNutrition(dayEntries.filter(e => e.meal === meal.id)).kcal);
            const pct = total > 0 ? Math.round((mKcal / total) * 100) : 0;
            return `
                <div class="cal-breakdown-row">
                    <div class="cal-breakdown-left">
                        <span>${escapeHTML(meal.emoji)}</span>
                        <span>${escapeHTML(meal.id === 'snack1' ? 'Перекус' : meal.name)}</span>
                    </div>
                    <div class="cal-breakdown-right">
                        <span class="cal-breakdown-kcal">${mKcal} ккал</span>
                        <span class="cal-breakdown-pct">${pct}%</span>
                    </div>
                </div>
            `;
        }).join('');
    };

    const renderDiary = () => {
        const dateStr = state.selectedDate;
        const todayStr = formatLocalDate(new Date());

        // Date bar & 7-day compliance strip
        if (UI.dateLabel) UI.dateLabel.textContent = formatDateHuman(dateStr);
        if (UI.dateInput) UI.dateInput.value = dateStr;
        if (UI.dateDisplay && state.activeTab === 'cal-view-diary') {
            UI.dateDisplay.textContent = formatDateHuman(dateStr);
        }
        if (UI.btnToday) {
            UI.btnToday.style.display = dateStr === todayStr ? 'none' : 'flex';
        }
        renderWeekStrip(dateStr);

        const dayEntries = getDayEntries(dateStr);
        const dayActs = getDayActivities(dateStr);
        const totals = sumNutrition(dayEntries);
        const burnedKcal = dayActs.reduce((s, a) => s + (Number(a.kcal) || 0), 0);
        const baseGoal = Math.max(500, Number(state.profile.kcalGoal) || 2000);
        const effectiveGoal = baseGoal + (state.profile.addBurnedToGoal ? burnedKcal : 0);
        const eatenKcal = Math.round(totals.kcal);
        const remaining = effectiveGoal - eatenKcal;
        const isOver = remaining < 0;

        // Ring animation
        const ringEl = UI.ringProgress;
        const overEl = UI.ringOver;
        if (ringEl) {
            const r = parseFloat(ringEl.getAttribute('r')) || 74;
            const circ = 2 * Math.PI * r;
            ringEl.style.strokeDasharray = `${circ}`;
            const pct = effectiveGoal > 0 ? Math.min(1, eatenKcal / effectiveGoal) : 0;
            ringEl.style.strokeDashoffset = `${circ * (1 - pct)}`;

            if (overEl) {
                overEl.style.strokeDasharray = `${circ}`;
                if (isOver && effectiveGoal > 0) {
                    const overPct = Math.min(1, Math.abs(remaining) / effectiveGoal);
                    overEl.style.strokeDashoffset = `${circ * (1 - overPct)}`;
                    overEl.style.opacity = '1';
                } else {
                    overEl.style.strokeDashoffset = `${circ}`;
                    overEl.style.opacity = '0';
                }
            }

            const wrap = ringEl.closest('.cal-ring-wrap');
            if (wrap) wrap.classList.toggle('is-over', isOver);
            const hero = ringEl.closest('.cal-hero-card');
            if (hero) hero.classList.toggle('is-over', isOver);
        }

        if (UI.remainingVal) {
            UI.remainingVal.textContent = isOver ? `+${Math.abs(remaining)}` : `${remaining}`;
        }
        if (UI.remainingLabel) {
            UI.remainingLabel.textContent = isOver ? 'перевищення' : 'залишилось';
        }
        if (UI.eatenVal) UI.eatenVal.textContent = `${eatenKcal}`;
        if (UI.burnedVal) UI.burnedVal.textContent = `${burnedKcal}`;
        if (UI.heroBurnedLine) {
            UI.heroBurnedLine.style.display = burnedKcal > 0 ? 'block' : 'none';
        }
        if (UI.goalVal) UI.goalVal.textContent = `${effectiveGoal}`;

        // Traffic-light balance badge (shown inside Day Details sheet)
        if (UI.balanceBadge) {
            UI.balanceBadge.classList.remove('good', 'warn', 'over');
            const ratio = effectiveGoal > 0 ? eatenKcal / effectiveGoal : 0;
            const pGoal = Math.max(1, Number(state.profile.proteinGoal) || 120);
            const pRatio = totals.protein / pGoal;

            if (eatenKcal === 0) {
                UI.balanceBadge.textContent = '⚪ Почніть запис дня';
            } else if (ratio > 1.08) {
                UI.balanceBadge.classList.add('over');
                UI.balanceBadge.textContent = '🔴 Перевищення норми';
            } else if (ratio >= 0.85 && ratio <= 1.08 && pRatio >= 0.75) {
                UI.balanceBadge.classList.add('good');
                UI.balanceBadge.textContent = '🟢 Ідеальний баланс';
            } else if (ratio >= 0.5 && pRatio < 0.55) {
                UI.balanceBadge.classList.add('warn');
                UI.balanceBadge.textContent = '🟡 Мало білка';
            } else if (ratio > 1.0) {
                UI.balanceBadge.classList.add('warn');
                UI.balanceBadge.textContent = '🟡 Трохи вище норми';
            } else {
                UI.balanceBadge.classList.add('good');
                UI.balanceBadge.textContent = '🟢 Гарний темп';
            }
        }

        // Macros
        const pGoal = Math.max(1, Number(state.profile.proteinGoal) || 120);
        const fGoal = Math.max(1, Number(state.profile.fatGoal) || 70);
        const cGoal = Math.max(1, Number(state.profile.carbsGoal) || 220);
        const fibGoal = Math.max(1, Number(state.profile.fiberGoal) || 30);

        const setMacro = (valEl, barEl, val, goal) => {
            if (valEl) valEl.textContent = `${round1(val)} / ${round0(goal)} г`;
            if (barEl) barEl.style.width = `${Math.min(100, Math.round((val / goal) * 100))}%`;
        };
        setMacro(UI.macroPVal, UI.macroPBar, totals.protein, pGoal);
        setMacro(UI.macroFVal, UI.macroFBar, totals.fat, fGoal);
        setMacro(UI.macroCVal, UI.macroCBar, totals.carbs, cGoal);
        setMacro(UI.macroFiberVal, UI.macroFiberBar, totals.fiber, fibGoal);
        if (UI.sugarVal) UI.sugarVal.textContent = `${round1(totals.sugar)} г`;
        renderMealBreakdown(dayEntries, eatenKcal);

        // Meals Accordion
        renderMealsAccordion(dateStr, dayEntries);

        // Water Tracker
        renderWaterTracker(dateStr);

        // Activities
        renderActivitiesCard(dateStr, dayActs, burnedKcal);
    };

    const formatEntrySub = (entry) => {
        if (entry.isQuick) return 'Швидкий запис';
        const g = round0(entry.grams);
        const lbl = (entry.servingLabel || '').trim();
        if (!lbl || lbl === `${g} г`) return g ? `${g} г` : '100 г';
        return g ? `${lbl} · ${g} г` : lbl;
    };

    const renderMealsAccordion = (dateStr, dayEntries) => {
        if (!UI.mealsContainer) return;
        const allMeals = getMealsList();
        const byId = new Map(allMeals.map(m => [m.id, m]));
        const primaryIds = ['breakfast', 'lunch', 'dinner', 'snack1'];
        const extraIds = ['snack2', 'late'];

        const ordered = [];
        primaryIds.forEach(id => {
            const m = byId.get(id);
            if (m) ordered.push(m);
        });
        extraIds.forEach(id => {
            const m = byId.get(id);
            if (!m) return;
            if (state.showExtraMeals || dayEntries.some(e => e.meal === m.id)) {
                ordered.push(m);
            }
        });
        // Include any unforeseen meal IDs cleanly
        allMeals.forEach(m => {
            if (!primaryIds.includes(m.id) && !extraIds.includes(m.id)) ordered.push(m);
        });

        const yesterdayStr = shiftDateStr(dateStr, -1);
        const yesterdayEntries = getDayEntries(yesterdayStr);

        const mealsHtml = ordered.map(meal => {
            const items = dayEntries.filter(e => e.meal === meal.id);
            const hasItems = items.length > 0;
            const sum = sumNutrition(items);
            const yCount = yesterdayEntries.filter(e => e.meal === meal.id).length;
            const collapsed = hasItems
                ? !!state.collapsedMeals[meal.id]
                : !state.expandedEmptyMeals[meal.id];
            const displayName = meal.id === 'snack1' ? 'Перекус' : meal.name;

            const rowsHtml = hasItems
                ? items.map(entry => `
                    <div class="cal-entry-row" data-entry-id="${escapeHTML(entry.id)}">
                        <div class="cal-entry-main">
                            <div class="cal-entry-name">${escapeHTML(entry.emoji || '🍽️')} ${escapeHTML(entry.name)}</div>
                            <div class="cal-entry-sub">${escapeHTML(formatEntrySub(entry))}</div>
                        </div>
                        <div class="cal-entry-right">
                            <div class="cal-entry-kcal">${round0(entry.kcal)} ккал</div>
                        </div>
                        <button type="button" class="cal-entry-del-btn" data-del-entry="${escapeHTML(entry.id)}" title="Видалити" aria-label="Видалити">×</button>
                    </div>
                `).join('')
                : `<div class="cal-meal-empty">
                        <span>Ще нічого не додано</span>
                        ${yCount > 0 ? `<button type="button" class="cal-meal-copy-btn" data-copy-meal="${escapeHTML(meal.id)}">📋 Як вчора (${yCount})</button>` : ''}
                   </div>`;

            return `
                <div class="cal-meal-card ${hasItems ? 'has-items' : 'is-empty'} ${collapsed ? 'collapsed' : ''}" data-meal-id="${escapeHTML(meal.id)}">
                    <div class="cal-meal-header" data-toggle-meal="${escapeHTML(meal.id)}">
                        <div class="cal-meal-title-row">
                            <span class="cal-meal-emoji">${escapeHTML(meal.emoji)}</span>
                            <div class="cal-meal-info">
                                <div class="cal-meal-name">${escapeHTML(displayName)}</div>
                                <div class="cal-meal-meta">
                                    <strong>${round0(sum.kcal)} ккал</strong>
                                    ${hasItems ? ` · Б ${round1(sum.protein)} · Ж ${round1(sum.fat)} · В ${round1(sum.carbs)}` : ''}
                                </div>
                            </div>
                        </div>
                        <div class="cal-meal-header-actions">
                            <button type="button" class="cal-meal-add-btn" data-add-meal="${escapeHTML(meal.id)}" title="Додати у ${escapeHTML(displayName)}" aria-label="Додати">+</button>
                        </div>
                    </div>
                    <div class="cal-meal-body">
                        ${rowsHtml}
                    </div>
                </div>
            `;
        }).join('');

        const moreBtnHtml = `
            <button type="button" class="cal-meals-more-btn" data-toggle-extra-meals="1">
                ${state.showExtraMeals ? 'Сховати додаткові прийоми' : '+ Ще прийоми (Полуденок, Пізня вечеря)'}
            </button>
        `;
        UI.mealsContainer.innerHTML = mealsHtml + moreBtnHtml;
    };

    const renderWaterTracker = (dateStr) => {
        const ml = getDayWater(dateStr);
        const goal = Math.max(500, Number(state.profile.waterGoal) || 2500);
        const pct = Math.min(100, Math.round((ml / goal) * 100));

        if (UI.waterVal) UI.waterVal.textContent = `${ml}`;
        if (UI.waterGoal) UI.waterGoal.textContent = `${goal}`;
        if (UI.waterBar) UI.waterBar.style.width = `${pct}%`;
    };

    const updateWater = async (newMl) => {
        const clamped = Math.max(0, Math.min(15000, Math.round(Number(newMl) || 0)));
        const dateStr = state.selectedDate;
        const record = { id: dateStr, date: dateStr, ml: clamped };
        if (typeof DB !== 'undefined' && typeof DB.calWater === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calWater('readwrite', 'put', record);
        }
        const idx = state.waterLogs.findIndex(w => w.id === dateStr || w.date === dateStr);
        if (idx >= 0) state.waterLogs[idx] = record;
        else state.waterLogs.push(record);
        vibrate(15);
        renderWaterTracker(dateStr);
    };

    const renderActivitiesCard = (dateStr, dayActs, burnedKcal) => {
        if (UI.activityTotal) UI.activityTotal.textContent = `${burnedKcal} ккал`;
        if (!UI.activitiesList) return;

        if (!dayActs.length) {
            UI.activitiesList.innerHTML = '';
            return;
        }

        UI.activitiesList.innerHTML = dayActs.map(act => `
            <div class="cal-act-row">
                <div class="cal-act-info">
                    <span class="cal-act-emoji">${escapeHTML(act.emoji || '🏃')}</span>
                    <div class="cal-act-text">
                        <div class="cal-act-name">${escapeHTML(act.name)}</div>
                        <div class="cal-act-meta">${round0(act.minutes)} хв${act.met ? ` · MET ${round1(act.met)}` : ''}</div>
                    </div>
                </div>
                <div class="cal-act-right">
                    <span class="cal-act-kcal">−${round0(act.kcal)} ккал</span>
                    <button type="button" class="cal-act-del-btn" data-del-act="${escapeHTML(act.id)}" title="Видалити" aria-label="Видалити активність">×</button>
                </div>
            </div>
        `).join('');
    };

    const copyFromYesterday = async (mealId = null) => {
        const yesterdayStr = shiftDateStr(state.selectedDate, -1);
        let source = getDayEntries(yesterdayStr);
        if (mealId) source = source.filter(e => e.meal === mealId);

        if (!source.length) {
            showToast(mealId ? 'Вчора у цьому прийомі їжі нічого не було' : 'Вчора немає записів для копіювання');
            return;
        }

        if (typeof DB === 'undefined' || typeof DB.calEntries !== 'function') return;
        if (!DB.instance) await DB.init();

        const now = Date.now();
        for (let i = 0; i < source.length; i++) {
            const src = source[i];
            const copy = {
                ...src,
                id: genId('ce'),
                date: state.selectedDate,
                createdAt: now + i
            };
            await DB.calEntries('readwrite', 'put', copy);
            state.entries.push(copy);
        }
        vibrate(25);
        showToast(`Скопійовано записів: ${source.length}`);
        renderDiary();
    };

    const deleteEntry = async (entryId) => {
        if (!entryId) return;
        if (typeof DB !== 'undefined' && typeof DB.calEntries === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calEntries('readwrite', 'delete', entryId);
        }
        state.entries = state.entries.filter(e => e.id !== entryId);
        vibrate(15);
        renderDiary();
    };

    // ================= FOODS & RECIPES VIEW =================
    const renderCreateCustomCTA = (query, context) => {
        const q = (query || '').trim();
        if (!q) return '';
        return `
            <div class="cal-empty-create-box">
                <button type="button" class="cal-empty-create-btn" data-create-custom-from="${escapeHTML(context)}">+ Створити «${escapeHTML(q)}» як свій продукт</button>
            </div>
        `;
    };

    const renderOnlineSearchCTA = (query, context) => {
        const q = (query || '').trim();
        if (q.length < 2) return '';
        return `
            <div class="cal-inline-search-footer">
                <button type="button" class="cal-inline-search-btn" data-online-search-inline="${escapeHTML(context)}">
                    🌐 Знайти «${escapeHTML(q)}» в Open Food Facts
                </button>
            </div>
        `;
    };

    const runOnlineSearch = async (context = 'catalog') => {
        const isSheet = context === 'sheet';
        const q = (isSheet ? (UI.sheetFoodSearch?.value || state.sheetQuery) : (UI.foodsSearch?.value || state.foodsQuery)).trim();
        if (!q) {
            const msg = 'Введіть назву продукту або штрих-код для пошуку в Open Food Facts';
            if (!isSheet && UI.onlineStatus) {
                UI.onlineStatus.textContent = msg;
                UI.onlineStatus.style.display = 'block';
            } else {
                showToast(msg);
            }
            return;
        }

        if (isSheet) {
            state.onlineLoadingSheet = true;
            state.sheetTab = 'all';
            updateSheetFoodTabsUI();
            renderAddFoodSheetList();
            const { items, error } = await searchOnlineFoods(q, state.sheetFoodRegion);
            state.onlineLoadingSheet = false;
            state.onlineFoodsSheet = items;
            if (error) showToast(error);
            else if (!items.length) showToast('В Open Food Facts нічого не знайдено');
            renderAddFoodSheetList();
            return;
        }

        state.onlineLoadingCatalog = true;
        if (UI.onlineStatus) {
            UI.onlineStatus.style.display = 'block';
            UI.onlineStatus.textContent = '🔍 Шукаємо в Open Food Facts...';
        }
        const { items, error } = await searchOnlineFoods(q, state.foodRegion);
        state.onlineLoadingCatalog = false;
        state.onlineFoodsCatalog = items;
        state.foodsTab = 'all';
        state.foodsCategory = 'all';
        if (UI.onlineStatus) {
            UI.onlineStatus.style.display = 'block';
            UI.onlineStatus.textContent = error
                ? `⚠️ ${error}`
                : (items.length ? `🌐 Знайдено онлайн: ${items.length}` : 'Онлайн нічого не знайдено');
        }
        renderFoodsView();
    };

    const renderFoodsView = () => {
        // Region pills inside Filter Sheet
        document.querySelectorAll('.cal-region-pill[data-region]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-region') === state.foodRegion);
        });

        // Underline Tabs active state
        document.querySelectorAll('.cal-foods-tab[data-food-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-food-tab') === state.foodsTab);
        });

        // Category select filter
        if (UI.foodCatSelect) {
            UI.foodCatSelect.value = state.foodsCategory || 'all';
        }

        // Filter indicator dot & active removable chips
        const hasRegionFilter = state.foodRegion && state.foodRegion !== 'all';
        const hasCatFilter = state.foodsTab === 'all' && state.foodsCategory && state.foodsCategory !== 'all';
        const hasFilter = hasRegionFilter || hasCatFilter;

        if (UI.filterDot) UI.filterDot.style.display = hasFilter ? 'block' : 'none';
        if (UI.btnOpenFilters) UI.btnOpenFilters.classList.toggle('active', hasFilter);

        if (UI.activeFiltersBar) {
            const chips = [];
            if (hasRegionFilter) {
                const regLabel = state.foodRegion === 'pl' ? '🇵🇱 Польща' : '🇺🇦 Україна';
                chips.push(`<button type="button" class="cal-active-chip" data-clear-filter="region">${regLabel} ×</button>`);
            }
            if (hasCatFilter) {
                const catObj = getCategoriesList().find(c => c.id === state.foodsCategory);
                const catLabel = catObj ? `${catObj.emoji} ${catObj.name}` : state.foodsCategory;
                chips.push(`<button type="button" class="cal-active-chip" data-clear-filter="category">${escapeHTML(catLabel)} ×</button>`);
            }
            UI.activeFiltersBar.innerHTML = chips.join('');
        }

        if (UI.onlineStatus) {
            UI.onlineStatus.style.display = UI.onlineStatus.textContent.trim() ? 'block' : 'none';
        }

        // Food items
        if (!UI.foodsList) return;
        const list = filterFoodsList({
            query: state.foodsQuery,
            tab: state.foodsTab,
            category: state.foodsCategory,
            region: state.foodRegion,
            onlineResults: state.onlineFoodsCatalog
        });

        const hasQuery = state.foodsQuery.trim().length > 0;
        const onlineCta = renderOnlineSearchCTA(state.foodsQuery, 'catalog');
        if (!list.length) {
            UI.foodsList.innerHTML = `
                <div class="cal-empty-state">Нічого не знайдено. Змініть фільтр, пошукайте онлайн або додайте власний продукт.</div>
                ${onlineCta}
                ${renderCreateCustomCTA(state.foodsQuery, 'catalog')}
            `;
            return;
        }

        const shown = list.slice(0, 120);
        const ctaHtml = (hasQuery && list.length < 5) ? renderCreateCustomCTA(state.foodsQuery, 'catalog') : '';
        UI.foodsList.innerHTML = shown.map(food => renderFoodCardHTML(food, 'catalog')).join('') + onlineCta + ctaHtml;
    };

    const renderFoodCardHTML = (food, context = 'catalog') => {
        let inlineTag = '';
        if (food.isRecipe) inlineTag = '<span class="cal-food-tag recipe">Страва</span>';
        else if (food.isCustom) inlineTag = '<span class="cal-food-tag">Свій</span>';
        else if (food.isOnline) inlineTag = '<span class="cal-food-tag online">OFF</span>';

        const metaParts = [];
        if (food.brand) metaParts.push(escapeHTML(food.brand));
        if (food.region === 'pl') metaParts.push('PL');
        metaParts.push('на 100 г');

        const editBtn = (context === 'catalog' && food.isCustom)
            ? `<button type="button" class="cal-food-edit-btn" data-edit-food="${escapeHTML(food.id)}" title="Редагувати">✏️</button>`
            : '';
        const saveOnlineBtn = (food.isOnline)
            ? `<button type="button" class="cal-food-edit-btn" data-save-online="${escapeHTML(food.id)}" title="Зберегти в Мої продукти">💾</button>`
            : '';

        return `
            <div class="cal-food-item" data-food-id="${escapeHTML(food.id)}" data-context="${context}">
                <div class="cal-food-emoji">${escapeHTML(food.emoji || '🍽️')}</div>
                <div class="cal-food-info">
                    <div class="cal-food-title-row">
                        <div class="cal-food-name">${escapeHTML(food.name)}</div>
                        ${inlineTag}
                    </div>
                    <div class="cal-food-meta-line">${metaParts.join(' · ')}</div>
                </div>
                <div class="cal-food-kcal-col">
                    <span class="cal-food-kcal-val">${round0(food.kcal)}</span>
                    <span class="cal-food-kcal-unit">ккал</span>
                </div>
                <div class="cal-food-actions">
                    ${saveOnlineBtn}
                    ${editBtn}
                    <button type="button" class="cal-quick-add-btn" data-log-food="${escapeHTML(food.id)}" title="Додати">+</button>
                </div>
            </div>
        `;
    };

    const saveOnlineFoodToCustom = async (foodId) => {
        const food = findFoodById(foodId);
        if (!food) return;
        const saved = {
            id: genId('cf'),
            name: food.name,
            brand: food.brand || '',
            barcode: food.barcode || '',
            region: food.region === 'pl' ? 'pl' : 'ua',
            emoji: '🥫',
            category: 'dishes',
            kcal: round0(food.kcal),
            protein: round1(food.protein),
            fat: round1(food.fat),
            carbs: round1(food.carbs),
            fiber: round1(food.fiber),
            sugar: round1(food.sugar),
            gi: null,
            servings: Array.isArray(food.servings) && food.servings.length ? food.servings : [{ label: '100 г', grams: 100 }],
            isCustom: true,
            isRecipe: false,
            createdAt: Date.now()
        };
        if (typeof DB !== 'undefined' && typeof DB.calCustomFoods === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calCustomFoods('readwrite', 'put', saved);
        }
        state.customFoods.unshift(saved);
        vibrate(25);
        showToast(`«${saved.name}» збережено у Мої продукти`);
        renderFoodsView();
    };

    // ================= SHEETS MANAGEMENT =================
    const ALL_SHEETS = () => [
        UI.addFoodSheet,
        UI.foodDetailSheet,
        UI.quickKcalSheet,
        UI.customFoodSheet,
        UI.recipeSheet,
        UI.activitySheet,
        UI.weightSheet,
        UI.diaryActionsSheet,
        UI.dayDetailsSheet,
        UI.foodsFilterSheet,
        UI.createMenuSheet
    ];

    const openSheet = (sheetEl) => {
        if (!sheetEl) return;
        ALL_SHEETS().forEach(s => { if (s && s !== sheetEl) s.classList.remove('open'); });
        sheetEl.classList.add('open');
        if (UI.overlay) UI.overlay.classList.add('open');
    };

    const closeAllSheets = () => {
        ALL_SHEETS().forEach(s => { if (s) s.classList.remove('open'); });
        if (UI.overlay && state.active) {
            UI.overlay.classList.remove('open');
        }
    };

    // ================= ADD FOOD SHEET =================
    const openAddFoodSheet = (mealId = null) => {
        vibrate(20);
        populateSelects();
        state.sheetMeal = mealId || getDefaultMealByTime();
        state.sheetQuery = '';
        state.sheetTab = 'all';
        state.sheetRegionOpen = false;
        state.onlineFoodsSheet = [];

        if (UI.addMealSelect) UI.addMealSelect.value = state.sheetMeal;
        if (UI.sheetFoodSearch) UI.sheetFoodSearch.value = '';
        updateSheetFoodTabsUI();
        updateSheetRegionPillsUI();
        renderAddFoodSheetList();
        openSheet(UI.addFoodSheet);

        if (UI.sheetFoodSearch) {
            setTimeout(() => UI.sheetFoodSearch.focus(), 180);
        }
    };

    const updateSheetFoodTabsUI = () => {
        if (!UI.sheetFoodTabs) return;
        UI.sheetFoodTabs.querySelectorAll('.cal-sheet-tab').forEach(btn => {
            const t = btn.getAttribute('data-sheet-tab') || btn.getAttribute('data-tab') || btn.getAttribute('data-food-tab');
            btn.classList.toggle('active', t === state.sheetTab);
        });
    };

    const updateSheetRegionPillsUI = () => {
        document.querySelectorAll('.cal-sheet-region-pill[data-sheet-region]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-sheet-region') === state.sheetFoodRegion);
        });
        if (UI.sheetBtnRegionToggle) {
            const labels = { all: 'Всі', ua: '🇺🇦', pl: '🇵🇱' };
            UI.sheetBtnRegionToggle.textContent = labels[state.sheetFoodRegion] || 'Всі';
            UI.sheetBtnRegionToggle.classList.toggle('active', state.sheetRegionOpen || state.sheetFoodRegion !== 'all');
        }
        if (UI.sheetRegionDrawer) {
            UI.sheetRegionDrawer.style.display = state.sheetRegionOpen ? 'flex' : 'none';
        }
    };

    const renderAddFoodSheetList = () => {
        if (!UI.sheetFoodList) return;
        if (state.onlineLoadingSheet) {
            UI.sheetFoodList.innerHTML = '<div class="cal-empty-state">🔍 Пошук в Open Food Facts...</div>';
            return;
        }
        const list = filterFoodsList({
            query: state.sheetQuery,
            tab: state.sheetTab,
            category: 'all',
            region: state.sheetFoodRegion,
            onlineResults: state.onlineFoodsSheet
        });

        const hasQuery = state.sheetQuery.trim().length > 0;
        const onlineCta = renderOnlineSearchCTA(state.sheetQuery, 'sheet');
        if (!list.length) {
            UI.sheetFoodList.innerHTML = `
                <div class="cal-empty-state">Продуктів не знайдено. Пошукайте в Open Food Facts або додайте свій продукт.</div>
                ${onlineCta}
                ${renderCreateCustomCTA(state.sheetQuery, 'sheet')}
            `;
            return;
        }

        const ctaHtml = (hasQuery && list.length < 5) ? renderCreateCustomCTA(state.sheetQuery, 'sheet') : '';
        UI.sheetFoodList.innerHTML = list.slice(0, 80).map(food => renderFoodCardHTML(food, 'sheet')).join('') + onlineCta + ctaHtml;
    };

    // ================= FOOD DETAIL / LOG / EDIT SHEET =================
    const openFoodDetailSheet = (food, { mealId = null, entry = null } = {}) => {
        if (!food) return;
        vibrate(20);
        populateSelects();

        state.detailFood = food;
        state.detailEntryId = entry ? entry.id : null;

        const defaultGrams = entry
            ? Number(entry.grams) || 100
            : (Array.isArray(food.servings) && food.servings[0]?.grams ? Number(food.servings[0].grams) : 100);
        state.detailSelectedServingLabel = entry
            ? (entry.servingLabel || `${round0(defaultGrams)} г`)
            : (Array.isArray(food.servings) && food.servings[0]?.label ? food.servings[0].label : `${round0(defaultGrams)} г`);

        if (UI.detailTitle) UI.detailTitle.textContent = `${food.emoji || '🍽️'} ${food.name}`;
        if (UI.detailEntryId) UI.detailEntryId.value = entry ? entry.id : '';
        if (UI.detailFoodId) UI.detailFoodId.value = food.id || '';
        if (UI.detailMeal) UI.detailMeal.value = entry?.meal || mealId || state.sheetMeal || getDefaultMealByTime();
        if (UI.detailGrams) UI.detailGrams.value = String(round0(defaultGrams));

        if (UI.detailFavBtn) {
            const fav = isFavorite(food.id);
            UI.detailFavBtn.style.display = food.isOnline ? 'none' : 'inline-flex';
            UI.detailFavBtn.classList.toggle('active', fav);
            UI.detailFavBtn.textContent = fav ? '★' : '☆';
        }

        if (UI.detailDeleteBtn) {
            UI.detailDeleteBtn.style.display = entry ? 'inline-flex' : 'none';
        }
        if (UI.detailSaveBtn) {
            UI.detailSaveBtn.textContent = entry ? 'Зберегти зміни' : 'Додати в щоденник';
        }

        // Serving preset chips (deduplicate by grams and highlight at most one chip)
        if (UI.detailServings) {
            const presets = [];
            const seen = new Set();
            const seenGrams = new Set();
            const addPreset = (label, grams, { allowDupGrams = false } = {}) => {
                const g = Math.round(Number(grams) || 0);
                if (g <= 0) return;
                const cleanLabel = String(label || `${g} г`).trim();
                const key = `${cleanLabel}_${g}`;
                if (seen.has(key)) return;
                if (!allowDupGrams && seenGrams.has(g)) return;
                seen.add(key);
                seenGrams.add(g);
                presets.push({ label: cleanLabel, grams: g });
            };
            if (Array.isArray(food.servings)) {
                food.servings.forEach(s => addPreset(s.label, s.grams, { allowDupGrams: true }));
            }
            addPreset('100 г', 100);
            addPreset('50 г', 50);
            addPreset('150 г', 150);
            addPreset('200 г', 200);

            let matched = false;
            UI.detailServings.innerHTML = presets.map(p => {
                const isActive = !matched && round0(defaultGrams) === p.grams;
                if (isActive) matched = true;
                const text = p.label.toLowerCase() === `${p.grams} г` ? `${p.grams} г` : `${p.label} (${p.grams} г)`;
                return `
                <button type="button" class="cal-serving-chip ${isActive ? 'active' : ''}" data-grams="${p.grams}" data-label="${escapeHTML(p.label)}">
                    ${escapeHTML(text)}
                </button>
            `;
            }).join('');
        }

        updateFoodDetailPreview();
        openSheet(UI.foodDetailSheet);
    };

    const updateFoodDetailPreview = () => {
        if (!state.detailFood) return;
        const grams = Math.max(0, Number(UI.detailGrams?.value) || 0);
        const n = calcNutrition(state.detailFood, grams);
        if (UI.detailPreviewKcal) UI.detailPreviewKcal.textContent = `${round0(n.kcal)}`;
        if (UI.detailPreviewP) UI.detailPreviewP.textContent = `${round1(n.protein)} г`;
        if (UI.detailPreviewF) UI.detailPreviewF.textContent = `${round1(n.fat)} г`;
        if (UI.detailPreviewC) UI.detailPreviewC.textContent = `${round1(n.carbs)} г`;
        if (UI.detailPreviewFiber) UI.detailPreviewFiber.textContent = `${round1(n.fiber)} г`;
    };

    const saveFoodDetailEntry = async () => {
        if (!state.detailFood) return;
        const grams = Math.max(1, Number(UI.detailGrams?.value) || 0);
        const meal = UI.detailMeal?.value || getDefaultMealByTime();
        const n = calcNutrition(state.detailFood, grams);

        const existing = state.detailEntryId ? state.entries.find(e => e.id === state.detailEntryId) : null;
        const entry = {
            id: existing ? existing.id : genId('ce'),
            date: existing ? existing.date : state.selectedDate,
            meal,
            foodId: state.detailFood.id || '',
            name: state.detailFood.name,
            emoji: state.detailFood.emoji || '🍽️',
            grams: round0(grams),
            servingLabel: state.detailSelectedServingLabel || `${round0(grams)} г`,
            kcal: round0(n.kcal),
            protein: round1(n.protein),
            fat: round1(n.fat),
            carbs: round1(n.carbs),
            fiber: round1(n.fiber),
            sugar: round1(n.sugar),
            isQuick: !!existing?.isQuick,
            createdAt: existing ? existing.createdAt : Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calEntries === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calEntries('readwrite', 'put', entry);
        }

        if (existing) {
            const idx = state.entries.findIndex(e => e.id === existing.id);
            if (idx >= 0) state.entries[idx] = entry;
        } else {
            state.entries.push(entry);
            if (state.detailFood.id && !state.detailFood.isOnline) {
                await recordRecentFood(state.detailFood.id);
            }
        }

        vibrate(25);
        closeAllSheets();
        showToast(existing ? 'Запис оновлено' : `Додано: ${entry.name} (${entry.kcal} ккал)`);
        renderActiveTab();
    };

    // ================= QUICK KCAL SHEET =================
    const openQuickKcalSheet = (mealId = null) => {
        vibrate(20);
        populateSelects();
        if (UI.quickKcalForm) UI.quickKcalForm.reset();
        if (UI.quickMeal) UI.quickMeal.value = mealId || getDefaultMealByTime();
        openSheet(UI.quickKcalSheet);
        if (UI.quickKcal) setTimeout(() => UI.quickKcal.focus(), 160);
    };

    const handleQuickKcalSubmit = async (e) => {
        e.preventDefault();
        const kcal = Math.max(1, round0(UI.quickKcal?.value));
        if (!kcal) return;
        const name = (UI.quickName?.value || '').trim() || 'Швидкий запис';
        const meal = UI.quickMeal?.value || getDefaultMealByTime();
        const protein = Math.max(0, round1(UI.quickP?.value));
        const fat = Math.max(0, round1(UI.quickF?.value));
        const carbs = Math.max(0, round1(UI.quickC?.value));

        const entry = {
            id: genId('ce'),
            date: state.selectedDate,
            meal,
            foodId: '',
            name,
            emoji: '⚡',
            grams: 100,
            servingLabel: 'Швидкі ккал',
            kcal,
            protein,
            fat,
            carbs,
            fiber: 0,
            sugar: 0,
            isQuick: true,
            createdAt: Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calEntries === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calEntries('readwrite', 'put', entry);
        }
        state.entries.push(entry);
        vibrate(25);
        closeAllSheets();
        showToast(`Додано ${kcal} ккал`);
        renderActiveTab();
    };

    // ================= CUSTOM FOOD CRUD SHEET =================
    const openCustomFoodSheet = (food = null, prefill = {}) => {
        vibrate(20);
        populateSelects();
        if (UI.customFoodForm) UI.customFoodForm.reset();

        if (food) {
            state.customFoodReturnMeal = null;
            if (UI.customFoodTitle) UI.customFoodTitle.textContent = 'Редагувати продукт';
            if (UI.cfId) UI.cfId.value = food.id;
            if (UI.cfName) UI.cfName.value = food.name || '';
            if (UI.cfBrand) UI.cfBrand.value = food.brand || '';
            if (UI.cfBarcode) UI.cfBarcode.value = food.barcode || '';
            if (UI.cfRegion) UI.cfRegion.value = food.region === 'pl' ? 'pl' : 'ua';
            if (UI.cfAddToDiary) UI.cfAddToDiary.checked = false;
            if (UI.cfEmoji) UI.cfEmoji.value = food.emoji || '🥗';
            if (UI.cfCategory) UI.cfCategory.value = food.category || 'dishes';
            if (UI.cfKcal) UI.cfKcal.value = food.kcal ?? '';
            if (UI.cfP) UI.cfP.value = food.protein ?? '';
            if (UI.cfF) UI.cfF.value = food.fat ?? '';
            if (UI.cfC) UI.cfC.value = food.carbs ?? '';
            if (UI.cfFiber) UI.cfFiber.value = food.fiber ?? '';
            if (UI.cfSugar) UI.cfSugar.value = food.sugar ?? '';
            const customServing = Array.isArray(food.servings) ? food.servings.find(s => s.label !== '100 г') : null;
            if (UI.cfServingLabel) UI.cfServingLabel.value = customServing?.label || '';
            if (UI.cfServingGrams) UI.cfServingGrams.value = customServing?.grams || '';
            if (UI.cfDeleteBtn) UI.cfDeleteBtn.style.display = 'inline-flex';
        } else {
            const q = String(prefill?.query || '').trim();
            const isDigits = /^\d{6,14}$/.test(q);
            state.customFoodReturnMeal = prefill?.mealId || null;

            if (UI.customFoodTitle) UI.customFoodTitle.textContent = 'Новий продукт';
            if (UI.cfId) UI.cfId.value = '';
            if (UI.cfName) UI.cfName.value = isDigits ? '' : q;
            if (UI.cfBrand) UI.cfBrand.value = prefill?.brand || '';
            if (UI.cfBarcode) UI.cfBarcode.value = isDigits ? q : (prefill?.barcode || '');
            if (UI.cfRegion) UI.cfRegion.value = prefill?.region === 'pl' ? 'pl' : 'ua';
            if (UI.cfAddToDiary) UI.cfAddToDiary.checked = !!prefill?.addToDiary;
            if (UI.cfEmoji) UI.cfEmoji.value = '🥗';
            if (UI.cfDeleteBtn) UI.cfDeleteBtn.style.display = 'none';
        }

        openSheet(UI.customFoodSheet);
        if (!food && UI.cfName) {
            setTimeout(() => UI.cfName.focus(), 160);
        }
    };

    const handleCustomFoodSubmit = async (e) => {
        e.preventDefault();
        const name = (UI.cfName?.value || '').trim();
        if (!name) return;

        const id = (UI.cfId?.value || '').trim() || genId('cf');
        const servings = [];
        const sLabel = (UI.cfServingLabel?.value || '').trim();
        const sGrams = round0(UI.cfServingGrams?.value);
        if (sLabel && sGrams > 0) {
            servings.push({ label: sLabel, grams: sGrams });
        }
        servings.push({ label: '100 г', grams: 100 });

        const item = {
            id,
            name,
            brand: (UI.cfBrand?.value || '').trim(),
            barcode: (UI.cfBarcode?.value || '').trim(),
            region: UI.cfRegion?.value === 'pl' ? 'pl' : 'ua',
            emoji: (UI.cfEmoji?.value || '').trim() || '🥗',
            category: UI.cfCategory?.value || 'dishes',
            kcal: Math.max(0, round0(UI.cfKcal?.value)),
            protein: Math.max(0, round1(UI.cfP?.value)),
            fat: Math.max(0, round1(UI.cfF?.value)),
            carbs: Math.max(0, round1(UI.cfC?.value)),
            fiber: Math.max(0, round1(UI.cfFiber?.value)),
            sugar: Math.max(0, round1(UI.cfSugar?.value)),
            gi: null,
            servings,
            isCustom: true,
            isRecipe: false,
            createdAt: Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calCustomFoods === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calCustomFoods('readwrite', 'put', item);
        }
        const idx = state.customFoods.findIndex(f => f.id === id);
        if (idx >= 0) state.customFoods[idx] = item;
        else state.customFoods.unshift(item);

        const shouldAddToDiary = !!UI.cfAddToDiary?.checked;
        const returnMeal = state.customFoodReturnMeal || state.sheetMeal || getDefaultMealByTime();
        state.customFoodReturnMeal = null;

        vibrate(25);
        showToast(`Продукт «${name}» збережено`);

        if (shouldAddToDiary) {
            openFoodDetailSheet(item, { mealId: returnMeal });
        } else {
            closeAllSheets();
            renderActiveTab();
        }
    };

    const deleteCustomFood = async (id) => {
        if (!id) return;
        const target = state.customFoods.find(f => f.id === id);
        const ok = await Utils.confirm({
            title: 'Видалити продукт?',
            text: `Видалити «${target?.name || 'продукт'}»?`
        });
        if (!ok) return;
        if (typeof DB !== 'undefined' && typeof DB.calCustomFoods === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calCustomFoods('readwrite', 'delete', id);
        }
        state.customFoods = state.customFoods.filter(f => f.id !== id);
        vibrate(20);
        closeAllSheets();
        showToast('Видалено');
        renderActiveTab();
    };

    // ================= MULTI-INGREDIENT RECIPE BUILDER =================
    const openRecipeSheet = (recipe = null) => {
        vibrate(20);
        if (UI.recipeForm) UI.recipeForm.reset();
        state.recipeEditingId = recipe ? recipe.id : null;
        state.recipeIngredients = recipe && Array.isArray(recipe.ingredients)
            ? recipe.ingredients.map(i => ({ ...i }))
            : [];

        if (UI.recipeSheetTitle) UI.recipeSheetTitle.textContent = recipe ? 'Редагувати страву' : 'Нова страва / рецепт';
        if (UI.recId) UI.recId.value = recipe ? recipe.id : '';
        if (UI.recName) UI.recName.value = recipe ? (recipe.name || '') : '';
        if (UI.recEmoji) UI.recEmoji.value = recipe ? (recipe.emoji || '🍲') : '🍲';
        if (UI.recFinalWeight) UI.recFinalWeight.value = recipe && recipe.finalWeight ? String(recipe.finalWeight) : '';
        if (UI.recServings) UI.recServings.value = recipe && recipe.servingsCount ? String(recipe.servingsCount) : '2';
        if (UI.recIngSearch) UI.recIngSearch.value = '';
        if (UI.recIngResults) UI.recIngResults.innerHTML = '';
        if (UI.recDeleteBtn) UI.recDeleteBtn.style.display = recipe ? 'inline-flex' : 'none';

        renderRecipeIngredients();
        updateRecipeSummary();
        openSheet(UI.recipeSheet);
    };

    const computeRecipeTotals = () => {
        let totalRawWeight = 0;
        let totalKcal = 0, totalP = 0, totalF = 0, totalC = 0, totalFiber = 0, totalSugar = 0;

        for (const ing of state.recipeIngredients) {
            const g = Math.max(0, Number(ing.grams) || 0);
            totalRawWeight += g;
            const n = calcNutrition(ing.per100 || ing, g);
            totalKcal += n.kcal;
            totalP += n.protein;
            totalF += n.fat;
            totalC += n.carbs;
            totalFiber += n.fiber;
            totalSugar += n.sugar;
        }

        const customFinal = Number(UI.recFinalWeight?.value) || 0;
        const finalWeight = customFinal > 0 ? customFinal : totalRawWeight;
        const servingsCount = Math.max(1, round0(UI.recServings?.value) || 1);

        // Also check CaloriesCalc.calcRecipePer100g if compatible
        const calc = getCalc();
        let per100 = { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugar: 0 };
        if (finalWeight > 0) {
            if (typeof calc.calcRecipePer100g === 'function') {
                const payload = state.recipeIngredients.map(ing => ({
                    food: ing.per100 || ing,
                    ...(ing.per100 || ing),
                    grams: Number(ing.grams) || 0
                }));
                try {
                    const res = calc.calcRecipePer100g(payload, finalWeight);
                    if (res && Number.isFinite(res.kcal)) {
                        per100 = {
                            kcal: round0(res.kcal),
                            protein: round1(res.protein),
                            fat: round1(res.fat),
                            carbs: round1(res.carbs),
                            fiber: round1(res.fiber),
                            sugar: round1(res.sugar)
                        };
                    }
                } catch (_) {
                    // fallback below
                }
            }
            if (per100.kcal === 0 && totalKcal > 0) {
                const mult = 100 / finalWeight;
                per100 = {
                    kcal: round0(totalKcal * mult),
                    protein: round1(totalP * mult),
                    fat: round1(totalF * mult),
                    carbs: round1(totalC * mult),
                    fiber: round1(totalFiber * mult),
                    sugar: round1(totalSugar * mult)
                };
            }
        }

        const perServingGrams = finalWeight > 0 ? Math.round(finalWeight / servingsCount) : 0;
        const perServing = {
            kcal: Math.round(totalKcal / servingsCount),
            protein: round1(totalP / servingsCount),
            fat: round1(totalF / servingsCount),
            carbs: round1(totalC / servingsCount),
            fiber: round1(totalFiber / servingsCount)
        };

        return { totalRawWeight: round0(totalRawWeight), finalWeight: round0(finalWeight), servingsCount, perServingGrams, totalKcal: round0(totalKcal), per100, perServing };
    };

    const renderRecipeIngSearchResults = () => {
        if (!UI.recIngResults) return;
        const nq = normalizeSearch(UI.recIngSearch?.value || '');
        if (nq.length < 1) {
            UI.recIngResults.innerHTML = '';
            return;
        }
        const matches = getAllLocalFoods()
            .filter(f => f.id !== state.recipeEditingId && matchesFoodSearch(f, nq))
            .slice(0, 8);

        if (!matches.length) {
            UI.recIngResults.innerHTML = '<div class="cal-meal-empty">Інгредієнт не знайдено</div>';
            return;
        }

        UI.recIngResults.innerHTML = matches.map(f => `
            <button type="button" class="cal-ing-result-item" data-add-ing="${escapeHTML(f.id)}">
                <span>${escapeHTML(f.emoji || '🍽️')} ${escapeHTML(f.name)}</span>
                <span class="cal-entry-sub">${round0(f.kcal)} ккал/100г</span>
            </button>
        `).join('');
    };

    const renderRecipeIngredients = () => {
        if (!UI.recIngList) return;
        if (!state.recipeIngredients.length) {
            UI.recIngList.innerHTML = '<div class="cal-meal-empty">Додайте інгредієнти через пошук вище</div>';
            return;
        }

        UI.recIngList.innerHTML = state.recipeIngredients.map((ing, idx) => {
            const n = calcNutrition(ing.per100 || ing, ing.grams);
            return `
                <div class="cal-ing-row" data-ing-idx="${idx}">
                    <div class="cal-ing-row-name">
                        <div>${escapeHTML(ing.emoji || '🍽️')} ${escapeHTML(ing.name)}</div>
                        <div class="cal-entry-sub">${round0(n.kcal)} ккал · Б ${round1(n.protein)} · Ж ${round1(n.fat)} · В ${round1(n.carbs)}</div>
                    </div>
                    <input type="number" data-ing-grams="${idx}" value="${round0(ing.grams)}" min="1" max="10000" step="1" aria-label="Грами">
                    <span class="cal-entry-sub">г</span>
                    <button type="button" class="cal-entry-del-btn" data-del-ing="${idx}" title="Прибрати">×</button>
                </div>
            `;
        }).join('');
    };

    const updateRecipeSummary = () => {
        if (!UI.recSummary) return;
        const s = computeRecipeTotals();
        if (s.totalRawWeight <= 0) {
            UI.recSummary.innerHTML = '<span>Додайте хоча б 1 інгредієнт для розрахунку КБЖВ</span>';
            return;
        }
        UI.recSummary.innerHTML = `
            <div class="cal-rec-sum-line">
                <strong>На 100 г:</strong> ${s.per100.kcal} ккал · Б ${s.per100.protein} · Ж ${s.per100.fat} · В ${s.per100.carbs} · Кл ${s.per100.fiber}
            </div>
            <div class="cal-rec-sum-line">
                <strong>1 порція (${s.perServingGrams} г):</strong> ${s.perServing.kcal} ккал · Б ${s.perServing.protein} · Ж ${s.perServing.fat} · В ${s.perServing.carbs}
            </div>
            <div class="cal-rec-sum-sub">
                Сира вага: ${s.totalRawWeight} г · Готова: ${s.finalWeight} г · Всього: ${s.totalKcal} ккал
            </div>
        `;
    };

    const handleRecipeSubmit = async (e) => {
        e.preventDefault();
        const name = (UI.recName?.value || '').trim();
        if (!name) return;
        if (!state.recipeIngredients.length) {
            showToast('Додайте хоча б 1 інгредієнт');
            return;
        }
        const s = computeRecipeTotals();
        if (s.finalWeight <= 0) {
            showToast('Вкажіть вагу інгредієнтів');
            return;
        }

        const id = (UI.recId?.value || '').trim() || genId('rec');
        const servings = [];
        if (s.perServingGrams > 0) {
            servings.push({ label: '1 порція', grams: s.perServingGrams });
        }
        servings.push({ label: '100 г', grams: 100 });

        const recipe = {
            id,
            name,
            emoji: (UI.recEmoji?.value || '').trim() || '🍲',
            category: 'dishes',
            kcal: s.per100.kcal,
            protein: s.per100.protein,
            fat: s.per100.fat,
            carbs: s.per100.carbs,
            fiber: s.per100.fiber,
            sugar: s.per100.sugar,
            gi: null,
            servings,
            isCustom: true,
            isRecipe: true,
            ingredients: state.recipeIngredients.map(i => ({ ...i })),
            finalWeight: s.finalWeight,
            servingsCount: s.servingsCount,
            createdAt: Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calCustomFoods === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calCustomFoods('readwrite', 'put', recipe);
        }
        const idx = state.customFoods.findIndex(f => f.id === id);
        if (idx >= 0) state.customFoods[idx] = recipe;
        else state.customFoods.unshift(recipe);

        vibrate(25);
        closeAllSheets();
        showToast(`Страву «${name}» збережено (${recipe.kcal} ккал/100г)`);
        renderActiveTab();
    };

    // ================= ACTIVITY SHEET =================
    const openActivitySheet = () => {
        vibrate(20);
        state.actSearch = '';
        const list = getActivitiesCatalog();
        state.selectedActivity = list[0] || { id: 'walk', name: 'Швидка ходьба', emoji: '🚶', met: 4.3 };

        if (UI.actSearch) UI.actSearch.value = '';
        if (UI.actMinutes) UI.actMinutes.value = '30';
        selectActivityItem(state.selectedActivity);
        renderActivityPickerList();
        openSheet(UI.activitySheet);
    };

    const selectActivityItem = (act) => {
        if (!act) return;
        state.selectedActivity = act;
        if (UI.actSelectedName) UI.actSelectedName.value = act.name || '';
        if (UI.actEmoji) UI.actEmoji.value = act.emoji || '🏃';
        if (UI.actMet) UI.actMet.value = String(act.met || 4);
        recalcActivitySheetKcal();
    };

    const recalcActivitySheetKcal = () => {
        const met = Number(UI.actMet?.value) || 4;
        const mins = Math.max(1, Number(UI.actMinutes?.value) || 30);
        const weight = Number(state.profile.weight) || 70;
        const kcal = calcActKcal(met, weight, mins);
        if (UI.actKcalInput) UI.actKcalInput.value = String(kcal);
    };

    const renderActivityPickerList = () => {
        if (!UI.actList) return;
        const q = (state.actSearch || '').trim().toLowerCase();
        const items = getActivitiesCatalog().filter(a => !q || (a.name || '').toLowerCase().includes(q));
        if (!items.length) {
            UI.actList.innerHTML = '<div class="cal-meal-empty">Вправу не знайдено — введіть вручну нижче</div>';
            return;
        }
        UI.actList.innerHTML = items.map(a => `
            <button type="button" class="cal-act-pick-item ${state.selectedActivity?.id === a.id ? 'selected' : ''}" data-pick-act="${escapeHTML(a.id)}">
                <span>${escapeHTML(a.emoji || '🏃')} ${escapeHTML(a.name)}</span>
                <span class="cal-act-pick-met">MET ${round1(a.met)}</span>
            </button>
        `).join('');
    };

    const handleActivitySubmit = async (e) => {
        e.preventDefault();
        const name = (UI.actSelectedName?.value || '').trim();
        const minutes = Math.max(1, round0(UI.actMinutes?.value));
        const kcal = Math.max(1, round0(UI.actKcalInput?.value));
        if (!name || !kcal) return;

        const record = {
            id: genId('act'),
            date: state.selectedDate,
            activityId: state.selectedActivity?.id || 'custom',
            name,
            emoji: (UI.actEmoji?.value || '').trim() || '🏃',
            met: Number(UI.actMet?.value) || 0,
            minutes,
            kcal,
            createdAt: Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calActivities === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calActivities('readwrite', 'put', record);
        }
        state.activities.push(record);
        vibrate(25);
        closeAllSheets();
        showToast(`+${kcal} ккал активності`);
        renderActiveTab();
    };

    const deleteActivity = async (actId) => {
        if (!actId) return;
        if (typeof DB !== 'undefined' && typeof DB.calActivities === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calActivities('readwrite', 'delete', actId);
        }
        state.activities = state.activities.filter(a => a.id !== actId);
        vibrate(15);
        renderDiary();
    };

    // ================= WEIGHT / BODY LOG SHEET =================
    const openWeightSheet = () => {
        vibrate(20);
        if (UI.weightForm) UI.weightForm.reset();
        const today = formatLocalDate(new Date());
        if (UI.wtDate) UI.wtDate.value = today;
        const latest = state.bodyLogs.length ? state.bodyLogs[state.bodyLogs.length - 1] : null;
        if (UI.wtWeight) UI.wtWeight.value = latest ? String(latest.weight) : String(state.profile.weight || 70);
        openSheet(UI.weightSheet);
        if (UI.wtWeight) setTimeout(() => UI.wtWeight.focus(), 160);
    };

    const handleWeightSubmit = async (e) => {
        e.preventDefault();
        const date = UI.wtDate?.value || formatLocalDate(new Date());
        const weight = round1(UI.wtWeight?.value);
        if (!weight || weight < 20 || weight > 350) return;

        const waist = UI.wtWaist?.value ? round1(UI.wtWaist.value) : null;
        const chest = UI.wtChest?.value ? round1(UI.wtChest.value) : null;
        const hips = UI.wtHips?.value ? round1(UI.wtHips.value) : null;
        const note = (UI.wtNote?.value || '').trim();

        const record = {
            id: `wt_${date}`,
            date,
            weight,
            waist,
            chest,
            hips,
            note,
            createdAt: Date.now()
        };

        if (typeof DB !== 'undefined' && typeof DB.calBodyLogs === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calBodyLogs('readwrite', 'put', record);
        }

        const idx = state.bodyLogs.findIndex(b => b.id === record.id || b.date === date);
        if (idx >= 0) state.bodyLogs[idx] = record;
        else state.bodyLogs.push(record);
        state.bodyLogs.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

        // Sync profile.weight if this is the latest entry
        const latest = state.bodyLogs[state.bodyLogs.length - 1];
        if (latest && latest.id === record.id) {
            state.profile.weight = weight;
            await saveProfileToDB();
        }

        vibrate(25);
        closeAllSheets();
        showToast(`Вагу ${weight} кг збережено`);
        renderActiveTab();
    };

    const deleteBodyLog = async (id) => {
        if (!id) return;
        if (typeof DB !== 'undefined' && typeof DB.calBodyLogs === 'function') {
            if (!DB.instance) await DB.init();
            await DB.calBodyLogs('readwrite', 'delete', id);
        }
        state.bodyLogs = state.bodyLogs.filter(b => b.id !== id);
        vibrate(15);
        renderStatsView();
    };

    // ================= STATS & WEIGHT VIEW =================
    const getChartThemeColors = () => {
        const isLight = document.body.classList.contains('light-theme');
        return {
            text: isLight ? '#4a5568' : '#a0a8b8',
            grid: isLight ? 'rgba(0, 0, 0, 0.07)' : 'rgba(255, 255, 255, 0.08)',
            tooltipBg: isLight ? 'rgba(255, 255, 255, 0.96)' : 'rgba(18, 20, 26, 0.95)',
            tooltipText: isLight ? '#1a202c' : '#f7fafc'
        };
    };

    const destroyChart = (key) => {
        if (charts[key]) {
            try { charts[key].destroy(); } catch (_) {}
            charts[key] = null;
        }
    };

    const switchStatsSubtab = (tab) => {
        state.statsTab = tab === 'body' ? 'body' : 'nutrition';
        document.querySelectorAll('#cal-stats-subtabs .cal-subtab[data-stats-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-stats-tab') === state.statsTab);
        });
        if (UI.statsPanelNutrition) {
            UI.statsPanelNutrition.style.display = state.statsTab === 'nutrition' ? 'flex' : 'none';
        }
        if (UI.statsPanelBody) {
            UI.statsPanelBody.style.display = state.statsTab === 'body' ? 'flex' : 'none';
        }
        if (state.statsTab === 'body') {
            renderWeightSection();
        } else {
            renderStatsView();
        }
    };

    const renderStatsView = () => {
        // Sub-tabs state sync
        document.querySelectorAll('#cal-stats-subtabs .cal-subtab[data-stats-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-stats-tab') === state.statsTab);
        });
        if (UI.statsPanelNutrition) {
            UI.statsPanelNutrition.style.display = state.statsTab === 'nutrition' ? 'flex' : 'none';
        }
        if (UI.statsPanelBody) {
            UI.statsPanelBody.style.display = state.statsTab === 'body' ? 'flex' : 'none';
        }

        // Period pills
        document.querySelectorAll('.cal-stats-period-pill[data-days]').forEach(btn => {
            btn.classList.toggle('active', Number(btn.getAttribute('data-days')) === state.statsDays);
        });

        const days = state.statsDays || 7;
        const todayStr = formatLocalDate(new Date());
        const dates = [];
        for (let i = days - 1; i >= 0; i--) {
            dates.push(shiftDateStr(todayStr, -i));
        }

        const goalKcal = Math.max(500, Number(state.profile.kcalGoal) || 2000);
        const dailyStats = dates.map(d => {
            const entries = getDayEntries(d);
            const acts = getDayActivities(d);
            const n = sumNutrition(entries);
            const burned = acts.reduce((s, a) => s + (Number(a.kcal) || 0), 0);
            const water = getDayWater(d);
            return { date: d, ...n, burned, water, hasFood: entries.length > 0 };
        });

        const loggedDays = dailyStats.filter(d => d.hasFood);
        const avgKcal = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.kcal, 0) / loggedDays.length) : 0;
        const avgProtein = loggedDays.length ? Math.round(loggedDays.reduce((s, d) => s + d.protein, 0) / loggedDays.length) : 0;
        const waterLoggedDays = dailyStats.filter(d => d.water > 0);
        const avgWater = waterLoggedDays.length ? Math.round(waterLoggedDays.reduce((s, d) => s + d.water, 0) / waterLoggedDays.length) : 0;

        // Calculate consecutive logging streak up to today (or yesterday)
        let streak = 0;
        const datesWithEntries = new Set(state.entries.map(e => e.date));
        let cursor = todayStr;
        if (!datesWithEntries.has(cursor)) {
            cursor = shiftDateStr(todayStr, -1);
        }
        while (datesWithEntries.has(cursor)) {
            streak++;
            cursor = shiftDateStr(cursor, -1);
            if (streak > 365) break;
        }

        if (UI.statAvgKcal) UI.statAvgKcal.textContent = `${avgKcal}`;
        if (UI.statStreak) UI.statStreak.textContent = `${streak}`;
        if (UI.statAvgProtein) UI.statAvgProtein.textContent = `${avgProtein} г`;
        if (UI.statAvgWater) UI.statAvgWater.textContent = `${(avgWater / 1000).toFixed(1)} л`;

        if (state.statsTab === 'nutrition') {
            renderKcalChart(dailyStats, goalKcal);
            renderMacroChart(loggedDays);
            renderComplianceHeatmap(goalKcal);
            renderInsights(dailyStats, loggedDays, goalKcal, streak, avgKcal, avgProtein, avgWater);
        } else {
            renderWeightSection();
        }
    };

    const renderKcalChart = (dailyStats, goalKcal) => {
        destroyChart('kcal');
        const hasAny = dailyStats.some(d => d.kcal > 0 || d.burned > 0);
        if (UI.kcalEmpty) UI.kcalEmpty.style.display = hasAny ? 'none' : 'flex';
        if (UI.kcalChart) UI.kcalChart.style.display = hasAny ? 'block' : 'none';
        if (!hasAny || !UI.kcalChart || typeof Chart === 'undefined') return;

        const tc = getChartThemeColors();
        const labels = dailyStats.map(d => {
            const dt = parseLocalDate(d.date);
            return `${dt.getDate()}.${String(dt.getMonth() + 1).padStart(2, '0')}`;
        });
        const eatenData = dailyStats.map(d => Math.round(d.kcal));
        const burnedData = dailyStats.map(d => Math.round(d.burned));
        const goalData = dailyStats.map(() => goalKcal);
        const barColors = dailyStats.map(d => {
            if (d.kcal === 0) return 'rgba(148, 163, 184, 0.25)';
            const effGoal = goalKcal + (state.profile.addBurnedToGoal ? d.burned : 0);
            if (d.kcal > effGoal * 1.08) return 'rgba(255, 82, 82, 0.85)';
            if (d.kcal >= effGoal * 0.85) return 'rgba(105, 240, 174, 0.85)';
            return 'rgba(255, 152, 56, 0.85)';
        });

        const datasets = [
            {
                type: 'bar',
                label: 'Спожито (ккал)',
                data: eatenData,
                backgroundColor: barColors,
                borderRadius: 6,
                maxBarThickness: 28,
                order: 2
            },
            {
                type: 'line',
                label: 'Норма',
                data: goalData,
                borderColor: '#ffb74d',
                borderWidth: 2,
                borderDash: [6, 4],
                pointRadius: 0,
                fill: false,
                order: 1
            }
        ];

        if (burnedData.some(v => v > 0)) {
            datasets.push({
                type: 'line',
                label: 'Спалено',
                data: burnedData,
                borderColor: '#ff7043',
                backgroundColor: 'rgba(255, 112, 67, 0.15)',
                borderWidth: 2,
                pointRadius: 2.5,
                tension: 0.3,
                fill: false,
                order: 0
            });
        }

        charts.kcal = new Chart(UI.kcalChart.getContext('2d'), {
            data: { labels, datasets },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: { color: tc.text, boxWidth: 12, font: { size: 11 } }
                    },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipText,
                        bodyColor: tc.tooltipText
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: tc.text, maxTicksLimit: 10, font: { size: 11 } }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: tc.grid },
                        ticks: { color: tc.text, font: { size: 11 } }
                    }
                }
            }
        });
    };

    const renderMacroChart = (loggedDays) => {
        destroyChart('macro');
        const totP = loggedDays.reduce((s, d) => s + d.protein, 0);
        const totF = loggedDays.reduce((s, d) => s + d.fat, 0);
        const totC = loggedDays.reduce((s, d) => s + d.carbs, 0);
        const pKcal = totP * 4;
        const fKcal = totF * 9;
        const cKcal = totC * 4;
        const sumKcal = pKcal + fKcal + cKcal;

        if (UI.macroEmpty) UI.macroEmpty.style.display = sumKcal > 0 ? 'none' : 'flex';
        if (UI.macroChart) UI.macroChart.style.display = sumKcal > 0 ? 'block' : 'none';

        if (sumKcal <= 0) {
            if (UI.macroLegend) UI.macroLegend.innerHTML = '';
            return;
        }

        const pPct = Math.round((pKcal / sumKcal) * 100);
        const fPct = Math.round((fKcal / sumKcal) * 100);
        const cPct = Math.max(0, 100 - pPct - fPct);

        if (UI.macroLegend) {
            const daysCount = Math.max(1, loggedDays.length);
            UI.macroLegend.innerHTML = `
                <div class="cal-legend-item"><span class="cal-legend-dot" style="background:#42a5f5"></span><span>Білки: <strong>${pPct}%</strong> (${Math.round(totP / daysCount)} г/д)</span></div>
                <div class="cal-legend-item"><span class="cal-legend-dot" style="background:#ffb74d"></span><span>Жири: <strong>${fPct}%</strong> (${Math.round(totF / daysCount)} г/д)</span></div>
                <div class="cal-legend-item"><span class="cal-legend-dot" style="background:#b388ff"></span><span>Вуглеводи: <strong>${cPct}%</strong> (${Math.round(totC / daysCount)} г/д)</span></div>
            `;
        }

        if (!UI.macroChart || typeof Chart === 'undefined') return;
        const tc = getChartThemeColors();
        charts.macro = new Chart(UI.macroChart.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: ['Білки', 'Жири', 'Вуглеводи'],
                datasets: [{
                    data: [Math.round(pKcal), Math.round(fKcal), Math.round(cKcal)],
                    backgroundColor: ['#42a5f5', '#ffb74d', '#b388ff'],
                    borderWidth: 0,
                    hoverOffset: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '66%',
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: tc.tooltipBg,
                        titleColor: tc.tooltipText,
                        bodyColor: tc.tooltipText,
                        callbacks: {
                            label: (ctx) => `${ctx.label}: ${ctx.raw} ккал (${Math.round((ctx.raw / sumKcal) * 100)}%)`
                        }
                    }
                }
            }
        });
    };

    const renderComplianceHeatmap = (goalKcal) => {
        if (!UI.complianceGrid) return;
        const count = state.statsDays >= 30 ? 30 : 14;
        const todayStr = formatLocalDate(new Date());
        const cells = [];

        for (let i = count - 1; i >= 0; i--) {
            const d = shiftDateStr(todayStr, -i);
            const entries = getDayEntries(d);
            const burned = getDayActivities(d).reduce((s, a) => s + (Number(a.kcal) || 0), 0);
            const effGoal = goalKcal + (state.profile.addBurnedToGoal ? burned : 0);
            const eaten = Math.round(entries.reduce((s, e) => s + (Number(e.kcal) || 0), 0));

            let cls = 'empty';
            if (entries.length > 0) {
                const ratio = eaten / effGoal;
                if (ratio >= 0.85 && ratio <= 1.08) cls = 'hit';
                else if (ratio > 1.08) cls = 'over';
                else cls = 'close';
            }

            const dayNum = parseLocalDate(d).getDate();
            cells.push(`<div class="cal-day-dot ${cls}" title="${escapeHTML(d)}: ${eaten} / ${effGoal} ккал">${dayNum}</div>`);
        }

        UI.complianceGrid.innerHTML = cells.join('');
    };

    const renderWeightSection = () => {
        const logs = state.bodyLogs;
        const latest = logs.length ? logs[logs.length - 1] : null;
        const currentWt = latest ? Number(latest.weight) : Number(state.profile.weight) || 0;
        const targetWt = Number(state.profile.targetWeight) || 0;

        if (UI.currentWeight) UI.currentWeight.textContent = currentWt ? `${round1(currentWt)} кг` : '—';
        if (UI.targetWeightDisplay) UI.targetWeightDisplay.textContent = targetWt ? `${round1(targetWt)} кг` : '—';

        if (UI.weightDiff) {
            if (currentWt && targetWt) {
                const diff = round1(currentWt - targetWt);
                UI.weightDiff.textContent = diff === 0 ? 'Ціль досягнута!' : (diff > 0 ? `−${diff} кг до цілі` : `+${Math.abs(diff)} кг до цілі`);
            } else {
                UI.weightDiff.textContent = '—';
            }
        }

        // BMI Badge & Marker (15..40 -> 0..100%)
        const bmiInfo = calcBMIInfo(currentWt, state.profile.height);
        if (UI.bmiBadge) {
            UI.bmiBadge.classList.remove('underweight', 'normal', 'overweight', 'obese');
            if (bmiInfo.status) UI.bmiBadge.classList.add(bmiInfo.status);
            UI.bmiBadge.textContent = bmiInfo.value ? `ІМТ ${bmiInfo.value} · ${bmiInfo.label}` : 'ІМТ —';
        }
        if (UI.bmiMarker) {
            const pct = bmiInfo.value ? Math.max(2, Math.min(98, ((bmiInfo.value - 15) / 25) * 100)) : 50;
            UI.bmiMarker.style.left = `${pct}%`;
        }

        // Weight Chart
        destroyChart('weight');
        const hasLogs = logs.length > 0;
        if (UI.weightEmpty) UI.weightEmpty.style.display = hasLogs ? 'none' : 'flex';
        if (UI.weightChart) UI.weightChart.style.display = hasLogs ? 'block' : 'none';

        if (hasLogs && UI.weightChart && typeof Chart !== 'undefined') {
            const tc = getChartThemeColors();
            const recentLogs = logs.slice(-30);
            const labels = recentLogs.map(l => {
                const dt = parseLocalDate(l.date);
                return `${dt.getDate()}.${String(dt.getMonth() + 1).padStart(2, '0')}`;
            });
            const values = recentLogs.map(l => Number(l.weight));
            const bodyStyle = getComputedStyle(document.body);
            const wtColor = bodyStyle.getPropertyValue('--cal-accent').trim() || '#ff9838';
            const wtRgb = bodyStyle.getPropertyValue('--accent-rgb').trim() || '255, 152, 56';
            const datasets = [
                {
                    label: 'Вага (кг)',
                    data: values,
                    borderColor: wtColor,
                    backgroundColor: `rgba(${wtRgb}, 0.14)`,
                    borderWidth: 2.5,
                    pointRadius: 3.5,
                    pointBackgroundColor: wtColor,
                    tension: 0.3,
                    fill: true
                }
            ];
            if (targetWt > 0) {
                datasets.push({
                    label: 'Ціль',
                    data: recentLogs.map(() => targetWt),
                    borderColor: '#b388ff',
                    borderWidth: 1.8,
                    borderDash: [5, 5],
                    pointRadius: 0,
                    fill: false
                });
            }

            charts.weight = new Chart(UI.weightChart.getContext('2d'), {
                type: 'line',
                data: { labels, datasets },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: true, labels: { color: tc.text, boxWidth: 12, font: { size: 11 } } },
                        tooltip: { backgroundColor: tc.tooltipBg, titleColor: tc.tooltipText, bodyColor: tc.tooltipText }
                    },
                    scales: {
                        x: { grid: { display: false }, ticks: { color: tc.text, font: { size: 11 } } },
                        y: { grid: { color: tc.grid }, ticks: { color: tc.text, font: { size: 11 } } }
                    }
                }
            });
        }

        // Weight History list
        if (UI.weightHistory) {
            if (!logs.length) {
                UI.weightHistory.innerHTML = '<div class="cal-meal-empty">Додайте перший замір ваги для відстеження прогресу</div>';
            } else {
                const recent = [...logs].reverse().slice(0, 10);
                UI.weightHistory.innerHTML = recent.map(item => {
                    const extras = [];
                    if (item.waist) extras.push(`Талія ${item.waist} см`);
                    if (item.chest) extras.push(`Груди ${item.chest} см`);
                    if (item.hips) extras.push(`Стегна ${item.hips} см`);
                    if (item.note) extras.push(item.note);
                    return `
                        <div class="cal-weight-row">
                            <div class="cal-weight-row-left">
                                <div class="cal-weight-row-date">${escapeHTML(item.date)}</div>
                                ${extras.length ? `<div class="cal-weight-row-meta">${escapeHTML(extras.join(' · '))}</div>` : ''}
                            </div>
                            <div class="cal-weight-row-right">
                                <span class="cal-weight-row-val">${round1(item.weight)} кг</span>
                                <button type="button" class="cal-entry-del-btn" data-del-wt="${escapeHTML(item.id)}" title="Видалити">×</button>
                            </div>
                        </div>
                    `;
                }).join('');
            }
        }
    };

    const renderInsights = (dailyStats, loggedDays, goalKcal, streak, avgKcal, avgProtein, avgWater) => {
        if (!UI.insightsList) return;
        const insights = [];

        if (!loggedDays.length) {
            insights.push({
                type: 'info',
                text: 'Почніть вести щоденник харчування, щоб отримувати персональні підказки щодо калорій, білка та води.'
            });
        } else {
            const diff = avgKcal - goalKcal;
            if (Math.abs(diff) <= goalKcal * 0.08) {
                insights.push({ type: 'good', text: `🎯 Чудова стабільність! Середня калорійність (${avgKcal} ккал) майже ідеально відповідає нормі (${goalKcal} ккал).` });
            } else if (diff > 0) {
                insights.push({ type: 'warn', text: `📈 Середній профіцит становить +${diff} ккал/день відносно норми ${goalKcal} ккал.` });
            } else {
                insights.push({ type: 'info', text: `📉 Середній дефіцит становить ${Math.abs(diff)} ккал/день відносно норми ${goalKcal} ккал.` });
            }

            const pGoal = Number(state.profile.proteinGoal) || 120;
            if (avgProtein >= pGoal * 0.85) {
                insights.push({ type: 'good', text: `💪 Відмінний рівень білка: в середньому ${avgProtein} г/день (ціль ${pGoal} г).` });
            } else {
                insights.push({ type: 'warn', text: `🥚 Білка замало: в середньому ${avgProtein} г/день при цілі ${pGoal} г. Додайте яйця, сир, рибу або куряче філе.` });
            }

            const wGoal = Number(state.profile.waterGoal) || 2500;
            if (avgWater >= wGoal * 0.85) {
                insights.push({ type: 'good', text: `💧 Гарна гідратація: середнє споживання води ${(avgWater / 1000).toFixed(1)} л/день.` });
            } else if (avgWater > 0) {
                insights.push({ type: 'warn', text: `💧 Варто пити більше води: зараз ${(avgWater / 1000).toFixed(1)} л при нормі ${(wGoal / 1000).toFixed(1)} л.` });
            }

            if (streak >= 3) {
                insights.push({ type: 'good', text: `🔥 Серія записів: ${streak} днів поспіль! Регулярність — головний фактор результату.` });
            }
        }

        UI.insightsList.innerHTML = insights.map(ins =>
            `<div class="cal-insight-item ${ins.type}">${escapeHTML(ins.text)}</div>`
        ).join('');
    };

    // ================= PROFILE & CALCULATOR VIEW =================
    const readProfileFormDraft = () => ({
        ...state.profile,
        sex: UI.profSex?.value || state.profile.sex || 'male',
        age: Math.max(10, Math.min(120, Number(UI.profAge?.value) || state.profile.age || 25)),
        height: Math.max(100, Math.min(250, Number(UI.profHeight?.value) || state.profile.height || 175)),
        weight: Math.max(25, Math.min(350, Number(UI.profWeight?.value) || state.profile.weight || 70)),
        targetWeight: Math.max(25, Math.min(350, Number(UI.profTargetWeight?.value) || state.profile.targetWeight || 70)),
        activityLevel: Number(UI.profActivity?.value) || state.profile.activityLevel || 1.55,
        goalType: UI.profGoalType?.value || state.profile.goalType || 'maintain',
        formula: UI.profFormula?.value || state.profile.formula || 'mifflin',
        macroPreset: state.draftPreset || 'balanced'
    });

    const updateProfileCalcPreview = (applyToGoalInputs = false) => {
        const draft = readProfileFormDraft();
        const plan = calcPlan(draft);

        if (UI.calcBmr) UI.calcBmr.textContent = `${round0(plan.bmr)} ккал`;
        if (UI.calcTdee) UI.calcTdee.textContent = `${round0(plan.tdee)} ккал`;
        if (UI.calcTarget) UI.calcTarget.textContent = `${round0(plan.kcalGoal)} ккал`;
        if (UI.calcBmi) UI.calcBmi.textContent = `${plan.bmi || '—'}${plan.bmiCategory ? ` (${plan.bmiCategory})` : ''}`;
        if (UI.calcIdealWeight) UI.calcIdealWeight.textContent = `${round0(plan.idealWeightMin)}–${round0(plan.idealWeightMax)} кг`;
        if (UI.calcEta) UI.calcEta.textContent = plan.estDateStr || (plan.estDaysToGoal ? `~${plan.estDaysToGoal} дн.` : '—');

        if (applyToGoalInputs) {
            if (UI.goalKcalInput) UI.goalKcalInput.value = String(round0(plan.kcalGoal));
            if (UI.goalPInput) UI.goalPInput.value = String(round0(plan.proteinGoal));
            if (UI.goalFInput) UI.goalFInput.value = String(round0(plan.fatGoal));
            if (UI.goalCInput) UI.goalCInput.value = String(round0(plan.carbsGoal));
            if (UI.goalFiberInput) UI.goalFiberInput.value = String(round0(plan.fiberGoal));
            if (UI.goalWaterInput) UI.goalWaterInput.value = String(round0(plan.waterGoal));
        }
    };

    const applyMacroPresetToInputs = (presetKey) => {
        state.draftPreset = presetKey;
        document.querySelectorAll('.cal-preset-pill[data-preset]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-preset') === presetKey);
        });

        const presets = getMacroPresetsMap();
        const p = presets[presetKey];
        if (!p) return; // 'custom'

        const kcal = Math.max(800, Number(UI.goalKcalInput?.value) || Number(state.profile.kcalGoal) || 2000);
        if (UI.goalPInput) UI.goalPInput.value = String(Math.round((kcal * p.pPct) / 400));
        if (UI.goalFInput) UI.goalFInput.value = String(Math.round((kcal * p.fPct) / 900));
        if (UI.goalCInput) UI.goalCInput.value = String(Math.round((kcal * p.cPct) / 400));
    };

    const switchProfileSubtab = (tab) => {
        const valid = ['goals', 'calc', 'settings'].includes(tab) ? tab : 'goals';
        state.profileTab = valid;
        document.querySelectorAll('#cal-profile-subtabs .cal-subtab[data-profile-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-profile-tab') === valid);
        });
        if (UI.profilePanelGoals) UI.profilePanelGoals.style.display = valid === 'goals' ? 'flex' : 'none';
        if (UI.profilePanelCalc) UI.profilePanelCalc.style.display = valid === 'calc' ? 'flex' : 'none';
        if (UI.profilePanelSettings) UI.profilePanelSettings.style.display = valid === 'settings' ? 'flex' : 'none';
    };

    const updateProfileSummaryBanner = (kcal, p, f, c, water) => {
        if (UI.profSumKcalVal) UI.profSumKcalVal.textContent = String(round0(kcal));
        if (UI.profSumMacrosText) {
            UI.profSumMacrosText.textContent = `Б ${round0(p)} г · Ж ${round0(f)} г · В ${round0(c)} г · Вода ${round0(water)} мл`;
        }
    };

    const renderProfileView = () => {
        populateSelects();
        const p = state.profile;
        state.draftPreset = p.macroPreset || 'balanced';

        document.querySelectorAll('#cal-profile-subtabs .cal-subtab[data-profile-tab]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-profile-tab') === state.profileTab);
        });
        if (UI.profilePanelGoals) UI.profilePanelGoals.style.display = state.profileTab === 'goals' ? 'flex' : 'none';
        if (UI.profilePanelCalc) UI.profilePanelCalc.style.display = state.profileTab === 'calc' ? 'flex' : 'none';
        if (UI.profilePanelSettings) UI.profilePanelSettings.style.display = state.profileTab === 'settings' ? 'flex' : 'none';

        if (UI.profSex) UI.profSex.value = p.sex || 'male';
        if (UI.profAge) UI.profAge.value = String(p.age || 25);
        if (UI.profHeight) UI.profHeight.value = String(p.height || 178);
        if (UI.profWeight) UI.profWeight.value = String(p.weight || 75);
        if (UI.profTargetWeight) UI.profTargetWeight.value = String(p.targetWeight || 72);
        if (UI.profActivity) UI.profActivity.value = String(p.activityLevel || 1.55);
        if (UI.profGoalType) UI.profGoalType.value = p.goalType || 'maintain';
        if (UI.profFormula) UI.profFormula.value = p.formula || 'mifflin';

        if (UI.goalKcalInput) UI.goalKcalInput.value = String(round0(p.kcalGoal || 2450));
        if (UI.goalPInput) UI.goalPInput.value = String(round0(p.proteinGoal || 184));
        if (UI.goalFInput) UI.goalFInput.value = String(round0(p.fatGoal || 82));
        if (UI.goalCInput) UI.goalCInput.value = String(round0(p.carbsGoal || 245));
        if (UI.goalFiberInput) UI.goalFiberInput.value = String(round0(p.fiberGoal || 30));
        if (UI.goalWaterInput) UI.goalWaterInput.value = String(round0(p.waterGoal || 2500));
        if (UI.toggleAddBurned) UI.toggleAddBurned.checked = p.addBurnedToGoal !== false;

        updateProfileSummaryBanner(
            p.kcalGoal || 2450,
            p.proteinGoal || 184,
            p.fatGoal || 82,
            p.carbsGoal || 245,
            p.waterGoal || 2500
        );

        document.querySelectorAll('.cal-preset-pill[data-preset]').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-preset') === state.draftPreset);
        });

        // Sync dark theme switch
        if (UI.themeToggle) {
            UI.themeToggle.checked = !document.body.classList.contains('light-theme');
        }

        updateProfileCalcPreview(false);
    };

    const saveProfileFromUI = async (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        const draft = readProfileFormDraft();
        state.profile = {
            ...draft,
            id: 'default',
            kcalGoal: Math.max(800, round0(UI.goalKcalInput?.value) || draft.kcalGoal),
            proteinGoal: Math.max(20, round0(UI.goalPInput?.value) || draft.proteinGoal),
            fatGoal: Math.max(15, round0(UI.goalFInput?.value) || draft.fatGoal),
            carbsGoal: Math.max(20, round0(UI.goalCInput?.value) || draft.carbsGoal),
            fiberGoal: Math.max(5, round0(UI.goalFiberInput?.value) || 30),
            waterGoal: Math.max(500, round0(UI.goalWaterInput?.value) || 2500),
            addBurnedToGoal: UI.toggleAddBurned ? !!UI.toggleAddBurned.checked : true
        };

        await saveProfileToDB();
        updateProfileSummaryBanner(
            state.profile.kcalGoal,
            state.profile.proteinGoal,
            state.profile.fatGoal,
            state.profile.carbsGoal,
            state.profile.waterGoal
        );
        vibrate(25);
        showToast('Профіль і денні цілі збережено!');
        if (UI.dateDisplay && state.activeTab === 'cal-view-profile') {
            UI.dateDisplay.textContent = `Норма: ${round0(state.profile.kcalGoal)} ккал/день`;
        }
    };

    // ================= EXPORT / IMPORT / RESET =================
    const handleExportJSON = () => {
        const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            calProfile: [state.profile],
            calEntries: state.entries,
            calCustomFoods: state.customFoods,
            calWater: state.waterLogs,
            calActivities: state.activities,
            calBodyLogs: state.bodyLogs
        };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `calories-backup-${formatLocalDate(new Date())}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showToast('Експорт JSON завантажено');
    };

    const handleImportJSON = async (file) => {
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
            if (typeof DB === 'undefined') return;
            if (!DB.instance) await DB.init();

            const map = [
                ['calProfile', DB.calProfile],
                ['calEntries', DB.calEntries],
                ['calCustomFoods', DB.calCustomFoods],
                ['calWater', DB.calWater],
                ['calActivities', DB.calActivities],
                ['calBodyLogs', DB.calBodyLogs]
            ];

            let count = 0;
            for (const [key, fn] of map) {
                if (typeof fn !== 'function' || !Array.isArray(parsed[key])) continue;
                for (const item of parsed[key]) {
                    if (item && item.id !== undefined) {
                        await fn('readwrite', 'put', item);
                        count++;
                    }
                }
            }

            await loadData();
            renderActiveTab();
            showToast(`Імпортовано записів: ${count}`);
        } catch (err) {
            console.error('[Calories] Import failed:', err);
            showToast('Помилка імпорту JSON-файлу');
        } finally {
            if (UI.importFile) UI.importFile.value = '';
        }
    };

    const handleResetData = async () => {
        const ok = await Utils.confirm({
            title: 'Очистити дані калорій?',
            text: 'Очистити всі дані трекера калорій (щоденник, воду, активність, вагу, власні продукти та цілі)?'
        });
        if (!ok) return;
        if (typeof DB === 'undefined') return;
        if (!DB.instance) await DB.init();

        const fns = [DB.calEntries, DB.calCustomFoods, DB.calWater, DB.calActivities, DB.calBodyLogs, DB.calProfile];
        for (const fn of fns) {
            if (typeof fn === 'function') {
                await fn('readwrite', 'clear');
            }
        }
        await loadData();
        renderActiveTab();
        showToast('Дані трекера калорій очищено');
    };

    // ================= EVENT BINDING =================
    const bindEvents = () => {
        // Header toggle
        if (UI.btnToggle) {
            UI.btnToggle.addEventListener('click', () => toggle());
        }

        // Bottom nav tabs
        if (UI.bottomNav) {
            UI.bottomNav.querySelectorAll('.cal-nav-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    const target = btn.getAttribute('data-cal-target');
                    if (target) switchTab(target);
                });
            });
        }

        // FAB
        if (UI.fabAdd) {
            UI.fabAdd.addEventListener('click', () => openAddFoodSheet());
        }

        // Overlay click closes sheets
        if (UI.overlay) {
            UI.overlay.addEventListener('click', () => {
                if (state.active) closeAllSheets();
            });
        }

        // ---- Diary Date Bar ----
        if (UI.datePrev) {
            UI.datePrev.addEventListener('click', () => {
                vibrate(10);
                state.selectedDate = shiftDateStr(state.selectedDate, -1);
                renderDiary();
            });
        }
        if (UI.dateNext) {
            UI.dateNext.addEventListener('click', () => {
                vibrate(10);
                state.selectedDate = shiftDateStr(state.selectedDate, 1);
                renderDiary();
            });
        }
        if (UI.dateInput) {
            UI.dateInput.addEventListener('change', () => {
                if (UI.dateInput.value) {
                    state.selectedDate = UI.dateInput.value;
                    renderDiary();
                }
            });
        }
        if (UI.dateLabel && UI.dateInput) {
            const pill = UI.dateLabel.closest('.cal-date-pill');
            if (pill) {
                pill.addEventListener('click', (e) => {
                    if (e.target === UI.dateInput) return;
                    if (typeof UI.dateInput.showPicker === 'function') {
                        try { UI.dateInput.showPicker(); } catch (_) { UI.dateInput.click(); }
                    } else {
                        UI.dateInput.focus();
                        UI.dateInput.click();
                    }
                });
            }
        }
        if (UI.weekStrip) {
            UI.weekStrip.addEventListener('click', (e) => {
                const dayBtn = e.target.closest('.cal-week-day[data-week-date]');
                if (!dayBtn) return;
                const dStr = dayBtn.getAttribute('data-week-date');
                if (dStr && dStr !== state.selectedDate) {
                    vibrate(10);
                    state.selectedDate = dStr;
                    renderDiary();
                }
            });
        }
        if (UI.btnDiaryMore) {
            UI.btnDiaryMore.addEventListener('click', () => {
                vibrate(10);
                openSheet(UI.diaryActionsSheet);
            });
        }
        if (UI.closeDiaryActionsSheet) UI.closeDiaryActionsSheet.addEventListener('click', closeAllSheets);
        if (UI.btnDayDetails) {
            UI.btnDayDetails.addEventListener('click', () => {
                vibrate(10);
                openSheet(UI.dayDetailsSheet);
            });
        }
        if (UI.closeDayDetailsSheet) UI.closeDayDetailsSheet.addEventListener('click', closeAllSheets);
        if (UI.btnToday) {
            UI.btnToday.addEventListener('click', () => {
                vibrate(10);
                state.selectedDate = formatLocalDate(new Date());
                closeAllSheets();
                renderDiary();
            });
        }
        if (UI.btnCopyDay) {
            UI.btnCopyDay.addEventListener('click', () => {
                closeAllSheets();
                copyFromYesterday(null);
            });
        }
        if (UI.btnQuickKcal) {
            UI.btnQuickKcal.addEventListener('click', () => openQuickKcalSheet());
        }

        // ---- Diary Meals Delegated Events ----
        if (UI.mealsContainer) {
            UI.mealsContainer.addEventListener('click', (e) => {
                const moreBtn = e.target.closest('[data-toggle-extra-meals]');
                if (moreBtn) {
                    vibrate(10);
                    state.showExtraMeals = !state.showExtraMeals;
                    renderMealsAccordion(state.selectedDate, getDayEntries(state.selectedDate));
                    return;
                }
                const addBtn = e.target.closest('[data-add-meal]');
                if (addBtn) {
                    e.stopPropagation();
                    openAddFoodSheet(addBtn.getAttribute('data-add-meal'));
                    return;
                }
                const copyBtn = e.target.closest('[data-copy-meal]');
                if (copyBtn) {
                    e.stopPropagation();
                    copyFromYesterday(copyBtn.getAttribute('data-copy-meal'));
                    return;
                }
                const delBtn = e.target.closest('[data-del-entry]');
                if (delBtn) {
                    e.stopPropagation();
                    deleteEntry(delBtn.getAttribute('data-del-entry'));
                    return;
                }
                const entryRow = e.target.closest('.cal-entry-row[data-entry-id]');
                if (entryRow) {
                    const entryId = entryRow.getAttribute('data-entry-id');
                    const entry = state.entries.find(x => x.id === entryId);
                    if (entry) {
                        const baseFood = findFoodById(entry.foodId) || {
                            id: entry.foodId || '',
                            name: entry.name,
                            emoji: entry.emoji || '🍽️',
                            kcal: entry.grams ? Math.round((entry.kcal * 100) / entry.grams) : entry.kcal,
                            protein: entry.grams ? round1((entry.protein * 100) / entry.grams) : entry.protein,
                            fat: entry.grams ? round1((entry.fat * 100) / entry.grams) : entry.fat,
                            carbs: entry.grams ? round1((entry.carbs * 100) / entry.grams) : entry.carbs,
                            fiber: entry.grams ? round1((entry.fiber * 100) / entry.grams) : (entry.fiber || 0),
                            sugar: entry.grams ? round1((entry.sugar * 100) / entry.grams) : (entry.sugar || 0),
                            servings: [{ label: entry.servingLabel || '100 г', grams: entry.grams || 100 }]
                        };
                        openFoodDetailSheet(baseFood, { entry });
                    }
                    return;
                }
                const header = e.target.closest('[data-toggle-meal]');
                if (header) {
                    const mId = header.getAttribute('data-toggle-meal');
                    const card = header.closest('.cal-meal-card');
                    if (card && card.classList.contains('is-empty')) {
                        state.expandedEmptyMeals[mId] = !state.expandedEmptyMeals[mId];
                        card.classList.toggle('collapsed', !state.expandedEmptyMeals[mId]);
                    } else {
                        state.collapsedMeals[mId] = !state.collapsedMeals[mId];
                        if (card) card.classList.toggle('collapsed', !!state.collapsedMeals[mId]);
                    }
                }
            });
        }

        // ---- Diary Water Events ----
        const promptCustomWater = async () => {
            const current = getDayWater(state.selectedDate);
            const val = await Utils.prompt({
                title: 'Кількість води (мл)',
                text: 'Введіть зміну (наприклад +300 або -200) або точне значення (наприклад 1800):',
                defaultValue: '+300',
                placeholder: '+300 або 1800',
                confirmText: 'Застосувати'
            });
            if (val === null) return;
            const trimmed = val.trim();
            if (trimmed.startsWith('+')) {
                const delta = parseInt(trimmed.slice(1), 10);
                if (Number.isFinite(delta)) updateWater(current + delta);
            } else if (trimmed.startsWith('-')) {
                const delta = parseInt(trimmed.slice(1), 10);
                if (Number.isFinite(delta)) updateWater(current - delta);
            } else {
                const exact = parseInt(trimmed, 10);
                if (Number.isFinite(exact)) updateWater(exact);
            }
        };
        if (UI.waterMinus) UI.waterMinus.addEventListener('click', () => updateWater(getDayWater(state.selectedDate) - 250));
        if (UI.waterPlus250) UI.waterPlus250.addEventListener('click', () => updateWater(getDayWater(state.selectedDate) + 250));
        if (UI.waterPlus500) {
            UI.waterPlus500.addEventListener('click', () => {
                closeAllSheets();
                updateWater(getDayWater(state.selectedDate) + 500);
            });
        }
        if (UI.waterCustomBtn) {
            UI.waterCustomBtn.addEventListener('click', () => {
                closeAllSheets();
                promptCustomWater();
            });
        }
        if (UI.waterInfoTrigger) {
            UI.waterInfoTrigger.addEventListener('click', promptCustomWater);
        }

        // ---- Diary Activity Events ----
        if (UI.btnAddActivity) {
            UI.btnAddActivity.addEventListener('click', () => openActivitySheet());
        }
        if (UI.activitiesList) {
            UI.activitiesList.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-del-act]');
                if (delBtn) deleteActivity(delBtn.getAttribute('data-del-act'));
            });
        }

        // ---- Foods View Events ----
        if (UI.foodsSearch) {
            UI.foodsSearch.addEventListener('input', () => {
                state.foodsQuery = UI.foodsSearch.value;
                if (!state.foodsQuery.trim()) {
                    state.onlineFoodsCatalog = [];
                    if (UI.onlineStatus) {
                        UI.onlineStatus.textContent = '';
                        UI.onlineStatus.style.display = 'none';
                    }
                }
                renderFoodsView();
            });
        }
        if (UI.btnOpenFilters) {
            UI.btnOpenFilters.addEventListener('click', () => {
                vibrate(10);
                populateSelects();
                renderFoodsView();
                openSheet(UI.foodsFilterSheet);
            });
        }
        if (UI.closeFoodsFilterSheet) UI.closeFoodsFilterSheet.addEventListener('click', closeAllSheets);
        if (UI.btnApplyFilters) UI.btnApplyFilters.addEventListener('click', closeAllSheets);
        if (UI.btnResetFilters) {
            UI.btnResetFilters.addEventListener('click', () => {
                vibrate(10);
                state.foodRegion = 'all';
                state.foodsCategory = 'all';
                if (UI.foodCatSelect) UI.foodCatSelect.value = 'all';
                renderFoodsView();
            });
        }
        if (UI.btnOpenCreateMenu) {
            UI.btnOpenCreateMenu.addEventListener('click', () => {
                vibrate(10);
                openSheet(UI.createMenuSheet);
            });
        }
        if (UI.closeCreateMenuSheet) UI.closeCreateMenuSheet.addEventListener('click', closeAllSheets);
        if (UI.activeFiltersBar) {
            UI.activeFiltersBar.addEventListener('click', (e) => {
                const chip = e.target.closest('[data-clear-filter]');
                if (!chip) return;
                vibrate(10);
                const what = chip.getAttribute('data-clear-filter');
                if (what === 'region') state.foodRegion = 'all';
                if (what === 'category') state.foodsCategory = 'all';
                renderFoodsView();
            });
        }
        if (UI.btnOnlineSearch) {
            UI.btnOnlineSearch.addEventListener('click', async () => {
                closeAllSheets();
                await runOnlineSearch('catalog');
            });
        }
        document.querySelectorAll('.cal-region-pill[data-region]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                state.foodRegion = btn.getAttribute('data-region') || 'all';
                renderFoodsView();
            });
        });
        document.querySelectorAll('.cal-foods-tab[data-food-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                state.foodsTab = btn.getAttribute('data-food-tab') || 'all';
                renderFoodsView();
            });
        });
        if (UI.foodCatSelect) {
            UI.foodCatSelect.addEventListener('change', () => {
                vibrate(10);
                state.foodsCategory = UI.foodCatSelect.value || 'all';
                renderFoodsView();
            });
        }
        if (UI.btnNewCustomFood) {
            UI.btnNewCustomFood.addEventListener('click', () => openCustomFoodSheet(null, {
                query: state.foodsQuery.trim(),
                region: state.foodRegion === 'pl' ? 'pl' : 'ua',
                addToDiary: false
            }));
        }
        if (UI.btnNewRecipe) UI.btnNewRecipe.addEventListener('click', () => openRecipeSheet(null));

        if (UI.foodsList) {
            UI.foodsList.addEventListener('click', async (e) => {
                const onlineBtn = e.target.closest('[data-online-search-inline]');
                if (onlineBtn) {
                    e.stopPropagation();
                    await runOnlineSearch('catalog');
                    return;
                }
                const createBtn = e.target.closest('[data-create-custom-from]');
                if (createBtn) {
                    e.stopPropagation();
                    openCustomFoodSheet(null, {
                        query: state.foodsQuery.trim(),
                        region: state.foodRegion === 'pl' ? 'pl' : 'ua',
                        addToDiary: false
                    });
                    return;
                }
                const favBtn = e.target.closest('[data-fav-id]');
                if (favBtn) {
                    e.stopPropagation();
                    await toggleFavorite(favBtn.getAttribute('data-fav-id'));
                    renderFoodsView();
                    return;
                }
                const saveOnlineBtn = e.target.closest('[data-save-online]');
                if (saveOnlineBtn) {
                    e.stopPropagation();
                    await saveOnlineFoodToCustom(saveOnlineBtn.getAttribute('data-save-online'));
                    return;
                }
                const editBtn = e.target.closest('[data-edit-food]');
                if (editBtn) {
                    e.stopPropagation();
                    const f = state.customFoods.find(x => x.id === editBtn.getAttribute('data-edit-food'));
                    if (f) f.isRecipe ? openRecipeSheet(f) : openCustomFoodSheet(f);
                    return;
                }
                const logBtn = e.target.closest('[data-log-food]');
                if (logBtn) {
                    e.stopPropagation();
                    const f = findFoodById(logBtn.getAttribute('data-log-food'));
                    if (f) openFoodDetailSheet(f);
                    return;
                }
                const item = e.target.closest('.cal-food-item[data-food-id]');
                if (item) {
                    const f = findFoodById(item.getAttribute('data-food-id'));
                    if (f) openFoodDetailSheet(f);
                }
            });
        }

        // ---- Add Food Sheet Events ----
        if (UI.closeAddFoodSheet) UI.closeAddFoodSheet.addEventListener('click', closeAllSheets);
        if (UI.addMealSelect) {
            UI.addMealSelect.addEventListener('change', () => {
                state.sheetMeal = UI.addMealSelect.value;
            });
        }
        if (UI.sheetBtnRegionToggle) {
            UI.sheetBtnRegionToggle.addEventListener('click', () => {
                vibrate(10);
                state.sheetRegionOpen = !state.sheetRegionOpen;
                updateSheetRegionPillsUI();
            });
        }
        if (UI.sheetFoodSearch) {
            UI.sheetFoodSearch.addEventListener('input', () => {
                state.sheetQuery = UI.sheetFoodSearch.value;
                if (!state.sheetQuery.trim()) state.onlineFoodsSheet = [];
                renderAddFoodSheetList();
            });
        }
        if (UI.sheetOnlineBtn) {
            UI.sheetOnlineBtn.addEventListener('click', () => runOnlineSearch('sheet'));
        }
        if (UI.sheetBtnNewCustom) {
            UI.sheetBtnNewCustom.addEventListener('click', () => {
                const q = (UI.sheetFoodSearch?.value || '').trim();
                const mealId = UI.addMealSelect?.value || state.sheetMeal || getDefaultMealByTime();
                openCustomFoodSheet(null, {
                    query: q,
                    region: state.sheetFoodRegion === 'pl' ? 'pl' : 'ua',
                    addToDiary: true,
                    mealId
                });
            });
        }
        document.querySelectorAll('.cal-sheet-region-pill[data-sheet-region]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                state.sheetFoodRegion = btn.getAttribute('data-sheet-region') || 'all';
                updateSheetRegionPillsUI();
                renderAddFoodSheetList();
            });
        });
        if (UI.sheetFoodTabs) {
            UI.sheetFoodTabs.addEventListener('click', (e) => {
                const tabBtn = e.target.closest('.cal-sheet-tab');
                if (!tabBtn) return;
                vibrate(10);
                state.sheetTab = tabBtn.getAttribute('data-sheet-tab') || tabBtn.getAttribute('data-tab') || tabBtn.getAttribute('data-food-tab') || 'all';
                updateSheetFoodTabsUI();
                renderAddFoodSheetList();
            });
        }
        if (UI.sheetFoodList) {
            UI.sheetFoodList.addEventListener('click', async (e) => {
                const onlineBtn = e.target.closest('[data-online-search-inline]');
                if (onlineBtn) {
                    e.stopPropagation();
                    await runOnlineSearch('sheet');
                    return;
                }
                const createBtn = e.target.closest('[data-create-custom-from]');
                if (createBtn) {
                    e.stopPropagation();
                    const mealId = UI.addMealSelect?.value || state.sheetMeal || getDefaultMealByTime();
                    openCustomFoodSheet(null, {
                        query: state.sheetQuery.trim(),
                        region: state.sheetFoodRegion === 'pl' ? 'pl' : 'ua',
                        addToDiary: true,
                        mealId
                    });
                    return;
                }
                const favBtn = e.target.closest('[data-fav-id]');
                if (favBtn) {
                    e.stopPropagation();
                    await toggleFavorite(favBtn.getAttribute('data-fav-id'));
                    renderAddFoodSheetList();
                    return;
                }
                const saveOnlineBtn = e.target.closest('[data-save-online]');
                if (saveOnlineBtn) {
                    e.stopPropagation();
                    await saveOnlineFoodToCustom(saveOnlineBtn.getAttribute('data-save-online'));
                    renderAddFoodSheetList();
                    return;
                }
                const item = e.target.closest('.cal-food-item[data-food-id]');
                if (item) {
                    const f = findFoodById(item.getAttribute('data-food-id'));
                    if (f) openFoodDetailSheet(f, { mealId: UI.addMealSelect?.value || state.sheetMeal });
                }
            });
        }

        // ---- Food Detail Sheet Events ----
        if (UI.closeFoodDetailSheet) UI.closeFoodDetailSheet.addEventListener('click', closeAllSheets);
        if (UI.detailGrams) {
            UI.detailGrams.addEventListener('input', () => {
                state.detailSelectedServingLabel = `${round0(UI.detailGrams.value)} г`;
                if (UI.detailServings) {
                    const targetGrams = round0(UI.detailGrams.value);
                    let matched = false;
                    UI.detailServings.querySelectorAll('.cal-serving-chip').forEach(c => {
                        const hit = !matched && Number(c.getAttribute('data-grams')) === targetGrams;
                        if (hit) matched = true;
                        c.classList.toggle('active', hit);
                    });
                }
                updateFoodDetailPreview();
            });
        }
        if (UI.detailServings) {
            UI.detailServings.addEventListener('click', (e) => {
                const chip = e.target.closest('.cal-serving-chip');
                if (!chip) return;
                vibrate(10);
                const g = Number(chip.getAttribute('data-grams')) || 100;
                state.detailSelectedServingLabel = chip.getAttribute('data-label') || `${g} г`;
                if (UI.detailGrams) UI.detailGrams.value = String(g);
                UI.detailServings.querySelectorAll('.cal-serving-chip').forEach(c => c.classList.remove('active'));
                chip.classList.add('active');
                updateFoodDetailPreview();
            });
        }
        if (UI.detailFavBtn) {
            UI.detailFavBtn.addEventListener('click', async () => {
                if (!state.detailFood || state.detailFood.isOnline) return;
                await toggleFavorite(state.detailFood.id);
                const fav = isFavorite(state.detailFood.id);
                UI.detailFavBtn.classList.toggle('active', fav);
                UI.detailFavBtn.textContent = fav ? '★' : '☆';
            });
        }
        if (UI.detailSaveBtn) {
            UI.detailSaveBtn.addEventListener('click', saveFoodDetailEntry);
        }
        if (UI.detailDeleteBtn) {
            UI.detailDeleteBtn.addEventListener('click', async () => {
                if (!state.detailEntryId) return;
                const id = state.detailEntryId;
                closeAllSheets();
                await deleteEntry(id);
            });
        }

        // ---- Quick Kcal Sheet ----
        if (UI.closeQuickKcalSheet) UI.closeQuickKcalSheet.addEventListener('click', closeAllSheets);
        if (UI.quickKcalForm) UI.quickKcalForm.addEventListener('submit', handleQuickKcalSubmit);

        // ---- Custom Food Sheet ----
        if (UI.closeCustomFoodSheet) UI.closeCustomFoodSheet.addEventListener('click', closeAllSheets);
        if (UI.customFoodForm) UI.customFoodForm.addEventListener('submit', handleCustomFoodSubmit);
        if (UI.cfDeleteBtn) UI.cfDeleteBtn.addEventListener('click', () => deleteCustomFood(UI.cfId?.value));

        // ---- Recipe Sheet ----
        if (UI.closeRecipeSheet) UI.closeRecipeSheet.addEventListener('click', closeAllSheets);
        if (UI.recIngSearch) UI.recIngSearch.addEventListener('input', renderRecipeIngSearchResults);
        if (UI.recIngResults) {
            UI.recIngResults.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-add-ing]');
                if (!btn) return;
                const f = findFoodById(btn.getAttribute('data-add-ing'));
                if (!f) return;
                vibrate(15);
                const existing = state.recipeIngredients.find(i => i.foodId === f.id);
                if (existing) {
                    existing.grams = round0(existing.grams) + 100;
                } else {
                    state.recipeIngredients.push({
                        foodId: f.id,
                        name: f.name,
                        emoji: f.emoji || '🍽️',
                        grams: 100,
                        per100: {
                            kcal: Number(f.kcal) || 0,
                            protein: Number(f.protein) || 0,
                            fat: Number(f.fat) || 0,
                            carbs: Number(f.carbs) || 0,
                            fiber: Number(f.fiber) || 0,
                            sugar: Number(f.sugar) || 0
                        }
                    });
                }
                if (UI.recIngSearch) UI.recIngSearch.value = '';
                if (UI.recIngResults) UI.recIngResults.innerHTML = '';
                renderRecipeIngredients();
                updateRecipeSummary();
            });
        }
        if (UI.recIngList) {
            UI.recIngList.addEventListener('input', (e) => {
                const inp = e.target.closest('[data-ing-grams]');
                if (!inp) return;
                const idx = parseInt(inp.getAttribute('data-ing-grams'), 10);
                if (state.recipeIngredients[idx]) {
                    state.recipeIngredients[idx].grams = Math.max(0, Number(inp.value) || 0);
                    const row = inp.closest('.cal-ing-row');
                    const sub = row?.querySelector('.cal-entry-sub');
                    if (sub) {
                        const ing = state.recipeIngredients[idx];
                        const n = calcNutrition(ing.per100 || ing, ing.grams);
                        sub.textContent = `${round0(n.kcal)} ккал · Б ${round1(n.protein)} · Ж ${round1(n.fat)} · В ${round1(n.carbs)}`;
                    }
                    updateRecipeSummary();
                }
            });
            UI.recIngList.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-del-ing]');
                if (!delBtn) return;
                const idx = parseInt(delBtn.getAttribute('data-del-ing'), 10);
                if (Number.isFinite(idx)) {
                    state.recipeIngredients.splice(idx, 1);
                    renderRecipeIngredients();
                    updateRecipeSummary();
                }
            });
        }
        if (UI.recFinalWeight) UI.recFinalWeight.addEventListener('input', updateRecipeSummary);
        if (UI.recServings) UI.recServings.addEventListener('input', updateRecipeSummary);
        if (UI.recipeForm) UI.recipeForm.addEventListener('submit', handleRecipeSubmit);
        if (UI.recDeleteBtn) UI.recDeleteBtn.addEventListener('click', () => deleteCustomFood(UI.recId?.value));

        // ---- Activity Sheet ----
        if (UI.closeActivitySheet) UI.closeActivitySheet.addEventListener('click', closeAllSheets);
        if (UI.actSearch) {
            UI.actSearch.addEventListener('input', () => {
                state.actSearch = UI.actSearch.value;
                renderActivityPickerList();
            });
        }
        if (UI.actList) {
            UI.actList.addEventListener('click', (e) => {
                const btn = e.target.closest('[data-pick-act]');
                if (!btn) return;
                const act = getActivitiesCatalog().find(a => a.id === btn.getAttribute('data-pick-act'));
                if (act) {
                    vibrate(10);
                    selectActivityItem(act);
                    renderActivityPickerList();
                }
            });
        }
        if (UI.actMinutes) UI.actMinutes.addEventListener('input', recalcActivitySheetKcal);
        if (UI.actMet) UI.actMet.addEventListener('input', recalcActivitySheetKcal);
        if (UI.actForm) UI.actForm.addEventListener('submit', handleActivitySubmit);

        // ---- Stats & Weight View ----
        document.querySelectorAll('#cal-stats-subtabs .cal-subtab[data-stats-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                switchStatsSubtab(btn.getAttribute('data-stats-tab') || 'nutrition');
            });
        });
        document.querySelectorAll('.cal-stats-period-pill[data-days]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                state.statsDays = Number(btn.getAttribute('data-days')) || 7;
                renderStatsView();
            });
        });
        if (UI.btnLogWeight) UI.btnLogWeight.addEventListener('click', openWeightSheet);
        if (UI.weightHistory) {
            UI.weightHistory.addEventListener('click', (e) => {
                const delBtn = e.target.closest('[data-del-wt]');
                if (delBtn) deleteBodyLog(delBtn.getAttribute('data-del-wt'));
            });
        }
        if (UI.closeWeightSheet) UI.closeWeightSheet.addEventListener('click', closeAllSheets);
        if (UI.weightForm) UI.weightForm.addEventListener('submit', handleWeightSubmit);

        // ---- Profile View ----
        document.querySelectorAll('#cal-profile-subtabs .cal-subtab[data-profile-tab]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                switchProfileSubtab(btn.getAttribute('data-profile-tab') || 'goals');
            });
        });
        const liveProfileInputs = [UI.profSex, UI.profAge, UI.profHeight, UI.profWeight, UI.profTargetWeight, UI.profActivity, UI.profGoalType, UI.profFormula];
        liveProfileInputs.forEach(el => {
            if (!el) return;
            el.addEventListener('input', () => updateProfileCalcPreview(false));
            el.addEventListener('change', () => updateProfileCalcPreview(false));
        });

        if (UI.btnRecalc) {
            UI.btnRecalc.addEventListener('click', async () => {
                vibrate(20);
                updateProfileCalcPreview(true);
                await saveProfileFromUI();
                showToast(`Нову норму застосовано: ${round0(state.profile.kcalGoal)} ккал/день`);
            });
        }

        const refreshDraftBanner = () => updateProfileSummaryBanner(
            UI.goalKcalInput?.value,
            UI.goalPInput?.value,
            UI.goalFInput?.value,
            UI.goalCInput?.value,
            UI.goalWaterInput?.value
        );

        document.querySelectorAll('.cal-preset-pill[data-preset]').forEach(btn => {
            btn.addEventListener('click', () => {
                vibrate(10);
                applyMacroPresetToInputs(btn.getAttribute('data-preset'));
                refreshDraftBanner();
            });
        });

        [UI.goalPInput, UI.goalFInput, UI.goalCInput].forEach(inp => {
            if (!inp) return;
            inp.addEventListener('input', () => {
                state.draftPreset = 'custom';
                document.querySelectorAll('.cal-preset-pill[data-preset]').forEach(btn => {
                    btn.classList.toggle('active', btn.getAttribute('data-preset') === 'custom');
                });
                refreshDraftBanner();
            });
        });

        if (UI.goalWaterInput) {
            UI.goalWaterInput.addEventListener('input', refreshDraftBanner);
        }

        if (UI.goalKcalInput) {
            UI.goalKcalInput.addEventListener('input', () => {
                if (state.draftPreset && state.draftPreset !== 'custom') {
                    applyMacroPresetToInputs(state.draftPreset);
                }
                refreshDraftBanner();
            });
        }

        if (UI.profileForm) UI.profileForm.addEventListener('submit', saveProfileFromUI);
        if (UI.btnSaveProfile) UI.btnSaveProfile.addEventListener('click', saveProfileFromUI);

        // Theme Toggle
        if (UI.themeToggle) {
            UI.themeToggle.addEventListener('change', () => {
                const nextTheme = UI.themeToggle.checked ? 'dark' : 'light';
                if (typeof Utils !== 'undefined' && typeof Utils.applyTheme === 'function') {
                    Utils.applyTheme(nextTheme, { push: true });
                } else {
                    document.body.classList.toggle('light-theme', nextTheme === 'light');
                    localStorage.setItem('theme', nextTheme);
                    if (window.SyncApp && typeof window.SyncApp.schedulePush === 'function') {
                        window.SyncApp.schedulePush(800);
                    }
                }
                if (state.active && state.activeTab === 'cal-view-stats') {
                    renderStatsView();
                }
            });
        }

        // Export / Import / Reset
        if (UI.btnExportJson) UI.btnExportJson.addEventListener('click', handleExportJSON);
        if (UI.btnImportJson && UI.importFile) {
            UI.btnImportJson.addEventListener('click', () => UI.importFile.click());
            UI.importFile.addEventListener('change', (e) => {
                const file = e.target.files?.[0];
                if (file) handleImportJSON(file);
            });
        }
        if (UI.btnResetData) UI.btnResetData.addEventListener('click', handleResetData);

        // Cloud Sync listener
        window.addEventListener('app:data-synced', async () => {
            try {
                await loadData();
                if (state.active) renderActiveTab();
            } catch (err) {
                console.error('[Calories] Reload after sync failed:', err);
            }
        });
    };

    // ================= INIT =================
    const init = async () => {
        if (state.initialized) return;
        state.initialized = true;
        cacheDOM();
        populateSelects();
        bindEvents();
        await loadData();
    };

    return {
        init,
        open,
        close,
        toggle,
        isActive: () => state.active,
        switchTab,
        refresh,
        openAddFoodSheet
    };
})();

window.CaloriesApp = CaloriesApp;

// Auto-initialize when DOM is ready (mirrors FinanceApp)
if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            CaloriesApp.init();
        }, 160);
    });
} else {
    setTimeout(() => {
        CaloriesApp.init();
    }, 160);
}
