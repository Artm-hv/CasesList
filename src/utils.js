const Utils = {
    /**
     * Escape HTML special characters to prevent XSS
     */
    escapeHTML: (str) => {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, t => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[t] || t));
    },

    /**
     * Format date for display (e.g., "7 травня, 12:00")
     */
    formatDateTime: (dateStr) => {
        if (!dateStr) return '';
        const isAllDay = !dateStr.includes('T');
        let d;
        if (isAllDay) {
            const [y, m, day] = dateStr.split('-').map(Number);
            d = new Date(y, m - 1, day);
        } else {
            d = new Date(dateStr);
        }
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const taskDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());

        const time = isAllDay ? '' : d.toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
        
        if (taskDate.getTime() === today.getTime()) {
            return isAllDay ? 'Сьогодні' : `Сьогодні, ${time}`;
        } else if (taskDate.getTime() === tomorrow.getTime()) {
            return isAllDay ? 'Завтра' : `Завтра, ${time}`;
        }

        if (isAllDay) {
            return d.toLocaleString('uk-UA', {
                month: 'short',
                day: 'numeric'
            });
        }

        return d.toLocaleString('uk-UA', {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    },

    /**
     * Format date to ISO string (YYYY-MM-DD)
     */
    formatDateISO: (year, month, day) => {
        return `${year}-${(month + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    },

    /**
     * Get unique ID
     */
    generateId: () => Date.now().toString() + Math.random().toString(36).substr(2, 5),

    /**
     * Vibrate device if supported
     */
    vibrate: (ms = 50) => {
        if ('navigator' in window && navigator.vibrate) {
            navigator.vibrate(ms);
        }
    },

    /**
     * Apply and sync dark/light theme across all 3 workspace toggles, meta theme-color, and optionally cloud sync
     */
    applyTheme: (theme, { push = false } = {}) => {
        const isLight = theme === 'light';
        document.body.classList.toggle('light-theme', isLight);
        localStorage.setItem('theme', isLight ? 'light' : 'dark');

        ['theme-toggle', 'fin-theme-toggle', 'cal-theme-toggle'].forEach((id) => {
            const el = document.getElementById(id);
            if (el) el.checked = !isLight;
        });

        const metaTheme = document.querySelector('meta[name="theme-color"]');
        if (metaTheme) {
            metaTheme.setAttribute('content', isLight ? '#f4f5f9' : '#08080e');
        }

        if (push && window.SyncApp && typeof window.SyncApp.schedulePush === 'function') {
            window.SyncApp.schedulePush(800);
        }
    },

    /**
     * Show non-blocking floating toast message
     */
    toast: (msg, variant = 'info') => {
        if (!msg) return;
        let el = document.getElementById('app-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'app-toast';
            el.className = 'app-toast';
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            document.body.appendChild(el);
        }
        el.textContent = String(msg);
        el.className = `app-toast app-toast--${variant} show`;
        clearTimeout(Utils._toastTimer);
        Utils._toastTimer = setTimeout(() => {
            el.classList.remove('show');
        }, variant === 'danger' || variant === 'warning' ? 3800 : 2800);
    },

    /**
     * Styled async confirmation dialog using #custom-confirm
     */
    confirm: ({
        title = 'Підтвердження',
        text = '',
        confirmText = 'Так, видалити',
        cancelText = 'Скасувати',
        danger = true
    } = {}) => new Promise((resolve) => {
        const modal = document.getElementById('custom-confirm');
        const overlay = document.getElementById('overlay');
        const titleEl = document.getElementById('confirm-title');
        const textEl = document.getElementById('confirm-text');
        const inputEl = document.getElementById('confirm-input');
        const yesBtn = document.getElementById('confirm-yes');
        const noBtn = document.getElementById('confirm-no');

        if (!modal || !yesBtn || !noBtn) {
            resolve(false);
            return;
        }

        if (typeof Utils._cancelActiveDialog === 'function') {
            Utils._cancelActiveDialog();
        }

        let settled = false;
        const finish = (val) => {
            if (settled) return;
            settled = true;
            Utils._cancelActiveDialog = null;
            modal.classList.remove('open');
            if (inputEl) {
                inputEl.style.display = 'none';
                inputEl.onkeydown = null;
            }
            yesBtn.onclick = null;
            noBtn.onclick = null;
            if (overlay) {
                overlay.removeEventListener('click', onOverlayClick, true);
                if (!document.querySelector('.bottom-sheet.open, .shortcuts-modal.open, .modal-overlay.open')) {
                    overlay.classList.remove('open');
                }
            }
            resolve(val);
        };

        const onOverlayClick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            finish(false);
        };

        Utils._cancelActiveDialog = () => finish(false);

        if (titleEl) titleEl.textContent = title;
        if (textEl) textEl.textContent = text;
        if (inputEl) inputEl.style.display = 'none';
        yesBtn.textContent = confirmText;
        yesBtn.classList.toggle('confirm-primary', !danger);
        noBtn.textContent = cancelText;
        noBtn.style.display = '';

        modal.classList.add('open');
        if (overlay) {
            overlay.classList.add('open');
            overlay.addEventListener('click', onOverlayClick, true);
        }

        yesBtn.onclick = () => finish(true);
        noBtn.onclick = () => finish(false);
    }),

    /**
     * Styled async text input prompt using #custom-confirm
     */
    prompt: ({
        title = 'Введіть значення',
        text = '',
        defaultValue = '',
        placeholder = '',
        confirmText = 'Зберегти',
        cancelText = 'Скасувати'
    } = {}) => new Promise((resolve) => {
        const modal = document.getElementById('custom-confirm');
        const overlay = document.getElementById('overlay');
        const titleEl = document.getElementById('confirm-title');
        const textEl = document.getElementById('confirm-text');
        const inputEl = document.getElementById('confirm-input');
        const yesBtn = document.getElementById('confirm-yes');
        const noBtn = document.getElementById('confirm-no');

        if (!modal || !inputEl || !yesBtn || !noBtn) {
            resolve(null);
            return;
        }

        if (typeof Utils._cancelActiveDialog === 'function') {
            Utils._cancelActiveDialog();
        }

        let settled = false;
        const finish = (val) => {
            if (settled) return;
            settled = true;
            Utils._cancelActiveDialog = null;
            modal.classList.remove('open');
            inputEl.style.display = 'none';
            inputEl.onkeydown = null;
            yesBtn.onclick = null;
            noBtn.onclick = null;
            if (overlay) {
                overlay.removeEventListener('click', onOverlayClick, true);
                if (!document.querySelector('.bottom-sheet.open, .shortcuts-modal.open, .modal-overlay.open')) {
                    overlay.classList.remove('open');
                }
            }
            resolve(val);
        };

        const onOverlayClick = (e) => {
            e.stopPropagation();
            e.preventDefault();
            finish(null);
        };

        Utils._cancelActiveDialog = () => finish(null);

        if (titleEl) titleEl.textContent = title;
        if (textEl) textEl.textContent = text;
        inputEl.value = defaultValue;
        inputEl.placeholder = placeholder;
        inputEl.style.display = 'block';
        yesBtn.textContent = confirmText;
        yesBtn.classList.add('confirm-primary');
        noBtn.textContent = cancelText;
        noBtn.style.display = '';

        modal.classList.add('open');
        if (overlay) {
            overlay.classList.add('open');
            overlay.addEventListener('click', onOverlayClick, true);
        }

        setTimeout(() => {
            inputEl.focus();
            inputEl.select();
        }, 60);

        inputEl.onkeydown = (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                finish(inputEl.value);
            } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                finish(null);
            }
        };

        yesBtn.onclick = () => finish(inputEl.value);
        noBtn.onclick = () => finish(null);
    })
};
