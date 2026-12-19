/**
 * ===================================================
 * DailyFlow — Account & Cloud Sync Module (sync.js)
 * ===================================================
 * Handles login/register on Vercel+Redis, automatic background sync
 * of all IndexedDB stores + theme, BroadcastChannel sync with PC widget,
 * and Scriptable iOS widget code generator.
 */

const SyncApp = (() => {
    const STORAGE_KEYS = {
        TOKEN: 'auth_token',
        USERNAME: 'auth_username',
        WIDGET_TOKEN: 'widget_token',
        VERSION: 'sync_version',
        LAST_SYNC: 'sync_last_at'
    };

    const state = {
        token: localStorage.getItem(STORAGE_KEYS.TOKEN) || null,
        username: localStorage.getItem(STORAGE_KEYS.USERNAME) || null,
        widgetToken: localStorage.getItem(STORAGE_KEYS.WIDGET_TOKEN) || null,
        version: Number(localStorage.getItem(STORAGE_KEYS.VERSION) || 0),
        lastSyncAt: Number(localStorage.getItem(STORAGE_KEYS.LAST_SYNC) || 0),
        status: 'idle', // 'logged_out' | 'idle' | 'syncing' | 'synced' | 'error' | 'offline'
        pushTimer: null,
        pollTimer: null,
        isSyncing: false,
        hasPendingPush: false,
        authMode: 'login', // 'login' | 'register'
        channel: null
    };

    const getApiBase = () => {
        if (window.location.protocol === 'file:') return '';
        return '';
    };

    const isLoggedIn = () => Boolean(state.token && state.username);

    const saveAuth = ({ token, username, widgetToken }) => {
        state.token = token;
        state.username = username;
        if (widgetToken) state.widgetToken = widgetToken;
        localStorage.setItem(STORAGE_KEYS.TOKEN, token);
        localStorage.setItem(STORAGE_KEYS.USERNAME, username);
        if (widgetToken) localStorage.setItem(STORAGE_KEYS.WIDGET_TOKEN, widgetToken);
    };

    const clearAuth = () => {
        state.token = null;
        state.username = null;
        state.widgetToken = null;
        state.version = 0;
        state.lastSyncAt = 0;
        Object.values(STORAGE_KEYS).forEach((k) => localStorage.removeItem(k));
        setStatus('logged_out');
    };

    const setVersion = (v, updatedAt = Date.now()) => {
        state.version = Number(v || 0);
        state.lastSyncAt = Number(updatedAt || Date.now());
        localStorage.setItem(STORAGE_KEYS.VERSION, String(state.version));
        localStorage.setItem(STORAGE_KEYS.LAST_SYNC, String(state.lastSyncAt));
    };

    const apiFetch = async (path, options = {}) => {
        const headers = {
            'Content-Type': 'application/json',
            ...(options.headers || {})
        };
        if (state.token) {
            headers.Authorization = `Bearer ${state.token}`;
        }
        const res = await fetch(`${getApiBase()}${path}`, {
            ...options,
            headers
        });
        let data = {};
        try {
            data = await res.json();
        } catch (_) {
            data = {};
        }
        if (res.status === 401 && path !== '/api/auth') {
            clearAuth();
            updateUI();
        }
        if (!res.ok) {
            throw new Error(data.error || `Помилка сервера (${res.status})`);
        }
        return data;
    };

    const setStatus = (newStatus) => {
        state.status = newStatus;
        updateUI();
        window.dispatchEvent(new CustomEvent('app:sync-status', {
            detail: {
                status: state.status,
                username: state.username,
                lastSyncAt: state.lastSyncAt
            }
        }));
    };

    const formatTimeAgo = (ts) => {
        if (!ts) return 'Ще не синхронізовано';
        const diffSec = Math.floor((Date.now() - ts) / 1000);
        if (diffSec < 15) return 'Щойно';
        if (diffSec < 60) return `${diffSec} сек тому`;
        const diffMin = Math.floor(diffSec / 60);
        if (diffMin < 60) return `${diffMin} хв тому`;
        const d = new Date(ts);
        return d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
    };

    const applyThemeFromStorage = () => {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        if (typeof Utils !== 'undefined' && typeof Utils.applyTheme === 'function') {
            Utils.applyTheme(savedTheme);
            return;
        }
        const themeToggle = document.getElementById('theme-toggle');
        const finThemeToggle = document.getElementById('fin-theme-toggle');
        const calThemeToggle = document.getElementById('cal-theme-toggle');
        if (savedTheme === 'light') {
            document.body.classList.add('light-theme');
            if (themeToggle) themeToggle.checked = false;
            if (finThemeToggle) finThemeToggle.checked = false;
            if (calThemeToggle) calThemeToggle.checked = false;
        } else {
            document.body.classList.remove('light-theme');
            if (themeToggle) themeToggle.checked = true;
            if (finThemeToggle) finThemeToggle.checked = true;
            if (calThemeToggle) calThemeToggle.checked = true;
        }
    };

    const notifyLocalChange = () => {
        if (state.channel) {
            try {
                state.channel.postMessage({ type: 'db-updated', ts: Date.now() });
            } catch (_) {}
        }
    };

    /**
     * Pull latest snapshot from cloud if server version is newer
     */
    const pull = async ({ silent = true, forceApply = false } = {}) => {
        if (!isLoggedIn()) return false;
        if (!navigator.onLine) {
            setStatus('offline');
            return false;
        }
        if (state.isSyncing) return false;

        state.isSyncing = true;
        if (!silent) setStatus('syncing');

        try {
            const res = await apiFetch('/api/sync', { method: 'GET' });
            if (res.data && (forceApply || (res.version && res.version > state.version))) {
                await DB.importAll(res.data, { merge: false });
                applyThemeFromStorage();
                setVersion(res.version, res.updatedAt || Date.now());
                window.dispatchEvent(new CustomEvent('app:data-synced', { detail: { source: 'cloud' } }));
                notifyLocalChange();
            } else if (!res.data && state.version === 0) {
                // Cloud is empty — upload our local data
                state.isSyncing = false;
                return await push({ mode: 'replace' });
            }
            setStatus('synced');
            return true;
        } catch (err) {
            console.warn('[Sync] Pull failed:', err.message);
            setStatus(navigator.onLine ? 'error' : 'offline');
            return false;
        } finally {
            state.isSyncing = false;
        }
    };

    /**
     * Push local IndexedDB snapshot to cloud
     */
    const push = async ({ mode = 'replace' } = {}) => {
        if (!isLoggedIn()) return false;
        if (!navigator.onLine) {
            setStatus('offline');
            return false;
        }
        if (state.isSyncing) {
            schedulePush(2000);
            return false;
        }

        state.isSyncing = true;
        state.hasPendingPush = false;
        setStatus('syncing');

        try {
            const snapshot = await DB.exportAll();
            const res = await apiFetch('/api/sync', {
                method: 'POST',
                body: JSON.stringify({
                    data: snapshot,
                    baseVersion: state.version,
                    mode
                })
            });

            if (res.merged && res.data) {
                await DB.importAll(res.data, { merge: false });
                applyThemeFromStorage();
                window.dispatchEvent(new CustomEvent('app:data-synced', { detail: { source: 'merge' } }));
            }

            setVersion(res.version, res.updatedAt || Date.now());
            notifyLocalChange();
            setStatus('synced');
            return true;
        } catch (err) {
            state.hasPendingPush = true;
            console.warn('[Sync] Push failed:', err.message);
            setStatus(navigator.onLine ? 'error' : 'offline');
            return false;
        } finally {
            state.isSyncing = false;
        }
    };

    const schedulePush = (delayMs = 800) => {
        notifyLocalChange();
        if (!isLoggedIn()) return;
        state.hasPendingPush = true;
        if (state.pushTimer) clearTimeout(state.pushTimer);
        state.pushTimer = setTimeout(() => {
            state.pushTimer = null;
            push({ mode: 'replace' });
        }, delayMs);
    };

    const syncNow = async () => {
        if (!isLoggedIn()) return false;
        if (state.pushTimer) {
            clearTimeout(state.pushTimer);
            state.pushTimer = null;
        }
        if (state.hasPendingPush) {
            return await push({ mode: 'replace' });
        }
        return await pull({ silent: false, forceApply: true });
    };

    /**
     * Auth actions
     */
    const loginOrRegister = async (action, username, password) => {
        const res = await apiFetch('/api/auth', {
            method: 'POST',
            body: JSON.stringify({ action, username, password })
        });
        saveAuth({
            token: res.token,
            username: res.username,
            widgetToken: res.widgetToken
        });
        // Safe initial merge: combines existing local data with cloud account data
        await push({ mode: 'merge' });
        updateUI();
        return res;
    };

    const logout = async () => {
        try {
            if (isLoggedIn()) {
                await apiFetch('/api/auth', {
                    method: 'POST',
                    body: JSON.stringify({ action: 'logout' })
                });
            }
        } catch (_) {}
        clearAuth();
        updateUI();
    };

    /**
     * UI Bindings & Rendering
     */
    const updateUI = () => {
        // Settings Account Card
        const accTitle = document.getElementById('settings-account-title');
        const accDesc = document.getElementById('settings-account-desc');
        const btnSyncNow = document.getElementById('btn-sync-now');
        const btnLogout = document.getElementById('btn-logout-account');

        if (accTitle && accDesc) {
            if (isLoggedIn()) {
                accTitle.textContent = `@${state.username}`;
                const statusMap = {
                    syncing: 'Синхронізація...',
                    synced: `Синхронізовано • ${formatTimeAgo(state.lastSyncAt)}`,
                    offline: 'Офлайн — зміни збережуться при підключенні',
                    error: 'Помилка синхронізації (натисніть для повтору)',
                    idle: `Хмара підключена • ${formatTimeAgo(state.lastSyncAt)}`
                };
                accDesc.textContent = statusMap[state.status] || statusMap.idle;
            } else {
                accTitle.textContent = 'Увійти або зареєструватись';
                accDesc.textContent = 'Синхронізація завдань, звичок, фінансів і калорій між ПК та iPhone';
            }
        }

        if (btnSyncNow) btnSyncNow.style.display = isLoggedIn() ? 'flex' : 'none';
        if (btnLogout) btnLogout.style.display = isLoggedIn() ? 'flex' : 'none';

        // Desktop sidebar status
        const sbName = document.getElementById('sidebar-account-name');
        const sbStatus = document.getElementById('sidebar-sync-status');
        const sbDot = document.getElementById('sidebar-sync-dot');
        if (sbName && sbStatus) {
            if (isLoggedIn()) {
                sbName.textContent = `@${state.username}`;
                sbStatus.textContent = state.status === 'syncing'
                    ? 'Синхронізація...'
                    : (state.status === 'offline' ? 'Офлайн' : formatTimeAgo(state.lastSyncAt));
                if (sbDot) {
                    sbDot.className = 'sync-dot ' + (state.status === 'error' ? 'error' : state.status === 'offline' ? 'offline' : state.status === 'syncing' ? 'syncing' : 'online');
                }
            } else {
                sbName.textContent = 'Увійти в акаунт';
                sbStatus.textContent = 'Локальний режим';
                if (sbDot) sbDot.className = 'sync-dot offline';
            }
        }
    };

    const openAuthSheet = (mode = 'login') => {
        state.authMode = mode;
        const sheet = document.getElementById('auth-sheet');
        const overlay = document.getElementById('overlay');
        const errEl = document.getElementById('auth-error');
        if (errEl) errEl.style.display = 'none';
        updateAuthTabs();
        if (sheet) sheet.classList.add('open');
        if (overlay) overlay.classList.add('open');
        const userInput = document.getElementById('auth-username');
        if (userInput) setTimeout(() => userInput.focus(), 120);
    };

    const closeAuthSheet = () => {
        const sheet = document.getElementById('auth-sheet');
        const overlay = document.getElementById('overlay');
        if (sheet) sheet.classList.remove('open');
        if (overlay) overlay.classList.remove('open');
    };

    const updateAuthTabs = () => {
        const tabLogin = document.getElementById('auth-tab-login');
        const tabReg = document.getElementById('auth-tab-register');
        const submitBtn = document.getElementById('auth-submit-btn');
        const title = document.getElementById('auth-sheet-title');
        if (tabLogin) tabLogin.classList.toggle('active', state.authMode === 'login');
        if (tabReg) tabReg.classList.toggle('active', state.authMode === 'register');
        if (submitBtn) submitBtn.textContent = state.authMode === 'login' ? 'Увійти та синхронізувати' : 'Створити акаунт';
        if (title) title.textContent = state.authMode === 'login' ? 'Вхід в акаунт' : 'Реєстрація';
    };

    const bindUI = () => {
        const btnAccount = document.getElementById('btn-open-account');
        if (btnAccount) {
            btnAccount.addEventListener('click', () => {
                if (!isLoggedIn()) {
                    openAuthSheet('login');
                } else {
                    pull({ silent: false });
                }
            });
        }

        const btnSyncNow = document.getElementById('btn-sync-now');
        if (btnSyncNow) {
            btnSyncNow.addEventListener('click', () => syncNow());
        }

        const btnLogout = document.getElementById('btn-logout-account');
        if (btnLogout) {
            btnLogout.addEventListener('click', async () => {
                const ok = typeof Utils !== 'undefined' && typeof Utils.confirm === 'function'
                    ? await Utils.confirm({
                        title: 'Вийти з акаунту?',
                        text: 'Локальні дані залишаться на цьому пристрої.',
                        confirmText: 'Вийти'
                    })
                    : true;
                if (ok) {
                    await logout();
                }
            });
        }

        // Auth sheet controls
        const closeAuthBtn = document.getElementById('close-auth-sheet');
        if (closeAuthBtn) closeAuthBtn.addEventListener('click', closeAuthSheet);

        const tabLogin = document.getElementById('auth-tab-login');
        const tabReg = document.getElementById('auth-tab-register');
        if (tabLogin) tabLogin.addEventListener('click', () => { state.authMode = 'login'; updateAuthTabs(); });
        if (tabReg) tabReg.addEventListener('click', () => { state.authMode = 'register'; updateAuthTabs(); });

        const authForm = document.getElementById('auth-form');
        if (authForm) {
            authForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const username = document.getElementById('auth-username')?.value.trim() || '';
                const password = document.getElementById('auth-password')?.value || '';
                const errEl = document.getElementById('auth-error');
                const submitBtn = document.getElementById('auth-submit-btn');

                if (errEl) errEl.style.display = 'none';
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Зачекайте...';
                }

                try {
                    await loginOrRegister(state.authMode, username, password);
                    authForm.reset();
                    closeAuthSheet();
                } catch (err) {
                    if (errEl) {
                        errEl.textContent = err.message || 'Помилка авторизації';
                        errEl.style.display = 'block';
                    }
                } finally {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        updateAuthTabs();
                    }
                }
            });
        }

        // Close our sheets when clicking overlay
        const overlay = document.getElementById('overlay');
        if (overlay) {
            overlay.addEventListener('click', () => {
                closeAuthSheet();
            });
        }
    };

    const init = async () => {
        // Hook DB writes -> debounced push
        DB.onMutate = () => {
            schedulePush(800);
        };

        // Cross-tab BroadcastChannel (syncs main app <-> PC widget instantly)
        if ('BroadcastChannel' in window) {
            state.channel = new BroadcastChannel('todo_sync_channel');
            state.channel.onmessage = (e) => {
                if (e.data && e.data.type === 'db-updated') {
                    window.dispatchEvent(new CustomEvent('app:data-synced', { detail: { source: 'broadcast' } }));
                }
            };
        }

        bindUI();
        updateUI();

        if (isLoggedIn()) {
            // Verify session & pull latest cloud data
            try {
                const info = await apiFetch('/api/auth', { method: 'GET' });
                if (info.widgetToken && info.widgetToken !== state.widgetToken) {
                    state.widgetToken = info.widgetToken;
                    localStorage.setItem(STORAGE_KEYS.WIDGET_TOKEN, info.widgetToken);
                }
                await pull({ silent: true });
            } catch (err) {
                console.warn('[Sync] Initial session check:', err.message);
            }
        } else {
            setStatus('logged_out');
        }

        // Auto-pull on tab focus & network restore
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && isLoggedIn()) {
                pull({ silent: true });
            }
        });
        window.addEventListener('online', () => {
            if (isLoggedIn()) push({ mode: 'merge' });
        });
        window.addEventListener('offline', () => {
            if (isLoggedIn()) setStatus('offline');
        });

        // Periodic pull every 10s while active
        state.pollTimer = setInterval(() => {
            if (document.visibilityState === 'visible' && isLoggedIn() && navigator.onLine && !state.hasPendingPush) {
                pull({ silent: true });
            }
        }, 10000);
    };

    return {
        init,
        isLoggedIn,
        getUsername: () => state.username,
        getWidgetToken: () => state.widgetToken,
        getToken: () => state.token,
        pull,
        push,
        schedulePush,
        openAuthSheet,
        closeAuthSheet,
        logout
    };
})();

window.SyncApp = SyncApp;
