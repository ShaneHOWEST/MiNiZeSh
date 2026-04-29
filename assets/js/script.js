const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const storageKey = 'network-theme';
const languageKey = 'network-language';
const languageSelects = document.querySelectorAll('.language-select');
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
let currentLanguage = 'en';
const maintenanceByKey = new Map();

const translations = {
    en: {
        language_label: 'Language',
        secure_access: 'Secure Access',
        login_title: 'MiNiZeSh Network Login',
        login_lead: 'Sign in to manage servers, or request an account if you do not have one yet.',
        sign_in: 'Sign in',
        username: 'Username',
        password: 'Password',
        login: 'Login',
        request_account: 'Request account',
        first_admin_note: 'The first approved account becomes the initial admin so the system can be started.',
        send_request: 'Send request',
        signed_in: 'Signed in',
        guest: 'Guest',
        admin_dashboard: 'Admin Dashboard',
        logout: 'Logout',
        hero_lead: 'A clean overview of our network, where you can quickly access and monitor all connected devices.',
        explore_servers: 'Explore servers',
        dark_mode: 'Dark mode',
        light_mode: 'Light mode',
        switch_to_dark_theme: 'Switch to dark theme',
        switch_to_light_theme: 'Switch to light theme',
        active_nodes: 'active nodes',
        network: 'Network',
        network_overview: 'Network Overview',
        network_overview_desc: 'Switches, routers and core network devices.',
        servers: 'Servers',
        server_overview: 'Server Overview',
        server_overview_desc: 'Explore and manage all connected servers from this centralized location.',
        all: 'All',
        public: 'Public',
        internal_only: 'Internal only',
        test_connection: 'Test connection',
        open_console: 'Open console',
        open_dashboard: 'Open dashboard',
        open_site: 'Open site',
        footer_text: '• MiNiZeSh — v1.0 — © 2026 •',
        maintenance: 'Maintenance',
        planned_downtime: 'Planned downtime',
        under_maintenance: 'Under maintenance',
        invalid_server_response: 'Invalid server response.',
        unable_load_session: 'Unable to load session state.',
        signing_in: 'Signing in...',
        login_failed: 'Login failed.',
        login_successful: 'Login successful.',
        unable_sign_in: 'Unable to sign in right now.',
        sending_request: 'Sending request...',
        request_failed: 'Request failed.',
        account_created_signed_in: 'Account created and signed in.',
        request_sent_review: 'Your request was sent for review.',
        unable_submit_request: 'Unable to submit your request.',
        signed_out: 'Signed out.',
        missing_server_ip: 'Missing server IP',
        testing: 'Testing...',
        connection_failed: 'Connection failed',
        unable_reach_test_endpoint: 'Unable to reach the test endpoint',
    },
    nl: {
        language_label: 'Taal',
        secure_access: 'Veilige Toegang',
        login_title: 'MiNiZeSh Netwerk Login',
        login_lead: 'Log in om servers te beheren, of vraag een account aan als je er nog geen hebt.',
        sign_in: 'Inloggen',
        username: 'Gebruikersnaam',
        password: 'Wachtwoord',
        login: 'Inloggen',
        request_account: 'Account aanvragen',
        first_admin_note: 'Het eerste goedgekeurde account wordt de eerste admin zodat het systeem kan starten.',
        send_request: 'Aanvraag versturen',
        signed_in: 'Ingelogd',
        guest: 'Gast',
        admin_dashboard: 'Admin Dashboard',
        logout: 'Uitloggen',
        hero_lead: 'Een duidelijk overzicht van ons netwerk, zodat je snel alle verbonden apparaten kunt bekijken en beheren.',
        explore_servers: 'Bekijk servers',
        dark_mode: 'Donkere modus',
        light_mode: 'Lichte modus',
        switch_to_dark_theme: 'Schakel naar donkere modus',
        switch_to_light_theme: 'Schakel naar lichte modus',
        active_nodes: 'actieve nodes',
        network: 'Netwerk',
        network_overview: 'Netwerkoverzicht',
        network_overview_desc: 'Switches, routers en core netwerkapparaten.',
        servers: 'Servers',
        server_overview: 'Serveroverzicht',
        server_overview_desc: 'Bekijk en beheer alle verbonden servers vanaf deze centrale locatie.',
        all: 'Alles',
        public: 'Publiek',
        internal_only: 'Alleen intern',
        test_connection: 'Verbinding testen',
        open_console: 'Console openen',
        open_dashboard: 'Dashboard openen',
        open_site: 'Site openen',
        footer_text: '• MiNiZeSh — v1.0 — © 2026 •',
        maintenance: 'Onderhoud',
        planned_downtime: 'Gepland onderhoud',
        under_maintenance: 'In onderhoud',
        invalid_server_response: 'Ongeldige serverreactie.',
        unable_load_session: 'Kan sessiestatus niet laden.',
        signing_in: 'Bezig met inloggen...',
        login_failed: 'Inloggen mislukt.',
        login_successful: 'Inloggen gelukt.',
        unable_sign_in: 'Kan nu niet inloggen.',
        sending_request: 'Aanvraag wordt verstuurd...',
        request_failed: 'Aanvraag mislukt.',
        account_created_signed_in: 'Account aangemaakt en ingelogd.',
        request_sent_review: 'Je aanvraag is verstuurd voor beoordeling.',
        unable_submit_request: 'Kan je aanvraag niet versturen.',
        signed_out: 'Uitgelogd.',
        missing_server_ip: 'Server-IP ontbreekt',
        testing: 'Bezig met testen...',
        connection_failed: 'Verbinding mislukt',
        unable_reach_test_endpoint: 'Kan test-endpoint niet bereiken',
    },
    fr: {
        language_label: 'Langue',
        secure_access: 'Acces securise',
        login_title: 'Connexion reseau MiNiZeSh',
        login_lead: 'Connectez-vous pour gerer les serveurs ou demandez un compte si vous n en avez pas encore.',
        sign_in: 'Se connecter',
        username: 'Nom d utilisateur',
        password: 'Mot de passe',
        login: 'Connexion',
        request_account: 'Demander un compte',
        first_admin_note: 'Le premier compte approuve devient l administrateur initial afin de demarrer le systeme.',
        send_request: 'Envoyer la demande',
        signed_in: 'Connecte',
        guest: 'Invite',
        admin_dashboard: 'Tableau admin',
        logout: 'Se deconnecter',
        hero_lead: 'Un apercu clair de votre reseau pour surveiller et gerer rapidement tous les appareils connectes.',
        explore_servers: 'Explorer les serveurs',
        dark_mode: 'Mode sombre',
        light_mode: 'Mode clair',
        switch_to_dark_theme: 'Passer au mode sombre',
        switch_to_light_theme: 'Passer au mode clair',
        active_nodes: 'noeuds actifs',
        network: 'Reseau',
        network_overview: 'Apercu reseau',
        network_overview_desc: 'Commutateurs, routeurs et equipements reseau centraux.',
        servers: 'Serveurs',
        server_overview: 'Apercu serveurs',
        server_overview_desc: 'Explorez et gerez tous les serveurs connectes depuis cet emplacement centralise.',
        all: 'Tous',
        public: 'Public',
        internal_only: 'Interne uniquement',
        test_connection: 'Tester la connexion',
        open_console: 'Ouvrir la console',
        open_dashboard: 'Ouvrir le tableau',
        open_site: 'Ouvrir le site',
        footer_text: '• MiNiZeSh — v1.0 — © 2026 •',
        maintenance: 'Maintenance',
        planned_downtime: 'Maintenance planifiee',
        under_maintenance: 'En maintenance',
        invalid_server_response: 'Reponse serveur invalide.',
        unable_load_session: 'Impossible de charger l etat de session.',
        signing_in: 'Connexion en cours...',
        login_failed: 'Connexion echouee.',
        login_successful: 'Connexion reussie.',
        unable_sign_in: 'Impossible de se connecter pour le moment.',
        sending_request: 'Envoi de la demande...',
        request_failed: 'Echec de la demande.',
        account_created_signed_in: 'Compte cree et connexion reussie.',
        request_sent_review: 'Votre demande a ete envoyee pour validation.',
        unable_submit_request: 'Impossible d envoyer votre demande.',
        signed_out: 'Deconnecte.',
        missing_server_ip: 'IP serveur manquante',
        testing: 'Test en cours...',
        connection_failed: 'Connexion echouee',
        unable_reach_test_endpoint: 'Impossible d atteindre le point de test',
    },
    de: {
        language_label: 'Sprache',
        secure_access: 'Sicherer Zugriff',
        login_title: 'MiNiZeSh Netzwerk Login',
        login_lead: 'Melden Sie sich an, um Server zu verwalten, oder beantragen Sie ein Konto, falls Sie noch keines haben.',
        sign_in: 'Anmelden',
        username: 'Benutzername',
        password: 'Passwort',
        login: 'Login',
        request_account: 'Konto anfragen',
        first_admin_note: 'Das erste genehmigte Konto wird der erste Admin, damit das System gestartet werden kann.',
        send_request: 'Anfrage senden',
        signed_in: 'Angemeldet',
        guest: 'Gast',
        admin_dashboard: 'Admin Dashboard',
        logout: 'Abmelden',
        hero_lead: 'Ein klarer Uberblick uber Ihr Netzwerk, mit dem Sie alle verbundenen Gerate schnell uberwachen und verwalten konnen.',
        explore_servers: 'Server erkunden',
        dark_mode: 'Dunkler Modus',
        light_mode: 'Heller Modus',
        switch_to_dark_theme: 'Zum dunklen Modus wechseln',
        switch_to_light_theme: 'Zum hellen Modus wechseln',
        active_nodes: 'aktive Knoten',
        network: 'Netzwerk',
        network_overview: 'Netzwerkubersicht',
        network_overview_desc: 'Switches, Router und zentrale Netzwerkgerate.',
        servers: 'Server',
        server_overview: 'Serverubersicht',
        server_overview_desc: 'Erkunden und verwalten Sie alle verbundenen Server von diesem zentralen Ort aus.',
        all: 'Alle',
        public: 'Offentlich',
        internal_only: 'Nur intern',
        test_connection: 'Verbindung testen',
        open_console: 'Konsole offnen',
        open_dashboard: 'Dashboard offnen',
        open_site: 'Seite offnen',
        footer_text: '• MiNiZeSh — v1.0 — © 2026 •',
        maintenance: 'Wartung',
        planned_downtime: 'Geplante Wartung',
        under_maintenance: 'In Wartung',
        invalid_server_response: 'Ungueltige Serverantwort.',
        unable_load_session: 'Sitzungsstatus konnte nicht geladen werden.',
        signing_in: 'Anmeldung lauft...',
        login_failed: 'Anmeldung fehlgeschlagen.',
        login_successful: 'Anmeldung erfolgreich.',
        unable_sign_in: 'Anmeldung derzeit nicht moglich.',
        sending_request: 'Anfrage wird gesendet...',
        request_failed: 'Anfrage fehlgeschlagen.',
        account_created_signed_in: 'Konto erstellt und angemeldet.',
        request_sent_review: 'Ihre Anfrage wurde zur Prufung gesendet.',
        unable_submit_request: 'Ihre Anfrage konnte nicht gesendet werden.',
        signed_out: 'Abgemeldet.',
        missing_server_ip: 'Server-IP fehlt',
        testing: 'Test wird ausgefuhrt...',
        connection_failed: 'Verbindung fehlgeschlagen',
        unable_reach_test_endpoint: 'Test-Endpunkt konnte nicht erreicht werden',
    }
};

const t = (key) => {
    const dict = translations[currentLanguage] || translations.en;
    return dict[key] || translations.en[key] || key;
};

const getCachedLanguage = () => {
    try {
        const local = localStorage.getItem(languageKey);
        if (local) {
            return local;
        }
    } catch (error) {
    }

    try {
        const session = sessionStorage.getItem(languageKey);
        if (session) {
            return session;
        }
    } catch (error) {
    }

    const cookieMatch = document.cookie.match(/(?:^|; )network-language=([^;]+)/);
    if (cookieMatch && cookieMatch[1]) {
        return decodeURIComponent(cookieMatch[1]);
    }

    return null;
};

const cacheLanguage = (language) => {
    try {
        localStorage.setItem(languageKey, language);
    } catch (error) {
    }

    try {
        sessionStorage.setItem(languageKey, language);
    } catch (error) {
    }

    document.cookie = `network-language=${encodeURIComponent(language)}; path=/; max-age=31536000; SameSite=Lax`;
};

const applyLanguage = (language) => {
    const nextLanguage = ['en', 'nl', 'fr', 'de'].includes(language) ? language : 'en';
    currentLanguage = nextLanguage;
    root.setAttribute('lang', nextLanguage);

    document.querySelectorAll('[data-i18n]').forEach((element) => {
        const key = element.dataset.i18n;
        element.textContent = t(key);
    });

    document.querySelectorAll('.test-connection').forEach((button) => {
        button.textContent = t('test_connection');
    });

    languageSelects.forEach((select) => {
        select.value = nextLanguage;
    });

    if (currentUserName && !currentSessionUser) {
        currentUserName.textContent = t('guest');
    }
};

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
                state.textContent = t('maintenance');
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
                note.textContent = maintenanceEntry.note || t('planned_downtime');
            }

            if (result) {
                // Avoid duplicating the full maintenance reason in two places on the card.
                // Show a short status in the connection result and keep the full reason
                // in the dedicated maintenance note element.
                setConnectionState(result, 'is-warning', t('under_maintenance'));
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
    toggle.textContent = isLight ? t('dark_mode') : t('light_mode');
    toggle.setAttribute('aria-label', isLight ? t('switch_to_dark_theme') : t('switch_to_light_theme'));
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
        currentUserName.textContent = isAuthenticated ? `${currentSessionUser.username} (${currentSessionUser.role})` : t('guest');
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
        data = { ok: false, message: t('invalid_server_response') };
    }

    return { response, data };
};

const loadSession = async () => {
    try {
        const { data } = await fetchJson('/php/auth.php?action=status');
        setViewForSession(data);
    } catch (error) {
        setStatusMessage(authMessage, t('unable_load_session'), 'is-error');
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
const savedLanguage = getCachedLanguage();
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
const prefersDutch = (navigator.language || '').toLowerCase().startsWith('nl');
const prefersFrench = (navigator.language || '').toLowerCase().startsWith('fr');
const prefersGerman = (navigator.language || '').toLowerCase().startsWith('de');

cacheServerDefaults();
applyLanguage(savedLanguage || (prefersDutch ? 'nl' : (prefersFrench ? 'fr' : (prefersGerman ? 'de' : 'en'))));
applyTheme(savedTheme || (prefersDark ? 'dark' : 'light'));

languageSelects.forEach((select) => {
    select.addEventListener('change', (event) => {
        const nextLanguage = ['en', 'nl', 'fr', 'de'].includes(event.target.value) ? event.target.value : 'en';
        cacheLanguage(nextLanguage);
        applyLanguage(nextLanguage);
        applyTheme(root.dataset.theme === 'dark' ? 'dark' : 'light');
        if (currentSessionUser) {
            currentUserName.textContent = `${currentSessionUser.username} (${currentSessionUser.role})`;
        }
        applyMaintenanceState([...maintenanceByKey.values()]);
    });
});

toggle.addEventListener('click', () => {
    const nextTheme = root.dataset.theme === 'light' ? 'dark' : 'light';
    localStorage.setItem(storageKey, nextTheme);
    applyTheme(nextTheme);
});

if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatusMessage(authMessage, t('signing_in'), '');

        const submitButton = loginForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        try {
            const data = await submitAuthForm(loginForm, 'login');

            if (!data.ok) {
                setStatusMessage(authMessage, data.message || t('login_failed'), 'is-error');
                return;
            }

            setStatusMessage(authMessage, t('login_successful'), 'is-success');
            await loadSession();
        } catch (error) {
            setStatusMessage(authMessage, t('unable_sign_in'), 'is-error');
        } finally {
            submitButton.disabled = false;
        }
    });
}

if (requestForm) {
    requestForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        setStatusMessage(authMessage, t('sending_request'), '');

        const submitButton = requestForm.querySelector('button[type="submit"]');
        submitButton.disabled = true;

        try {
            const data = await submitAuthForm(requestForm, 'request');

            if (!data.ok) {
                setStatusMessage(authMessage, data.message || t('request_failed'), 'is-error');
                return;
            }

            if (data.authenticated) {
                setStatusMessage(authMessage, t('account_created_signed_in'), 'is-success');
                await loadSession();
                return;
            }

            setStatusMessage(authMessage, data.message || t('request_sent_review'), 'is-success');
            requestForm.reset();
        } catch (error) {
            setStatusMessage(authMessage, t('unable_submit_request'), 'is-error');
        } finally {
            submitButton.disabled = false;
        }
    });
}

if (logoutButton) {
    logoutButton.addEventListener('click', async () => {
        await fetchJson('/php/auth.php?action=logout', { method: 'POST' });
        currentSessionUser = null;
        setStatusMessage(authMessage, t('signed_out'), '');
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
            setConnectionState(result, 'is-error', t('missing_server_ip'));
            setConnectionBar(bar, 'is-error');
            card.classList.add('has-result');
            return;
        }

        button.disabled = true;
        setConnectionState(result, 'is-loading', t('testing'));
        setConnectionBar(bar, 'is-loading');

        try {
            const response = await fetch(`/php/test_connection.php?ip=${encodeURIComponent(ip)}`, {
                headers: {
                    Accept: 'application/json'
                }
            });

            const data = await response.json();

            if (!response.ok || !data.ok) {
                setConnectionState(result, 'is-error', data.message || t('connection_failed'));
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
            setConnectionState(result, 'is-error', t('unable_reach_test_endpoint'));
            setConnectionBar(bar, 'is-error');
            card.classList.add('has-result');
        } finally {
            button.disabled = false;
        }
    });
});