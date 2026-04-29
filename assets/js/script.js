const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const storageKey = 'network-theme';
const authScreen = document.querySelector('#auth-screen');
const appShell = document.querySelector('#app-shell');
const loginForm = document.querySelector('#login-form');
const requestForm = document.querySelector('#request-form');
const authMessage = document.querySelector('#auth-message');
const logoutButton = document.querySelector('#logout-button');
const adminLink = document.querySelector('#admin-link');
const currentUserName = document.querySelector('#current-user-name');
const testButtons = document.querySelectorAll('.test-connection');
const filterButtons = document.querySelectorAll('.filter-button');
const serverCards = document.querySelectorAll('.server-card');
const serverGrids = document.querySelectorAll('.server-grid');

let currentSessionUser = null;
const maintenanceByKey = new Map();

const cacheServerDefaults = () => {
    serverCards.forEach((card) => {
        const state = card.querySelector('.server-state');
        const note = card.querySelector('.server-maintenance-note');

        if (state && !card.dataset.defaultStateText) {
            card.dataset.defaultStateText = state.textContent || '';
            const defaultStateClass = [...state.classList].find((className) => className !== 'server-state');
            card.dataset.defaultStateClass = defaultStateClass || '';
        }

        if (note && !card.dataset.defaultNoteText) {
            card.dataset.defaultNoteText = note.textContent || '';
        }
    });
};

const applyMaintenanceState = (maintenanceEntries = []) => {
    maintenanceByKey.clear();

    maintenanceEntries.forEach((entry) => {
        maintenanceByKey.set(entry.server_key, entry);
    });

    serverCards.forEach((card) => {
        const key = card.dataset.ip;
        const state = card.querySelector('.server-state');
        const button = card.querySelector('.test-connection');
        const link = card.querySelector('.server-link');
        const note = card.querySelector('.server-maintenance-note');
        const result = card.querySelector('.connection-result');
        const bar = card.querySelector('.connection-bar');
        const maintenanceEntry = maintenanceByKey.get(key);

        if (maintenanceEntry) {
            card.classList.add('is-maintenance');

            if (state) {
                state.textContent = 'Maintenance';
                state.className = 'server-state maintenance';
            }

            if (button) {
                button.disabled = true;
            }

            if (link) {
                link.setAttribute('aria-disabled', 'true');
            }

            if (note) {
                note.hidden = false;
                note.textContent = maintenanceEntry.note || 'Planned downtime';
            }

            if (result) {
                // Avoid duplicating the full maintenance reason in two places on the card.
                // Show a short status in the connection result and keep the full reason
                // in the dedicated maintenance note element.
                setConnectionState(result, 'is-warning', 'Under maintenance');
                card.classList.add('has-result');
            }

            if (bar) {
                setConnectionBar(bar, 'is-warning');
            }

            return;
        }

        card.classList.remove('is-maintenance');

        if (state) {
            state.textContent = card.dataset.defaultStateText || state.textContent;
            state.className = `server-state ${card.dataset.defaultStateClass || ''}`.trim();
        }

        if (button) {
            button.disabled = false;
        }

        if (link) {
            link.removeAttribute('aria-disabled');
        }

        if (note) {
            note.hidden = true;
            note.textContent = card.dataset.defaultNoteText || '';
        }

        if (result && !card.classList.contains('is-active')) {
            card.classList.remove('has-result');
            setConnectionState(result, '', '');
        }

        if (bar && !card.classList.contains('is-active')) {
            setConnectionBar(bar, 'is-idle');
        }
    });
};

const applyTheme = (theme) => {
    root.dataset.theme = theme;

    const isLight = theme === 'light';
    toggle.setAttribute('aria-pressed', String(isLight));
    toggle.textContent = isLight ? 'Dark mode' : 'Light mode';
    toggle.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
};

const setStatusMessage = (element, message, state = '') => {
    element.className = state ? `auth-message ${state}` : 'auth-message';
    element.textContent = message;
};

const setViewForSession = (session) => {
    currentSessionUser = session?.user || null;

    const isAuthenticated = Boolean(session?.authenticated);
    const isAdmin = currentSessionUser?.role === 'admin';

    authScreen.classList.toggle('is-hidden', isAuthenticated);
    appShell.classList.toggle('is-hidden', !isAuthenticated);

    if (adminLink) {
        adminLink.style.display = isAdmin ? 'inline-block' : 'none';
    }

    if (currentUserName) {
        currentUserName.textContent = isAuthenticated ? `${currentSessionUser.username} (${currentSessionUser.role})` : 'Guest';
    }

    applyMaintenanceState(session?.maintenance || []);
};

const fetchJson = async (url, options = {}) => {
    const response = await fetch(url, {
        credentials: 'same-origin',
        headers: {
            Accept: 'application/json',
            ...(options.headers || {})
        },
        ...options
    });

    let data;

    try {
        data = await response.json();
    } catch (error) {
        data = { ok: false, message: 'Invalid server response.' };
    }

    return { response, data };
};

const loadSession = async () => {
    try {
        const { data } = await fetchJson('/php/auth.php?action=status');
        setViewForSession(data);
    } catch (error) {
        setStatusMessage(authMessage, 'Unable to load session state.', 'is-error');
    }
};

const submitAuthForm = async (form, action) => {
    const formData = new FormData(form);
    const { data } = await fetchJson(`/php/auth.php?action=${action}`, {
        method: 'POST',
        body: formData
    });

    return data;
};

const savedTheme = localStorage.getItem(storageKey);
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;

cacheServerDefaults();
applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

toggle.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(storageKey, nextTheme);
    applyTheme(nextTheme);
});

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatusMessage(authMessage, 'Signing in...', '');

        const submitButton = loginForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        try {
            const data = await submitAuthForm(loginForm, 'login');

            if (!data.ok) {
                setStatusMessage(authMessage, data.message || 'Login failed.', 'is-error');
                return;
            }

            setStatusMessage(authMessage, 'Login successful.', 'is-success');
            await loadSession();
        } catch (error) {
            setStatusMessage(authMessage, 'Unable to sign in right now.', 'is-error');
        } finally {
            submitButton.disabled = false;
        }
    });
}

if (requestForm) {
    requestForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatusMessage(authMessage, 'Sending request...', '');

        const submitButton = requestForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        try {
            const data = await submitAuthForm(requestForm, 'request');

            if (!data.ok) {
                setStatusMessage(authMessage, data.message || 'Request failed.', 'is-error');
                return;
            }

            if (data.authenticated) {
                setStatusMessage(authMessage, 'Account created and signed in.', 'is-success');
                await loadSession();
                return;
            }

            setStatusMessage(authMessage, data.message || 'Your request was sent for review.', 'is-success');
            requestForm.reset();
        } catch (error) {
            setStatusMessage(authMessage, 'Unable to submit your request.', 'is-error');
        } finally {
            submitButton.disabled = false;
        }
    });
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        await fetchJson('/php/auth.php?action=logout', { method: 'POST' });
        currentSessionUser = null;
        setStatusMessage(authMessage, 'Signed out.', '');
        await loadSession();
    });
}

loadSession();

setInterval(() => {
    loadSession();
}, 60000);

const setFilter = (filter) => {
    filterButtons.forEach((button) => {
        const isActive = button.dataset.filter === filter;
        button.classList.toggle('is-active', isActive);
        button.setAttribute('aria-pressed', String(isActive));
    });

    if (filter === 'all') {
        const orderedCards = [...serverCards]
            .map((card, index) => ({ card, index }))
            .sort((left, right) => {
                const leftGroup = left.card.dataset.group === 'internal' ? 0 : 1;
                const rightGroup = right.card.dataset.group === 'internal' ? 0 : 1;

                if (leftGroup !== rightGroup) {
                    return leftGroup - rightGroup;
                }

                return left.index - right.index;
            })
            .map((entry) => entry.card);

        orderedCards.forEach((card) => {
            // Append each card back into its own section grid so network and servers remain separate
            const section = card.closest('.servers-section');
            const grid = section ? section.querySelector('.server-grid') : (serverGrids[0] || document.body);
            grid.appendChild(card);
        });
    }

    serverCards.forEach((card) => {
        const cardGroup = card.dataset.group;
        const shouldShow = filter === 'all' || cardGroup === filter;

        card.classList.toggle('is-hidden', !shouldShow);

        if (!shouldShow) {
            card.classList.remove('is-active', 'has-result');
        }
    });
};

filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
        setFilter(button.dataset.filter);
    });
});

setFilter('all');

const setConnectionState = (result, state, message) => {
    result.className = `connection-result ${state}`;
    result.textContent = message;
};

const clearConnectionState = (card) => {
    const result = card.querySelector('.connection-result');
    const bar = card.querySelector('.connection-bar');

    card.classList.remove('is-active', 'has-result');
    setConnectionState(result, '', '');
    setConnectionBar(bar, 'is-idle');
};

const formatLatency = (latencyMs) => {
    if (latencyMs == null || Number.isNaN(latencyMs)) {
        return '';
    }

    return `${latencyMs.toFixed(1)} ms`;
};

const setConnectionBar = (bar, state, latencyMs = null) => {
    bar.className = `connection-bar ${state}`;

    const fill = bar.querySelector('.connection-bar-fill');

    if (state === 'is-loading') {
        fill.style.width = '100%';
        return;
    }

    if (state === 'is-success') {
        const width = latencyMs == null ? 100 : Math.max(14, Math.min(100, 100 - latencyMs * 4));
        fill.style.width = `${width}%`;
        return;
    }

    if (state === 'is-warning') {
        fill.style.width = '45%';
        return;
    }

    if (state === 'is-error') {
        fill.style.width = '18%';
        return;
    }

    fill.style.width = '0%';
};

testButtons.forEach((button) => {
    button.addEventListener('click', async () => {
        const card = button.closest('.server-card');
        const result = card.querySelector('.connection-result');
        const bar = card.querySelector('.connection-bar');
        const ip = card.dataset.ip;

        serverCards.forEach((otherCard) => {
            if (otherCard !== card) {
                clearConnectionState(otherCard);
            }
        });

        card.classList.add('is-active');

        if (!ip) {
            setConnectionState(result, 'is-error', 'Missing server IP');
            setConnectionBar(bar, 'is-error');
            card.classList.add('has-result');
            return;
        }

        button.disabled = true;
        setConnectionState(result, 'is-loading', 'Testing...');
        setConnectionBar(bar, 'is-loading');

        try {
            const response = await fetch(`/php/test_connection.php?ip=${encodeURIComponent(ip)}`, {
                headers: {
                    Accept: 'application/json'
                }
            });

            const data = await response.json();

            if (!response.ok || !data.ok) {
                setConnectionState(result, 'is-error', data.message || 'Connection failed');
                setConnectionBar(bar, 'is-error');
                card.classList.add('has-result');
                return;
            }

            const latencyLabel = formatLatency(data.latency_ms);
            const displayMessage = latencyLabel ? `${data.message} (${latencyLabel})` : data.message;

            setConnectionState(result, data.reachable ? 'is-success' : 'is-warning', displayMessage);
            setConnectionBar(bar, data.reachable ? 'is-success' : 'is-warning', data.latency_ms);
            card.classList.add('has-result');
        } catch (error) {
            setConnectionState(result, 'is-error', 'Unable to reach the test endpoint');
            setConnectionBar(bar, 'is-error');
            card.classList.add('has-result');
        } finally {
            button.disabled = false;
        }
    });
});