const DB = {
    instance: null,
    onMutate: null,
    _suppressNotify: false,

    _notifyMutate: (storeName) => {
        if (!DB._suppressNotify && typeof DB.onMutate === 'function') {
            try {
                DB.onMutate(storeName);
            } catch (e) {
                console.error('[DB] onMutate callback error:', e);
            }
        }
    },

    init: () => new Promise((resolve, reject) => {
        if (DB.instance) return resolve(DB.instance);
        const request = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);

        request.onupgradeneeded = (e) => {
            const db = e.target.result;
            if (!db.objectStoreNames.contains('tasks')) {
                const store = db.createObjectStore('tasks', { keyPath: 'id' });
                store.createIndex('dueDate', 'dueDate', { unique: false });
            }
            if (!db.objectStoreNames.contains('habits')) {
                db.createObjectStore('habits', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('categories')) {
                db.createObjectStore('categories', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('transactions')) {
                const txStore = db.createObjectStore('transactions', { keyPath: 'id' });
                txStore.createIndex('date', 'date', { unique: false });
                txStore.createIndex('type', 'type', { unique: false });
                txStore.createIndex('categoryId', 'categoryId', { unique: false });
            }
            if (!db.objectStoreNames.contains('finCategories')) {
                db.createObjectStore('finCategories', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('budgets')) {
                const bStore = db.createObjectStore('budgets', { keyPath: 'id' });
                bStore.createIndex('categoryId', 'categoryId', { unique: false });
            }
            if (!db.objectStoreNames.contains('savingsGoals')) {
                db.createObjectStore('savingsGoals', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('calEntries')) {
                const calStore = db.createObjectStore('calEntries', { keyPath: 'id' });
                calStore.createIndex('date', 'date', { unique: false });
            }
            if (!db.objectStoreNames.contains('calCustomFoods')) {
                db.createObjectStore('calCustomFoods', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('calWater')) {
                db.createObjectStore('calWater', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('calActivities')) {
                const actStore = db.createObjectStore('calActivities', { keyPath: 'id' });
                actStore.createIndex('date', 'date', { unique: false });
            }
            if (!db.objectStoreNames.contains('calBodyLogs')) {
                db.createObjectStore('calBodyLogs', { keyPath: 'id' });
            }
            if (!db.objectStoreNames.contains('calProfile')) {
                db.createObjectStore('calProfile', { keyPath: 'id' });
            }
        };

        request.onsuccess = async (e) => {
            DB.instance = e.target.result;
            try {
                DB._suppressNotify = true;
                await DB.initDefaultCategories();
                await DB.initDefaultFinCategories();
            } catch (err) {
                console.error('Failed to initialize default categories', err);
            } finally {
                DB._suppressNotify = false;
            }
            resolve(DB.instance);
        };

        request.onerror = (e) => reject(e.target.error);
    }),

    _runStoreOp: (storeName, mode, method, data = null) => new Promise((resolve, reject) => {
        if (!DB.instance) return reject('DB not initialized');

        const payload = (mode === 'readwrite' && (method === 'put' || method === 'add') && data && typeof data === 'object')
            ? { ...data, updatedAt: Date.now() }
            : data;

        const transaction = DB.instance.transaction([storeName], mode);
        const store = transaction.objectStore(storeName);
        const request = payload !== null ? store[method](payload) : store[method]();

        request.onsuccess = () => {
            if (mode === 'readonly') resolve(request.result);
        };

        if (mode === 'readwrite') {
            transaction.oncomplete = () => {
                DB._notifyMutate(storeName);
                resolve(request.result);
            };
        }

        transaction.onerror = (e) => reject(e.target.error);
    }),

    /**
     * General query for tasks
     */
    query: (mode, method, data = null) => DB._runStoreOp('tasks', mode, method, data),

    /**
     * General query for habits
     */
    habits: (mode, method, data = null) => DB._runStoreOp('habits', mode, method, data),

    /**
     * General query for categories
     */
    categories: (mode, method, data = null) => DB._runStoreOp('categories', mode, method, data),

    /**
     * Initialize default categories if none exist
     */
    initDefaultCategories: () => new Promise((resolve, reject) => {
        if (!DB.instance) return reject('DB not initialized');

        const transaction = DB.instance.transaction(['categories'], 'readonly');
        const store = transaction.objectStore('categories');
        const request = store.getAll();

        request.onsuccess = () => {
            const list = request.result;
            if (!list || list.length === 0) {
                const defaults = [
                    { id: 'work', name: 'Навчання', color: '#ffb74d', emoji: '📚', order: 1000 },
                    { id: 'home', name: 'Дім', color: '#69f0ae', emoji: '🏠', order: 2000 },
                    { id: 'personal', name: 'Особисте', color: '#64b5f6', emoji: '👤', order: 3000 }
                ];

                const writeTx = DB.instance.transaction(['categories'], 'readwrite');
                const writeStore = writeTx.objectStore('categories');
                defaults.forEach(c => writeStore.put(c));
                writeTx.oncomplete = () => resolve();
                writeTx.onerror = (err) => reject(err.target.error);
            } else {
                resolve();
            }
        };
        request.onerror = (err) => reject(err.target.error);
    }),

    /**
     * General query for transactions
     */
    transactions: (mode, method, data = null) => DB._runStoreOp('transactions', mode, method, data),

    /**
     * General query for finance categories
     */
    finCategories: (mode, method, data = null) => DB._runStoreOp('finCategories', mode, method, data),

    /**
     * General query for budgets
     */
    budgets: (mode, method, data = null) => DB._runStoreOp('budgets', mode, method, data),

    /**
     * General query for savings goals
     */
    savingsGoals: (mode, method, data = null) => DB._runStoreOp('savingsGoals', mode, method, data),

    /**
     * General query for calorie food entries
     */
    calEntries: (mode, method, data = null) => DB._runStoreOp('calEntries', mode, method, data),

    /**
     * General query for custom foods & recipes
     */
    calCustomFoods: (mode, method, data = null) => DB._runStoreOp('calCustomFoods', mode, method, data),

    /**
     * General query for daily water logs
     */
    calWater: (mode, method, data = null) => DB._runStoreOp('calWater', mode, method, data),

    /**
     * General query for physical activity logs
     */
    calActivities: (mode, method, data = null) => DB._runStoreOp('calActivities', mode, method, data),

    /**
     * General query for weight & body measurements logs
     */
    calBodyLogs: (mode, method, data = null) => DB._runStoreOp('calBodyLogs', mode, method, data),

    /**
     * General query for nutrition profile & goals
     */
    calProfile: (mode, method, data = null) => DB._runStoreOp('calProfile', mode, method, data),

    /**
     * Export all 13 object stores as a plain JS object for cloud sync
     */
    exportAll: async () => {
        if (!DB.instance) await DB.init();
        const storeNames = [
            'tasks', 'habits', 'categories',
            'transactions', 'finCategories', 'budgets', 'savingsGoals',
            'calEntries', 'calCustomFoods', 'calWater', 'calActivities', 'calBodyLogs', 'calProfile'
        ];
        const snapshot = {};
        for (const name of storeNames) {
            snapshot[name] = await new Promise((resolve, reject) => {
                const tx = DB.instance.transaction([name], 'readonly');
                const req = tx.objectStore(name).getAll();
                req.onsuccess = () => resolve(req.result || []);
                req.onerror = (e) => reject(e.target.error);
            });
        }
        snapshot.settings = {
            theme: localStorage.getItem('theme') || 'dark',
            defaultWorkspace: localStorage.getItem('default_workspace') || 'todo'
        };
        return snapshot;
    },

    /**
     * Import snapshot into all 13 object stores (optionally merging instead of replacing)
     */
    importAll: async (snapshot, { merge = false } = {}) => {
        if (!snapshot || typeof snapshot !== 'object') return;
        if (!DB.instance) await DB.init();

        const storeNames = [
            'tasks', 'habits', 'categories',
            'transactions', 'finCategories', 'budgets', 'savingsGoals',
            'calEntries', 'calCustomFoods', 'calWater', 'calActivities', 'calBodyLogs', 'calProfile'
        ];
        DB._suppressNotify = true;
        try {
            await new Promise((resolve, reject) => {
                const tx = DB.instance.transaction(storeNames, 'readwrite');
                for (const name of storeNames) {
                    if (!Array.isArray(snapshot[name])) continue;
                    const store = tx.objectStore(name);
                    if (!merge) {
                        store.clear();
                    }
                    for (const item of snapshot[name]) {
                        if (item && item.id !== undefined) {
                            store.put(item);
                        }
                    }
                }
                tx.oncomplete = () => resolve();
                tx.onerror = (e) => reject(e.target.error);
            });

            if (snapshot.settings && snapshot.settings.theme) {
                localStorage.setItem('theme', snapshot.settings.theme);
            }
            if (snapshot.settings && ['todo', 'finance', 'calories'].includes(snapshot.settings.defaultWorkspace)) {
                localStorage.setItem('default_workspace', snapshot.settings.defaultWorkspace);
            }
        } finally {
            DB._suppressNotify = false;
        }
    },

    /**
     * Initialize default finance categories if none exist
     */
    initDefaultFinCategories: () => new Promise((resolve, reject) => {
        if (!DB.instance) return reject('DB not initialized');
        const transaction = DB.instance.transaction(['finCategories'], 'readonly');
        const store = transaction.objectStore('finCategories');
        const request = store.getAll();

        request.onsuccess = () => {
            const list = request.result;
            if (!list || list.length === 0) {
                const defaults = [
                    // Expense categories
                    { id: 'food', name: 'Їжа та напої', emoji: '🍔', color: '#FF7043', type: 'expense', order: 10 },
                    { id: 'entertainment', name: 'Розваги', emoji: '🎬', color: '#AB47BC', type: 'expense', order: 20 },
                    { id: 'health', name: 'Здоров\'я та краса', emoji: '❤️', color: '#EF5350', type: 'expense', order: 30 },
                    { id: 'gifts', name: 'Подарунки', emoji: '🎪', color: '#FFA726', type: 'expense', order: 40 },
                    { id: 'debts', name: 'Борги / кредити', emoji: '💳', color: '#78909C', type: 'expense', order: 50 },
                    { id: 'utilities', name: 'Зв\'язок та інтернет', emoji: '📱', color: '#42A5F5', type: 'expense', order: 60 },
                    { id: 'clothes', name: 'Одяг', emoji: '👕', color: '#26A69A', type: 'expense', order: 70 },
                    { id: 'other_exp', name: 'Інше', emoji: '📂', color: '#8D6E63', type: 'expense', order: 80 },
                    // Income categories
                    { id: 'salary', name: 'Зарплата', emoji: '💼', color: '#66BB6A', type: 'income', order: 100 },
                    { id: 'gift_inc', name: 'Подарунок', emoji: '🎁', color: '#FFA726', type: 'income', order: 110 },
                    { id: 'freelance', name: 'Фріланс', emoji: '💰', color: '#42A5F5', type: 'income', order: 120 },
                    { id: 'other_inc', name: 'Інше', emoji: '📂', color: '#8D6E63', type: 'income', order: 130 }
                ];
                const writeTx = DB.instance.transaction(['finCategories'], 'readwrite');
                const writeStore = writeTx.objectStore('finCategories');
                defaults.forEach(c => writeStore.put(c));
                writeTx.oncomplete = () => resolve();
                writeTx.onerror = (err) => reject(err.target.error);
            } else {
                resolve();
            }
        };
        request.onerror = (err) => reject(err.target.error);
    })
};
