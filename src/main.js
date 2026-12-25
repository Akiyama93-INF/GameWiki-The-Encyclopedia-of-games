// --- State Management ---
let currentState = {
    lang: 'es', // 'en' or 'es'
    view: 'home', // 'home' or 'wiki' or 'favorites'
    currentId: null,
    currentGenre: null,
    activeGenreSlug: null,
    activeFavoritesCollection: 'favorites',
    isFilterExpanded: false,
    searchQuery: '',
    theme: 'light',
    textSize: 'standard', // 'small', 'standard', 'large'
    contentWidth: 'standard', // 'standard', 'wide'
    favorites: {
        favorites: [], // Array of game IDs
        wantToPlay: [],
        playing: [],
        completed: []
    },
    favoritesMeta: {}, // Lightweight metadata snapshots for RAWG favorites
    userReviews: {}, // Personal 1-5 star ratings and private notes by game ID
    enrichedData: {}, // RAWG data mapped by game ID
    searchFilters: {
        genre: null,
        year: null,
        developer: null
    },
    dynamicDetails: {}, // Cache for games fetched individually by ID
    searchHistory: [],
    selectedSearchIndex: -1, // For keyboard navigation
    // Discovery & Infinite Scroll
    discoverOrdering: '-added', // '-added', '-metacritic', '-released'
    discoveryGames: [], // Games fetched from RAWG discovery
    discoverPage: 1,
    genreDiscoveryGames: [], // Games fetched from RAWG for the active genre
    genreDiscoverPage: 1,
    genreHasMore: true,
    isFetching: false,
    hasMore: true,
    initialLoadDone: false,
    profile: {
        name: 'Player One',
        avatar: null, // Base64
        cover: null, // Base64
        bio: 'Epic Gamer & Explorer'
    }
};

let searchRequestSeq = 0;
const enrichingGameIds = new Set();

const RAWG_GENRE_SLUGS = {
    'action': 'action',
    'indie': 'indie',
    'adventure': 'adventure',
    'rpg': 'role-playing-games-rpg',
    'role-playing': 'role-playing-games-rpg',
    'strategy': 'strategy',
    'shooter': 'shooter',
    'casual': 'casual',
    'simulation': 'simulation',
    'puzzle': 'puzzle',
    'arcade': 'arcade',
    'platformer': 'platformer',
    'platform': 'platformer',
    'racing': 'racing',
    'massively multiplayer': 'massively-multiplayer',
    'mmorpg': 'massively-multiplayer',
    'sports': 'sports',
    'fighting': 'fighting',
    'family': 'family',
    'board games': 'board-games',
    'educational': 'educational',
    'card': 'card'
};

function getRawgGenreSlug(genreName) {
    if (!genreName) return null;
    const lower = genreName.toLowerCase().trim();
    if (RAWG_GENRE_SLUGS[lower]) return RAWG_GENRE_SLUGS[lower];
    if (lower.includes('rpg') || lower.includes('role-playing')) return 'role-playing-games-rpg';
    if (lower.includes('shooter')) return 'shooter';
    if (lower.includes('platform')) return 'platformer';
    if (lower.includes('adventure')) return 'adventure';
    if (lower.includes('action')) return 'action';
    if (lower.includes('strategy') || lower.includes('moba')) return 'strategy';
    if (lower.includes('simulation')) return 'simulation';
    if (lower.includes('puzzle')) return 'puzzle';
    if (lower.includes('fighting')) return 'fighting';
    if (lower.includes('racing')) return 'racing';
    if (lower.includes('sports')) return 'sports';
    if (lower.includes('indie') || lower.includes('roguelike') || lower.includes('metroidvania')) return 'indie';
    if (lower.includes('card')) return 'card';
    if (lower.includes('multiplayer') || lower.includes('mmorpg')) return 'massively-multiplayer';
    if (lower.includes('arcade') || lower.includes('run and gun')) return 'arcade';
    if (lower.includes('casual')) return 'casual';
    if (lower.includes('horror') || lower.includes('survival')) return 'action';
    return null;
}

function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function escapeJsArg(str) {
    if (str === null || str === undefined) return '';
    return String(str)
        .replace(/\\/g, '\\\\')
        .replace(/'/g, "\\'")
        .replace(/"/g, '\\"')
        .replace(/\r/g, '\\r')
        .replace(/\n/g, '\\n');
}

const UI_TEXT = {
    es: {
        heroBadge: "Enciclopedia Interactiva · Catálogo en vivo",
        heroTitlePrefix: "Explora la historia del",
        heroTitleAccent: "gaming",
        heroSubtitle: "Descubre más de 500,000 videojuegos con fichas estilo wiki, requisitos de PC, comparativa de precios en tu moneda y tu propio diario gamer.",
        heroCtaExplore: "Explorar catálogo",
        heroCtaRandom: "Juego al azar",
        heroCtaSearch: "Buscar",
        heroQuickLabel: "Accesos rápidos:",
        statGames: "Juegos indexados",
        heroMetricSpecsVal: "PC & Consolas",
        heroMetricSpecsLabel: "Fichas y requisitos",
        heroMetricDealsVal: "LatAm",
        heroMetricDealsLabel: "Ofertas locales",
        statLang: "Bilingüe",
        heroShowcaseLabel: "Imprescindibles del catálogo",
        heroShowcaseOpen: "Ver ficha →",
        heroPillar1: "Fichas Wiki",
        heroPillar2: "Requisitos PC",
        heroPillar3: "Diario y Logros",
        searchPlaceholder: "Busca un juego o empresa...",
        home: "Inicio",
        developer: "Desarrollador",
        publisher: "Distribuidor",
        genre: "Género",
        release: "Lanzamiento",
        contents: "Contenido",
        about: "Sobre el juego",
        details: "Detalles",
        footer: "Hecho por entusiastas para entusiastas.",
        appearance: "Apariencia",
        text: "Texto",
        small: "Pequeño",
        standard: "Estándar",
        large: "Grande",
        width: "Ancho",
        wide: "Ancho Completo",
        // Favorites
        favorites: "Favoritos",
        myFavorites: "Mis Favoritos",
        addToFavorites: "Agregar a Favoritos",
        removeFromFavorites: "Quitar de Favoritos",
        wantToPlay: "Quiero Jugar",
        playing: "Jugando",
        completed: "Completados",
        noFavorites: "No tienes juegos favoritos aún",
        noFavoritesDesc: "Explora juegos y agrégalos a tus favoritos haciendo clic en el ícono de corazón",
        exportFavorites: "Exportar Favoritos",
        importFavorites: "Importar Favoritos",
        collections: "Colecciones",
        allCollections: "Todas las Colecciones",
        // Search Filters
        advancedSearch: "Búsqueda Avanzada",
        filters: "Filtros",
        filterByGenre: "Filtrar por Género",
        filterByYear: "Filtrar por Año",
        filterByDeveloper: "Filtrar por Desarrollador",
        allGenres: "Todos los Géneros",
        allYears: "Todos los Años",
        allDevelopers: "Todos los Desarrolladores",
        clearFilters: "Limpiar Filtros",
        searchHistory: "Historial de Búsqueda",
        clearHistory: "Limpiar Historial",
        noResults: "No se encontraron resultados",
        showing: "Mostrando",
        kbdShortcuts: "Atajos de Teclado (solo usuarios de PC)",
        kbdSearch: "Buscar juegos",
        kbdHome: "Ir al Inicio",
        kbdFavs: "Mis Favoritos",
        kbdEsc: "Cerrar ventanas / búsqueda",
        kbdNav: "Navegar resultados",
        kbdEnter: "Seleccionar resultado",
        achievements: "Logros de la Wiki",
        markAsCompleted: "Marcar como Completado",
        removeFromCompleted: "Quitar de Completados",
        profile: "Mi Perfil",
        editProfile: "Editar Perfil",
        saveProfile: "Guardar Cambios",
        userName: "Nombre de Usuario",
        userBio: "Biografía",
        changeAvatar: "Cambiar Avatar",
        changeCover: "Cambiar Portada",
        stats: "Estadísticas",
        joined: "Se unió el",
        noActivity: "Sin actividad reciente",
        settings: "Ajustes",
        navHome: "Inicio",
        navFavorites: "Favoritos",
        navAchievements: "Logros",
        navProfile: "Perfil",
        navSettings: "Ajustes",
        theme: "Tema",
        lightTheme: "Claro",
        darkTheme: "Oscuro",
        language: "Idioma",
        regionCurrency: "Región y Moneda",
        appInstallSection: "Aplicación móvil (PWA)",
        installApp: "Instalar App",
        installAppShort: "Instalar",
        appInstalled: "GameWiki ya está instalada en este dispositivo.",
        pwaReadyDesc: "Instálala en tu pantalla de inicio para abrirla como app nativa.",
        pwaIosDesc: "En Safari puedes añadir GameWiki a tu pantalla de inicio.",
        pwaGenericDesc: "Abre el menú de tu navegador y toca «Instalar app» o «Añadir a pantalla de inicio».",
        iosStep1: "Toca el botón <strong>Compartir</strong> en la barra de Safari.",
        iosStep2: "Selecciona <strong>Añadir a pantalla de inicio</strong>.",
        iosStep3: "Pulsa <strong>Añadir</strong> en la esquina superior derecha.",
        dataBackup: "Datos y Respaldo",
        clearSearchHistory: "Limpiar Historial",
        clearCache: "Limpiar Caché",
        cacheCleared: "Caché local limpiada",
        historyCleared: "Historial de búsqueda borrado",
        installBannerTitle: "Instala GameWiki",
        installBannerDesc: "Acceso rápido y modo app en tu teléfono"
    },
    en: {
        heroBadge: "Interactive Encyclopedia · Live catalog",
        heroTitlePrefix: "Explore the history of",
        heroTitleAccent: "gaming",
        heroSubtitle: "Discover over 500,000 video games with wiki-style entries, PC system requirements, local price comparisons, and your personal gaming journal.",
        heroCtaExplore: "Browse catalog",
        heroCtaRandom: "Random game",
        heroCtaSearch: "Search",
        heroQuickLabel: "Quick access:",
        statGames: "Indexed games",
        heroMetricSpecsVal: "PC & Consoles",
        heroMetricSpecsLabel: "Specs & sheets",
        heroMetricDealsVal: "LatAm",
        heroMetricDealsLabel: "Local deals",
        statLang: "Bilingual",
        heroShowcaseLabel: "Essential picks",
        heroShowcaseOpen: "Open entry →",
        heroPillar1: "Wiki Entries",
        heroPillar2: "PC Specs",
        heroPillar3: "Journal & Trophies",
        searchPlaceholder: "Search for a game or company...",
        home: "Home",
        developer: "Developer",
        publisher: "Publisher",
        genre: "Genre",
        release: "Release Date",
        contents: "Contents",
        about: "About the game",
        details: "Technical Details",
        footer: "Made by Akiyama for fans.",
        appearance: "Appearance",
        text: "Text",
        small: "Small",
        standard: "Standard",
        large: "Large",
        width: "Width",
        wide: "Full Width",
        // Favorites
        favorites: "Favorites",
        myFavorites: "My Favorites",
        addToFavorites: "Add to Favorites",
        removeFromFavorites: "Remove from Favorites",
        wantToPlay: "Want to Play",
        playing: "Playing",
        completed: "Completed",
        noFavorites: "You don't have any favorite games yet",
        noFavoritesDesc: "Explore games and add them to your favorites by clicking the heart icon",
        exportFavorites: "Export Favorites",
        importFavorites: "Import Favorites",
        collections: "Collections",
        allCollections: "All Collections",
        markAsCompleted: "Mark as Completed",
        removeFromCompleted: "Remove from Completed",
        // Search Filters
        advancedSearch: "Advanced Search",
        filters: "Filters",
        filterByGenre: "Filter by Genre",
        filterByYear: "Filter by Year",
        filterByDeveloper: "Filter by Developer",
        allGenres: "All Genres",
        allYears: "All Years",
        allDevelopers: "All Developers",
        clearFilters: "Clear Filters",
        searchHistory: "Search History",
        clearHistory: "Clear History",
        noResults: "No results found",
        showing: "Showing",
        kbdShortcuts: "Keyboard Shortcuts (only for PC users)",
        kbdSearch: "Search games",
        kbdHome: "Go Home",
        kbdFavs: "My Favorites",
        kbdEsc: "Close modals / search",
        kbdNav: "Navigate results",
        kbdEnter: "Select result",
        achievements: "Wiki Achievements",
        profile: "My Profile",
        editProfile: "Edit Profile",
        saveProfile: "Save Changes",
        userName: "Username",
        userBio: "Bio",
        changeAvatar: "Change Avatar",
        changeCover: "Change Cover",
        stats: "Stats",
        joined: "Joined on",
        noActivity: "No recent activity",
        settings: "Settings",
        navHome: "Home",
        navFavorites: "Favorites",
        navAchievements: "Trophies",
        navProfile: "Profile",
        navSettings: "Settings",
        theme: "Theme",
        lightTheme: "Light",
        darkTheme: "Dark",
        language: "Language",
        regionCurrency: "Region & Currency",
        appInstallSection: "Mobile App (PWA)",
        installApp: "Install App",
        installAppShort: "Install",
        appInstalled: "GameWiki is already installed on this device.",
        pwaReadyDesc: "Install it on your home screen for a fast app-like experience.",
        pwaIosDesc: "In Safari, you can add GameWiki to your home screen.",
        pwaGenericDesc: "Open your browser menu and tap “Install app” or “Add to Home Screen”.",
        iosStep1: "Tap the <strong>Share</strong> button in Safari's toolbar.",
        iosStep2: "Select <strong>Add to Home Screen</strong>.",
        iosStep3: "Tap <strong>Add</strong> in the top-right corner.",
        dataBackup: "Data & Backup",
        clearSearchHistory: "Clear History",
        clearCache: "Clear Cache",
        cacheCleared: "Local cache cleared",
        historyCleared: "Search history cleared",
        installBannerTitle: "Install GameWiki",
        installBannerDesc: "Fast access & app mode on your phone"
    }
};

// --- DOM Elements ---
const el = {
    search: document.getElementById('game-search'),
    searchResults: document.getElementById('search-results'),
    langToggle: document.getElementById('lang-toggle'),
    langText: document.getElementById('lang-text'),
    appContent: document.getElementById('app-content'),
    hero: document.getElementById('hero'),
    dailySpotlight: document.getElementById('daily-spotlight'),
    wikiContainer: document.getElementById('wiki-container'),
    wikiSidebar: document.getElementById('wiki-sidebar'),
    wikiArticle: document.getElementById('wiki-article'),
    gameGrid: document.getElementById('game-grid'),
    genreFilter: document.getElementById('genre-filter'),
    homeLink: document.getElementById('home-link'),
    // UI Label Elements
    heroTitle: document.getElementById('hero-title'),
    heroSubtitle: document.getElementById('hero-subtitle'),
    statGames: document.getElementById('stat-games'),
    themeToggle: document.getElementById('theme-toggle'),
    loadMoreTrigger: document.getElementById('load-more-trigger'),
    toastContainer: document.getElementById('toast-container'),
    kbdShortcutsBtn: document.getElementById('kbd-shortcuts-btn'),
    kbdModal: document.getElementById('kbd-modal'),
    achievementsBtn: document.getElementById('achievements-btn'),
    achievementsModal: document.getElementById('achievements-modal'),
    profileBtn: document.getElementById('profile-btn'),
    profileContainer: document.getElementById('profile-container'),
    settingsBtn: document.getElementById('settings-btn'),
    settingsModal: document.getElementById('settings-modal'),
    installPwaBtn: document.getElementById('install-pwa-btn'),
    mobileBottomNav: document.getElementById('mobile-bottom-nav'),
    mobileFavoritesCount: document.getElementById('mobile-favorites-count'),
    pwaInstallBanner: document.getElementById('pwa-install-banner')
};

// --- Initialization (moved to end of file) ---

// --- Logic ---
// Redundant definition removed

window.filterByGenre = function (genre) {
    currentState.view = 'home';
    currentState.currentGenre = genre;
    // Si seleccionamos uno específico, podemos cerrar la lista para ahorrar espacio
    if (genre) currentState.isFilterExpanded = false;
    renderHome(genre);
};

function toggleFilter() {
    currentState.isFilterExpanded = !currentState.isFilterExpanded;
    renderHome();
}

// --- Favorites Management ---
function loadFavorites() {
    const saved = localStorage.getItem('gamewiki-favorites');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            currentState.favorites = {
                favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
                wantToPlay: Array.isArray(parsed.wantToPlay) ? parsed.wantToPlay : [],
                playing: Array.isArray(parsed.playing) ? parsed.playing : [],
                completed: Array.isArray(parsed.completed) ? parsed.completed : []
            };
        } catch (e) {
            console.error('Failed to load favorites:', e);
        }
    }

    const savedMeta = localStorage.getItem('gamewiki-favorites-meta');
    if (savedMeta) {
        try {
            currentState.favoritesMeta = JSON.parse(savedMeta) || {};
        } catch (e) {
            console.error('Failed to load favorites metadata:', e);
            currentState.favoritesMeta = {};
        }
    }

    const savedReviews = localStorage.getItem('gamewiki-reviews');
    if (savedReviews) {
        try {
            currentState.userReviews = JSON.parse(savedReviews) || {};
        } catch (e) {
            console.error('Failed to load user reviews:', e);
            currentState.userReviews = {};
        }
    }

    loadProfile();
}

function saveUserReviews() {
    try {
        localStorage.setItem('gamewiki-reviews', JSON.stringify(currentState.userReviews));
        return true;
    } catch (e) {
        console.error('Failed to save user reviews:', e);
        return false;
    }
}

window.setGameRating = function (gameId, stars) {
    if (!gameId) return;
    const existing = currentState.userReviews[gameId] || {};
    const nextRating = existing.rating === stars ? 0 : stars;
    const noteEl = document.getElementById('personal-review-note');
    const noteVal = noteEl ? noteEl.value.trim() : (existing.note || '');

    if (!nextRating && !noteVal) {
        delete currentState.userReviews[gameId];
    } else {
        currentState.userReviews[gameId] = {
            rating: nextRating,
            note: noteVal,
            updatedAt: new Date().toISOString()
        };
        saveFavoriteSnapshot(gameId);
        saveFavorites();
    }
    saveUserReviews();

    if (currentState.view === 'wiki' && currentState.currentId === gameId) {
        renderWiki(true);
    }
    showToast(
        nextRating
            ? (currentState.lang === 'es' ? `Calificación guardada: ${nextRating}★` : `Rating saved: ${nextRating}★`)
            : (currentState.lang === 'es' ? 'Calificación eliminada' : 'Rating removed'),
        nextRating ? 'success' : 'info'
    );
};

window.saveGameNote = function (gameId) {
    if (!gameId) return;
    const noteEl = document.getElementById('personal-review-note');
    const note = (noteEl?.value || '').trim();
    const existing = currentState.userReviews[gameId] || {};
    const rating = existing.rating || 0;

    if (!note && !rating) {
        delete currentState.userReviews[gameId];
    } else {
        currentState.userReviews[gameId] = {
            rating,
            note,
            updatedAt: new Date().toISOString()
        };
        saveFavoriteSnapshot(gameId);
        saveFavorites();
    }

    if (saveUserReviews()) {
        showToast(currentState.lang === 'es' ? 'Nota personal guardada' : 'Personal note saved', 'success');
        if (currentState.view === 'wiki' && currentState.currentId === gameId) {
            renderWiki(true);
        }
    }
};

window.clearGameReview = function (gameId) {
    if (!gameId || !currentState.userReviews[gameId]) return;
    delete currentState.userReviews[gameId];
    saveUserReviews();
    if (currentState.view === 'wiki' && currentState.currentId === gameId) {
        renderWiki(true);
    }
    showToast(currentState.lang === 'es' ? 'Reseña personal eliminada' : 'Personal review cleared', 'info');
};

function saveFavorites() {
    try {
        localStorage.setItem('gamewiki-favorites', JSON.stringify(currentState.favorites));
        localStorage.setItem('gamewiki-favorites-meta', JSON.stringify(currentState.favoritesMeta));
    } catch (e) {
        console.error('Failed to save favorites:', e);
    }
}

function resolveGameById(id) {
    if (!id) return null;
    const local = GAMES_DATA.find(g => g.id === id);
    if (local) return local;

    const rawgNumericId = id.startsWith('rawg-') ? id.replace('rawg-', '') : id;
    const detail = currentState.dynamicDetails[rawgNumericId];
    if (detail) return transformRAWGToGame(detail);

    const disc = currentState.discoveryGames.find(g => `rawg-${g.id}` === id) ||
        currentState.genreDiscoveryGames.find(g => `rawg-${g.id}` === id);
    if (disc) return transformRAWGToGame(disc);

    const meta = currentState.favoritesMeta[id];
    if (meta) {
        return {
            id: meta.id || id,
            rawgId: meta.rawgId,
            title: meta.title,
            image: meta.image,
            genre: meta.genre || '',
            releaseDate: meta.releaseDate || 'N/A',
            platformsSummary: meta.platformsSummary || '',
            description: { es: '', en: '' },
            rawg: {
                id: meta.rawgId,
                rating: meta.rating,
                metacritic: meta.metacritic
            }
        };
    }

    return null;
}

function saveFavoriteSnapshot(gameId) {
    if (!gameId || !gameId.startsWith('rawg-')) return;
    const resolved = resolveGameById(gameId);
    if (!resolved) return;

    currentState.favoritesMeta[gameId] = {
        id: resolved.id,
        rawgId: resolved.rawgId,
        title: resolved.title,
        image: resolved.image || null,
        genre: resolved.genre || '',
        releaseDate: resolved.releaseDate || 'N/A',
        platformsSummary: resolved.platformsSummary || '',
        rating: resolved.rawg?.rating || null,
        metacritic: resolved.rawg?.metacritic || null
    };
}

function cleanupFavoriteSnapshotIfUnused(gameId) {
    if (!gameId || !currentState.favoritesMeta[gameId]) return;
    const stillUsed = Object.values(currentState.favorites).some(arr => Array.isArray(arr) && arr.includes(gameId));
    if (!stillUsed) {
        delete currentState.favoritesMeta[gameId];
    }
}

function loadProfile() {
    const saved = localStorage.getItem('gamewiki-profile');
    if (saved) {
        try {
            currentState.profile = { ...currentState.profile, ...JSON.parse(saved) };
            updateHeaderAvatar();
        } catch (e) {
            console.error('Failed to load profile:', e);
        }
    }
}

function saveProfile() {
    try {
        localStorage.setItem('gamewiki-profile', JSON.stringify(currentState.profile));
        updateHeaderAvatar();
        return true;
    } catch (e) {
        console.error('Failed to save profile:', e);
        showToast(
            currentState.lang === 'es' ? 'No se pudo guardar el perfil (almacenamiento lleno)' : 'Could not save profile (storage full)',
            'error'
        );
        return false;
    }
}

function updateHeaderAvatar() {
    const avatar = document.getElementById('header-avatar');
    if (!avatar) return;
    if (currentState.profile.avatar) {
        avatar.innerHTML = `<img src="${currentState.profile.avatar}" alt="Avatar" style="width: 100%; height: 100%; object-fit: cover; border-radius: 50%;">`;
    } else {
        avatar.innerHTML = `
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
            </svg>
        `;
    }
}

function updateThemeIcon() {
    if (!el.themeToggle) return;
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    el.themeToggle.innerHTML = isDark
        ? `<svg class="theme-icon-light" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                <path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37a.996.996 0 0 0-1.41 0 .996.996 0 0 0 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-12.37a.996.996 0 0 0-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06a.996.996 0 0 0 0-1.41zM5.99 18.01l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0z"/>
           </svg>`
        : `<svg class="theme-icon-dark" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
           </svg>`;
}

function getGamePlayStatus(gameId) {
    if (currentState.favorites.completed.includes(gameId)) return 'completed';
    if (currentState.favorites.playing.includes(gameId)) return 'playing';
    if (currentState.favorites.wantToPlay.includes(gameId)) return 'wantToPlay';
    return '';
}

window.setGamePlayStatus = function (gameId, status) {
    ['wantToPlay', 'playing', 'completed'].forEach(col => {
        const idx = currentState.favorites[col].indexOf(gameId);
        if (idx > -1) currentState.favorites[col].splice(idx, 1);
    });

    const isEs = currentState.lang === 'es';
    if (status && currentState.favorites[status]) {
        currentState.favorites[status].push(gameId);
        saveFavoriteSnapshot(gameId);
        const label = UI_TEXT[currentState.lang][status] || status;
        showToast(isEs ? `Estado: ${label}` : `Status: ${label}`, 'success');
    } else {
        cleanupFavoriteSnapshotIfUnused(gameId);
        showToast(isEs ? 'Estado eliminado de tu lista' : 'Removed from play status', 'info');
    }

    saveFavorites();
    updateFavoritesCount();

    if (typeof updateStat === 'function') {
        updateStat('favoritesCount', currentState.favorites.favorites.length);
        updateStat('gamesCompleted', currentState.favorites.completed.length);
    }

    if (currentState.view === 'wiki' && currentState.currentId === gameId) {
        renderWiki(true);
    } else if (currentState.view === 'favorites') {
        renderFavorites(currentState.activeFavoritesCollection || 'favorites', true);
    } else if (currentState.view === 'profile') {
        renderProfile(true, currentState.activeProfileTab || 'favorites');
    }
};

function toggleFavorite(gameId, collection = 'favorites') {
    const collectionArray = currentState.favorites[collection];
    const index = collectionArray.indexOf(gameId);

    if (index > -1) {
        collectionArray.splice(index, 1);
        cleanupFavoriteSnapshotIfUnused(gameId);
        showToast(currentState.lang === 'es' ? 'Eliminado de favoritos' : 'Removed from favorites', 'info');
    } else {
        collectionArray.push(gameId);
        saveFavoriteSnapshot(gameId);
        showToast(currentState.lang === 'es' ? 'Añadido a favoritos' : 'Added to favorites', 'success');
    }

    saveFavorites();
    updateFavoritesCount();

    // Preserve scroll position if we are re-rendering the same view
    if (currentState.view === 'home') {
        currentState.homeScrollY = window.scrollY;
    }

    // Achievement Stats updates
    if (typeof updateStat === 'function') {
        updateStat('favoritesCount', currentState.favorites.favorites.length);
        updateStat('gamesCompleted', currentState.favorites.completed.length);
    }

    // Update UI if we're on the current game's wiki page
    if (currentState.view === 'wiki' && currentState.currentId === gameId) {
        renderWiki(true); // true for 'isSilentUpdate'
    }

    // Update UI if we're on favorites view
    if (currentState.view === 'favorites') {
        renderFavorites();
    }

    // Update UI if we're on home view
    if (currentState.view === 'home') {
        renderHome(currentState.currentGenre, false, true); // true for 'isSilentUpdate'
    }
}

function isFavorite(gameId, collection = 'favorites') {
    return currentState.favorites[collection].includes(gameId);
}

function exportFavorites() {
    const payload = {
        ...currentState.favorites,
        meta: currentState.favoritesMeta,
        reviews: currentState.userReviews
    };
    const dataStr = JSON.stringify(payload, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gamewiki-favorites-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

function importFavorites() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json';
    input.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                try {
                    const imported = JSON.parse(event.target.result);
                    currentState.favorites = {
                        favorites: Array.isArray(imported.favorites) ? imported.favorites : [],
                        wantToPlay: Array.isArray(imported.wantToPlay) ? imported.wantToPlay : [],
                        playing: Array.isArray(imported.playing) ? imported.playing : [],
                        completed: Array.isArray(imported.completed) ? imported.completed : []
                    };
                    if (imported.meta && typeof imported.meta === 'object') {
                        currentState.favoritesMeta = { ...currentState.favoritesMeta, ...imported.meta };
                    }
                    if (imported.reviews && typeof imported.reviews === 'object') {
                        currentState.userReviews = { ...currentState.userReviews, ...imported.reviews };
                        saveUserReviews();
                    }
                    saveFavorites();
                    updateFavoritesCount();
                    if (currentState.view === 'favorites') {
                        renderFavorites(currentState.activeFavoritesCollection || 'favorites', true);
                    }
                    showToast(currentState.lang === 'es' ? 'Favoritos importados exitosamente' : 'Favorites imported successfully', 'success');
                } catch (error) {
                    showToast(currentState.lang === 'es' ? 'Error al importar favoritos' : 'Error importing favorites', 'error');
                }
            };
            reader.readAsText(file);
        }
    };
    input.click();
}

function updateThemeColorMeta(theme) {
    const meta = document.getElementById('theme-color-meta');
    if (meta) {
        meta.setAttribute('content', theme === 'dark' ? '#030712' : '#ffffff');
    }
}

function setTheme(newTheme) {
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('gamewiki-theme', newTheme);
    currentState.theme = newTheme;
    updateThemeIcon();
    updateThemeColorMeta(newTheme);
    syncSettingsUI();
}

function setLanguage(newLang) {
    if (newLang !== 'es' && newLang !== 'en') return;
    if (currentState.lang === newLang) return;
    const currentScroll = window.scrollY;
    currentState.lang = newLang;
    localStorage.setItem('gamewiki-lang', currentState.lang);
    updateUILabels();
    if (typeof trackLangSwap === 'function') trackLangSwap();

    if (currentState.view === 'home') {
        currentState.homeScrollY = currentScroll;
        renderHome(currentState.currentGenre, true);
    } else if (currentState.view === 'favorites') {
        renderFavorites(currentState.activeFavoritesCollection || 'favorites', true);
        window.scrollTo(0, currentScroll);
    } else if (currentState.view === 'profile') {
        renderProfile(true);
        window.scrollTo(0, currentScroll);
    } else {
        renderWiki(true);
        window.scrollTo(0, currentScroll);
    }
    syncSettingsUI();
}

function setTextSize(size) {
    if (!['small', 'standard', 'large'].includes(size)) return;
    currentState.textSize = size;
    localStorage.setItem('gamewiki-text-size', size);
    applyWikiAppearance();
    document.querySelectorAll('input[name="text-size"]').forEach(r => {
        r.checked = r.value === size;
    });
    syncSettingsUI();
}

function setContentWidth(width) {
    if (!['standard', 'wide'].includes(width)) return;
    currentState.contentWidth = width;
    localStorage.setItem('gamewiki-content-width', width);
    applyWikiAppearance();
    document.querySelectorAll('input[name="content-width"]').forEach(r => {
        r.checked = r.value === width;
    });
    syncSettingsUI();
}

function updateMobileBottomNav(activeKey) {
    if (!el.mobileBottomNav) return;
    el.mobileBottomNav.querySelectorAll('.mobile-nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.nav === activeKey);
    });
}

function closeWikiSidebarIfOpen() {
    if (el.wikiSidebar && el.wikiSidebar.classList.contains('mobile-active')) {
        el.wikiSidebar.classList.remove('mobile-active');
    }
    const overlay = document.getElementById('sidebar-overlay');
    if (overlay) overlay.style.display = 'none';
    document.body.style.overflow = '';
}

function updateFavoritesCount() {
    const totalFavorites = Object.values(currentState.favorites).reduce((sum, arr) => sum + arr.length, 0);
    const countElement = document.getElementById('favorites-count');
    if (countElement) {
        countElement.textContent = totalFavorites;
        countElement.classList.toggle('has-favorites', totalFavorites > 0);
    }
    const mobileCount = el.mobileFavoritesCount || document.getElementById('mobile-favorites-count');
    if (mobileCount) {
        mobileCount.textContent = totalFavorites;
        mobileCount.classList.toggle('has-favorites', totalFavorites > 0);
    }
}


function showToast(message, type = 'info', subtitle = '') {
    if (!el.toastContainer) return;

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: '✅',
        error: '❌',
        info: 'ℹ️'
    };

    const subtitleHtml = subtitle
        ? `<span class="toast-subtitle" style="display:block;font-size:0.8em;opacity:0.85;margin-top:2px;">${escapeHtml(subtitle)}</span>`
        : '';

    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || 'ℹ️'}</span>
        <div class="toast-body">
            <span class="toast-message">${escapeHtml(message)}</span>
            ${subtitleHtml}
        </div>
    `;

    el.toastContainer.appendChild(toast);

    // Auto remove
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, 4000);
}


function updateUILabels() {
    const t = UI_TEXT[currentState.lang];
    const setElText = (id, text) => {
        const node = document.getElementById(id);
        if (node) node.textContent = text;
    };
    const setElHtml = (id, html) => {
        const node = document.getElementById(id);
        if (node) node.innerHTML = html;
    };

    if (el.heroTitle) {
        el.heroTitle.innerHTML = `${escapeHtml(t.heroTitlePrefix)} <span class="hero-title-accent">${escapeHtml(t.heroTitleAccent)}</span>`;
    }
    if (el.heroSubtitle) el.heroSubtitle.innerText = t.heroSubtitle;
    if (el.statGames) el.statGames.innerText = t.statGames;
    setElText('hero-badge-text', t.heroBadge);
    setElText('hero-cta-explore-text', t.heroCtaExplore);
    setElText('hero-cta-random-text', t.heroCtaRandom);
    setElText('hero-cta-search-text', t.heroCtaSearch);
    setElText('hero-quick-label', t.heroQuickLabel);
    setElText('hero-metric-specs-val', t.heroMetricSpecsVal);
    setElText('hero-metric-specs-label', t.heroMetricSpecsLabel);
    setElText('hero-metric-deals-val', t.heroMetricDealsVal);
    setElText('hero-metric-deals-label', t.heroMetricDealsLabel);
    setElText('stat-lang', t.statLang);
    setElText('hero-showcase-label', t.heroShowcaseLabel);
    setElText('hero-pillar-1', t.heroPillar1);
    setElText('hero-pillar-2', t.heroPillar2);
    setElText('hero-pillar-3', t.heroPillar3);

    el.search.placeholder = t.searchPlaceholder;
    el.langText.innerText = currentState.lang === 'es' ? 'EN' : 'ES'; // Muestra a qué cambiará

    // Keybinds Modal
    const kbdBtn = document.getElementById('kbd-shortcuts-btn');
    if (kbdBtn) kbdBtn.title = t.kbdShortcuts;

    const kbdTitle = document.getElementById('kbd-modal-title');
    if (kbdTitle) kbdTitle.innerText = t.kbdShortcuts;
    document.querySelectorAll('.kbd-desc').forEach(desc => {
        const key = desc.getAttribute('data-key');
        if (t[key]) desc.innerText = t[key];
    });

    // Search Filters Selects - Update first option
    const genreSelect = document.getElementById('filter-genre');
    const yearSelect = document.getElementById('filter-year');
    const devSelect = document.getElementById('filter-developer');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');

    if (genreSelect && genreSelect.options[0]) genreSelect.options[0].text = t.allGenres;
    if (yearSelect && yearSelect.options[0]) yearSelect.options[0].text = t.allYears;
    if (devSelect && devSelect.options[0]) devSelect.options[0].text = t.allDevelopers;
    if (clearFiltersBtn) clearFiltersBtn.innerText = t.clearFilters;

    // Achievements & Header Buttons
    if (el.achievementsBtn) el.achievementsBtn.title = t.achievements;
    const achTitle = document.getElementById('ach-modal-title');
    if (achTitle) achTitle.innerText = t.achievements;

    const favBtn = document.getElementById('favorites-btn');
    if (favBtn) favBtn.title = t.myFavorites;
    if (el.themeToggle) el.themeToggle.title = currentState.lang === 'es' ? 'Cambiar tema' : 'Toggle Dark Mode';
    if (el.profileBtn) el.profileBtn.title = t.profile;
    const filtersToggleBtn = document.getElementById('filters-toggle-btn');
    if (filtersToggleBtn) filtersToggleBtn.title = t.filters;
    const backToTopBtn = document.getElementById('back-to-top-btn');
    if (backToTopBtn) backToTopBtn.title = currentState.lang === 'es' ? 'Volver arriba' : 'Back to top';

    // Settings & Mobile Nav labels
    if (el.settingsBtn) {
        el.settingsBtn.title = t.settings;
        el.settingsBtn.setAttribute('aria-label', t.settings);
    }
    if (el.installPwaBtn) el.installPwaBtn.title = t.installApp;
    const installBtnText = document.getElementById('install-pwa-btn-text');
    if (installBtnText) installBtnText.textContent = t.installAppShort;

    document.querySelectorAll('[data-i18n]').forEach(node => {
        const key = node.getAttribute('data-i18n');
        if (t[key]) node.textContent = t[key];
    });

    setElText('settings-modal-title', t.settings);
    setElText('settings-appearance-title', t.appearance);
    setElText('settings-theme-label', t.theme);
    setElText('settings-theme-light', t.lightTheme);
    setElText('settings-theme-dark', t.darkTheme);
    setElText('settings-lang-label', t.language);
    setElText('settings-text-label', t.text);
    setElText('settings-text-small', t.small);
    setElText('settings-text-standard', t.standard);
    setElText('settings-text-large', t.large);
    setElText('settings-width-label', t.width);
    setElText('settings-width-standard', t.standard);
    setElText('settings-width-wide', t.wide);
    setElText('settings-region-title', t.regionCurrency);
    setElText('settings-pwa-title', t.appInstallSection);
    setElText('settings-data-title', t.dataBackup);
    setElText('settings-export-btn', t.exportFavorites);
    setElText('settings-import-btn', t.importFavorites);
    setElText('settings-clear-history-btn', t.clearSearchHistory);
    setElText('settings-clear-cache-btn', t.clearCache);
    setElHtml('ios-step-1', t.iosStep1);
    setElHtml('ios-step-2', t.iosStep2);
    setElHtml('ios-step-3', t.iosStep3);
    setElText('pwa-banner-title', t.installBannerTitle);
    setElText('pwa-banner-desc', t.installBannerDesc);
    setElText('pwa-banner-install-btn', t.installAppShort);

    updatePwaInstallUI();
    if (currentState.view === 'home') renderHeroShowcase();
}

const GAME_QUOTES = [
    {
        gameId: 'half-life-2',
        gameTitle: 'Half-Life 2',
        character: 'G-Man',
        quote: {
            es: 'El hombre adecuado en el lugar equivocado puede cambiar el rumbo del mundo.',
            en: 'The right man in the wrong place can make all the difference in the world.'
        }
    },
    {
        gameId: 'bioshock',
        gameTitle: 'BioShock',
        character: 'Andrew Ryan',
        quote: {
            es: 'Un hombre elige; un esclavo obedece.',
            en: 'A man chooses; a slave obeys.'
        }
    },
    {
        gameId: 'fallout-nv',
        gameTitle: 'Fallout: New Vegas',
        character: 'Narrador',
        quote: {
            es: 'La guerra. La guerra no cambia nunca.',
            en: 'War. War never changes.'
        }
    },
    {
        gameId: 'red-dead-redemption-2',
        gameTitle: 'Red Dead Redemption 2',
        character: 'Arthur Morgan',
        quote: {
            es: 'No puedes cambiar lo que ya hiciste, pero puedes decidir quién quieres ser ahora.',
            en: 'We’re thieves, in a world that don’t want us no more.'
        }
    },
    {
        gameId: 'sekiro',
        gameTitle: 'Sekiro: Shadows Die Twice',
        character: 'Isshin Ashina',
        quote: {
            es: 'Dudar es fracasar.',
            en: 'Hesitation is defeat.'
        }
    },
    {
        gameId: 'undertale',
        gameTitle: 'Undertale',
        character: 'Narrador',
        quote: {
            es: 'A pesar de todo, sigues siendo tú.',
            en: 'Despite everything, it’s still you.'
        }
    },
    {
        gameId: 'the-witcher-3',
        gameTitle: 'The Witcher 3: Wild Hunt',
        character: 'Geralt de Rivia',
        quote: {
            es: 'El mal es el mal. Menor, mayor, mediano... da igual. Si tengo que elegir entre un mal y otro, prefiero no elegir.',
            en: 'Evil is evil. Lesser, greater, middling… If I’m to choose between one evil and another, I’d rather not choose at all.'
        }
    },
    {
        gameId: 'skyrim',
        gameTitle: 'The Elder Scrolls V: Skyrim',
        character: 'Paarthurnax',
        quote: {
            es: '¿Qué es mejor: nacer bueno o superar tu naturaleza maligna mediante un gran esfuerzo?',
            en: 'What is better — to be born good, or to overcome your evil nature through great effort?'
        }
    },
    {
        gameId: 'portal-2',
        gameTitle: 'Portal 2',
        character: 'Cave Johnson',
        quote: {
            es: 'Cuando la vida te dé limones, no hagas limonada. Haz que la vida se arrepienta de habértelos dado.',
            en: 'When life gives you lemons, don’t make lemonade. Make life take the lemons back.'
        }
    },
    {
        gameId: 'mass-effect-3',
        gameTitle: 'Mass Effect 3',
        character: 'Mordin Solus',
        quote: {
            es: 'Tenía que ser yo. Alguien más podría haberse equivocado.',
            en: 'Had to be me. Someone else might have gotten it wrong.'
        }
    },
    {
        gameId: 'metal-gear-solid-3',
        gameTitle: 'Metal Gear Solid 3: Snake Eater',
        character: 'The Boss',
        quote: {
            es: 'No hay enemigos ni aliados en términos absolutos; solo cambian los tiempos.',
            en: 'There are no absolute enemies or allies; only the times change.'
        }
    },
    {
        gameId: 'dark-souls',
        gameTitle: 'Dark Souls',
        character: 'Solaire de Astora',
        quote: {
            es: 'Si solo pudiese ser tan groseramente incandescente como el sol.',
            en: 'If only I could be so grossly incandescent.'
        }
    },
    {
        gameId: 'the-last-of-us',
        gameTitle: 'The Last of Us Part I',
        character: 'Joel',
        quote: {
            es: 'Pase lo que pase, siempre encuentras algo por lo que luchar.',
            en: 'No matter what, you keep finding something to fight for.'
        }
    },
    {
        gameId: 'hollow-knight',
        gameTitle: 'Hollow Knight',
        character: 'Hornet',
        quote: {
            es: 'No eres una vasija vacía; en tu interior arde una voluntad propia.',
            en: 'Ghost of Hallownest, you carry the mark of a true survivor.'
        }
    },
    {
        gameId: 'god-of-war',
        gameTitle: 'God of War (2018)',
        character: 'Kratos',
        quote: {
            es: 'No sientas pena. Sé mejor.',
            en: 'Don’t be sorry. Be better.'
        }
    },
    {
        gameId: 'persona-5',
        gameTitle: 'Persona 5 Royal',
        character: 'Igor',
        quote: {
            es: 'El mundo cambia según la rebeldía con la que decidas mirarlo.',
            en: 'Take your heart and forge your own rebellion.'
        }
    }
];

function getDailySeedIndex(length) {
    if (!length) return 0;
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    let hash = 0;
    for (let i = 0; i < today.length; i++) {
        hash = ((hash << 5) - hash) + today.charCodeAt(i);
        hash |= 0;
    }
    return Math.abs(hash) % length;
}

function resolveCatalogCardGame(rawgGame) {
    if (!rawgGame) return null;
    const localMatch = GAMES_DATA.find(lg =>
        (lg.rawgId && (lg.rawgId === rawgGame.id || lg.rawgId === rawgGame.slug)) ||
        lg.title.toLowerCase() === String(rawgGame.name || '').toLowerCase()
    );
    if (localMatch) {
        return {
            ...localMatch,
            rawg: {
                ...(localMatch.rawg || {}),
                id: rawgGame.id,
                slug: rawgGame.slug,
                rating: rawgGame.rating,
                metacritic: rawgGame.metacritic
            }
        };
    }
    return transformRAWGToGame(rawgGame);
}

const HERO_CURATED_IDS = [
    'elden-ring',
    'the-witcher-3',
    'red-dead-redemption-2',
    'hollow-knight',
    'god-of-war',
    'cyberpunk-2077',
    'portal',
    'bioshock'
];

function getDailySpotlightGame() {
    const mainstreamPool = currentState.discoveryGames.filter(g =>
        typeof isMainstreamCatalogGame === 'function' ? isMainstreamCatalogGame(g) : true
    );
    const candidatePool = mainstreamPool.length > 0
        ? mainstreamPool.slice(0, 20).map(resolveCatalogCardGame).filter(Boolean)
        : GAMES_DATA;
    return candidatePool[getDailySeedIndex(candidatePool.length)] || null;
}

function getHeroShowcaseGames(excludeId) {
    const picks = [];
    const seen = new Set();
    if (excludeId) seen.add(excludeId);

    // 1. Curated iconic games (instant zero-latency first paint)
    for (const id of HERO_CURATED_IDS) {
        if (picks.length >= 3) break;
        if (seen.has(id)) continue;
        const localGame = GAMES_DATA.find(g => g.id === id);
        if (!localGame) continue;
        const apiMatch = currentState.discoveryGames.find(rg =>
            String(rg.name || '').toLowerCase() === localGame.title.toLowerCase()
        );
        picks.push(apiMatch ? resolveCatalogCardGame(apiMatch) : localGame);
        seen.add(id);
    }

    // 2. Fallback to any remaining mainstream API or curated games if fewer than 3
    if (picks.length < 3) {
        const fallbackPool = currentState.discoveryGames.filter(g =>
            g.background_image && (typeof isMainstreamCatalogGame === 'function' ? isMainstreamCatalogGame(g) : true)
        ).map(resolveCatalogCardGame);
        for (const g of [...fallbackPool, ...GAMES_DATA]) {
            if (picks.length >= 3) break;
            if (!g || seen.has(g.id)) continue;
            picks.push(g);
            seen.add(g.id);
        }
    }

    return picks.slice(0, 3);
}

function renderHeroShowcase() {
    const container = document.getElementById('hero-showcase-cards');
    if (!container) return;

    const dailyGame = getDailySpotlightGame();
    const picks = getHeroShowcaseGames(dailyGame?.id);
    if (!picks.length) return;

    const t = UI_TEXT[currentState.lang];
    container.innerHTML = picks.map((game, index) => {
        const isMain = index === 0;
        const year = game.releaseDate && game.releaseDate !== 'N/A'
            ? String(game.releaseDate).split('-')[0]
            : '';
        const primaryGenre = game.genre ? game.genre.split(',')[0].trim() : '';
        const score = game.rawg?.metacritic
            ? `MC ${game.rawg.metacritic}`
            : (game.rawg?.rating ? `★ ${Number(game.rawg.rating).toFixed(1)}` : (year || 'Wiki'));
        const metaParts = [year, primaryGenre].filter(Boolean).join(' · ');
        const imgAttrs = isMain
            ? 'fetchpriority="high" decoding="async"'
            : 'loading="lazy" decoding="async"';

        return `
            <button type="button"
                class="hero-feature-card ${isMain ? 'hero-feature-main' : 'hero-feature-mini'}"
                onclick="navigateToWiki('${escapeJsArg(game.id)}')"
                aria-label="${escapeHtml(game.title)}">
                <img src="${getGameImage(game)}" alt="${escapeHtml(game.title)}" ${imgAttrs}>
                <span class="hero-feature-badge">${escapeHtml(score)}</span>
                <div class="hero-feature-overlay">
                    <span class="hero-feature-title">${escapeHtml(game.title)}</span>
                    <div class="hero-feature-meta">
                        <span>${escapeHtml(metaParts)}</span>
                        ${isMain ? `<span class="hero-feature-cta">${escapeHtml(t.heroShowcaseOpen)}</span>` : ''}
                    </div>
                </div>
            </button>
        `;
    }).join('');
}

function scrollToCatalogSection() {
    const target = document.getElementById('genre-filter');
    if (!target) return;
    const headerOffset = 84;
    const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerOffset);
    window.scrollTo({ top, behavior: 'smooth' });
}

function renderDailySpotlight(activeGenre) {
    const container = el.dailySpotlight;
    if (!container) return;

    if (currentState.view !== 'home' || activeGenre) {
        container.classList.add('hidden');
        return;
    }

    const isEs = currentState.lang === 'es';
    const dailyGame = getDailySpotlightGame();
    const dailyQuote = GAME_QUOTES[getDailySeedIndex(GAME_QUOTES.length)];

    if (!dailyGame) {
        container.classList.add('hidden');
        return;
    }

    const year = dailyGame.releaseDate && dailyGame.releaseDate !== 'N/A'
        ? dailyGame.releaseDate.split('-')[0]
        : '';
    const primaryGenres = dailyGame.genre ? dailyGame.genre.split(',').slice(0, 2).map(g => g.trim()).filter(Boolean).join(' · ') : '';
    const ratingVal = dailyGame.rawg?.metacritic
        ? `Metacritic ${dailyGame.rawg.metacritic}`
        : (dailyGame.rawg?.rating ? `★ ${dailyGame.rawg.rating.toFixed(1)}` : '');

    container.classList.remove('hidden');
    container.innerHTML = `
        <div class="spotlight-grid">
            <div class="spotlight-card spotlight-game" onclick="navigateToWiki('${escapeJsArg(dailyGame.id)}')">
                <div class="spotlight-cover">
                    <img src="${getGameImage(dailyGame)}" alt="${escapeHtml(dailyGame.title)}" loading="lazy">
                </div>
                <div class="spotlight-body">
                    <span class="spotlight-eyebrow">${isEs ? 'Juego del Día' : 'Game of the Day'}</span>
                    <h3>${escapeHtml(dailyGame.title)}</h3>
                    <div class="spotlight-meta">
                        ${[year, primaryGenres, ratingVal].filter(Boolean).map(m => `<span>${escapeHtml(m)}</span>`).join('')}
                    </div>
                    <span class="spotlight-cta">${isEs ? 'Explorar ficha →' : 'Open entry →'}</span>
                </div>
            </div>

            <div class="spotlight-card spotlight-quote">
                <span class="spotlight-eyebrow">${isEs ? 'Frase del Día' : 'Quote of the Day'}</span>
                <blockquote>“${escapeHtml(dailyQuote.quote[currentState.lang] || dailyQuote.quote.es)}”</blockquote>
                <div class="spotlight-quote-footer">
                    <span class="spotlight-character">— ${escapeHtml(dailyQuote.character)}</span>
                    <button type="button" class="spotlight-game-link" onclick="navigateToWiki('${escapeJsArg(dailyQuote.gameId)}')">
                        ${escapeHtml(dailyQuote.gameTitle)}
                    </button>
                </div>
            </div>
        </div>
    `;
}

function renderHome(filterGenre = undefined, isFromPopState = false, isSilentUpdate = false) {
    closeWikiSidebarIfOpen();
    updateMobileBottomNav('home');
    // If it's a silent update, we don't change the view state or push history
    if (!isSilentUpdate) {
        currentState.view = 'home';
        document.title = "GameWiki - Home";

        // Handle History
        if (!isFromPopState) {
            const state = { view: 'home', genre: filterGenre !== undefined ? filterGenre : currentState.currentGenre };
            history.pushState(state, "", "");
        }

        // Restore scroll if needed
        setTimeout(() => {
            if (typeof currentState.homeScrollY === 'number' && !isFromPopState) {
                window.scrollTo(0, currentState.homeScrollY);
            }
        }, 0);
    }

    if (filterGenre !== undefined) {
        if (currentState.currentGenre !== filterGenre) {
            currentState.genreDiscoveryGames = [];
            currentState.genreDiscoverPage = 1;
            currentState.genreHasMore = true;
        }
        currentState.currentGenre = filterGenre;
        currentState.activeGenreSlug = filterGenre ? getRawgGenreSlug(filterGenre) : null;
    }
    const activeGenre = currentState.currentGenre;
    const activeSlug = currentState.activeGenreSlug;

    el.hero.classList.remove('hidden');
    el.gameGrid.classList.remove('hidden');
    el.genreFilter.classList.remove('hidden');
    el.wikiContainer.classList.add('hidden');
    if (el.profileContainer) el.profileContainer.classList.add('hidden');

    // Show/hide loader trigger based on whether more games can be loaded
    if (el.loadMoreTrigger) {
        const canLoadMore = activeGenre ? (Boolean(activeSlug) && currentState.genreHasMore) : currentState.hasMore;
        el.loadMoreTrigger.style.display = canLoadMore ? 'flex' : 'none';
    }

    // Animation (only on real view transitions, skip on silent API refresh to prevent flash)
    if (!isSilentUpdate) {
        el.appContent.style.transform = '';
        el.appContent.style.opacity = '0';
        void el.appContent.offsetWidth;
        el.appContent.style.transition = 'opacity 0.3s ease';
        el.appContent.style.opacity = '1';
        setTimeout(() => {
            if (el.appContent) {
                el.appContent.style.opacity = '';
                el.appContent.style.transition = '';
            }
        }, 350);
    }

    document.title = activeGenre ? `Juegos de ${activeGenre} - GameWiki` : 'GameWiki - Tu Enciclopedia de Videojuegos';
    if (!isFromPopState && !activeGenre && !isSilentUpdate) window.scrollTo(0, 0);

    // 1. Hero Showcase & Daily Spotlight (Game of the Day + Quote of the Day)
    renderHeroShowcase();
    renderDailySpotlight(activeGenre);

    // 2. Render Genre Filter Bar (Collapsible)
    renderGenreFilter(activeGenre);

    el.gameGrid.innerHTML = '';

    // Add filter indicator
    if (activeGenre) {
        const indicator = document.createElement('div');
        indicator.style.gridColumn = '1 / -1';
        indicator.style.marginBottom = '2rem';
        indicator.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; background: var(--wiki-bg); padding: 1rem 1.75rem; border-radius: var(--radius); border: 1px solid var(--primary); animation: slideDown 0.3s ease; box-shadow: 0 10px 30px var(--primary-glow);">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <div style="width: 8px; height: 8px; background: var(--primary); border-radius: 50%;"></div>
                    <span style="font-weight: 700;">${currentState.lang === 'es' ? 'Mostrando:' : 'Showing:'} <span style="color: var(--primary);">${escapeHtml(activeGenre)}</span></span>
                </div>
                <button onclick="filterByGenre(null)" style="background: var(--primary); color: white; border: none; padding: 0.5rem 1.25rem; border-radius: 50px; cursor: pointer; font-size: 0.85rem; font-weight: 700; transition: all 0.2s; display: flex; align-items: center; gap: 0.5rem;">
                    <span>${currentState.lang === 'es' ? 'Ver todo' : 'View all'}</span>
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6L6 18M6 6l12 12"/></svg>
                </button>
            </div>
        `;
        el.gameGrid.appendChild(indicator);
    }

    const filterMainstream = (list) => list.filter(g =>
        typeof isMainstreamCatalogGame === 'function' ? isMainstreamCatalogGame(g) : true
    );

    // 3. API-first catalog rendering (curated GAMES_DATA merged automatically + offline fallback)
    const renderedIds = new Set();
    const cardsToRender = [];

    const pushUniqueCard = (gameObj) => {
        if (!gameObj || renderedIds.has(gameObj.id)) return;
        renderedIds.add(gameObj.id);
        cardsToRender.push(gameObj);
    };

    if (!activeGenre) {
        const apiFeed = filterMainstream(currentState.discoveryGames);
        if (apiFeed.length > 0) {
            apiFeed.map(resolveCatalogCardGame).forEach(pushUniqueCard);
        } else if (currentState.initialDiscoverDone) {
            // Offline / API-unavailable fallback: serve local curated catalog
            GAMES_DATA.forEach(pushUniqueCard);
        }
    } else {
        const genreLower = activeGenre.toLowerCase();
        const apiGenreFeed = filterMainstream([
            ...currentState.genreDiscoveryGames,
            ...currentState.discoveryGames.filter(g => g.genres?.some(gen => gen.name.toLowerCase().includes(genreLower)))
        ]);
        apiGenreFeed.map(resolveCatalogCardGame).forEach(pushUniqueCard);

        // Include matching curated titles not yet returned by RAWG page
        GAMES_DATA.filter(g => g.genre?.toLowerCase().includes(genreLower)).forEach(pushUniqueCard);
    }

    if (cardsToRender.length === 0) {
        const isLoading = !currentState.initialDiscoverDone ||
            (activeGenre && activeSlug && currentState.genreHasMore);
        if (isLoading) {
            el.gameGrid.innerHTML += Array.from({ length: 8 }).map(() => `
                <div class="game-card skeleton-card" aria-hidden="true">
                    <div class="skeleton-image skeleton" style="height: 180px; margin-bottom: 1.25rem; border-radius: 12px;"></div>
                    <div class="skeleton-title skeleton" style="height: 22px; width: 70%; margin-bottom: 0.75rem;"></div>
                    <div class="skeleton-text skeleton" style="height: 14px; width: 90%; margin-bottom: 0.45rem;"></div>
                    <div class="skeleton-text skeleton" style="height: 14px; width: 55%;"></div>
                </div>
            `).join('');
        } else {
            const message = currentState.lang === 'es' ? 'No se encontraron juegos para este género.' : 'No games found for this genre.';
            el.gameGrid.innerHTML += `<div id="empty-grid-msg" style="grid-column: 1 / -1; text-align: center; padding: 5rem 2rem; background: var(--wiki-bg); border-radius: var(--radius); border: 1px dashed var(--border);">
                <p style="font-size: 1.2rem; font-weight: 600; color: var(--text-muted);">${message}</p>
            </div>`;
        }
    } else {
        cardsToRender.forEach(game => renderGameCard(game, el.gameGrid));
    }

    // Setup infinite scroll
    if (!currentState.initialLoadDone) {
        setupInfiniteScroll();
    }

    // Fetch first page for the selected RAWG genre if not loaded yet
    if (activeGenre && activeSlug && currentState.genreDiscoveryGames.length === 0 && currentState.genreHasMore && !currentState.isFetching) {
        loadMoreGames();
    }
}

window.changeCatalogOrdering = async function (ordering) {
    if (!ordering || currentState.discoverOrdering === ordering) return;
    currentState.discoverOrdering = ordering;
    currentState.discoveryGames = [];
    currentState.discoverPage = 1;
    currentState.hasMore = true;
    currentState.genreDiscoveryGames = [];
    currentState.genreDiscoverPage = 1;
    currentState.genreHasMore = true;
    currentState.initialDiscoverDone = false;

    renderHome(currentState.currentGenre, true);
    if (!currentState.currentGenre) {
        await loadMoreGames();
        currentState.initialDiscoverDone = true;
        if (currentState.view === 'home' && currentState.discoveryGames.length === 0) {
            renderHome(currentState.currentGenre, true);
        }
    } else {
        currentState.initialDiscoverDone = true;
    }
};

window.openRandomGame = function () {
    const mainstreamPool = currentState.discoveryGames.filter(g =>
        typeof isMainstreamCatalogGame === 'function' ? isMainstreamCatalogGame(g) : true
    );
    const pool = mainstreamPool.length > 0
        ? mainstreamPool.map(resolveCatalogCardGame).filter(Boolean)
        : GAMES_DATA;
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) navigateToWiki(pick.id);
};

/**
 * Helper to render the genre filter bar + catalog sort/random toolbar
 */
function getCanonicalGenres() {
    const genreMap = new Map();
    const preferCapitalized = (a, b) => {
        const aUpper = /^[A-Z]/.test(a);
        const bUpper = /^[A-Z]/.test(b);
        if (aUpper && !bUpper) return a;
        if (!aUpper && bUpper) return b;
        return a;
    };
    GAMES_DATA.forEach(game => {
        if (!game.genre) return;
        game.genre.split(',').forEach(raw => {
            const trimmed = raw.trim();
            if (!trimmed) return;
            const key = trimmed.toLowerCase();
            if (!genreMap.has(key)) {
                genreMap.set(key, trimmed.charAt(0).toUpperCase() + trimmed.slice(1));
            } else {
                genreMap.set(key, preferCapitalized(genreMap.get(key), trimmed));
            }
        });
    });
    if (genreMap.size === 0) {
        ['Action', 'Adventure', 'RPG', 'Shooter', 'Indie', 'Strategy', 'Puzzle', 'Platformer', 'Sports', 'Racing', 'Fighting']
            .forEach(g => genreMap.set(g.toLowerCase(), g));
    }
    return Array.from(genreMap.values()).sort((a, b) => a.localeCompare(b));
}

function renderGenreFilter(activeGenre) {
    const sortedGenres = getCanonicalGenres();
    const isExpanded = currentState.isFilterExpanded;
    const isEs = currentState.lang === 'es';
    const ord = currentState.discoverOrdering || '-added';

    el.genreFilter.innerHTML = `
        <div class="catalog-toolbar">
            <div class="filter-header" onclick="toggleFilter()" style="flex: 1; cursor: pointer; display: flex; align-items: center; justify-content: space-between; padding: 0.9rem 1.15rem; background: var(--glass); border-radius: var(--radius); border: 1px solid var(--border); transition: all 0.3s;">
                <div style="display: flex; align-items: center; gap: 0.75rem;">
                    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);"><path d="M22 3H2l8 9.46V19l4 2v-8.54L22 3z"/></svg>
                    <span style="font-weight: 700; font-size: 0.9rem;">${isEs ? 'Explorar por Género' : 'Browse by Genre'}</span>
                    ${activeGenre ? `<span class="active-genre-chip" style="background: var(--primary); color: white; padding: 0.2rem 0.8rem; border-radius: 20px; font-size: 0.75rem;">${escapeHtml(activeGenre)}</span>` : ''}
                </div>
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                    <span style="font-size: 0.8rem; color: var(--text-muted); font-weight: 600;">${isExpanded ? (isEs ? 'Cerrar' : 'Close') : (isEs ? 'Expandir' : 'Expand')}</span>
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" style="transition: transform 0.3s; transform: rotate(${isExpanded ? '180deg' : '0deg'});">
                        <path d="M6 9l6 6 6-6"/>
                    </svg>
                </div>
            </div>

            <div class="catalog-actions">
                <select class="catalog-sort-select" onchange="changeCatalogOrdering(this.value)" aria-label="${isEs ? 'Ordenar catálogo' : 'Sort catalog'}">
                    <option value="-added" ${ord === '-added' ? 'selected' : ''}>${isEs ? 'Populares' : 'Popular'}</option>
                    <option value="-metacritic" ${ord === '-metacritic' ? 'selected' : ''}>${isEs ? 'Mejor puntuados' : 'Top Rated'}</option>
                    <option value="-released" ${ord === '-released' ? 'selected' : ''}>${isEs ? 'Más recientes' : 'Newest'}</option>
                </select>
                <button type="button" class="random-game-btn" onclick="openRandomGame()" title="${isEs ? 'Abrir un juego aleatorio' : 'Open a random game'}">
                    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/>
                        <polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>
                    </svg>
                    <span>${isEs ? 'Aleatorio' : 'Random'}</span>
                </button>
            </div>
        </div>
        <div class="filter-content ${isExpanded ? 'expanded' : ''}" style="max-height: ${isExpanded ? '1000px' : '0'}; overflow: hidden; transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1); opacity: ${isExpanded ? '1' : '0'}; margin-top: ${isExpanded ? '1.5rem' : '0'};">
            <div class="filter-tags">
                <button class="filter-tag ${!activeGenre ? 'active' : ''}" onclick="filterByGenre(null)">${isEs ? 'Todos Los Juegos' : 'All Games'}</button>
                ${sortedGenres.map(genre => `
                    <button class="filter-tag ${activeGenre === genre ? 'active' : ''}" onclick="filterByGenre('${escapeJsArg(genre)}')">${escapeHtml(genre)}</button>
                `).join('')}
            </div>
        </div>
    `;
}

/**
 * Detects if a text is likely English
 */
function isEnglishText(text) {
    if (!text) return true;
    const commonEnglish = [' the ', ' is ', ' and ', ' with ', ' from ', ' game ', ' features ', ' you ', ' your ', ' world '];
    const lower = text.toLowerCase();
    return commonEnglish.some(word => lower.includes(word));
}

/**
 * Transforms RAWG API game object to GameWiki internal format
 * Keeps descriptions authentic (no fabricated filler text)
 */
function transformRAWGToGame(rawgGame) {
    if (!rawgGame) return null;
    const idStr = rawgGame.id.toString();
    const manual = MANUAL_DESCRIPTIONS[idStr];
    const rawDesc = rawgGame.description_raw || "";
    const hasValidDesc = rawDesc && rawDesc !== "undefined" && rawDesc.length > 20;

    // Detect language of the source description
    const isEnglishSource = isEnglishText(rawDesc);

    const finalDescEs = manual?.es || (hasValidDesc && !isEnglishSource ? rawDesc : '');
    const finalDescEn = manual?.en || (hasValidDesc ? rawDesc : '');

    const developersArr = rawgGame.developers || [];
    const developerNames = developersArr
        .filter(d => d && d.name)
        .map(d => d.name)
        .join(', ');

    const platformsSummary = rawgGame.platforms?.slice(0, 3).map(p => p.platform?.name).filter(Boolean).join(', ') || '';

    return {
        id: `rawg-${rawgGame.id}`,
        rawgId: rawgGame.id,
        title: rawgGame.name,
        description: {
            es: finalDescEs,
            en: finalDescEn
        },
        isUntranslatedEn: !manual?.es && hasValidDesc && isEnglishSource,
        developer: developerNames || '',
        companyId: developersArr[0]?.slug || '',
        genre: rawgGame.genres?.map(g => g.name).join(', ') || '',
        releaseDate: rawgGame.tba ? 'TBA' : (rawgGame.released || 'N/A'),
        tba: Boolean(rawgGame.tba),
        platformsSummary,
        image: rawgGame.background_image,
        rawg: {
            id: rawgGame.id,
            slug: rawgGame.slug,
            released: rawgGame.released || null,
            tba: Boolean(rawgGame.tba),
            rating: rawgGame.rating,
            ratingsCount: rawgGame.ratings_count,
            metacritic: rawgGame.metacritic,
            playtime: rawgGame.playtime,
            esrbRating: rawgGame.esrb_rating?.name,
            platforms: rawgGame.platforms?.map(p => ({
                name: p.platform.name,
                requirements: p.requirements || null
            })) || [],
            description_raw: rawDesc
        }
    };
}

/**
 * Helper to render a single game card
 */
function renderGameCard(game, container) {
    if (!game) return;
    const isFav = isFavorite(game.id);
    const enriched = currentState.enrichedData[game.id] || game.rawg;

    // Build rating and metacritic badges if available
    let badgesHtml = '';
    if (enriched) {
        if (enriched.metacritic) {
            const metaClass = enriched.metacritic >= 75 ? 'meta-high' : (enriched.metacritic >= 50 ? 'meta-mid' : 'meta-low');
            badgesHtml += `<span class="meta-badge ${metaClass}">${enriched.metacritic}</span>`;
        }
        if (enriched.rating) {
            badgesHtml += `<span class="rating-badge">★ ${enriched.rating.toFixed(1)}</span>`;
        }
    }

    const localizedDesc = game.description?.[currentState.lang] || '';
    const year = game.releaseDate && game.releaseDate !== 'N/A' && game.releaseDate !== 'TBA' ? game.releaseDate.split('-')[0] : '';
    const primaryGenres = game.genre ? game.genre.split(',').slice(0, 2).map(g => g.trim()).filter(Boolean) : [];
    const chips = [
        ...(year ? [`<span class="card-meta-chip card-meta-year">${escapeHtml(year)}</span>`] : []),
        ...primaryGenres.map(g => `<span class="card-meta-chip">${escapeHtml(g)}</span>`)
    ].join('');
    const playStatus = getGamePlayStatus(game.id);
    const review = currentState.userReviews?.[game.id];
    const t = UI_TEXT[currentState.lang];
    const statusLabels = { playing: t.playing, completed: t.completed, wantToPlay: t.wantToPlay };
    const userBadgesHtml = (playStatus || review?.rating) ? `
        <div class="card-user-badges">
            ${playStatus ? `<span class="card-status-badge ${escapeHtml(playStatus)}">${escapeHtml(statusLabels[playStatus] || playStatus)}</span>` : ''}
            ${review?.rating ? `<span class="card-user-rating">★ ${review.rating}</span>` : ''}
        </div>
    ` : '';

    let bodyHtml = '';
    if (localizedDesc) {
        bodyHtml = `
            <p>${escapeHtml(localizedDesc)}</p>
            <div class="card-meta-tags">
                ${chips ? `<div class="card-meta-chips">${chips}</div>` : ''}
                ${userBadgesHtml}
            </div>
        `;
    } else {
        const platformsHtml = game.platformsSummary
            ? `<div class="card-meta-platforms">${escapeHtml(game.platformsSummary)}</div>`
            : '';

        bodyHtml = `
            <div class="card-meta-tags">
                ${chips ? `<div class="card-meta-chips">${chips}</div>` : ''}
                ${platformsHtml}
                ${userBadgesHtml}
            </div>
        `;
    }

    const card = document.createElement('div');
    card.className = 'game-card';
    card.innerHTML = `
        <button class="favorite-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation(); toggleFavorite('${escapeJsArg(game.id)}')" title="${isFav ? UI_TEXT[currentState.lang].removeFromFavorites : UI_TEXT[currentState.lang].addToFavorites}">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
            </svg>
        </button>
        <div class="game-icon">
            <img src="${getGameImage(game)}" alt="${escapeHtml(game.title)}" loading="lazy">
            ${badgesHtml}
        </div>
        <h3>${escapeHtml(game.title)}</h3>
        ${bodyHtml}
    `;
    card.onclick = () => navigateToWiki(game.id);
    container.appendChild(card);
}

/**
 * Infinite Scroll logic using IntersectionObserver
 */
function setupInfiniteScroll() {
    if (!el.loadMoreTrigger || currentState.initialLoadDone) return;

    const observer = new IntersectionObserver(async (entries) => {
        if (!entries[0].isIntersecting || currentState.isFetching || currentState.view !== 'home') return;

        const isGenreMode = Boolean(currentState.currentGenre);
        const canLoad = isGenreMode
            ? (Boolean(currentState.activeGenreSlug) && currentState.genreHasMore)
            : currentState.hasMore;

        if (canLoad) {
            await loadMoreGames();
        }
    }, { threshold: 0.1 });

    observer.observe(el.loadMoreTrigger);
    currentState.initialLoadDone = true;
}

/**
 * Loads more games from RAWG and appends them (supports home & genre filter)
 */
async function loadMoreGames() {
    const isGenreMode = Boolean(currentState.currentGenre);
    const genreSlug = isGenreMode ? currentState.activeGenreSlug : null;

    if (currentState.isFetching) return;
    if (isGenreMode && (!genreSlug || !currentState.genreHasMore)) return;
    if (!isGenreMode && !currentState.hasMore) return;

    const targetGenreAtStart = currentState.currentGenre;
    currentState.isFetching = true;
    if (el.loadMoreTrigger) el.loadMoreTrigger.classList.add('visible');

    const pageToLoad = isGenreMode ? currentState.genreDiscoverPage : currentState.discoverPage;
    console.log(`🌐 Loading dynamic page ${pageToLoad}${genreSlug ? ` (genre: ${genreSlug})` : ''}...`);

    try {
        const data = await fetchDiscoverGames(pageToLoad, 20, genreSlug, currentState.discoverOrdering);

        // Bail out cleanly if user switched genre or view mid-flight
        if (currentState.currentGenre !== targetGenreAtStart) return;

        if (data && data.results) {
            const targetBucket = isGenreMode ? currentState.genreDiscoveryGames : currentState.discoveryGames;
            const newGames = data.results.filter(g =>
                !targetBucket.find(dg => dg.id === g.id) &&
                (typeof isMainstreamCatalogGame === 'function' ? isMainstreamCatalogGame(g) : true)
            );

            if (newGames.length > 0) {
                targetBucket.push(...newGames);
                const emptyMsg = document.getElementById('empty-grid-msg');
                if (emptyMsg) emptyMsg.remove();

                if (currentState.view === 'home') {
                    newGames.forEach(rawgGame => {
                        const resolved = resolveCatalogCardGame(rawgGame);
                        if (resolved) renderGameCard(resolved, el.gameGrid);
                    });
                }
            }

            if (isGenreMode) {
                currentState.genreDiscoverPage++;
                currentState.genreHasMore = !!data.next;
                if (el.loadMoreTrigger && !currentState.genreHasMore) {
                    el.loadMoreTrigger.style.display = 'none';
                }
            } else {
                currentState.discoverPage++;
                currentState.hasMore = !!data.next;
                if (el.loadMoreTrigger && !currentState.hasMore) {
                    el.loadMoreTrigger.style.display = 'none';
                }
            }

            currentState.consecutiveErrors = 0;
        } else {
            if (isGenreMode) currentState.genreHasMore = false;
            else currentState.hasMore = false;
            if (el.loadMoreTrigger) el.loadMoreTrigger.style.display = 'none';
        }
    } catch (err) {
        console.error('Failed to load more games:', err);
        currentState.consecutiveErrors = (currentState.consecutiveErrors || 0) + 1;

        if (currentState.consecutiveErrors > 3) {
            console.warn('⚠️ Too many errors loading more games. Stopping infinite scroll.');
            if (isGenreMode) currentState.genreHasMore = false;
            else currentState.hasMore = false;
        }
    } finally {
        currentState.isFetching = false;
        if (el.loadMoreTrigger) el.loadMoreTrigger.classList.remove('visible');
    }
}

function renderFavorites(activeCollection = 'favorites', isFromPopState = false) {
    closeWikiSidebarIfOpen();
    updateMobileBottomNav('favorites');
    currentState.view = 'favorites';
    currentState.activeFavoritesCollection = activeCollection;
    document.title = `${UI_TEXT[currentState.lang].myFavorites} - GameWiki`;

    if (!isFromPopState) {
        const state = { view: 'favorites', collection: activeCollection };
        history.pushState(state, "", "");
    }

    el.hero.classList.add('hidden');
    if (el.dailySpotlight) el.dailySpotlight.classList.add('hidden');
    el.gameGrid.classList.remove('hidden');
    el.genreFilter.classList.add('hidden');
    el.wikiContainer.classList.add('hidden');
    if (el.profileContainer) el.profileContainer.classList.add('hidden');
    if (el.loadMoreTrigger) el.loadMoreTrigger.style.display = 'none';

    if (!isFromPopState) window.scrollTo(0, 0);

    const t = UI_TEXT[currentState.lang];
    const collections = {
        favorites: { name: t.favorites, games: currentState.favorites.favorites },
        wantToPlay: { name: t.wantToPlay, games: currentState.favorites.wantToPlay },
        playing: { name: t.playing, games: currentState.favorites.playing },
        completed: { name: t.completed, games: currentState.favorites.completed }
    };

    // Render collection tabs
    el.genreFilter.classList.remove('hidden');
    el.genreFilter.innerHTML = `
        <div class="favorites-header-row">
            <div style="display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;">
                <button class="back-btn" onclick="renderHome()" style="margin-bottom: 0;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                    ${currentState.lang === 'es' ? 'Volver' : 'Back'}
                </button>
                <h2 style="font-family: 'Montserrat', sans-serif; font-size: 2rem; margin: 0;">${t.myFavorites}</h2>
            </div>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
                <button onclick="exportFavorites()" class="export-btn icon-action-btn primary">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    ${t.exportFavorites}
                </button>
                <button onclick="importFavorites()" class="import-btn icon-action-btn secondary">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    ${t.importFavorites}
                </button>
            </div>
        </div>
        <div class="filter-tags" style="margin-bottom: 2rem;">
            ${Object.keys(collections).map(key => `
                <button class="filter-tag ${activeCollection === key ? 'active' : ''}" onclick="renderFavorites('${key}')">
                    ${collections[key].name} (${collections[key].games.length})
                </button>
            `).join('')}
        </div>
    `;

    // Render games in active collection
    el.gameGrid.innerHTML = '';

    const gamesInCollection = collections[activeCollection].games
        .map(id => resolveGameById(id))
        .filter(g => g); // Filter out any undefined games

    if (gamesInCollection.length === 0) {
        el.gameGrid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 5rem 2rem;">
                <svg viewBox="0 0 24 24" width="80" height="80" fill="none" stroke="currentColor" stroke-width="1.5" style="margin: 0 auto 2rem; color: var(--text-muted); opacity: 0.5;">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
                <h3 style="font-size: 1.5rem; margin-bottom: 1rem; color: var(--text);">${t.noFavorites}</h3>
                <p style="color: var(--text-muted); margin-bottom: 2rem;">${t.noFavoritesDesc}</p>
                <button onclick="filterByGenre(null)" style="background: var(--primary); color: white; border: none; padding: 0.75rem 1.5rem; border-radius: 50px; cursor: pointer; font-weight: 700; font-size: 0.9rem; transition: all 0.2s;">
                    ${currentState.lang === 'es' ? 'Explorar Juegos' : 'Explore Games'}
                </button>
            </div>
        `;
        return;
    }

    gamesInCollection.forEach(game => {
        const desc = game.description?.[currentState.lang] || '';
        const metaLine = game.genre || game.releaseDate || '';
        const card = document.createElement('div');
        card.className = 'game-card';
        card.innerHTML = `
            <button class="favorite-btn active" onclick="event.stopPropagation(); toggleFavorite('${escapeJsArg(game.id)}', '${escapeJsArg(activeCollection)}')" title="${t.removeFromFavorites}">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                </svg>
            </button>
            <div class="game-icon">
                <img src="${getGameImage(game)}" alt="${escapeHtml(game.title)}" loading="lazy">
            </div>
            <h3>${escapeHtml(game.title)}</h3>
            ${desc ? `<p>${escapeHtml(desc)}</p>` : `<div class="card-meta-tags"><span class="card-meta-chip">${escapeHtml(metaLine)}</span></div>`}
        `;
        card.onclick = () => navigateToWiki(game.id);
        el.gameGrid.appendChild(card);
    });
}
function getGamerRank(wikisViewed, unlockedCount, lang) {
    const score = wikisViewed + unlockedCount * 3;
    const isEs = lang === 'es';
    if (score >= 25) return { label: isEs ? 'Maestro Wiki' : 'Wiki Master', icon: '👑' };
    if (score >= 12) return { label: isEs ? 'Coleccionista' : 'Collector', icon: '💎' };
    if (score >= 4) return { label: isEs ? 'Explorador' : 'Explorer', icon: '🧭' };
    return { label: isEs ? 'Novato' : 'Rookie', icon: '🎮' };
}

function renderProfile(isFromPopState = false, activeTab = null) {
    closeWikiSidebarIfOpen();
    updateMobileBottomNav('profile');
    currentState.view = 'profile';
    const currentTab = activeTab || currentState.activeProfileTab || 'favorites';
    currentState.activeProfileTab = currentTab;

    const t = UI_TEXT[currentState.lang];
    const isEs = currentState.lang === 'es';
    document.title = `${t.profile} - ${currentState.profile.name}`;

    if (!isFromPopState) {
        history.pushState({ view: 'profile' }, "", "");
    }

    el.hero.classList.add('hidden');
    if (el.dailySpotlight) el.dailySpotlight.classList.add('hidden');
    el.gameGrid.classList.add('hidden');
    el.genreFilter.classList.add('hidden');
    el.wikiContainer.classList.add('hidden');
    el.profileContainer.classList.remove('hidden');
    if (el.loadMoreTrigger) el.loadMoreTrigger.style.display = 'none';

    if (!isFromPopState) window.scrollTo(0, 0);

    const favoritesCount = currentState.favorites.favorites.length;
    const playingCount = currentState.favorites.playing.length;
    const wantToPlayCount = currentState.favorites.wantToPlay.length;
    const completedCount = currentState.favorites.completed.length;

    const totalAch = typeof ACHIEVEMENTS !== 'undefined' ? ACHIEVEMENTS.length : 7;
    const unlockedList = typeof unlockedAchievements !== 'undefined' ? unlockedAchievements : [];
    const wikisViewed = typeof userStats !== 'undefined' ? (userStats.wikisViewed || 0) : 0;
    const rank = getGamerRank(wikisViewed, unlockedList.length, currentState.lang);

    const collectionTabs = [
        { key: 'favorites', label: t.favorites, count: favoritesCount },
        { key: 'playing', label: t.playing, count: playingCount },
        { key: 'wantToPlay', label: t.wantToPlay, count: wantToPlayCount },
        { key: 'completed', label: t.completed, count: completedCount }
    ];

    el.profileContainer.innerHTML = `
        <div class="profile-header">
            <div class="profile-cover" style="background-image: url(${currentState.profile.cover || 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&q=80&w=2000'})">
                <button class="profile-back-btn" onclick="renderHome()">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                    ${isEs ? 'Inicio' : 'Home'}
                </button>
                <button class="edit-cover-btn" onclick="triggerProfileImage('cover')" title="${t.changeCover}">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>
                    </svg>
                </button>
            </div>
            <div class="profile-info-bar">
                <div class="profile-avatar-wrapper">
                    <div class="profile-avatar">
                        ${currentState.profile.avatar ? `<img src="${currentState.profile.avatar}" alt="Avatar">` : `
                            <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" stroke-width="1.5">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                                <circle cx="12" cy="7" r="4" />
                            </svg>
                        `}
                    </div>
                    <button class="edit-avatar-btn" onclick="triggerProfileImage('avatar')" title="${t.changeAvatar}">
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                    </button>
                </div>
                <div class="profile-user-details">
                    <div class="profile-name-row">
                        <h2 id="profile-display-name">${escapeHtml(currentState.profile.name)}</h2>
                        <span class="profile-rank-badge">${rank.icon} ${escapeHtml(rank.label)}</span>
                    </div>
                    <p id="profile-display-bio">${escapeHtml(currentState.profile.bio)}</p>
                </div>
                <div class="profile-actions">
                    <button class="btn-primary icon-action-btn" onclick="toggleEditProfile()">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        <span>${t.editProfile}</span>
                    </button>
                </div>
            </div>
        </div>

        <div class="profile-stats-grid">
            <div class="profile-stat-card clickable" onclick="renderProfile(true, 'favorites')">
                <span class="stat-num">${favoritesCount}</span>
                <span class="stat-label">${t.favorites}</span>
            </div>
            <div class="profile-stat-card clickable" onclick="renderProfile(true, 'playing')">
                <span class="stat-num">${playingCount}</span>
                <span class="stat-label">${t.playing}</span>
            </div>
            <div class="profile-stat-card clickable" onclick="renderProfile(true, 'completed')">
                <span class="stat-num">${completedCount}</span>
                <span class="stat-label">${t.completed}</span>
            </div>
            <div class="profile-stat-card clickable" onclick="document.getElementById('achievements-btn')?.click()">
                <span class="stat-num">${unlockedList.length}/${totalAch}</span>
                <span class="stat-label">${isEs ? 'Logros' : 'Trophies'}</span>
            </div>
        </div>

        <div class="profile-content">
            <div class="profile-section">
                <div class="profile-section-header">
                    <h3>${t.collections}</h3>
                    <button class="profile-view-all-btn" onclick="renderFavorites('${escapeJsArg(currentTab)}')">
                        ${isEs ? 'Ver todos' : 'View all'} →
                    </button>
                </div>
                <div class="profile-tabs">
                    ${collectionTabs.map(tab => `
                        <button class="profile-tab-btn ${currentTab === tab.key ? 'active' : ''}" onclick="renderProfile(true, '${tab.key}')">
                            ${escapeHtml(tab.label)} <span>(${tab.count})</span>
                        </button>
                    `).join('')}
                </div>
                <div id="profile-collection-grid" class="profile-mini-grid"></div>
            </div>

            <div class="profile-section">
                <div class="profile-section-header">
                    <h3>${t.achievements}</h3>
                    <span class="profile-ach-summary">${unlockedList.length} / ${totalAch}</span>
                </div>
                <div class="profile-achievements-list">
                    ${(typeof ACHIEVEMENTS !== 'undefined' ? ACHIEVEMENTS : []).map(ach => {
                        const unlocked = unlockedList.includes(ach.id);
                        return `
                            <div class="profile-ach-pill ${unlocked ? 'unlocked' : 'locked'}">
                                <span class="profile-ach-icon">${ach.icon}</span>
                                <div class="profile-ach-text">
                                    <span class="profile-ach-title">${escapeHtml(ach.name[currentState.lang] || ach.name.es)}</span>
                                    <span class="profile-ach-desc">${escapeHtml(ach.desc[currentState.lang] || ach.desc.es)}</span>
                                </div>
                                ${unlocked ? '<span class="profile-ach-check">✓</span>' : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        </div>

        <div id="edit-profile-modal" class="modal hidden" onclick="if(event.target === this) toggleEditProfile()">
            <div class="modal-content profile-edit-modal">
                <button type="button" class="close-modal" onclick="toggleEditProfile()" aria-label="${isEs ? 'Cerrar' : 'Close'}">&times;</button>
                <h2>${t.editProfile}</h2>
                <div class="form-group">
                    <label>${t.userName}</label>
                    <input type="text" id="edit-name" maxlength="40" value="${escapeHtml(currentState.profile.name)}">
                </div>
                <div class="form-group">
                    <label>${t.userBio}</label>
                    <textarea id="edit-bio" maxlength="160">${escapeHtml(currentState.profile.bio)}</textarea>
                </div>
                ${(currentState.profile.avatar || currentState.profile.cover) ? `
                    <div class="modal-secondary-actions">
                        ${currentState.profile.avatar ? `<button type="button" class="btn-secondary-sm" onclick="resetProfileImage('avatar')">${isEs ? 'Restablecer Avatar' : 'Reset Avatar'}</button>` : ''}
                        ${currentState.profile.cover ? `<button type="button" class="btn-secondary-sm" onclick="resetProfileImage('cover')">${isEs ? 'Restablecer Portada' : 'Reset Cover'}</button>` : ''}
                    </div>
                ` : ''}
                <button class="btn-primary" onclick="saveProfileData()" style="width: 100%; margin-top: 0.5rem;">
                    ${t.saveProfile}
                </button>
            </div>
        </div>

        <input type="file" id="profile-image-input" style="display: none;" accept="image/*">
    `;

    // Render active collection grid
    renderMiniGameGrid(currentState.favorites[currentTab] || [], 'profile-collection-grid');
}

function renderMiniGameGrid(ids, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return;

    const games = ids.map(id => resolveGameById(id)).filter(g => g).slice(0, 8);

    if (games.length === 0) {
        container.innerHTML = `<p class="no-data">${UI_TEXT[currentState.lang].noActivity}</p>`;
        return;
    }

    games.forEach(game => {
        const item = document.createElement('div');
        item.className = 'mini-game-item';
        const review = currentState.userReviews[game.id];
        item.innerHTML = `
            <img src="${getGameImage(game)}" alt="${escapeHtml(game.title)}" title="${escapeHtml(game.title)}" loading="lazy">
            ${review?.rating ? `<span class="mini-game-rating">★ ${review.rating}</span>` : ''}
            <div class="mini-game-title">${escapeHtml(game.title)}</div>
        `;
        item.onclick = () => navigateToWiki(game.id);
        container.appendChild(item);
    });
}

function toggleEditProfile() {
    const modal = document.getElementById('edit-profile-modal');
    if (!modal) return;
    const isHidden = modal.classList.contains('hidden');
    if (isHidden) {
        modal.classList.remove('hidden');
        void modal.offsetWidth;
        modal.classList.add('visible');
    } else {
        modal.classList.remove('visible');
        setTimeout(() => modal.classList.add('hidden'), 250);
    }
}

function saveProfileData() {
    const newName = (document.getElementById('edit-name')?.value || '').trim();
    const newBio = (document.getElementById('edit-bio')?.value || '').trim();

    if (!newName) {
        showToast(currentState.lang === 'es' ? 'El nombre no puede estar vacío' : 'Username cannot be empty', 'error');
        return;
    }

    currentState.profile.name = newName;
    currentState.profile.bio = newBio;

    if (saveProfile()) {
        renderProfile(true, currentState.activeProfileTab || 'favorites');
        showToast(currentState.lang === 'es' ? 'Perfil actualizado' : 'Profile updated', 'success');
    }
}

window.resetProfileImage = function (type) {
    currentState.profile[type] = null;
    if (saveProfile()) {
        renderProfile(true, currentState.activeProfileTab || 'favorites');
        showToast(currentState.lang === 'es' ? 'Imagen restablecida' : 'Image reset', 'info');
    }
};

function triggerProfileImage(type) {
    const input = document.getElementById('profile-image-input');
    if (!input) return;
    input.value = '';
    input.onchange = (e) => handleProfileImageUpload(e, type);
    input.click();
}

function compressImageFile(file, maxWidth, quality = 0.82) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = (ev) => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const scale = Math.min(1, maxWidth / img.width);
                const canvas = document.createElement('canvas');
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', quality));
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleProfileImageUpload(event, type) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > 8 * 1024 * 1024) {
        showToast(currentState.lang === 'es' ? 'Imagen demasiado grande (máx 8MB)' : 'Image too large (max 8MB)', 'error');
        return;
    }

    try {
        const maxWidth = type === 'avatar' ? 400 : 1200;
        const compressedBase64 = await compressImageFile(file, maxWidth, 0.82);
        currentState.profile[type] = compressedBase64;
        if (saveProfile()) {
            renderProfile(true, currentState.activeProfileTab || 'favorites');
            showToast(currentState.lang === 'es' ? 'Imagen actualizada' : 'Image updated', 'success');
        }
    } catch (err) {
        console.error('Image upload error:', err);
        showToast(currentState.lang === 'es' ? 'Error al procesar imagen' : 'Error processing image', 'error');
    }
}

function navigateToWiki(id, isFromPopState = false) {
    // Save scroll position before leaving home
    if (currentState.view === 'home') {
        currentState.homeScrollY = window.scrollY;
    }

    currentState.view = 'wiki';
    currentState.currentId = id;

    if (!isFromPopState) {
        const state = { view: 'wiki', id: id };
        history.pushState(state, "", "");
        window.scrollTo(0, 0);
    }

    const isRawg = id.startsWith('rawg-');
    const rawgId = isRawg ? id.replace('rawg-', '') : null;
    const hasFullDetails = isRawg ? !!currentState.dynamicDetails[rawgId] : true;

    if (isRawg && !hasFullDetails) {
        // Fetch from RAWG if we don't have full details (even if it's in discovery cache)
        renderWikiLoading();
        getGameDetails(rawgId).then(details => {
            if (details) {
                currentState.dynamicDetails[rawgId] = details;
                // Re-verify the current ID hasn't changed while fetching
                if (currentState.currentId === id) {
                    renderWiki();
                }
            } else {
                console.warn(`Could not find details for RAWG ID: ${rawgId}`);
                renderHome();
            }
        }).catch(err => {
            console.error("Navigation error:", err);
            renderHome();
        });
        return;
    }

    const item = GAMES_DATA.find(g => g.id === id) ||
        COMPANIES_DATA.find(c => c.id === id) ||
        (rawgId ? transformRAWGToGame(currentState.dynamicDetails[rawgId]) : null) ||
        transformRAWGToGame(currentState.discoveryGames.find(g => `rawg-${g.id}` === id)) ||
        transformRAWGToGame(currentState.genreDiscoveryGames.find(g => `rawg-${g.id}` === id));

    if (!item) {
        console.warn(`Item not found for ID: ${id}. Returning home.`);
        renderHome(null, false, false);
        return;
    }

    if (item) document.title = `${item.title || item.name} - GameWiki`;
    renderWiki();
}

function renderWiki(isSilentUpdate = false) {
    const id = currentState.currentId;
    const game = GAMES_DATA.find(g => g.id === id) ||
        (id && id.startsWith('rawg-') ? transformRAWGToGame(currentState.dynamicDetails[id.replace('rawg-', '')]) : null) ||
        transformRAWGToGame(currentState.discoveryGames.find(g => `rawg-${g.id}` === id)) ||
        transformRAWGToGame(currentState.genreDiscoveryGames.find(g => `rawg-${g.id}` === id));
    const item = game || COMPANIES_DATA.find(c => c.id === id);

    if (!item) {
        // Last attempt: check enriched data or fetch if missing (though navigateToWiki should have handled it)
        renderHome();
        return;
    }

    if (typeof trackWikiView === 'function') trackWikiView(item);

    el.hero.classList.add('hidden');
    if (el.dailySpotlight) el.dailySpotlight.classList.add('hidden');
    el.gameGrid.classList.add('hidden');
    el.genreFilter.classList.add('hidden');
    el.wikiContainer.classList.remove('hidden');
    if (el.profileContainer) el.profileContainer.classList.add('hidden');
    if (el.loadMoreTrigger) el.loadMoreTrigger.style.display = 'none';

    closeWikiSidebarIfOpen();
    updateMobileBottomNav('');

    // Animation (opacity only, cleared after transition so fixed sidebar is never trapped)
    el.wikiContainer.style.transform = '';
    el.wikiContainer.style.opacity = '0';
    void el.wikiContainer.offsetWidth;
    el.wikiContainer.style.transition = 'opacity 0.3s ease';
    el.wikiContainer.style.opacity = '1';
    setTimeout(() => {
        if (el.wikiContainer) {
            el.wikiContainer.style.opacity = '';
            el.wikiContainer.style.transition = '';
        }
    }, 350);

    // Reset mobile sidebar state
    el.wikiSidebar.classList.remove('mobile-active');

    if (!isSilentUpdate) {
        window.scrollTo(0, 0);
    }

    const t = UI_TEXT[currentState.lang];
    const isGame = !!game;

    // Check for requirements, history & dev content to decide visibility
    const enriched = isGame ? (currentState.enrichedData[item.id] || item.rawg) : null;
    const releaseInfo = isGame ? getGameReleaseStatus(item, enriched) : null;
    const platformsList = isGame ? getGamePlatforms(item, enriched) : [];
    const isUnreleased = isGame && (releaseInfo.status === 'upcoming' || releaseInfo.status === 'tba');
    const isEs = currentState.lang === 'es';
    const hasGallery = isGame && Array.isArray(enriched?.screenshots) && enriched.screenshots.length > 0;
    const requirementsHtml = isGame ? renderSystemRequirements(enriched) : '';
    const hasRequirements = requirementsHtml.trim().length > 0;
    const manualDesc = isGame ? MANUAL_DESCRIPTIONS[item.id.replace('rawg-', '')]?.[currentState.lang] : null;
    const hasHistory = isGame ? Boolean(item.detailedHistory?.[currentState.lang] || manualDesc) : true;
    const hasDev = isGame && Boolean(item.development?.[currentState.lang]);

    const visibleSections = [
        { id: 'intro', title: currentState.lang === 'es' ? 'Introducción' : 'Introduction', show: true },
        { id: 'gallery', title: currentState.lang === 'es' ? 'Galería' : 'Gallery', show: hasGallery },
        { id: 'achievements', title: currentState.lang === 'es' ? 'Logros' : 'Achievements', show: isGame },
        { id: 'requirements', title: currentState.lang === 'es' ? 'Requerimientos' : 'Requirements', show: isGame && hasRequirements },
        { id: 'trailers', title: currentState.lang === 'es' ? 'Tráilers' : 'Trailers', show: isGame },
        { id: 'dlcs', title: currentState.lang === 'es' ? 'Contenido Adicional' : 'Additional Content', show: isGame },
        { id: 'history', title: currentState.lang === 'es' ? 'Historia' : 'History', show: hasHistory },
        { id: 'dev', title: currentState.lang === 'es' ? 'Desarrollo' : 'Development', show: hasDev },
        { id: 'related', title: currentState.lang === 'es' ? 'Relacionados' : 'Related', show: isGame },
        { id: 'personal-review', title: currentState.lang === 'es' ? 'Diario Gamer' : 'Gamer Journal', show: isGame }
    ].filter(s => isGame ? s.show : (s.id === 'intro' || s.id === 'history' || s.id === 'catalog'));

    // 1. Contents Sidebar (Left)
    el.wikiSidebar.innerHTML = `
        <div class="sidebar-mobile-header">
            <span>${t.contents} &amp; ${t.appearance}</span>
            <button type="button" class="sidebar-close-btn" onclick="toggleWikiSidebar()" aria-label="${currentState.lang === 'es' ? 'Cerrar' : 'Close'}">&times;</button>
        </div>
        <div class="sidebar-section">
            <div class="sidebar-title">
                <h3>${t.contents}</h3>
                <span class="hide-btn" onclick="toggleSidebarMenu(this)">${currentState.lang === 'es' ? 'ocultar' : 'hide'}</span>
            </div>
            <div class="sidebar-toc-container">
                <ul class="toc-list">
                    <li class="toc-item">
                        <span class="toc-number">0.</span>
                        <a href="#top" class="toc-link" onclick="window.scrollTo({top: 0, behavior: 'smooth'})">(Top)</a>
                    </li>
                    ${visibleSections.map((s, i) => `
                        <li class="toc-item">
                            <span class="toc-number">${i + 1}.</span>
                            <a href="#${s.id}" class="toc-link">${s.title}</a>
                        </li>
                    `).join('')}
                </ul>
            </div>
        </div>

        <div class="sidebar-section" style="margin-top: 2rem; border-top: 1px solid var(--border); padding-top: 1.5rem;">
            <div class="sidebar-title">
                <h3>${t.appearance}</h3>
                <span class="hide-btn" onclick="this.parentElement.nextElementSibling.style.display = this.parentElement.nextElementSibling.style.display === 'none' ? 'block' : 'none'">${currentState.lang === 'es' ? 'ocultar' : 'hide'}</span>
            </div>
            <div class="appearance-controls" style="margin-top: 1rem;">
                <p style="font-size: 0.85rem; font-weight: 700; margin-bottom: 0.5rem; text-transform: uppercase; color: var(--text-muted);">${t.text}</p>
                <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label class="radio-label">
                        <input type="radio" name="text-size" value="small" ${currentState.textSize === 'small' ? 'checked' : ''}> ${t.small}
                    </label>
                    <label class="radio-label">
                        <input type="radio" name="text-size" value="standard" ${currentState.textSize === 'standard' ? 'checked' : ''}> ${t.standard}
                    </label>
                    <label class="radio-label">
                        <input type="radio" name="text-size" value="large" ${currentState.textSize === 'large' ? 'checked' : ''}> ${t.large}
                    </label>
                </div>

                <p style="font-size: 0.85rem; font-weight: 700; margin-top: 1.5rem; margin-bottom: 0.5rem; text-transform: uppercase; color: var(--text-muted);">${t.width}</p>
                <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                    <label class="radio-label">
                        <input type="radio" name="content-width" value="standard" ${currentState.contentWidth === 'standard' ? 'checked' : ''}> ${t.standard}
                    </label>
                    <label class="radio-label">
                        <input type="radio" name="content-width" value="wide" ${currentState.contentWidth === 'wide' ? 'checked' : ''}> ${t.wide}
                    </label>
                </div>
            </div>
        </div>
    `;

    // 2. Main Article Content
    const tocHtml = isGame ? generateTableOfContents(visibleSections) : '';

    // 2. Main Article Content
    let articleHtml = `
        <div class="wiki-header">
            <!-- Breadcrumbs -->
            <nav class="breadcrumbs" style="font-size: 0.8rem; margin-bottom: 1.5rem; display: flex; gap: 0.5rem; color: var(--text-muted); align-items: center;">
                <span class="breadcrumb-link" onclick="renderHome()" style="color: var(--primary); font-weight: 600;">${t.home}</span>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 18l6-6-6-6"/></svg>
                ${isGame
            ? `<span class="breadcrumb-link" onclick="filterByGenre('${escapeJsArg((item.genre || '').split(',')[0].trim())}')">${escapeHtml((item.genre || '').split(',')[0])}</span>`
            : `<span class="breadcrumb-link" onclick="renderHome()">${currentState.lang === 'es' ? 'Empresas' : 'Companies'}</span>`
        }
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3"><path d="M9 18l6-6-6-6"/></svg>
                <span style="color: var(--text); font-weight: 600;">${isGame ? item.title : item.name}</span>
            </nav>

            <div class="wiki-action-bar">
                <div class="wiki-action-group wiki-action-left">
                    <button class="back-btn" onclick="renderHome()" style="margin-bottom: 0;">
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                        ${currentState.lang === 'es' ? 'Volver' : 'Back'}
                    </button>
                    <!-- Mobile Sidebar Toggle -->
                    <button class="mobile-sidebar-toggle" onclick="toggleWikiSidebar()" title="${t.contents}">
                        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
                    </button>
                </div>
                
                <div class="wiki-action-group wiki-action-right">
                    ${isGame ? `
                        <button class="favorite-btn ${isFavorite(item.id) ? 'active' : ''}" onclick="toggleFavorite('${item.id}')" title="${isFavorite(item.id) ? UI_TEXT[currentState.lang].removeFromFavorites : UI_TEXT[currentState.lang].addToFavorites}" style="position: static; margin: 0; width: 40px; height: 40px; flex-shrink: 0;">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="${isFavorite(item.id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
                            </svg>
                        </button>
                        <button class="favorite-btn completion-btn ${isFavorite(item.id, 'completed') ? 'active' : ''}" 
                                onclick="toggleFavorite('${escapeJsArg(item.id)}', 'completed')" 
                                title="${isFavorite(item.id, 'completed') ? UI_TEXT[currentState.lang].removeFromCompleted : UI_TEXT[currentState.lang].markAsCompleted}" 
                                style="position: static; margin: 0; width: 40px; height: 40px; flex-shrink: 0;">
                            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2">
                                <circle cx="12" cy="12" r="9"/>
                                <path d="m9 12 2 2 4-4"/>
                            </svg>
                        </button>
                        <select class="collection-status-select" onchange="setGamePlayStatus('${escapeJsArg(item.id)}', this.value)" title="${currentState.lang === 'es' ? 'Estado en tu colección' : 'Collection status'}">
                            <option value="">${currentState.lang === 'es' ? 'Estado...' : 'Status...'}</option>
                            <option value="wantToPlay" ${getGamePlayStatus(item.id) === 'wantToPlay' ? 'selected' : ''}>${t.wantToPlay}</option>
                            <option value="playing" ${getGamePlayStatus(item.id) === 'playing' ? 'selected' : ''}>${t.playing}</option>
                            <option value="completed" ${getGamePlayStatus(item.id) === 'completed' ? 'selected' : ''}>${t.completed}</option>
                        </select>
                        <button class="btn-check-deals ${isUnreleased ? 'availability-mode' : ''}" onclick="openDealsModal('${escapeJsArg(item.id)}')" style="margin-top: 0; padding: 0.55rem 0.9rem; width: auto; font-size: 0.78rem;">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2">
                                ${isUnreleased
                                    ? '<rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'
                                    : '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>'
                                }
                            </svg>
                            ${isUnreleased
                                ? (isEs ? 'Disponibilidad' : 'Availability')
                                : (isEs ? 'Consultar Ofertas' : 'Check Deals')
                            }
                        </button>
                        <button class="share-btn" onclick="shareGame('${escapeJsArg(item.id)}', '${escapeJsArg(isGame ? item.title : item.name)}')" title="${currentState.lang === 'es' ? 'Compartir' : 'Share'}" style="margin: 0; width: 40px; height: 40px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; background: var(--glass); border: 1px solid var(--glass-border); border-radius: 50%; cursor: pointer; color: var(--text); transition: all 0.3s;">
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8m-4-6l-4-4-4 4m4-4v13"/></svg>
                        </button>
                    ` : ''}
                </div>
            </div>
            
            <h1 class="wiki-title">${escapeHtml(isGame ? item.title : item.name)}</h1>
        </div>

        <div class="wiki-main-layout">
            
            <aside class="wiki-infobox-aside">
                <div class="infobox">
                    <div class="infobox-title">${isGame ? item.title : item.name}</div>
                    <img src="${isGame ? getGameImage(item) : (item.image || `https://api.dicebear.com/7.x/shapes/svg?seed=${item.id}`)}" 
                         class="${isGame ? '' : 'company-logo'}"
                         alt="${escapeHtml(isGame ? item.title : item.name)}"
                         onerror="this.src='https://api.dicebear.com/7.x/shapes/svg?seed=${item.id}'">
                    <div class="infobox-caption">${isGame ? (currentState.lang === 'es' ? 'Arte de portada oficial' : 'Official cover art') : (currentState.lang === 'es' ? 'Logotipo oficial' : 'Official logo')}</div>
                    
                    <div class="infobox-content">
                        ${isGame ? `
                            <div class="infobox-row">
                                <div class="infobox-label">Metacritic</div>
                                <div class="infobox-value">
                                    ${(currentState.enrichedData[item.id] || item.rawg)?.metacritic
                ? `<span class="meta-badge ${(currentState.enrichedData[item.id] || item.rawg).metacritic >= 75 ? 'meta-high' : 'meta-mid'}">${(currentState.enrichedData[item.id] || item.rawg).metacritic}</span>`
                : 'N/A'
            }
                                </div>
                            </div>
                            <div class="infobox-row">
                                <div class="infobox-label">${t.developer}</div>
                                <div class="infobox-value">${renderInternalLink(item.companyId, item.developer)}</div>
                            </div>
                            <div class="infobox-row">
                                <div class="infobox-label">${t.genre}</div>
                                <div class="infobox-value">${item.genre ? item.genre.split(',').map(g => `<span class="genre-link" onclick="filterByGenre('${escapeJsArg(g.trim())}')">${escapeHtml(g.trim())}</span>`).join(' ') : 'N/A'}</div>
                            </div>
                            <div class="infobox-row">
                                <div class="infobox-label">${t.release}</div>
                                <div class="infobox-value">
                                    ${releaseInfo.date && releaseInfo.date !== 'TBA' && releaseInfo.date !== 'N/A'
                                        ? escapeHtml(releaseInfo.date)
                                        : (isEs ? 'Por anunciar' : 'TBA')}
                                    ${releaseInfo.status === 'upcoming'
                                        ? ` <span class="release-status-badge upcoming">${isEs ? 'Próximamente' : 'Upcoming'}</span>`
                                        : releaseInfo.status === 'tba'
                                            ? ` <span class="release-status-badge tba">${isEs ? 'Sin fecha' : 'TBA'}</span>`
                                            : ''}
                                </div>
                            </div>
                            ${platformsList.length > 0 ? `
                                <div class="infobox-row">
                                    <div class="infobox-label">${isEs ? 'Plataformas' : 'Platforms'}</div>
                                    <div class="infobox-value">
                                        <div class="infobox-platforms">
                                            ${platformsList.map(p => `<span class="platform-pill">${escapeHtml(p)}</span>`).join('')}
                                        </div>
                                    </div>
                                </div>
                            ` : ''}
                            ${(currentState.enrichedData[item.id] || item.rawg) ? `
                                <div class="infobox-row">
                                    <div class="infobox-label" title="ESRB">${currentState.lang === 'es' ? 'Clasificación' : 'Age Rating'}</div>
                                    <div class="infobox-value">${renderEsrbBadge((currentState.enrichedData[item.id] || item.rawg).esrbRating, currentState.lang)}</div>
                                </div>
                                <div class="infobox-row">
                                    <div class="infobox-label">${currentState.lang === 'es' ? 'Promedio de Juego' : 'Playtime'}</div>
                                    <div class="infobox-value">${(currentState.enrichedData[item.id] || item.rawg).playtime || 0} ${currentState.lang === 'es' ? 'horas' : 'hours'}</div>
                                </div>
                                <div class="infobox-row">
                                    <div class="infobox-label">${currentState.lang === 'es' ? 'Votos RAWG' : 'RAWG Ratings'}</div>
                                    <div class="infobox-value">${(currentState.enrichedData[item.id] || item.rawg).ratingsCount || 0}</div>
                                </div>
                            ` : ''}
                        ` : `
                            <div class="infobox-row">
                                <div class="infobox-label">${currentState.lang === 'es' ? 'Fundación' : 'Founded'}</div>
                                <div class="infobox-value">${item.founded || '—'}</div>
                            </div>
                            <div class="infobox-row">
                                <div class="infobox-label">${currentState.lang === 'es' ? 'Sede' : 'Headquarters'}</div>
                                <div class="infobox-value">${item.headquarters || '—'}</div>
                            </div>
                        `}
                    </div>
                </div>
            </aside>

            <div class="wiki-body">
                <div class="disambiguation-box">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M11 9h2V7h-2v2zm1 11c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-18C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h2v-6h-2v6z"/></svg>
                    <span>${isGame
            ? (releaseInfo.status === 'upcoming'
                ? (isEs
                    ? `Este artículo trata sobre el próximo videojuego previsto para ${escapeHtml(releaseInfo.date || releaseInfo.year || '')}.`
                    : `This article is about the upcoming video game scheduled for ${escapeHtml(releaseInfo.date || releaseInfo.year || '')}.`)
                : releaseInfo.status === 'tba'
                    ? (isEs
                        ? 'Este artículo trata sobre un videojuego anunciado aún sin fecha de lanzamiento confirmada.'
                        : 'This article is about an announced video game with no confirmed release date yet.')
                    : releaseInfo.year
                        ? (isEs
                            ? `Este artículo trata sobre el videojuego de ${escapeHtml(releaseInfo.year)}.`
                            : `This article is about the ${escapeHtml(releaseInfo.year)} video game.`)
                        : (isEs ? 'Este artículo trata sobre este videojuego.' : 'This article is about this video game.'))
            : (isEs ? 'Este artículo trata sobre la empresa desarrolladora.' : 'This article is about the development company.')
        }</span>
                </div>

                <div class="article-toc-box" style="margin-bottom: 2rem;">
                    ${tocHtml}
                </div>

                <div class="wiki-content">
                    <section id="intro">
                        ${(() => {
                            const localized = item.description?.[currentState.lang] || '';
                            if (localized) {
                                return `<p class="lead">${escapeHtml(localized)}</p>`;
                            }
                            if (isGame && currentState.lang === 'es' && item.description?.en) {
                                return `
                                    <div class="lang-notice" id="intro-lang-notice">🌐 Buscando sinopsis en español en Wikipedia...</div>
                                    <p class="lead">${escapeHtml(item.description.en)}</p>
                                `;
                            }
                            return `<div class="lang-notice" id="intro-lang-notice">🌐 ${currentState.lang === 'es' ? 'Buscando sinopsis en Wikipedia...' : 'Fetching synopsis from Wikipedia...'}</div>`;
                        })()}
                    </section>
                    
                    ${hasGallery ? `
                        <section id="gallery" style="margin-top: 2rem;">
                            <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                                ${currentState.lang === 'es' ? 'Galería de Imágenes' : 'Image Gallery'}
                            </h2>
                            <div class="screenshot-grid">
                                ${(currentState.enrichedData[item.id] || item.rawg).screenshots.map(s => `
                                    <div class="screenshot-item" onclick="openLightbox('${s.image}')">
                                        <img src="${s.thumbnail || s.image}" alt="Screenshot" loading="lazy">
                                    </div>
                                `).join('')}
                            </div>
                        </section>
                    ` : ''}

                    <div id="achievements-container">
                        <!-- Dynamically filled Achievements from RAWG -->
                    </div>

                    ${requirementsHtml}

                    <div id="trailers-container">
                        <!-- Dynamically filled Trailers from RAWG -->
                    </div>

                    <div id="dlcs-container">
                        <!-- Dynamically filled DLCs from RAWG -->
                    </div>

                    ${hasHistory ? `
                        <div id="history" style="margin-top: 3rem;">
                            <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1rem;">
                                ${isGame ? (currentState.lang === 'es' ? 'Historia y Trasfondo' : 'History and Background') : (currentState.lang === 'es' ? 'Historia de la Empresa' : 'Company History')}
                            </h2>
                            <p>
                                ${isGame
                ? (item.detailedHistory?.[currentState.lang] || manualDesc)
                : (currentState.lang === 'es'
                    ? `${item.name} ha moldeado la industria del videojuego a través de décadas de innovación y títulos legendarios.`
                    : `${item.name} has shaped the video game industry through decades of innovation and legendary titles.`)
            }
                            </p>
                        </div>
                    ` : ''}

                    ${isGame ? `
                        ${hasDev ? `
                            <div id="dev" style="margin-top: 3rem;">
                                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1rem;">${currentState.lang === 'es' ? 'Desarrollo' : 'Development'}</h2>
                                <p>${item.development[currentState.lang]}</p>
                            </div>
                        ` : ''}
                        ${item.relatedGames ? `
                            <div id="related" style="margin-top: 3rem;">
                                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1rem;">${currentState.lang === 'es' ? 'Juegos Relacionados' : 'Related Games'}</h2>
                                <ul class="game-list-horizontal" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1rem; list-style: none; padding: 0;">
                                    ${item.relatedGames.map(relatedId => {
                        const relatedGame = GAMES_DATA.find(g => g.id === relatedId);
                        if (!relatedGame) return '';
                        return `
                                            <li>
                                                <div class="mini-card" onclick="event.stopPropagation(); window.dispatchEvent(new CustomEvent('nav', {detail: '${relatedGame.id}'}))" style="cursor: pointer; transition: transform 0.2s;">
                                                    <img src="${getGameImage(relatedGame)}" alt="${relatedGame.title}" loading="lazy" style="width: 100%; height: 80px; object-fit: cover; border-radius: 4px; margin-bottom: 0.5rem;">
                                                    <div style="font-size: 0.8rem; font-weight: 600; line-height: 1.2;">${relatedGame.title}</div>
                                                </div>
                                            </li>
                                        `;
                    }).join('')}
                                </ul>
                            </div>
                        ` : ''}

                        <div id="rawg-related" style="margin-top: 3rem;">
                            <!-- Dynamically filled Similar Games from RAWG -->
                        </div>

                        ${(() => {
                            const review = currentState.userReviews[item.id] || {};
                            const rating = review.rating || 0;
                            const note = review.note || '';
                            const isEs = currentState.lang === 'es';
                            return `
                                <section id="personal-review" class="personal-review-card">
                                    <div class="personal-review-header">
                                        <div>
                                            <h3>${isEs ? 'Tu Diario Gamer' : 'Your Gamer Journal'}</h3>
                                            <p>${isEs ? 'Calificación y notas privadas guardadas localmente en tu dispositivo.' : 'Private rating and notes saved locally on your device.'}</p>
                                        </div>
                                        <div class="star-rating-picker" role="group" aria-label="${isEs ? 'Tu calificación' : 'Your rating'}">
                                            ${[1, 2, 3, 4, 5].map(star => `
                                                <button type="button" class="star-btn ${star <= rating ? 'active' : ''}" onclick="setGameRating('${escapeJsArg(item.id)}', ${star})" title="${star} ★">★</button>
                                            `).join('')}
                                        </div>
                                    </div>
                                    <textarea id="personal-review-note" class="personal-review-textarea" maxlength="800" placeholder="${isEs ? 'Escribe tus impresiones, consejos, logros pendientes o qué te pareció...' : 'Write your impressions, tips, or thoughts about this game...'}">${escapeHtml(note)}</textarea>
                                    <div class="personal-review-actions">
                                        ${(rating || note) ? `<button type="button" class="btn-secondary-sm" onclick="clearGameReview('${escapeJsArg(item.id)}')">${isEs ? 'Limpiar' : 'Clear'}</button>` : '<span></span>'}
                                        <button type="button" class="icon-action-btn primary" onclick="saveGameNote('${escapeJsArg(item.id)}')">
                                            ${isEs ? 'Guardar nota' : 'Save note'}
                                        </button>
                                    </div>
                                </section>
                            `;
                        })()}
                    ` : `
                        <div id="catalog" style="margin-top: 3rem;">
                            <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1rem;">${currentState.lang === 'es' ? 'Catálogo de Obras' : 'Catalog of Works'}</h2>
                            <ul class="game-list-horizontal" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 1rem; list-style: none; padding: 0;">
                                ${GAMES_DATA.filter(g => g.companyId === item.id).map(g => `
                                    <li>
                                        <div class="mini-card company-catalog-card" onclick="event.stopPropagation(); window.dispatchEvent(new CustomEvent('nav', {detail: '${escapeJsArg(g.id)}'}))">
                                            <img src="${getGameImage(g)}" alt="${escapeHtml(g.title)}" loading="lazy">
                                            <span style="font-size: 0.85rem; font-weight: 600; display: block;">${escapeHtml(g.title)}</span>
                                            <span style="font-size: 0.72rem; color: var(--text-muted);">${g.releaseDate ? g.releaseDate.split('-')[0] : ''}</span>
                                        </div>
                                    </li>
                                `).join('')}
                            </ul>
                            <div id="rawg-company-catalog" style="margin-top: 2rem;"></div>
                        </div>
                    `}
                </div>
            </div>
        </div>
    `;

    el.wikiArticle.innerHTML = articleHtml;

    applyWikiAppearance();
    setupWikiListeners();

    // Trigger RAWG Similar Games & Wikipedia localized summary load
    if (isGame) {
        if (!item.description?.[currentState.lang]) {
            loadLocalizedWikipediaSummary(item);
        }
        loadRAWGSimilarGames(item);
        loadRAWGTrailers(item);
        loadRAWGAchievements(item);
        loadRAWGDLCs(item);

        // Automatic enrichment if not already done OR if requirements are missing
        const enriched = currentState.enrichedData[item.id];
        const rawgIdMismatch = item.rawgId && enriched && (
            String(enriched.id) !== String(item.rawgId) &&
            enriched.slug !== String(item.rawgId)
        );
        const needsEnrichment = !enriched ||
            (isGame && (!enriched.platforms || enriched.platforms.length === 0) && !enriched.steamRequirements) ||
            rawgIdMismatch;

        if (needsEnrichment) {
            console.log(`✨ Automáticamente enriqueciendo datos para: ${item.title} `);
            enrichSingleGame(item.id);
        }
    } else {
        loadRAWGCompanyCatalog(item, 1);
    }
}

async function loadRAWGCompanyCatalog(company, page = 1) {
    if (!company || typeof getGamesByDeveloper !== 'function') return;
    const container = document.getElementById('rawg-company-catalog');
    if (!container) return;

    const isEs = currentState.lang === 'es';
    if (page === 1) {
        container.innerHTML = `
            <div style="display: flex; align-items: center; gap: 0.75rem; color: var(--text-muted); font-size: 0.9rem; padding: 1rem 0;">
                <div class="loading-spinner" style="width: 18px; height: 18px;"></div>
                <span>${isEs ? 'Cargando más títulos del catálogo...' : 'Loading more catalog titles...'}</span>
            </div>
        `;
    } else {
        const loadMoreBtn = document.getElementById('company-load-more-btn');
        if (loadMoreBtn) {
            loadMoreBtn.disabled = true;
            loadMoreBtn.textContent = isEs ? 'Cargando...' : 'Loading...';
        }
    }

    try {
        const { results, hasMore } = await getGamesByDeveloper(company.name, page, 18);
        if (currentState.view !== 'wiki' || currentState.currentId !== company.id) return;

        const localGames = GAMES_DATA.filter(g => g.companyId === company.id);
        const existingTitles = new Set(localGames.map(g => g.title.toLowerCase()));
        const existingIds = new Set(localGames.map(g => g.rawgId).filter(Boolean));

        const renderedGrid = document.getElementById('company-rawg-grid');
        if (renderedGrid) {
            renderedGrid.querySelectorAll('[data-rawg-id]').forEach(elItem => {
                existingIds.add(Number(elItem.getAttribute('data-rawg-id')));
            });
        }

        const freshGames = (results || []).filter(g => {
            if (!g || !g.id) return false;
            if (existingIds.has(g.id) || existingTitles.has(g.name.toLowerCase())) return false;
            if (!currentState.discoveryGames.some(dg => dg.id === g.id)) {
                currentState.discoveryGames.push(g);
            }
            return true;
        });

        const cardsHtml = freshGames.map(g => `
            <div class="similar-game-card" data-rawg-id="${g.id}" onclick="navigateToWiki('rawg-${g.id}')">
                <img src="${g.background_image || 'https://api.dicebear.com/7.x/shapes/svg?seed=' + g.id}" alt="${escapeHtml(g.name)}" loading="lazy">
                <div class="similar-game-info">
                    <span class="similar-game-title">${escapeHtml(g.name)}</span>
                    <span class="similar-game-meta">${g.released ? g.released.split('-')[0] : ''}${g.rating ? ` • ${g.rating}★` : ''}</span>
                </div>
            </div>
        `).join('');

        if (page === 1) {
            if (freshGames.length === 0) {
                container.innerHTML = localGames.length === 0
                    ? `<p style="color: var(--text-muted); font-size: 0.9rem;">${isEs ? 'No hay juegos vinculados en este momento.' : 'No games linked at this time.'}</p>`
                    : '';
                return;
            }

            container.innerHTML = `
                <h3 style="font-size: 1.1rem; margin-bottom: 1rem; color: var(--text-muted); font-weight: 700;">
                    ${isEs ? 'Más obras en RAWG' : 'More works on RAWG'}
                </h3>
                <div id="company-rawg-grid" class="similar-games-grid">
                    ${cardsHtml}
                </div>
                <div id="company-load-more-wrap" style="margin-top: 1.5rem; text-align: center;"></div>
            `;
        } else if (renderedGrid && cardsHtml) {
            renderedGrid.insertAdjacentHTML('beforeend', cardsHtml);
        }

        const wrap = document.getElementById('company-load-more-wrap');
        if (wrap) {
            wrap.innerHTML = hasMore
                ? `<button id="company-load-more-btn" class="icon-action-btn secondary" onclick="loadRAWGCompanyCatalogById('${escapeJsArg(company.id)}', ${page + 1})">
                        ${isEs ? 'Cargar más juegos' : 'Load more games'}
                   </button>`
                : '';
        }
    } catch (e) {
        console.error('Failed to load company catalog:', e);
        if (page === 1) container.innerHTML = '';
    }
}

window.loadRAWGCompanyCatalogById = function (companyId, page) {
    const comp = COMPANIES_DATA.find(c => c.id === companyId);
    if (comp) loadRAWGCompanyCatalog(comp, page);
};

async function loadLocalizedWikipediaSummary(item) {
    if (!item || typeof fetchWikipediaSummary !== 'function') return;
    const lang = currentState.lang;
    const summary = await fetchWikipediaSummary(item.title, lang);

    if (currentState.view !== 'wiki' || currentState.currentId !== item.id || currentState.lang !== lang) {
        return;
    }

    const introSection = document.getElementById('intro');
    if (!introSection) return;

    if (summary && summary.extract) {
        const sourceLabel = lang === 'es' ? 'Fuente: Wikipedia' : 'Source: Wikipedia';
        const linkHtml = summary.url
            ? `<a href="${escapeHtml(summary.url)}" target="_blank" rel="noopener noreferrer">${sourceLabel} (${escapeHtml(summary.title)})</a>`
            : sourceLabel;
        introSection.innerHTML = `
            <p class="lead" style="margin-bottom: 1rem;">${escapeHtml(summary.extract)}</p>
            <div class="wiki-source-badge">📖 ${linkHtml}</div>
        `;
    } else {
        const notice = document.getElementById('intro-lang-notice');
        if (notice) {
            if (lang === 'es' && item.description?.en) {
                notice.textContent = '🌐 Sinopsis original disponible en inglés (RAWG)';
            } else {
                notice.textContent = lang === 'es'
                    ? 'ℹ️ Sinopsis detallada no disponible en este idioma.'
                    : 'ℹ️ Detailed synopsis not available in this language.';
            }
        }
    }
}

function generateTableOfContents(visibleSections = []) {
    if (!Array.isArray(visibleSections) || visibleSections.length === 0) return '';

    return `
        <div class="toc-container">
            <div class="toc-title">
                ${currentState.lang === 'es' ? 'Mapa de Contenidos' : 'Article Contents'}
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
            </div>
            <ul class="toc-list">
                ${visibleSections.map((s, i) => `
                    <li class="toc-item">
                        <span class="toc-number">${i + 1}.</span>
                        <a href="#${s.id}" class="toc-link">${s.title}</a>
                    </li>
                `).join('')}
            </ul>
        </div>
    `;
}

window.scrollToSection = function (e, id) {
    e.preventDefault();
    const element = document.getElementById(id);
    if (element) {
        const offset = 100; // Account for fixed header
        const bodyRect = document.body.getBoundingClientRect().top;
        const elementRect = element.getBoundingClientRect().top;
        const elementPosition = elementRect - bodyRect;
        const offsetPosition = elementPosition - offset;

        window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
        });
    }
};

window.toggleSidebarMenu = function (btn) {
    const target = btn.parentElement.nextElementSibling;
    if (!target) return;

    if (target.style.display === 'none') {
        target.style.display = 'block';
        btn.innerText = currentState.lang === 'es' ? 'ocultar' : 'hide';
    } else {
        target.style.display = 'none';
        btn.innerText = currentState.lang === 'es' ? 'mostrar' : 'show';
    }
};

function applyWikiAppearance() {
    if (!el.wikiContainer) return;
    el.wikiContainer.setAttribute('data-text-size', currentState.textSize || 'standard');
    el.wikiContainer.setAttribute('data-content-width', currentState.contentWidth || 'standard');
}

function removeTOCSection(sectionId) {
    document.querySelectorAll(`.toc-link[href="#${sectionId}"]`).forEach(link => {
        link.closest('.toc-item')?.remove();
    });

    // Renumber all TOC lists (sidebar + article box) sequentially
    document.querySelectorAll('.toc-list').forEach(list => {
        let idx = 1;
        list.querySelectorAll('.toc-item').forEach(item => {
            const href = item.querySelector('.toc-link')?.getAttribute('href');
            const numEl = item.querySelector('.toc-number');
            if (!numEl) return;
            if (href === '#top') {
                numEl.textContent = '0.';
            } else {
                numEl.textContent = `${idx++}.`;
            }
        });
    });
}

async function loadRAWGTrailers(item) {
    const rawgData = currentState.enrichedData[item.id] || item.rawg;

    if (!rawgData || !rawgData.id) {
        removeTOCSection('trailers');
        return;
    }

    const container = document.getElementById('trailers-container');
    if (!container) return;

    try {
        let trailers = await getGameTrailers(rawgData.id);

        // Fallback: Check for clip in enriched data
        if ((!trailers || trailers.length === 0) && rawgData.clip) {
            trailers = [{
                name: currentState.lang === 'es' ? 'Video del Juego' : 'Gameplay Video',
                preview: rawgData.clip.preview,
                data: { max: rawgData.clip.clip }
            }];
        }

        if (!trailers || trailers.length === 0) {
            removeTOCSection('trailers');
            return;
        }

        container.innerHTML = `
            <section id="trailers" style="margin-top: 3rem;">
                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                    ${currentState.lang === 'es' ? 'Tráilers y Videos' : 'Trailers & Videos'}
                </h2>
                <div class="trailers-grid">
                    ${trailers.map(t => `
                        <div class="trailer-card" onclick="showTrailerVideo('${t.data.max}')">
                            <div class="trailer-thumb-container">
                                <img src="${t.preview}" class="trailer-thumb" alt="${escapeHtml(t.name)}">
                                <div class="play-button-overlay">
                                    <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                </div>
                            </div>
                            <div class="trailer-info">
                                <span class="trailer-name">${escapeHtml(t.name)}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </section>
    `;
    } catch (e) {
        console.error('Failed to load trailers:', e);
        removeTOCSection('trailers');
    }
}

async function loadRAWGAchievements(item) {
    const rawgData = currentState.enrichedData[item.id] || item.rawg;
    if (!rawgData || !rawgData.id) {
        removeTOCSection('achievements');
        return;
    }

    const container = document.getElementById('achievements-container');
    if (!container) return;

    try {
        const achievements = await getGameAchievements(rawgData.id);
        if (!achievements || achievements.length === 0) {
            removeTOCSection('achievements');
            return;
        }

        container.innerHTML = `
            <section id="achievements" style="margin-top: 3rem;">
                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                    ${currentState.lang === 'es' ? 'Logros y Trofeos' : 'Achievements & Trophies'}
                </h2>
                <div class="achievements-grid">
                    ${achievements.map(a => `
                        <div class="achievement-card">
                            <img src="${a.image || 'https://api.dicebear.com/7.x/shapes/svg?seed=' + a.id}" class="achievement-image" alt="${escapeHtml(a.name)}">
                            <div class="achievement-info">
                                <span class="achievement-name">${escapeHtml(a.name)}</span>
                                <span class="achievement-description">${escapeHtml(a.description || '')}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </section>
        `;
    } catch (e) {
        console.error('Failed to load achievements:', e);
        removeTOCSection('achievements');
    }
}

async function loadRAWGDLCs(item) {
    const rawgData = currentState.enrichedData[item.id] || item.rawg;
    if (!rawgData || !rawgData.id) {
        removeTOCSection('dlcs');
        return;
    }

    const container = document.getElementById('dlcs-container');
    if (!container) return;

    try {
        const dlcs = await getGameDLC(rawgData.id);
        if (!dlcs || dlcs.length === 0) {
            removeTOCSection('dlcs');
            return;
        }

        container.innerHTML = `
            <section id="dlcs" style="margin-top: 3rem;">
                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                    ${currentState.lang === 'es' ? 'Expansiones y DLC' : 'DLC & Expansions'}
                </h2>
                <div class="dlc-grid">
                    ${dlcs.map(d => `
                        <div class="dlc-card" onclick="navigateToWiki('rawg-${d.id}')">
                            <img src="${d.background_image || 'https://api.dicebear.com/7.x/shapes/svg?seed=' + d.id}" class="dlc-image" alt="${escapeHtml(d.name)}">
                            <div class="dlc-info">
                                <span class="dlc-name">${escapeHtml(d.name)}</span>
                                <span class="dlc-meta">${d.released ? d.released.split('-')[0] : ''}</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </section>
        `;
    } catch (e) {
        console.error('Failed to load DLCs:', e);
        removeTOCSection('dlcs');
    }
}

function showTrailerVideo(videoUrl) {
    const modal = document.getElementById('video-modal');
    const container = document.getElementById('video-player-container');
    if (!modal || !container) return;

    // We can use a simple video tag if it's a direct file or an iframe if we can embed it
    // Most RAWG video URLs are direct .mp4 files (from rawgRequest movies)
    container.innerHTML = `
        <video controls autoplay class="premium-video" style="width: 100%; height: 100%; border-radius: 8px;">
            <source src="${videoUrl}" type="video/mp4">
            Your browser does not support the video tag.
        </video>
    `;

    modal.classList.remove('hidden');
    // Force reflow
    void modal.offsetWidth;
    modal.classList.add('visible');
}

function setupWikiListeners() {
    const sections = document.querySelectorAll('.wiki-article div[id], .wiki-article section[id]');
    const navLinks = document.querySelectorAll('.wiki-sidebar a');

    // Attach smooth scroll to ALL internal links in wiki
    const allLinks = document.querySelectorAll('.wiki-container a[href^="#"]');
    allLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            const id = link.getAttribute('href').substring(1);
            if (link.closest('.wiki-sidebar') && el.wikiSidebar.classList.contains('mobile-active')) {
                window.toggleWikiSidebar();
            }
            if (id) {
                scrollToSection(e, id);
            } else {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    });

    window.onscroll = () => {
        let current = "";
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            if (window.pageYOffset >= sectionTop - 150) {
                current = section.getAttribute("id");
            }
        });

        navLinks.forEach(link => {
            link.classList.remove("active");
            if (link.getAttribute("href") === `#${current}`) {
                link.classList.add("active");
            }
        });
    };

    // Appearance listeners (Wikipedia-style live scaling & width)
    const textRadios = document.querySelectorAll('input[name="text-size"]');
    textRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            setTextSize(e.target.value);
        });
    });

    const widthRadios = document.querySelectorAll('input[name="content-width"]');
    widthRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            setContentWidth(e.target.value);
        });
    });
}

// --- Authentic Release Status, Platform & Strict Store Helpers ---
function normalizeStrictGameTitle(title) {
    return String(title || '')
        .toLowerCase()
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/&/g, ' and ')
        .replace(/[:\-–—'"`´’.,!?/]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function getGameReleaseStatus(item, enriched = null) {
    const tba = Boolean(enriched?.tba ?? item?.tba);
    const rawDate = String(enriched?.released || item?.releaseDate || '').trim();
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;

    if (tba || !rawDate || rawDate === 'TBA' || rawDate === 'N/A') {
        return { status: 'tba', date: null, year: null };
    }

    const fullMatch = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (fullMatch) {
        return {
            status: rawDate > todayStr ? 'upcoming' : 'released',
            date: rawDate,
            year: fullMatch[1]
        };
    }

    const yearMatch = rawDate.match(/^(\d{4})$/);
    if (yearMatch) {
        const yearNum = parseInt(yearMatch[1], 10);
        return {
            status: yearNum > yyyy ? 'upcoming' : 'released',
            date: rawDate,
            year: yearMatch[1]
        };
    }

    // Fallback for free-text dates containing a 4-digit year (e.g., "May 2026")
    const embeddedYear = rawDate.match(/\b(19|20)\d{2}\b/);
    if (embeddedYear) {
        const yearNum = parseInt(embeddedYear[0], 10);
        return {
            status: yearNum > yyyy ? 'upcoming' : 'released',
            date: rawDate,
            year: embeddedYear[0]
        };
    }

    return { status: 'tba', date: null, year: null };
}

function getGamePlatforms(item, enriched = null) {
    const rawPlatforms = enriched?.platforms?.length
        ? enriched.platforms
        : (item?.rawg?.platforms?.length ? item.rawg.platforms : []);

    const names = [];
    const seen = new Set();

    const pushName = (val) => {
        const clean = String(val || '').trim();
        if (!clean) return;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            names.push(clean);
        }
    };

    rawPlatforms.forEach(p => {
        if (typeof p === 'string') pushName(p);
        else if (p && p.name) pushName(p.name);
        else if (p && p.platform?.name) pushName(p.platform.name);
    });

    if (names.length === 0 && item?.platformsSummary) {
        String(item.platformsSummary).split(',').forEach(pushName);
    }

    return names;
}

function isGameAvailableOnPC(item, enriched = null, storeLinks = []) {
    if (item?.id && typeof STEAM_APP_IDS !== 'undefined' && STEAM_APP_IDS[item.id]) return true;
    if (enriched?.steamAppId) return true;
    if (Array.isArray(storeLinks) && storeLinks.some(s => s && s.category === 'pc')) return true;

    const platforms = getGamePlatforms(item, enriched);
    if (platforms.some(p => /\b(pc|windows|macos|mac|linux)\b/i.test(p))) {
        return true;
    }

    if (platforms.length === 0 && (!storeLinks || storeLinks.length === 0)) {
        return null; // Unknown yet — allow strict title match
    }
    return false;
}

function resolveSteamAppId(game, enriched = null, storeLinks = []) {
    const localId = game?.id && typeof STEAM_APP_IDS !== 'undefined' ? STEAM_APP_IDS[game.id] : null;
    if (localId) return String(localId);
    if (enriched?.steamAppId) return String(enriched.steamAppId);
    if (typeof extractSteamAppIdFromStores === 'function') {
        const extracted = extractSteamAppIdFromStores(storeLinks);
        if (extracted) return String(extracted);
    }
    return null;
}

function detectStoreBrand(storeName = '', url = '') {
    const hay = `${storeName} ${url}`.toLowerCase();
    if (hay.includes('playstation')) return { brand: 'ps', category: 'console' };
    if (hay.includes('xbox')) return { brand: 'xbox', category: 'console' };
    if (hay.includes('nintendo')) return { brand: 'nintendo', category: 'console' };
    if (hay.includes('app store') || hay.includes('apple') || hay.includes('google play') || hay.includes('play.google')) {
        return { brand: 'mobile', category: 'mobile' };
    }
    if (hay.includes('steam')) return { brand: 'steam', category: 'pc' };
    if (hay.includes('epic') || hay.includes('gog') || hay.includes('itch')) return { brand: 'pc', category: 'pc' };
    return { brand: 'web', category: 'other' };
}

function mergeGameStoreLinks(rawgStoreLinks = [], staticStores = []) {
    const merged = [];
    const seenUrls = new Set();

    const addStore = (s) => {
        if (!s || !s.url || !/^https?:\/\//i.test(String(s.url).trim())) return;
        const url = String(s.url).trim();
        if (seenUrls.has(url)) return;
        seenUrls.add(url);
        const inferred = detectStoreBrand(s.name, url);
        merged.push({
            name: s.name || 'Store',
            url,
            brand: s.brand || inferred.brand,
            category: s.category || inferred.category
        });
    };

    if (Array.isArray(rawgStoreLinks)) rawgStoreLinks.forEach(addStore);
    if (Array.isArray(staticStores)) staticStores.forEach(addStore);
    return merged;
}

// --- Fetch Timeout Helper ---
async function fetchWithTimeout(url, timeoutMs = 4500) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

// --- Store & Pricing Logic (CheapShark Integration) ---
async function fetchGameDeals(gameTitle, steamAppId = null) {
    try {
        // 1. Search up to 10 candidates so we can match strictly (never blindly take result[0])
        const searchRes = await fetchWithTimeout(`https://www.cheapshark.com/api/1.0/games?title=${encodeURIComponent(gameTitle)}&limit=10&exact=0`, 4500);
        if (!searchRes.ok) return null;
        const searchData = await searchRes.json();

        if (!Array.isArray(searchData) || searchData.length === 0) return null;

        let bestMatch = null;
        if (steamAppId) {
            bestMatch = searchData.find(c => c.steamAppID && String(c.steamAppID) === String(steamAppId)) || null;
        }
        if (!bestMatch) {
            const targetNorm = normalizeStrictGameTitle(gameTitle);
            bestMatch = searchData.find(c => normalizeStrictGameTitle(c.external) === targetNorm) || null;
        }

        // Strict guarantee: if no exact title or Steam App ID match exists, return null
        if (!bestMatch) return null;

        const gameId = bestMatch.gameID;

        // 2. Get deals for this verified game
        const dealsRes = await fetchWithTimeout(`https://www.cheapshark.com/api/1.0/games?id=${gameId}`, 4500);
        if (!dealsRes.ok) return null;
        const dealsData = await dealsRes.json();

        if (!dealsData || !dealsData.deals || dealsData.deals.length === 0) return null;

        // 3. Map major PC stores (1=Steam, 7=GOG, 25=Epic, 11=Humble, 8=Origin(EA), 13=Uplay)
        const validStoreIds = ['1', '7', '25', '8', '11', '13'];
        const deals = dealsData.deals.filter(d => validStoreIds.includes(d.storeID));
        if (deals.length === 0) return null;

        const storeMeta = {
            '1': { name: 'Steam', logo: 'https://www.cheapshark.com/img/stores/logos/0.png' },
            '7': { name: 'GOG', logo: 'https://www.cheapshark.com/img/stores/logos/6.png' },
            '25': { name: 'Epic Games', logo: 'https://www.cheapshark.com/img/stores/logos/24.png' },
            '8': { name: 'EA / Origin', logo: 'https://www.cheapshark.com/img/stores/logos/7.png' },
            '11': { name: 'Humble Store', logo: 'https://www.cheapshark.com/img/stores/logos/10.png' },
            '13': { name: 'Ubisoft Connect', logo: 'https://www.cheapshark.com/img/stores/logos/12.png' }
        };

        return deals.map(d => ({
            name: storeMeta[d.storeID]?.name || 'Store',
            logo: storeMeta[d.storeID]?.logo || '',
            price: d.price,
            retailPrice: d.retailPrice,
            savings: parseFloat(d.savings).toFixed(0),
            dealID: d.dealID
        })).sort((a, b) => parseFloat(a.price) - parseFloat(b.price)); // Cheapest first

    } catch (e) {
        console.error("Failed to fetch deals", e);
        return null;
    }
}

// --- Steam & LatAm Currency Integration ---
const LATAM_REGIONS = {
    US: { cc: 'US', currency: 'USD', symbol: '$', label: 'Dólar (USD / LatAm)', locale: 'en-US' },
    MX: { cc: 'MX', currency: 'MXN', symbol: 'MX$', label: 'México (MXN)', locale: 'es-MX' },
    CO: { cc: 'CO', currency: 'COP', symbol: 'COP $', label: 'Colombia (COP)', locale: 'es-CO' },
    CL: { cc: 'CL', currency: 'CLP', symbol: 'CLP $', label: 'Chile (CLP)', locale: 'es-CL' },
    PE: { cc: 'PE', currency: 'PEN', symbol: 'S/', label: 'Perú (PEN)', locale: 'es-PE' },
    UY: { cc: 'UY', currency: 'UYU', symbol: '$U', label: 'Uruguay (UYU)', locale: 'es-UY' },
    CR: { cc: 'CR', currency: 'CRC', symbol: '₡', label: 'Costa Rica (CRC)', locale: 'es-CR' },
    BR: { cc: 'BR', currency: 'BRL', symbol: 'R$', label: 'Brasil (BRL)', locale: 'pt-BR' }
};

let fxRatesCache = null;

function getUserCountryCode() {
    const saved = localStorage.getItem('gamewiki-region');
    if (saved && LATAM_REGIONS[saved]) return saved;

    const lang = navigator.language || 'en-US';
    const parts = lang.split('-');
    if (parts.length > 1) {
        const region = parts[1].toUpperCase();
        if (region === '419') return 'MX';
        if (LATAM_REGIONS[region]) return region;
    }
    return 'US';
}

async function fetchUsdExchangeRates() {
    const now = Date.now();
    if (fxRatesCache && (now - fxRatesCache.timestamp < 1000 * 60 * 60 * 24)) {
        return fxRatesCache.rates;
    }

    try {
        const saved = localStorage.getItem('gamewiki-fx-rates');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.rates && parsed.timestamp && (now - parsed.timestamp < 1000 * 60 * 60 * 24)) {
                fxRatesCache = parsed;
                return parsed.rates;
            }
        }
    } catch (_) {}

    try {
        const res = await fetch('https://open.er-api.com/v6/latest/USD');
        if (!res.ok) return null;
        const data = await res.json();
        if (data && data.result === 'success' && data.rates) {
            fxRatesCache = { rates: data.rates, timestamp: now };
            try {
                localStorage.setItem('gamewiki-fx-rates', JSON.stringify(fxRatesCache));
            } catch (_) {}
            return data.rates;
        }
    } catch (e) {
        console.warn('FX rates fetch failed:', e);
    }
    return null;
}

function formatDealPrice(usdAmount, regionCode, rates) {
    const num = parseFloat(usdAmount);
    if (Number.isNaN(num)) return '$0.00';

    const region = LATAM_REGIONS[regionCode] || LATAM_REGIONS.US;
    if (region.currency === 'USD' || !rates || !rates[region.currency]) {
        return `$${num.toFixed(2)}`;
    }

    const converted = num * rates[region.currency];
    const zeroDecimals = region.currency === 'CLP' || region.currency === 'COP' || region.currency === 'CRC';
    try {
        return new Intl.NumberFormat(region.locale, {
            style: 'currency',
            currency: region.currency,
            minimumFractionDigits: zeroDecimals ? 0 : 2,
            maximumFractionDigits: zeroDecimals ? 0 : 2
        }).format(converted);
    } catch (_) {
        return `${region.symbol}${converted.toFixed(zeroDecimals ? 0 : 2)}`;
    }
}

window.changeDealsRegion = async function (regionCode) {
    if (!LATAM_REGIONS[regionCode]) return;
    localStorage.setItem('gamewiki-region', regionCode);

    if (currentState.activeDealsGameId) {
        const game = resolveGameById(currentState.activeDealsGameId);
        const container = document.getElementById('modal-stores');
        if (game && container) {
            container.innerHTML = `
                <div class="store-loading" style="justify-content: center; height: 100px;">
                    <div class="loading-spinner" style="width: 30px; height: 30px;"></div>
                    <span style="font-size: 1.1rem;">${currentState.lang === 'es' ? 'Actualizando precios...' : 'Updating prices...'}</span>
                </div>
            `;
            await renderStoresToContainer(game, currentState.lang, container);
        }
    }
};

async function fetchSteamAppDetails(appId, filters, country = null) {
    if (!appId) return null;

    const proxyBase = window.location.hostname.includes('vercel.app')
        ? '/api/steam'
        : '/.netlify/functions/steam';

    const params = new URLSearchParams({ appids: String(appId), filters });
    if (country) params.set('cc', country);

    // 1. Try own serverless Steam proxy first (with fast timeout)
    try {
        const res = await fetchWithTimeout(`${proxyBase}?${params.toString()}`, 3500);
        if (res.ok) {
            const data = await res.json();
            if (data && data[appId] && data[appId].success) {
                return data[appId].data;
            }
        }
    } catch (e) {
        console.warn('Steam serverless proxy failed, trying fallback:', e);
    }

    // 2. Fallback to AllOrigins (e.g. plain static local server without netlify dev)
    const targetUrl = `https://store.steampowered.com/api/appdetails?${params.toString()}`;
    const fallbackUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;

    try {
        const res = await fetchWithTimeout(fallbackUrl, 3500);
        const data = await res.json();
        if (data && data[appId] && data[appId].success) {
            return data[appId].data;
        }
    } catch (e) {
        console.warn('Steam API fallback failed:', e);
    }
    return null;
}

async function fetchSteamPrice(appId) {
    if (!appId) return null;
    const country = getUserCountryCode();
    const details = await fetchSteamAppDetails(appId, 'price_overview', country);
    return details?.price_overview || null;
}

async function fetchSteamRequirements(appId) {
    if (!appId) return null;
    const details = await fetchSteamAppDetails(appId, 'pc_requirements');
    return details?.pc_requirements || null;
}

function renderEsrbBadge(esrbRating, lang = 'es') {
    const isEs = lang === 'es';
    if (!esrbRating) {
        return `<span class="esrb-unrated">${isEs ? 'Sin clasificar' : 'Unrated'}</span>`;
    }

    const map = {
        'Everyone': { code: 'E', cls: 'esrb-e', es: 'Todos (E)', en: 'Everyone (E)' },
        'Everyone 10+': { code: 'E10+', cls: 'esrb-e10', es: 'Mayores de 10 (E10+)', en: 'Everyone 10+ (E10+)' },
        'Teen': { code: 'T', cls: 'esrb-t', es: 'Adolescentes 13+ (T)', en: 'Teen 13+ (T)' },
        'Mature': { code: 'M', cls: 'esrb-m', es: 'Maduro 17+ (M)', en: 'Mature 17+ (M)' },
        'Adults Only': { code: 'AO', cls: 'esrb-ao', es: 'Adultos 18+ (AO)', en: 'Adults Only 18+ (AO)' },
        'Rating Pending': { code: 'RP', cls: 'esrb-rp', es: 'Pendiente (RP)', en: 'Rating Pending (RP)' }
    };

    const info = map[esrbRating];
    if (!info) {
        return `<span class="esrb-badge esrb-rp"><span class="esrb-label">${escapeHtml(esrbRating)}</span></span>`;
    }

    return `<span class="esrb-badge ${info.cls}" title="ESRB: ${escapeHtml(esrbRating)}"><span class="esrb-code">${info.code}</span><span class="esrb-label">${isEs ? info.es : info.en}</span></span>`;
}

function renderInternalLink(companyId, displayName = null) {
    const lookup = companyId || displayName;
    if (!lookup || lookup === 'undefined' || lookup === 'null') return 'N/A';

    // Check if it's an ID or name in our COMPANIES_DATA
    const comp = COMPANIES_DATA.find(c =>
        (companyId && c.id === companyId) ||
        (displayName && c.name.toLowerCase() === displayName.toLowerCase()) ||
        c.name.toLowerCase() === String(lookup).toLowerCase()
    );

    if (comp) {
        return `<span class="internal-link" onclick="window.dispatchEvent(new CustomEvent('nav', {detail: '${escapeJsArg(comp.id)}'}))">${escapeHtml(comp.name)}</span>`;
    }

    // If not in our database, show the readable developer name instead of the slug
    return escapeHtml(displayName || companyId);
}

function renderSystemRequirements(enriched) {
    const hasSteam = enriched && enriched.steamRequirements;

    // Check if we have data AND if it's the NEW format (with requirements objects)
    const hasDetailedPlatforms = enriched && enriched.platforms &&
        enriched.platforms.length > 0 &&
        typeof enriched.platforms[0] === 'object';

    const requirements = hasDetailedPlatforms
        ? enriched.platforms.filter(p => p.requirements && (p.requirements.minimum || p.requirements.recommended))
        : [];

    if (!hasSteam && (!enriched || !hasDetailedPlatforms || (hasDetailedPlatforms && requirements.length === 0))) {
        // If we already have enriched data (meaning we attempted to fetch), but still no requirements,
        // it likely means RAWG simply doesn't have them for this game. Hide the section.
        if (enriched && (enriched.platforms || enriched.id)) {
            return '';
        }

        // While automatic enrichment is actively running, show a clean loading box instead of a retry prompt
        if (enrichingGameIds.has(currentState.currentId)) {
            return `
                <div class="fetch-req-box">
                    <div class="loading-spinner" style="width: 28px; height: 28px; margin: 0 auto 0.75rem;"></div>
                    <p style="font-size: 0.9rem; color: var(--text-muted); margin: 0;">
                        ${currentState.lang === 'es' ? 'Cargando ficha técnica y requerimientos...' : 'Loading technical sheet and requirements...'}
                    </p>
                </div>
            `;
        }

        // If automatic enrichment finished without data (or failed), show manual retry
        return `
            <div class="fetch-req-box">
                <div style="font-size: 2rem; margin-bottom: 1rem;">🔧</div>
                <h3 style="margin-bottom: 0.5rem; color: var(--text);">
                    ${currentState.lang === 'es' ? '¿Faltan los Requerimientos?' : 'Missing Requirements?'}
                </h3>
                <p style="font-size: 0.9rem; color: var(--text-muted); margin-bottom: 1.5rem; max-width: 400px; margin-left: auto; margin-right: auto;">
                    ${currentState.lang === 'es'
                ? 'Podemos intentar obtener los datos técnicos (mínimos y recomendados) directamente desde RAWG.'
                : 'We can try to fetch technical data (minimum and recommended) directly from RAWG.'}
                </p>
                <button class="lang-btn" onclick="enrichSingleGame('${escapeJsArg(currentState.currentId)}')" style="display: flex; align-items: center; gap: 0.5rem; margin: 0 auto; padding: 0.75rem 1.5rem;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
                    ${currentState.lang === 'es' ? 'Actualizar Ficha Técnica' : 'Update Technical Data'}
                </button>
            </div>
        `;
    }

    const steam = enriched?.steamRequirements;

    // Build combined list of requirement sources
    const allReqs = [];
    if (steam) {
        allReqs.push({
            id: 'steam-pc',
            name: 'PC (Steam)',
            minimum: steam.minimum,
            recommended: steam.recommended,
            isHtml: true
        });
    }

    requirements.forEach(r => {
        // Skip adding RAWG PC if we already have Steam PC
        const isPc = r.name.toLowerCase().includes('pc') || r.name.toLowerCase().includes('windows');
        if (steam && isPc) return;

        allReqs.push({
            id: r.name.replace(/\s+/g, '-'),
            name: r.name,
            minimum: r.requirements.minimum?.replace('Minimum:', '').trim(),
            recommended: r.requirements.recommended?.replace('Recommended:', '').trim(),
            isHtml: false
        });
    });

    if (allReqs.length === 0) return ''; // Should not happen due to if above

    return `
        <section id="requirements" style="margin-top: 3rem;">
            <div style="display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                <h2 style="margin: 0; border: none;">
                    ${currentState.lang === 'es' ? 'Requerimientos del Sistema' : 'System Requirements'}
                </h2>
                ${steam ? '<span style="font-size: 0.7rem; color: var(--text-muted); padding: 2px 8px; border: 1px solid var(--border); border-radius: 4px; opacity: 0.8;">via Steam</span>' : ''}
            </div>
            <div class="req-container">
                <div class="req-tabs">
                    ${allReqs.map((r, i) => `
                        <button class="req-tab-btn ${i === 0 ? 'active' : ''}" onclick="switchReqTab(this, '${r.id}')">
                            ${r.name}
                        </button>
                    `).join('')}
                </div>
                <div class="req-content">
                    ${allReqs.map((r, i) => `
                        <div id="req-${r.id}" class="req-panel ${i === 0 ? '' : 'hidden'}">
                            ${r.minimum ? `
                                <div class="req-section">
                                    <div class="req-label">${currentState.lang === 'es' ? 'Mínimo' : 'Minimum'}</div>
                                    <div class="req-text" style="background: var(--bg); padding: 1.25rem; border-radius: 8px; border-left: 4px solid #94a3b8; font-family: ${r.isHtml ? 'inherit' : 'monospace'}; white-space: ${r.isHtml ? 'normal' : 'pre-wrap'}; font-size: 0.9rem; line-height: 1.5;">${r.minimum}</div>
                                </div>
                            ` : ''}
                            ${r.recommended ? `
                                <div class="req-section" style="margin-top: 2rem;">
                                    <div class="req-label">${currentState.lang === 'es' ? 'Recomendado' : 'Recommended'}</div>
                                    <div class="req-text" style="background: var(--bg); padding: 1.25rem; border-radius: 8px; border-left: 4px solid var(--primary); font-family: ${r.isHtml ? 'inherit' : 'monospace'}; white-space: ${r.isHtml ? 'normal' : 'pre-wrap'}; font-size: 0.9rem; line-height: 1.5;">${r.recommended}</div>
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        </section>
    `;
}


window.switchReqTab = function (btn, platformId) {
    const container = btn.closest('.req-container');
    container.querySelectorAll('.req-tab-btn').forEach(b => b.classList.remove('active'));
    container.querySelectorAll('.req-panel').forEach(p => p.classList.add('hidden'));

    btn.classList.add('active');
    document.getElementById(`req-${platformId}`).classList.remove('hidden');
};

async function loadRAWGSimilarGames(item) {
    const rawgData = currentState.enrichedData[item.id] || item.rawg;
    const hasLocalRelated = Array.isArray(item.relatedGames) && item.relatedGames.length > 0;

    if (!rawgData || !rawgData.id) {
        if (!hasLocalRelated) removeTOCSection('related');
        return;
    }

    const container = document.getElementById('rawg-related');
    if (!container) return;

    // Show loading
    container.innerHTML = `
        <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1rem;">
            ${currentState.lang === 'es' ? 'Otros juegos de la serie' : 'More games in this series'}
        </h2>
        <div class="loading-spinner" style="width: 20px; height: 20px; margin: 2rem auto;"></div>
    `;

    try {
        const series = await getGameSeries(rawgData.id);
        if (!series || series.length === 0) {
            container.innerHTML = '';
            if (!hasLocalRelated) removeTOCSection('related');
            return;
        }

        const sectionAttr = hasLocalRelated ? '' : 'id="related"';
        const html = `
            <section ${sectionAttr}>
                <h2 style="border-bottom: 1px solid var(--border); padding-bottom: 0.3rem; margin-bottom: 1.5rem;">
                    ${currentState.lang === 'es' ? 'Otros juegos de la serie' : 'More games in this series'}
                </h2>
                <div class="similar-games-grid">
                    ${series.slice(0, 6).map(g => `
                        <div class="similar-game-card" onclick="navigateToSimilarGame('${escapeJsArg(g.id)}', '${escapeJsArg(g.name)}', '${escapeJsArg(g.slug)}')">
                            <img src="${g.background_image || 'https://api.dicebear.com/7.x/shapes/svg?seed=' + g.id}" alt="${escapeHtml(g.name)}" loading="lazy">
                            <div class="similar-game-info">
                                <span class="similar-game-title">${escapeHtml(g.name)}</span>
                                <span class="similar-game-meta">${g.released ? g.released.split('-')[0] : ''} • ${g.rating}★</span>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </section>
        `;
        container.innerHTML = html;
    } catch (e) {
        console.error('Failed to load similar games:', e);
        container.innerHTML = '';
        if (!hasLocalRelated) removeTOCSection('related');
    }
}

window.navigateToSimilarGame = function (gameId, name, slug) {
    // 1. Try to find in our local database first to keep using internal IDs if possible
    const match = GAMES_DATA.find(g =>
        g.rawgId == gameId ||
        g.id === slug ||
        g.title.toLowerCase() === name.toLowerCase()
    );

    if (match) {
        navigateToWiki(match.id);
    } else {
        // 2. Not in local? No problem! Use the numeric ID with the rawg- prefix.
        // navigateToWiki will fetch all details and create the page dynamically.
        navigateToWiki(`rawg-${gameId}`);
    }
    window.scrollTo(0, 0);
};

// Redundant renderInternalLink removed

// --- Mobile Sidebar Toggle ---
function renderWikiLoading() {
    el.wikiContainer.classList.remove('hidden');
    el.hero.classList.add('hidden');
    if (el.dailySpotlight) el.dailySpotlight.classList.add('hidden');
    el.gameGrid.classList.add('hidden');
    el.genreFilter.classList.add('hidden');
    if (el.profileContainer) el.profileContainer.classList.add('hidden');
    if (el.loadMoreTrigger) el.loadMoreTrigger.style.display = 'none';
    el.wikiArticle.innerHTML = `
        <div class="wiki-skeleton" style="padding: 2rem; max-width: 900px; margin: 0 auto;">
            <div class="skeleton-title skeleton"></div>
            <div style="display: flex; gap: 2rem; margin-bottom: 3rem;">
                <div style="flex: 2;">
                    <div class="skeleton-image skeleton" style="height: 300px;"></div>
                    <div class="skeleton-text skeleton"></div>
                    <div class="skeleton-text skeleton"></div>
                    <div class="skeleton-text skeleton" style="width: 80%;"></div>
                </div>
                <div style="flex: 1;">
                    <div class="skeleton skeleton-image" style="height: 400px;"></div>
                </div>
            </div>
            <div class="skeleton-title skeleton" style="width: 40%;"></div>
            <div class="skeleton-text skeleton"></div>
            <div class="skeleton-text skeleton"></div>
        </div>
    `;
}

// Redundant duplicate removed

window.toggleWikiSidebar = function () {
    const sidebar = el.wikiSidebar;
    if (!sidebar) return;
    sidebar.classList.toggle('mobile-active');

    // Create overlay if it doesn't exist
    let overlay = document.getElementById('sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'sidebar-overlay';
        overlay.style.position = 'fixed';
        overlay.style.inset = '0';
        overlay.style.background = 'rgba(0,0,0,0.45)';
        overlay.style.backdropFilter = 'blur(2px)';
        overlay.style.zIndex = '1150';
        overlay.onclick = () => closeWikiSidebarIfOpen();
        document.body.appendChild(overlay);
    }

    if (sidebar.classList.contains('mobile-active')) {
        overlay.style.display = 'block';
        document.body.style.overflow = 'hidden';
    } else {
        overlay.style.display = 'none';
        document.body.style.overflow = '';
    }
};

// --- Event Listeners ---
function setupEventListeners() {
    el.langToggle.onclick = () => {
        setLanguage(currentState.lang === 'es' ? 'en' : 'es');
    };

    el.themeToggle.onclick = () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        setTheme(isDark ? 'light' : 'dark');
    };

    // Desktop Settings Button
    if (el.settingsBtn) {
        el.settingsBtn.onclick = () => openSettingsModal();
    }

    // Header Install Button
    if (el.installPwaBtn) {
        el.installPwaBtn.onclick = () => triggerPwaInstall();
    }

    // Mobile Bottom Navigation Bar
    if (el.mobileBottomNav) {
        el.mobileBottomNav.querySelectorAll('.mobile-nav-item').forEach(btn => {
            btn.addEventListener('click', () => {
                const action = btn.dataset.nav;
                closeWikiSidebarIfOpen();
                if (action === 'home') {
                    filterByGenre(null);
                } else if (action === 'favorites') {
                    renderFavorites();
                } else if (action === 'achievements') {
                    if (el.achievementsModal) {
                        renderAchievementsModal();
                        el.achievementsModal.classList.remove('hidden');
                        void el.achievementsModal.offsetWidth;
                        el.achievementsModal.classList.add('visible');
                    }
                } else if (action === 'profile') {
                    renderProfile();
                } else if (action === 'settings') {
                    openSettingsModal();
                }
            });
        });
    }

    // Settings Modal Controls
    if (el.settingsModal) {
        el.settingsModal.querySelectorAll('[data-setting-theme]').forEach(btn => {
            btn.onclick = () => setTheme(btn.dataset.settingTheme);
        });
        el.settingsModal.querySelectorAll('[data-setting-lang]').forEach(btn => {
            btn.onclick = () => setLanguage(btn.dataset.settingLang);
        });
        el.settingsModal.querySelectorAll('[data-setting-text-size]').forEach(btn => {
            btn.onclick = () => setTextSize(btn.dataset.settingTextSize);
        });
        el.settingsModal.querySelectorAll('[data-setting-width]').forEach(btn => {
            btn.onclick = () => setContentWidth(btn.dataset.settingWidth);
        });

        const regionSelect = document.getElementById('settings-region-select');
        if (regionSelect) {
            regionSelect.onchange = async (e) => {
                await changeDealsRegion(e.target.value);
                showToast(
                    currentState.lang === 'es'
                        ? `Región actualizada: ${LATAM_REGIONS[e.target.value]?.label || e.target.value}`
                        : `Region updated: ${LATAM_REGIONS[e.target.value]?.label || e.target.value}`,
                    'success'
                );
            };
        }

        const settingsInstallBtn = document.getElementById('settings-install-btn');
        if (settingsInstallBtn) {
            settingsInstallBtn.onclick = () => triggerPwaInstall();
        }

        const exportBtn = document.getElementById('settings-export-btn');
        if (exportBtn) exportBtn.onclick = () => exportFavorites();

        const importBtn = document.getElementById('settings-import-btn');
        if (importBtn) importBtn.onclick = () => importFavorites();

        const clearHistoryBtn = document.getElementById('settings-clear-history-btn');
        if (clearHistoryBtn) {
            clearHistoryBtn.onclick = () => {
                currentState.searchHistory = [];
                localStorage.removeItem('gamewiki-search-history');
                showToast(UI_TEXT[currentState.lang].historyCleared, 'info');
            };
        }

        const clearCacheBtn = document.getElementById('settings-clear-cache-btn');
        if (clearCacheBtn) {
            clearCacheBtn.onclick = () => {
                localStorage.removeItem('gamewiki-enriched');
                localStorage.removeItem('gamewiki_rawg_cache');
                localStorage.removeItem('gamewiki-fx-rates');
                if (typeof clearRAWGCache === 'function') clearRAWGCache();
                currentState.enrichedData = {};
                showToast(UI_TEXT[currentState.lang].cacheCleared, 'success');
            };
        }
    }

    // PWA Install Banner buttons
    const bannerInstallBtn = document.getElementById('pwa-banner-install-btn');
    if (bannerInstallBtn) {
        bannerInstallBtn.onclick = () => triggerPwaInstall();
    }
    const bannerDismissBtn = document.getElementById('pwa-banner-dismiss-btn');
    if (bannerDismissBtn) {
        bannerDismissBtn.onclick = () => {
            localStorage.setItem('gamewiki-pwa-dismissed-at', String(Date.now()));
            hideInstallBanner();
        };
    }

    el.homeLink.onclick = () => {
        filterByGenre(null);
    };

    // Favorites button
    const favoritesBtn = document.getElementById('favorites-btn');
    if (favoritesBtn) {
        favoritesBtn.onclick = () => {
            renderFavorites();
        };
    }

    // Profile button
    if (el.profileBtn) {
        el.profileBtn.onclick = () => {
            renderProfile();
        };
    }

    // Search input focus behavior for history
    el.search.onfocus = () => {
        if (!el.search.value.trim() && currentState.searchHistory.length > 0) {
            handleSearch('');
        }
    };

    // Clear search button
    const clearSearchBtn = document.getElementById('clear-search-btn');
    if (clearSearchBtn) {
        clearSearchBtn.onclick = () => {
            el.search.value = '';
            clearSearchBtn.style.display = 'none';
            handleSearch('');
            el.search.focus();
        };
    }

    // Keyboard Shortcuts Button
    if (el.kbdShortcutsBtn) {
        el.kbdShortcutsBtn.onclick = () => {
            if (el.kbdModal) {
                el.kbdModal.classList.remove('hidden');
                void el.kbdModal.offsetWidth;
                el.kbdModal.classList.add('visible');
            }
        };
    }

    // Achievements Button
    if (el.achievementsBtn) {
        el.achievementsBtn.onclick = () => {
            if (el.achievementsModal) {
                renderAchievementsModal();
                el.achievementsModal.classList.remove('hidden');
                void el.achievementsModal.offsetWidth;
                el.achievementsModal.classList.add('visible');
            }
        };
    }

    // Global Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        // Search: '/' or Ctrl/Cmd + K
        const isTyping = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
        if (((e.key === '/' && !isTyping) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
            e.preventDefault();
            el.search.focus();
            el.search.select?.();
        }

        // Home: Alt + H
        if (e.altKey && e.key.toLowerCase() === 'h') {
            e.preventDefault();
            renderHome();
        }

        // Favorites: Alt + F
        if (e.altKey && e.key.toLowerCase() === 'f') {
            e.preventDefault();
            renderFavorites();
        }

        // Close Modals: Escape
        if (e.key === 'Escape') {
            const visibleModal = document.querySelector('.modal:not(.hidden)');
            if (visibleModal) {
                const closeBtn = visibleModal.querySelector('.close-modal');
                if (closeBtn) closeBtn.click();
            }
        }
    });

    // Close search on click outside (keeps filters panel clicks inside .search-wrapper working)
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) {
            el.searchResults.classList.add('hidden');
        }
    });

    // Hero interactive CTAs & quick genre chips
    const heroExploreBtn = document.getElementById('hero-cta-explore');
    if (heroExploreBtn) {
        heroExploreBtn.addEventListener('click', scrollToCatalogSection);
    }

    const heroRandomBtn = document.getElementById('hero-cta-random');
    if (heroRandomBtn) {
        heroRandomBtn.addEventListener('click', () => {
            if (typeof window.openRandomGame === 'function') window.openRandomGame();
        });
    }

    const heroSearchBtn = document.getElementById('hero-cta-search');
    if (heroSearchBtn && el.search) {
        heroSearchBtn.addEventListener('click', () => {
            if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: 'smooth' });
            el.search.focus();
            el.search.dispatchEvent(new Event('focus'));
        });
    }

    document.querySelectorAll('[data-hero-genre]').forEach(btn => {
        btn.addEventListener('click', () => {
            const genre = btn.getAttribute('data-hero-genre');
            if (!genre) return;
            window.filterByGenre(genre);
            scrollToCatalogSection();
        });
    });

    // Back to Top floating button
    const backToTopBtn = document.getElementById('back-to-top-btn');
    if (backToTopBtn) {
        window.addEventListener('scroll', () => {
            backToTopBtn.classList.toggle('visible', window.scrollY > 550);
        }, { passive: true });
        backToTopBtn.onclick = () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        };
    }

    // Global navigation event to handle dynamic internal links
    window.addEventListener('nav', (e) => {
        if (el.search.value.trim()) {
            addToSearchHistory(el.search.value.trim());
        }
        navigateToWiki(e.detail);
        el.searchResults.classList.add('hidden');
        el.search.value = '';
    });
}

// --- Lightbox Logic ---
function setupLightbox() {
    const lightbox = document.getElementById('lightbox');
    const closeBtn = document.querySelector('.lightbox-close');

    if (closeBtn) {
        closeBtn.onclick = () => {
            lightbox.classList.remove('active');
        };
    }

    lightbox.onclick = (e) => {
        if (e.target === lightbox) {
            lightbox.classList.remove('active');
        }
    };

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && lightbox.classList.contains('active')) {
            lightbox.classList.remove('active');
        }
    });
}

function openLightbox(imgSrc) {
    const lightbox = document.getElementById('lightbox');
    const img = lightbox.querySelector('.lightbox-img');
    img.src = imgSrc;
    lightbox.classList.add('active');
}

// --- Task 2: Advanced Search & Filters ---
function initializeSearchFilters() {
    const genreSelect = document.getElementById('filter-genre');
    const yearSelect = document.getElementById('filter-year');
    const devSelect = document.getElementById('filter-developer');
    const filterToggle = document.getElementById('filters-toggle-btn');
    const filterPanel = document.getElementById('search-filters-panel');
    const clearBtn = document.getElementById('clear-filters-btn');

    if (!genreSelect) return;

    // 1. Populate Genre Select (case-insensitively deduplicated)
    getCanonicalGenres().forEach(g => {
        const opt = document.createElement('option');
        opt.value = g;
        opt.textContent = g;
        genreSelect.appendChild(opt);
    });

    // 2. Populate Year Select
    const years = new Set();
    GAMES_DATA.forEach(g => {
        if (g.releaseDate) {
            const year = g.releaseDate.split('-')[0];
            if (year) years.add(year);
        }
    });

    if (years.size === 0) {
        const currentYear = new Date().getFullYear();
        for (let y = currentYear; y >= currentYear - 15; y--) years.add(y.toString());
    }

    Array.from(years).sort((a, b) => b - a).forEach(y => {
        const opt = document.createElement('option');
        opt.value = y;
        opt.textContent = y;
        yearSelect.appendChild(opt);
    });

    // 3. Populate Developer Select
    COMPANIES_DATA.sort((a, b) => a.name.localeCompare(b.name)).forEach(c => {
        const opt = document.createElement('option');
        opt.value = c.id;
        opt.textContent = c.name;
        devSelect.appendChild(opt);
    });

    // 4. Connect Listeners
    filterToggle.onclick = () => {
        filterPanel.classList.toggle('hidden');
        filterToggle.classList.toggle('active');
        const wrapper = document.querySelector('.search-wrapper');
        if (wrapper) wrapper.classList.toggle('filters-active');
    };

    const runSearch = () => {
        currentState.searchFilters.genre = genreSelect.value || null;
        currentState.searchFilters.year = yearSelect.value || null;
        currentState.searchFilters.developer = devSelect.value || null;

        const activeCount = [
            currentState.searchFilters.genre,
            currentState.searchFilters.year,
            currentState.searchFilters.developer
        ].filter(Boolean).length;

        const badge = document.getElementById('active-filters-badge');
        if (badge) {
            badge.textContent = activeCount;
            badge.classList.toggle('hidden', activeCount === 0);
        }

        handleSearch(el.search.value);
    };

    genreSelect.onchange = runSearch;
    yearSelect.onchange = runSearch;
    devSelect.onchange = runSearch;

    clearBtn.onclick = () => {
        genreSelect.value = '';
        yearSelect.value = '';
        devSelect.value = '';
        runSearch();
    };

    // 5. Update Search Input with Debounce & Nav
    let searchTimeout;
    el.search.oninput = (e) => {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            handleSearch(e.target.value);
        }, 250);
    };

    el.search.onkeydown = (e) => {
        const items = el.searchResults.querySelectorAll('.search-item');
        if (!items.length) return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            currentState.selectedSearchIndex = Math.min(currentState.selectedSearchIndex + 1, items.length - 1);
            updateSearchSelection(items);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            currentState.selectedSearchIndex = Math.max(currentState.selectedSearchIndex - 1, -1);
            updateSearchSelection(items);
        } else if (e.key === 'Enter' && currentState.selectedSearchIndex > -1) {
            e.preventDefault();
            items[currentState.selectedSearchIndex].click();
        } else if (e.key === 'Escape') {
            el.searchResults.classList.add('hidden');
        }
    };
}

function renderSearchHistory() {
    if (currentState.searchHistory.length === 0) return '';
    return `
        <div class="search-section-header" style="display: flex; justify-content: space-between; align-items: center;">
            <span>${currentState.lang === 'es' ? 'Búsquedas Recientes' : 'Recent Searches'}</span>
            <span class="clear-all-link" onclick="clearSearchHistory(); el.searchResults.innerHTML = renderSearchHistory();" style="font-size: 0.65rem; cursor: pointer; opacity: 0.6; text-transform: none; letter-spacing: 0;">${currentState.lang === 'es' ? 'Limpiar todo' : 'Clear all'}</span>
        </div>
        ${currentState.searchHistory.map(q => `
            <div class="history-item" onclick="el.search.value='${escapeJsArg(q)}'; handleSearch('${escapeJsArg(q)}')" style="display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 0.75rem; flex: 1;">
                    <svg class="history-icon" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    <span>${escapeHtml(q)}</span>
                </div>
                <button class="remove-history-btn" onclick="event.stopPropagation(); removeFromSearchHistory('${escapeJsArg(q)}'); el.searchResults.innerHTML = renderSearchHistory();" title="Quitar">
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 18L18 6M6 6l12 12"/></svg>
                </button>
            </div>
        `).join('')}
    `;
}

function renderSearchItemHtml(g, sourceLabel = 'Wiki') {
    const genreLabel = (g.genre || '').split(',')[0] || 'Game';
    const yearLabel = g.releaseDate && g.releaseDate !== 'N/A' ? g.releaseDate.split('-')[0] : '';
    const meta = [genreLabel, yearLabel].filter(Boolean).join(' • ');
    const isRawg = sourceLabel === 'RAWG' || (g.id && g.id.startsWith('rawg-'));
    const ratingVal = g.rawg?.metacritic
        ? `<span class="search-rating-pill meta">${g.rawg.metacritic}</span>`
        : (g.rawg?.rating ? `<span class="search-rating-pill">★ ${Number(g.rawg.rating).toFixed(1)}</span>` : '');

    return `
        <div class="search-item" onclick="window.dispatchEvent(new CustomEvent('nav', {detail: '${escapeJsArg(g.id)}'}))">
            <img src="${getGameImage(g)}" alt="${escapeHtml(g.title)}">
            <div style="display: flex; flex-direction: column; flex: 1; min-width: 0;">
                <span class="item-title">${escapeHtml(g.title)}</span>
                <span class="item-meta">${escapeHtml(meta)}</span>
            </div>
            <div class="search-item-badges">
                ${ratingVal}
                <span class="search-source-pill ${isRawg ? 'rawg' : 'local'}">${isRawg ? 'RAWG' : 'Wiki'}</span>
            </div>
        </div>
    `;
}

async function handleSearch(query) {
    const reqId = ++searchRequestSeq;
    const rawQuery = (query || '').trim();
    const q = rawQuery.toLowerCase();
    const filters = currentState.searchFilters;
    const clearBtn = document.getElementById('clear-search-btn');
    if (clearBtn) clearBtn.style.display = q ? 'block' : 'none';

    // If no query and no filters, show history if available
    if (!q && !filters.genre && !filters.year && !filters.developer) {
        if (currentState.searchHistory.length > 0) {
            el.searchResults.innerHTML = renderSearchHistory();
            el.searchResults.classList.remove('hidden');
        } else {
            el.searchResults.classList.add('hidden');
        }
        return;
    }

    const gamesToSearch = [
        ...GAMES_DATA,
        ...currentState.discoveryGames.map(transformRAWGToGame),
        ...currentState.genreDiscoveryGames.map(transformRAWGToGame),
        ...Object.values(currentState.dynamicDetails).map(transformRAWGToGame)
    ].filter((v, i, a) => v && a.findIndex(t => (t && t.id === v.id)) === i);

    const matchesFilters = (g) => {
        if (!g) return false;
        const matchesGenre = !filters.genre || (g.genre && g.genre.toLowerCase().includes(filters.genre.toLowerCase()));
        const matchesYear = !filters.year || (g.releaseDate && g.releaseDate.startsWith(filters.year));
        const matchesDev = !filters.developer || (
            (g.companyId && g.companyId === filters.developer) ||
            (g.developer && g.developer.toLowerCase().includes(filters.developer.toLowerCase()))
        );
        return matchesGenre && matchesYear && matchesDev;
    };

    const filteredGames = gamesToSearch.filter(g => {
        const matchesQuery = !q || g.title.toLowerCase().includes(q);
        return matchesQuery && matchesFilters(g);
    });

    const filteredCompanies = q ? COMPANIES_DATA.filter(c => c.name.toLowerCase().includes(q)) : [];

    let headerHtml = '';
    if (filters.genre || filters.year || filters.developer) {
        const t = UI_TEXT[currentState.lang];
        headerHtml += `<div class="search-section-header" style="background: rgba(var(--primary-rgb), 0.1); padding: 0.5rem 1rem; margin-bottom: 0.5rem; border-bottom: 1px solid var(--primary);">
            <span>🔍 ${t.showing}: </span>
            ${filters.genre ? `<span class="filter-tag">${escapeHtml(filters.genre)}</span>` : ''}
            ${filters.year ? `<span class="filter-tag">${escapeHtml(filters.year)}</span>` : ''}
            ${filters.developer ? `<span class="filter-tag">${escapeHtml(COMPANIES_DATA.find(c => c.id === filters.developer)?.name || filters.developer)}</span>` : ''}
        </div>`;
    }

    let html = headerHtml;
    if (filteredGames.length) {
        html += `<div class="search-section-header">${currentState.lang === 'es' ? 'Juegos' : 'Games'}</div>`;
        html += filteredGames.slice(0, 10).map(g => renderSearchItemHtml(g)).join('');
    }
    if (filteredCompanies.length) {
        html += `<div class="search-section-header">${currentState.lang === 'es' ? 'Compañías' : 'Companies'}</div>`;
        html += filteredCompanies.slice(0, 5).map(c => `
            <div class="search-item" onclick="window.dispatchEvent(new CustomEvent('nav', {detail: '${escapeJsArg(c.id)}'}))">
                <img src="https://api.dicebear.com/7.x/shapes/svg?seed=${encodeURIComponent(c.id)}" style="width: 25px; height: 25px;">
                <span class="item-title">${escapeHtml(c.name)}</span>
            </div>
        `).join('');
    }

    const shouldQueryRawgByText = q.length >= 2 && typeof searchGames === 'function';
    const filterGenreSlug = filters.genre ? getRawgGenreSlug(filters.genre) : null;
    const shouldQueryRawgByGenreOnly = q.length < 2 && Boolean(filterGenreSlug) && !filters.developer && typeof fetchDiscoverGames === 'function';

    if (filteredGames.length || filteredCompanies.length) {
        el.searchResults.innerHTML = html;
        el.searchResults.classList.remove('hidden');
        currentState.selectedSearchIndex = -1;
    } else if (shouldQueryRawgByText || shouldQueryRawgByGenreOnly) {
        el.searchResults.innerHTML = `${headerHtml}<div style="padding: 1.25rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">${currentState.lang === 'es' ? 'Buscando en RAWG...' : 'Searching RAWG...'}</div>`;
        el.searchResults.classList.remove('hidden');
    } else {
        el.searchResults.innerHTML = `${headerHtml}<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" style="margin-bottom: 0.5rem; opacity: 0.5;"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><br>
            ${currentState.lang === 'es' ? 'No se encontraron resultados' : 'No results found'}
        </div>`;
        el.searchResults.classList.remove('hidden');
    }

    // Live RAWG API search (by query text OR by genre filter alone)
    if (shouldQueryRawgByText || shouldQueryRawgByGenreOnly) {
        try {
            let apiResults = [];
            if (shouldQueryRawgByText) {
                apiResults = await searchGames(rawQuery, 8);
            } else {
                const discData = await fetchDiscoverGames(1, 8, filterGenreSlug);
                apiResults = discData?.results || [];
            }
            if (reqId !== searchRequestSeq) return; // Ignore stale response

            const existingIds = new Set(filteredGames.map(g => g.id));
            const existingTitles = new Set(filteredGames.map(g => g.title.toLowerCase()));

            const liveGames = (apiResults || [])
                .map(rawgObj => {
                    if (!currentState.discoveryGames.some(dg => dg.id === rawgObj.id)) {
                        currentState.discoveryGames.push(rawgObj);
                    }
                    return transformRAWGToGame(rawgObj);
                })
                .filter(g => g && !existingIds.has(g.id) && !existingTitles.has(g.title.toLowerCase()))
                .filter(g => {
                    const matchesGenre = !filters.genre || (g.genre && g.genre.toLowerCase().includes(filters.genre.toLowerCase()));
                    const matchesYear = !filters.year || (g.releaseDate && g.releaseDate.startsWith(filters.year));
                    return matchesGenre && matchesYear;
                });

            if (liveGames.length > 0) {
                const rawgHeader = `<div class="search-section-header">${currentState.lang === 'es' ? 'Resultados en RAWG' : 'RAWG Results'}</div>`;
                const rawgItems = liveGames.slice(0, 6).map(g => renderSearchItemHtml(g, 'RAWG')).join('');
                if (filteredGames.length || filteredCompanies.length) {
                    el.searchResults.innerHTML = html + rawgHeader + rawgItems;
                } else {
                    el.searchResults.innerHTML = headerHtml + rawgHeader + rawgItems;
                }
                el.searchResults.classList.remove('hidden');
            } else if (!filteredGames.length && !filteredCompanies.length) {
                el.searchResults.innerHTML = `${headerHtml}<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.9rem;">
                    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" style="margin-bottom: 0.5rem; opacity: 0.5;"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg><br>
                    ${currentState.lang === 'es' ? 'No se encontraron resultados' : 'No results found'}
                </div>`;
            }
        } catch (err) {
            console.warn('Live RAWG search failed:', err);
        }
    }
}

function updateSearchSelection(items) {
    items.forEach((item, idx) => {
        if (idx === currentState.selectedSearchIndex) {
            item.classList.add('selected');
            item.scrollIntoView({ block: 'nearest' });
        } else {
            item.classList.remove('selected');
        }
    });
}

// --- Modal Logic ---
function setupModalListeners() {
    const modals = document.querySelectorAll('.modal');

    modals.forEach(modal => {
        const closeBtn = modal.querySelector('.close-modal');
        if (closeBtn) {
            closeBtn.onclick = () => {
                modal.classList.remove('visible');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    // If video modal, stop video
                    if (modal.id === 'video-modal') {
                        const container = document.getElementById('video-player-container');
                        if (container) container.innerHTML = '';
                    }
                    if (modal.id === 'settings-modal') {
                        restoreMobileNavForView();
                    }
                }, 300);
            };
        }

        modal.onclick = (event) => {
            if (event.target === modal) {
                modal.classList.remove('visible');
                setTimeout(() => {
                    modal.classList.add('hidden');
                    if (modal.id === 'video-modal') {
                        const container = document.getElementById('video-player-container');
                        if (container) container.innerHTML = '';
                    }
                    if (modal.id === 'settings-modal') {
                        restoreMobileNavForView();
                    }
                }, 300);
            }
        };
    });
}

async function openDealsModal(gameId) {
    const game = resolveGameById(gameId);
    if (!game) return;

    currentState.activeDealsGameId = gameId;
    if (typeof trackDealCheck === 'function') trackDealCheck(gameId);

    const modal = document.getElementById('deals-modal');
    const container = document.getElementById('modal-stores');
    const title = document.getElementById('modal-title');

    if (!modal || !container) return; // safety

    modal.classList.remove('hidden');
    // Force reflow
    void modal.offsetWidth;
    modal.classList.add('visible');

    const isEs = currentState.lang === 'es';
    const enriched = currentState.enrichedData[game.id] || game.rawg || null;
    const releaseInfo = getGameReleaseStatus(game, enriched);
    const isUnreleased = releaseInfo.status === 'upcoming' || releaseInfo.status === 'tba';
    title.textContent = isUnreleased
        ? (isEs ? `Disponibilidad: ${game.title}` : `Availability: ${game.title}`)
        : (isEs ? `Ofertas y Tiendas: ${game.title}` : `Deals & Stores: ${game.title}`);

    // Inject or update LatAm currency selector toolbar above #modal-stores (hidden until live PC prices exist)
    const selectedRegion = getUserCountryCode();
    let toolbar = document.getElementById('deals-toolbar');
    if (!toolbar) {
        toolbar = document.createElement('div');
        toolbar.id = 'deals-toolbar';
        toolbar.className = 'deals-toolbar';
        container.parentNode.insertBefore(toolbar, container);
    }
    toolbar.classList.add('hidden');
    toolbar.innerHTML = `
        <label for="deals-region-select" class="deals-region-label">
            ${isEs ? 'Moneda / Región (LatAm):' : 'Currency / Region (LatAm):'}
        </label>
        <select id="deals-region-select" class="deals-region-select" onchange="changeDealsRegion(this.value)">
            ${Object.entries(LATAM_REGIONS).map(([code, info]) => `
                <option value="${code}" ${selectedRegion === code ? 'selected' : ''}>${escapeHtml(info.label)}</option>
            `).join('')}
        </select>
    `;

    // Show spinner
    container.innerHTML = `
        <div class="store-loading" style="justify-content: center; height: 100px;">
            <div class="loading-spinner" style="width: 30px; height: 30px;"></div>
            <span style="font-size: 1.05rem;">${isUnreleased
                ? (isEs ? 'Consultando disponibilidad oficial...' : 'Checking official availability...')
                : (isEs ? 'Buscando precios y tiendas verificadas...' : 'Finding verified prices and stores...')
            }</span>
        </div>
    `;

    await renderStoresToContainer(game, currentState.lang, container);
}

async function renderStoresToContainer(game, lang, container) {
    const isEs = lang === 'es';
    const userCountry = getUserCountryCode();
    const regionInfo = LATAM_REGIONS[userCountry] || LATAM_REGIONS.US;
    const toolbar = document.getElementById('deals-toolbar');

    let enriched = currentState.enrichedData[game.id] || game.rawg || null;
    const releaseInfo = getGameReleaseStatus(game, enriched);
    const platforms = getGamePlatforms(game, enriched);

    // Fetch official RAWG store links on demand if not cached yet
    let rawgStoreLinks = Array.isArray(enriched?.storeLinks) ? enriched.storeLinks : [];
    const rawgLookupId = enriched?.id || game.rawgId;
    if (rawgStoreLinks.length === 0 && rawgLookupId && typeof getGameStores === 'function') {
        try {
            const fetchedLinks = await getGameStores(rawgLookupId);
            if (Array.isArray(fetchedLinks) && fetchedLinks.length > 0) {
                rawgStoreLinks = fetchedLinks;
                if (currentState.enrichedData[game.id]) {
                    currentState.enrichedData[game.id].storeLinks = fetchedLinks;
                    if (!currentState.enrichedData[game.id].steamAppId && typeof extractSteamAppIdFromStores === 'function') {
                        currentState.enrichedData[game.id].steamAppId = extractSteamAppIdFromStores(fetchedLinks);
                    }
                    try {
                        localStorage.setItem('gamewiki-enriched', JSON.stringify(currentState.enrichedData));
                    } catch (_) {}
                }
                enriched = currentState.enrichedData[game.id] || enriched;
            }
        } catch (err) {
            console.warn('On-demand RAWG store links fetch failed:', err);
        }
    }

    const storeLinks = mergeGameStoreLinks(rawgStoreLinks, game.stores);
    const officialWebsite = enriched?.website && /^https?:\/\//i.test(enriched.website) ? enriched.website : null;

    let html = '';

    // 1. Confirmed Platforms strip (only real data)
    if (platforms.length > 0) {
        html += `
            <div class="deals-platforms-bar">
                <span class="deals-platforms-label">${isEs ? 'Plataformas confirmadas:' : 'Confirmed platforms:'}</span>
                <div class="infobox-platforms">
                    ${platforms.map(p => `<span class="platform-pill">${escapeHtml(p)}</span>`).join('')}
                </div>
            </div>
        `;
    }

    // Helper for rendering official verified store cards
    const renderOfficialStoreCards = (links, ctaText) => `
        <div class="store-grid-wrap">
            ${links.map(store => `
                <a href="${escapeHtml(store.url)}" target="_blank" rel="noopener noreferrer" class="store-card official-store-card store-${escapeHtml(store.brand || 'web')}">
                    <div class="store-card-header">
                        <span class="store-name">${escapeHtml(store.name)}</span>
                    </div>
                    <div class="store-price-container">
                        <span class="store-link-cta">${escapeHtml(ctaText)} ↗</span>
                    </div>
                </a>
            `).join('')}
        </div>
    `;

    // 2. Unreleased / TBA branch — NEVER query CheapShark or Steam prices
    if (releaseInfo.status === 'upcoming' || releaseInfo.status === 'tba') {
        if (toolbar) toolbar.classList.add('hidden');
        const dateMsg = releaseInfo.status === 'upcoming'
            ? (isEs
                ? `Este juego aún no se ha lanzado (fecha prevista: <strong>${escapeHtml(releaseInfo.date || releaseInfo.year)}</strong>). Aún no existen ofertas ni precios en vivo.`
                : `This game has not been released yet (scheduled: <strong>${escapeHtml(releaseInfo.date || releaseInfo.year)}</strong>). Live deals and prices are not available yet.`)
            : (isEs
                ? 'Este juego aún no tiene una fecha de lanzamiento confirmada (TBA). Aún no existen ofertas ni precios en vivo.'
                : 'This game does not have a confirmed release date yet (TBA). Live deals and prices are not available yet.');

        html += `<div class="availability-notice upcoming">${dateMsg}</div>`;

        if (storeLinks.length > 0) {
            html += `<h3 class="store-section-label">${isEs ? 'Enlaces oficiales registrados' : 'Registered official pages'}</h3>`;
            html += renderOfficialStoreCards(storeLinks, isEs ? 'Ver ficha oficial' : 'View official page');
        } else if (officialWebsite) {
            html += `<h3 class="store-section-label">${isEs ? 'Sitio oficial' : 'Official website'}</h3>`;
            html += renderOfficialStoreCards(
                [{ name: isEs ? 'Sitio web oficial' : 'Official Website', url: officialWebsite, brand: 'web' }],
                isEs ? 'Abrir sitio oficial' : 'Open official site'
            );
        } else {
            html += `<div class="availability-notice console-note">${isEs ? 'No hay páginas de tienda registradas oficialmente en RAWG todavía.' : 'No official store pages are registered on RAWG yet.'}</div>`;
        }

        container.innerHTML = html;
        return;
    }

    // 3. Released branch — strict PC lookup only when PC is confirmed/unknown
    const appId = resolveSteamAppId(game, enriched, storeLinks);
    const pcAvailable = isGameAvailableOnPC(game, enriched, storeLinks);

    const [steamData, deals, rates] = await Promise.all([
        appId ? fetchSteamPrice(appId) : Promise.resolve(null),
        pcAvailable !== false ? fetchGameDeals(game.title, appId) : Promise.resolve(null),
        regionInfo.currency !== 'USD' ? fetchUsdExchangeRates() : Promise.resolve(null)
    ]);

    const hasLivePcDeals = Boolean(steamData || (deals && deals.length > 0));
    if (toolbar) toolbar.classList.toggle('hidden', !hasLivePcDeals);

    const isConverted = regionInfo.currency !== 'USD' && Boolean(rates && rates[regionInfo.currency]);
    const liveStoreNames = new Set();

    if (hasLivePcDeals) {
        html += `<h3 class="store-section-label">${isEs ? 'Precios en vivo (PC)' : 'Live prices (PC)'}</h3>`;
        html += '<div class="store-grid-wrap">';

        if (steamData && appId) {
            liveStoreNames.add('steam');
            const isDiscounted = steamData.discount_percent > 0;
            const discount = isDiscounted ? `-${steamData.discount_percent}%` : '';
            html += `
                <a href="https://store.steampowered.com/app/${encodeURIComponent(appId)}" target="_blank" rel="noopener noreferrer" class="store-card best-deal store-steam">
                    ${discount ? `<div class="store-discount-badge" style="background: #66c0f4;">${discount}</div>` : ''}
                    <div class="store-card-header">
                        <img src="https://upload.wikimedia.org/wikipedia/commons/8/83/Steam_icon_logo.svg" class="store-logo" alt="Steam">
                        <span class="store-name">Steam (${escapeHtml(userCountry)})</span>
                    </div>
                    <div class="store-price-container">
                        <span class="store-current-price" style="color: #66c0f4;">${escapeHtml(steamData.final_formatted)}</span>
                        ${isDiscounted ? `<span class="store-original-price">${escapeHtml(steamData.initial_formatted)}</span>` : ''}
                    </div>
                </a>
            `;
        }

        if (deals && deals.length > 0) {
            deals.forEach((deal) => {
                if (deal.name === 'Steam' && steamData) return;
                liveStoreNames.add(deal.name.toLowerCase());

                const dealUsd = parseFloat(deal.price);
                const retailUsd = parseFloat(deal.retailPrice);

                let isBetterThanSteam = false;
                if (steamData) {
                    const steamMajor = steamData.final / 100;
                    if (steamData.currency === 'USD') {
                        isBetterThanSteam = dealUsd < steamMajor;
                    } else if (rates && rates[steamData.currency]) {
                        isBetterThanSteam = (dealUsd * rates[steamData.currency]) < steamMajor;
                    }
                }

                const isBest = !steamData && deal === deals[0];
                const discount = parseFloat(deal.savings) > 0 ? `-${deal.savings}%` : '';
                const formattedPrice = formatDealPrice(deal.price, userCountry, rates);
                const formattedRetail = formatDealPrice(deal.retailPrice, userCountry, rates);

                html += `
                    <a href="https://www.cheapshark.com/redirect?dealID=${encodeURIComponent(deal.dealID)}" target="_blank" rel="noopener noreferrer" class="store-card ${(isBest || isBetterThanSteam) ? 'best-deal' : ''}">
                        ${discount ? `<div class="store-discount-badge">${discount}</div>` : ''}
                        <div class="store-card-header">
                            <img src="${escapeHtml(deal.logo)}" class="store-logo" alt="${escapeHtml(deal.name)}">
                            <span class="store-name">${escapeHtml(deal.name)}</span>
                        </div>
                        <div class="store-price-container">
                            <span class="store-current-price">${escapeHtml(formattedPrice)}${!isConverted ? ' <span style="font-size: 0.6em; color: var(--text-muted); font-weight: 400;">USD</span>' : ''}</span>
                            ${retailUsd > dealUsd ? `<span class="store-original-price">${escapeHtml(formattedRetail)}</span>` : ''}
                            ${isConverted ? `<span class="store-usd-ref">~$${dealUsd.toFixed(2)} USD</span>` : ''}
                        </div>
                    </a>
                `;
            });
        }

        html += '</div>';
    }

    // Filter out official links whose store already appeared with a live price card
    const remainingOfficialStores = storeLinks.filter(s => {
        const lower = s.name.toLowerCase();
        if (lower.includes('steam') && liveStoreNames.has('steam')) return false;
        if (lower.includes('epic') && liveStoreNames.has('epic games')) return false;
        if (lower.includes('gog') && liveStoreNames.has('gog')) return false;
        return true;
    });

    if (!hasLivePcDeals && pcAvailable === false) {
        html += `<div class="availability-notice console-note">${isEs
            ? 'Disponible en consolas/móvil. Los precios en vivo solo están disponibles para tiendas de PC.'
            : 'Available on console/mobile. Live prices are only available for PC stores.'
        }</div>`;
    }

    if (remainingOfficialStores.length > 0) {
        html += `<h3 class="store-section-label">${isEs ? 'Tiendas oficiales verificadas' : 'Verified official stores'}</h3>`;
        html += renderOfficialStoreCards(remainingOfficialStores, isEs ? 'Ver en tienda oficial' : 'Open official store');
    } else if (!hasLivePcDeals && officialWebsite) {
        html += `<h3 class="store-section-label">${isEs ? 'Sitio oficial' : 'Official website'}</h3>`;
        html += renderOfficialStoreCards(
            [{ name: isEs ? 'Sitio web oficial' : 'Official Website', url: officialWebsite, brand: 'web' }],
            isEs ? 'Abrir sitio oficial' : 'Open official site'
        );
    }

    if (!hasLivePcDeals && remainingOfficialStores.length === 0) {
        html += `<div style="padding: 1.25rem; text-align: center; color: var(--text-muted);">${isEs
            ? 'No se encontraron ofertas ni enlaces de tienda verificados en este momento.'
            : 'No verified deals or official store links found at this time.'
        }</div>`;
    }

    if (hasLivePcDeals || remainingOfficialStores.length > 0) {
        html += `
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin-top: 15px; border-top: 1px solid var(--border); padding-top: 10px;">
                <span style="font-size: 0.75rem; color: var(--text-muted);">
                    ${(hasLivePcDeals && isConverted)
                        ? (isEs ? `* Otras tiendas convertidas de USD a ${regionInfo.currency} (aprox.)` : `* Other stores converted from USD to ${regionInfo.currency} (approx.)`)
                        : ''}
                </span>
                <span style="font-size: 0.8rem; color: var(--text-muted);">${hasLivePcDeals ? 'Powered by CheapShark, Steam & RAWG' : 'Powered by RAWG'}</span>
            </div>
        `;
    }

    container.innerHTML = html;
}

// --- Initialization ---

function init() {
    // One-time auto-heal for stale cached entries lacking released/tba/storeLinks
    const ENRICHED_VERSION = '3';
    if (localStorage.getItem('gamewiki-enriched-version') !== ENRICHED_VERSION) {
        localStorage.removeItem('gamewiki-enriched');
        localStorage.removeItem('gamewiki_rawg_cache');
        if (typeof clearRAWGCache === 'function') clearRAWGCache();
        localStorage.setItem('gamewiki-enriched-version', ENRICHED_VERSION);
    }

    // Show footer API key button only in local development
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const footerApiBtn = document.getElementById('footer-api-btn');
    if (footerApiBtn && isLocal) {
        footerApiBtn.classList.remove('hidden');
    }

    // Load user preferences from localStorage
    const savedLang = localStorage.getItem('gamewiki-lang');
    if (savedLang) currentState.lang = savedLang;

    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const savedTheme = localStorage.getItem('gamewiki-theme') || (prefersDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-theme', savedTheme);
    currentState.theme = savedTheme;
    updateThemeIcon();
    updateThemeColorMeta(savedTheme);

    currentState.textSize = localStorage.getItem('gamewiki-text-size') || 'standard';
    currentState.contentWidth = localStorage.getItem('gamewiki-content-width') || 'standard';

    // Load favorites from localStorage
    loadFavorites();
    updateFavoritesCount();

    // Load enriched RAWG data
    const savedEnriched = localStorage.getItem('gamewiki-enriched');
    if (savedEnriched) {
        try {
            currentState.enrichedData = JSON.parse(savedEnriched);
        } catch (e) {
            console.error('Failed to load enriched data:', e);
        }
    }

    // Load search history
    loadSearchHistory();

    // Load achievements
    if (typeof loadAchievements === 'function') loadAchievements();

    // Initialize Search Filters
    initializeSearchFilters();

    // Setup Lightbox listeners
    setupLightbox();

    updateUILabels();
    setupEventListeners();
    setupModalListeners(); // Initialize modal handlers
    initPwaInstall();
    syncSettingsUI();

    // Load Discovery games from persistent cache (72h TTL) or API
    currentState.isFetching = true; // Block infinite scroll while initial fetch happens
    fetchDiscoverGames(1, 20, null, currentState.discoverOrdering).then(data => {
        if (data && data.results) {
            currentState.discoveryGames = data.results;
            currentState.discoverPage = 2; // Next page to load
        }
    }).finally(() => {
        currentState.isFetching = false;
        currentState.initialDiscoverDone = true;
        if (currentState.view === 'home') renderHome(currentState.currentGenre, true, true);
    });

    // Check URL params for deep linking
    const urlParams = new URLSearchParams(window.location.search);
    const game = urlParams.get('game');
    const company = urlParams.get('company');

    if (game) {
        navigateToWiki(game, true);
        history.replaceState({ view: 'wiki', id: game }, "", "");
        return;
    }
    if (company) {
        const item = COMPANIES_DATA.find(c => c.id === company);
        if (item) {
            currentState.view = 'wiki';
            currentState.currentId = item.id;
            renderWiki();
            history.replaceState({ view: 'wiki', id: item.id }, "", "");
            return;
        }
    }

    // URL History Handling
    window.onpopstate = function (event) {
        if (event.state) {
            const state = event.state;
            if (state.view === 'home') {
                renderHome(state.genre, true);
            } else if (state.view === 'favorites') {
                renderFavorites(state.collection, true);
            } else if (state.view === 'wiki') {
                navigateToWiki(state.id, true);
            } else if (state.view === 'profile') {
                renderProfile(true);
            }
        } else {
            // Only go home if no state AND no current hash (avoids bug with TOC/anchor links)
            if (!window.location.hash && currentState.view !== 'home') {
                renderHome(null, true);
            }
        }
    };

    renderHome(null, true);
    // Push initial home state
    history.replaceState({ view: 'home', genre: null }, "", "");
}

// ============================================================================
// RAWG API INTEGRATION UTILITIES
// ============================================================================

/**
 * Setup RAWG API - Call this in console to configure your API key
 * Usage: setupRAWG('your-api-key-here')
 */
window.setupRAWG = function (apiKey) {
    if (!apiKey) {
        const key = window.prompt(
            currentState.lang === 'es'
                ? 'Ingresa tu RAWG API Key:\n(Consíguela gratis en rawg.io/apidocs)'
                : 'Enter your RAWG API Key:\n(Get it for free at rawg.io/apidocs)',
            localStorage.getItem('rawg-api-key') || ''
        );
        if (key !== null) {
            localStorage.setItem('rawg-api-key', key);
            location.reload(); // Reload to apply changes
        }
        return;
    }

    localStorage.setItem('rawg-api-key', apiKey);
    console.log('✅ RAWG API configured successfully!');
    console.log('🧪 Test it with: testRAWG()');
};

/**
 * Test RAWG API integration
 */
window.testRAWG = async function () {
    console.log('🧪 Testing RAWG API integration...\n');

    // Test 1: Search for a game
    console.log('Test 1: Searching for "The Witcher 3"...');
    const game = await findGameByName('The Witcher 3');
    if (game) {
        console.log('✅ Found:', game.name);
        console.log('   Rating:', game.rating, '⭐');
        console.log('   Metacritic:', game.metacritic);

        // Test 2: Get screenshots
        console.log('\nTest 2: Fetching screenshots...');
        const screenshots = await getGameScreenshots(game.id, 3);
        console.log('✅ Found', screenshots.length, 'screenshots');
        screenshots.forEach((s, i) => {
            console.log(`   ${i + 1}. ${s.image}`);
        });

        console.log('\n✅ All tests passed!');
        console.log('💡 Try: enrichGameData(GAMES_DATA[0])');
    } else {
        console.log('❌ Test failed. Check your API key.');
    }
};

/**
 * Enrich a single game from your data
 * Usage: enrichSingleGame('elden-ring')
 */
window.enrichSingleGame = async function (gameId) {
    if (!gameId || enrichingGameIds.has(gameId)) return;
    enrichingGameIds.add(gameId);

    try {
        let game = resolveGameById(gameId);

        if (!game) {
            console.log('🔍 Attempting to fetch from RAWG for enrichment:', gameId);
            const rawgId = gameId.replace('rawg-', '');
            const details = await getGameDetails(rawgId);
            if (details) {
                currentState.dynamicDetails[rawgId] = details;
                game = transformRAWGToGame(details);
            } else {
                console.log('❌ Game not found in any cache:', gameId);
                return;
            }
        }

        console.log(`🔍 Enriching: ${game.title}...`);
        const steamId = STEAM_APP_IDS[gameId];
        const [enriched, initialSteamReqs] = await Promise.all([
            enrichGameData(game),
            steamId ? fetchSteamRequirements(steamId) : Promise.resolve(null)
        ]);

        let steamReqs = initialSteamReqs;
        if (!steamReqs && enriched?.rawg?.steamAppId) {
            const releaseInfo = getGameReleaseStatus(game, enriched.rawg);
            const hasRawgPcReqs = Array.isArray(enriched.rawg.platforms) && enriched.rawg.platforms.some(
                p => /\bpc\b/i.test(p?.name || '') && (p?.requirements?.minimum || p?.requirements?.recommended)
            );
            if (releaseInfo.status === 'released' && !hasRawgPcReqs) {
                steamReqs = await fetchSteamRequirements(enriched.rawg.steamAppId);
            }
        }

        if (steamReqs) {
            console.log('✅ Steam requirements found!');
            if (!enriched.rawg) enriched.rawg = {};
            enriched.rawg.steamRequirements = steamReqs;
        }

        if (enriched.rawg) {
            // PERMANENTLY UPDATE STATE
            currentState.enrichedData[gameId] = enriched.rawg;
            try {
                localStorage.setItem('gamewiki-enriched', JSON.stringify(currentState.enrichedData));
            } catch (storageErr) {
                console.warn('⚠️ Could not persist enriched data to localStorage:', storageErr);
            }

            console.log('✅ Enriched successfully!');

            // RE-RENDER CURRENT VIEW SILENTLY (preserves scroll position)
            if (currentState.view === 'home') renderHome(currentState.currentGenre, true, true);
            if (currentState.view === 'wiki' && currentState.currentId === gameId) renderWiki(true);

            return enriched;
        } else {
            console.log('⚠️ Could not enrich this game');
        }
    } finally {
        enrichingGameIds.delete(gameId);
    }
};

/**
 * Enrich all games in batch (with progress)
 * Usage: enrichAllGames()
 */
window.enrichAllGames = async function () {
    const confirm = window.confirm(
        `This will enrich ${GAMES_DATA.length} games with RAWG data.\n\n` +
        `This may take several minutes and use ~${GAMES_DATA.length} API requests.\n\n` +
        `Continue?`
    );

    if (!confirm) return;

    console.log(`🚀 Starting batch enrichment of ${GAMES_DATA.length} games...`);

    const enrichedList = await enrichGamesInBatch(GAMES_DATA, (current, total) => {
        const percent = Math.round((current / total) * 100);
        console.log(`📊 Progress: ${current}/${total} (${percent}%)`);
    });

    // SAVE ALL ENRICHED DATA
    enrichedList.forEach(g => {
        if (g.rawg) currentState.enrichedData[g.id] = g.rawg;
    });
    localStorage.setItem('gamewiki-enriched', JSON.stringify(currentState.enrichedData));

    console.log('\n✅ Batch enrichment complete!');

    // RE-RENDER
    if (currentState.view === 'home') renderHome(currentState.currentGenre);

    return enrichedList;
};

/**
 * Show RAWG cache stats
 */
window.rawgStats = function () {
    const stats = getRAWGCacheStats();
    console.log('📊 RAWG Cache Statistics:');
    console.log('   Cached entries:', stats.entries);
    console.log('   Cache expiry:', stats.expiryHours, 'hours');
    console.log('\n💡 Clear cache with: clearRAWGCache()');
};

/**
 * Display help for RAWG integration
 */
window.rawgHelp = function () {
    console.log('🎮 RAWG API Integration - Quick Guide\n');
    console.log('📝 Setup:');
    console.log('   setupRAWG()              - Show setup instructions');
    console.log('   setupRAWG("api-key")     - Configure your API key\n');
    console.log('🧪 Testing:');
    console.log('   testRAWG()               - Test API connection\n');
    console.log('🔧 Enrichment:');
    console.log('   enrichSingleGame("id")   - Enrich one game');
    console.log('   enrichAllGames()         - Enrich all games (batch)\n');
    console.log('📊 Utilities:');
    console.log('   rawgStats()              - Show cache statistics');
    console.log('   clearRAWGCache()         - Clear cached data\n');
    console.log('💡 Get started: setupRAWG()');
};

// Show help on load if API key not configured
if (!localStorage.getItem('rawg-api-key')) {
    console.log('');
    console.log('🎮 RAWG API Integration Available!');
    console.log('💡 Type: rawgHelp() for instructions');
    console.log('');
}

/**
 * Native Share Integration
 */
window.shareGame = async (id, title) => {
    const isCompany = COMPANIES_DATA.some(c => c.id === id);
    const paramName = isCompany ? 'company' : 'game';
    const url = `${window.location.origin}${window.location.pathname}?${paramName}=${encodeURIComponent(id)}`;
    const shareData = {
        title: `GameWiki: ${title}`,
        text: currentState.lang === 'es'
            ? `¡Mira este juego en GameWiki: ${title}!`
            : `Check out this game on GameWiki: ${title}!`,
        url: url
    };

    try {
        if (navigator.share) {
            await navigator.share(shareData);
            showToast(currentState.lang === 'es' ? '¡Compartido!' : 'Shared!', 'success');
        } else {
            await navigator.clipboard.writeText(url);
            showToast(currentState.lang === 'es' ? 'Enlace copiado al portapapeles' : 'Link copied to clipboard', 'info');
        }
    } catch (err) {
        // User cancelled share
        if (err.name !== 'AbortError') console.error('Error sharing:', err);
    }
};

/**
 * Pull to Refresh Logic
 */
function initPullToRefresh() {
    let touchStart = 0;
    const indicator = document.getElementById('pull-refresh');
    if (!indicator) return;
    const threshold = 150;

    window.addEventListener('touchstart', (e) => {
        if (window.scrollY <= 10) {
            touchStart = e.touches[0].clientY;
        } else {
            touchStart = 0;
        }
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (window.scrollY <= 10 && touchStart > 0) {
            const pullDistance = e.touches[0].clientY - touchStart;
            if (pullDistance > 20) {
                indicator.classList.add('active');
                indicator.style.height = `${Math.min(pullDistance * 0.4, 80)}px`;
                const progress = Math.min(pullDistance / threshold, 1);
                indicator.querySelector('svg').style.transform = `rotate(${progress * 360}deg)`;
            }
        }
    }, { passive: true });

    window.addEventListener('touchend', () => {
        const currentHeight = parseInt(indicator.style.height) || 0;
        if (currentHeight >= 50) {
            indicator.classList.add('refreshing');
            indicator.style.height = '60px';

            // Trigger Refresh (Simulation or Real)
            setTimeout(() => {
                if (currentState.view === 'home') {
                    renderHome(currentState.currentGenre);
                } else if (currentState.view === 'wiki') {
                    renderWiki();
                }

                showToast(currentState.lang === 'es' ? 'Contenido actualizado' : 'Content updated', 'info');

                setTimeout(() => {
                    indicator.classList.remove('active', 'refreshing');
                    indicator.style.height = '0';
                    touchStart = 0;
                }, 500);
            }, 800);
        } else {
            indicator.classList.remove('active');
            indicator.style.height = '0';
            touchStart = 0;
        }
    });
}

// --- Unified Settings & PWA Installability ---
let deferredInstallPrompt = null;

function restoreMobileNavForView() {
    if (currentState.view === 'home') updateMobileBottomNav('home');
    else if (currentState.view === 'favorites') updateMobileBottomNav('favorites');
    else if (currentState.view === 'profile') updateMobileBottomNav('profile');
    else updateMobileBottomNav('');
}

function openSettingsModal() {
    if (!el.settingsModal) return;
    syncSettingsUI();
    updateMobileBottomNav('settings');
    el.settingsModal.classList.remove('hidden');
    void el.settingsModal.offsetWidth;
    el.settingsModal.classList.add('visible');
}

function closeSettingsModal() {
    if (!el.settingsModal) return;
    el.settingsModal.classList.remove('visible');
    setTimeout(() => {
        el.settingsModal.classList.add('hidden');
        restoreMobileNavForView();
    }, 300);
}

function syncSettingsUI() {
    if (!el.settingsModal) return;
    const activeTheme = document.documentElement.getAttribute('data-theme') || currentState.theme || 'dark';
    el.settingsModal.querySelectorAll('[data-setting-theme]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.settingTheme === activeTheme);
    });
    el.settingsModal.querySelectorAll('[data-setting-lang]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.settingLang === currentState.lang);
    });
    el.settingsModal.querySelectorAll('[data-setting-text-size]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.settingTextSize === (currentState.textSize || 'standard'));
    });
    el.settingsModal.querySelectorAll('[data-setting-width]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.settingWidth === (currentState.contentWidth || 'standard'));
    });

    const regionSelect = document.getElementById('settings-region-select');
    if (regionSelect && typeof LATAM_REGIONS !== 'undefined') {
        if (regionSelect.options.length === 0) {
            Object.values(LATAM_REGIONS).forEach(r => {
                const opt = document.createElement('option');
                opt.value = r.cc;
                opt.textContent = r.label;
                regionSelect.appendChild(opt);
            });
        }
        regionSelect.value = getUserCountryCode();
    }

    updatePwaInstallUI();
}

function isStandaloneMode() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true;
}

function isIosDevice() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent || '');
}

function hideInstallBanner() {
    if (el.pwaInstallBanner) {
        el.pwaInstallBanner.classList.add('hidden');
    }
}

function maybeShowInstallBanner() {
    if (!el.pwaInstallBanner || isStandaloneMode()) return;
    const dismissedAt = parseInt(localStorage.getItem('gamewiki-pwa-dismissed-at') || '0', 10);
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    if (dismissedAt && (Date.now() - dismissedAt) < sevenDaysMs) return;

    if (deferredInstallPrompt || (isIosDevice() && window.innerWidth <= 768)) {
        el.pwaInstallBanner.classList.remove('hidden');
    }
}

function updatePwaInstallUI() {
    const t = UI_TEXT[currentState.lang];
    const standalone = isStandaloneMode();
    const ios = isIosDevice();

    if (el.installPwaBtn) {
        const showHeaderBtn = !standalone && (!!deferredInstallPrompt || ios);
        el.installPwaBtn.classList.toggle('hidden', !showHeaderBtn);
    }

    const statusEl = document.getElementById('settings-pwa-status');
    const installBtn = document.getElementById('settings-install-btn');
    const iosGuide = document.getElementById('ios-install-guide');

    if (!statusEl || !installBtn || !iosGuide) return;

    if (standalone) {
        statusEl.textContent = t.appInstalled;
        installBtn.classList.add('hidden');
        iosGuide.classList.add('hidden');
    } else if (deferredInstallPrompt) {
        statusEl.textContent = t.pwaReadyDesc;
        installBtn.textContent = t.installApp;
        installBtn.disabled = false;
        installBtn.classList.remove('hidden');
        iosGuide.classList.add('hidden');
    } else if (ios) {
        statusEl.textContent = t.pwaIosDesc;
        installBtn.classList.add('hidden');
        iosGuide.classList.remove('hidden');
    } else {
        statusEl.textContent = t.pwaGenericDesc;
        installBtn.textContent = t.installApp;
        installBtn.disabled = true;
        installBtn.classList.remove('hidden');
        iosGuide.classList.add('hidden');
    }
}

async function triggerPwaInstall() {
    if (deferredInstallPrompt) {
        try {
            deferredInstallPrompt.prompt();
            const choice = await deferredInstallPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
                hideInstallBanner();
            }
        } catch (err) {
            console.warn('PWA install prompt error:', err);
        } finally {
            deferredInstallPrompt = null;
            updatePwaInstallUI();
        }
    } else {
        openSettingsModal();
        const iosGuide = document.getElementById('ios-install-guide');
        if (isIosDevice() && iosGuide && !isStandaloneMode()) {
            setTimeout(() => iosGuide.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 150);
        }
    }
}

function initPwaInstall() {
    window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        deferredInstallPrompt = e;
        updatePwaInstallUI();
        maybeShowInstallBanner();
    });

    window.addEventListener('appinstalled', () => {
        deferredInstallPrompt = null;
        hideInstallBanner();
        updatePwaInstallUI();
        showToast(
            currentState.lang === 'es' ? '¡GameWiki instalada correctamente!' : 'GameWiki installed successfully!',
            'success'
        );
    });

    updatePwaInstallUI();
    if (isIosDevice() && !isStandaloneMode()) {
        maybeShowInstallBanner();
    }
}

init();

// Initialize Mobile features
initPullToRefresh();

// Connectivity Monitor
window.addEventListener('online', () => showToast(currentState.lang === 'es' ? 'Conexión restablecida' : 'Connection restored', 'success'));
window.addEventListener('offline', () => showToast(currentState.lang === 'es' ? 'Modo sin conexión' : 'Offline mode', 'info'));

// PWA: Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('🚀 GameWiki: PWA Service Worker Registered!'))
            .catch(err => console.log('⚠️ GameWiki: PWA Registration Failed', err));
    });
}

