/**
 * RAWG API Integration Module
 * Provides functions to fetch game data, screenshots, and metadata from RAWG.io
 * 
 * Free tier: 20,000 requests/month
 * Documentation: https://api.rawg.io/docs/
 */

// ============================================================================
// CONFIGURATION
// ============================================================================

const RAWG_CONFIG = {
    baseUrl: 'https://api.rawg.io/api', // Direct API access
    cache: new Map(),
    persistentCache: {}, // Loaded from localStorage
    cacheExpiry: 1000 * 60 * 60 * 72, // 72 hours
    persistentKey: 'gamewiki_rawg_cache'
};

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

/**
 * Load cache from localStorage
 */
function loadPersistentCache() {
    const saved = localStorage.getItem(RAWG_CONFIG.persistentKey);
    if (saved) {
        try {
            RAWG_CONFIG.persistentCache = JSON.parse(saved);
            console.log('📦 Persistent cache loaded:', Object.keys(RAWG_CONFIG.persistentCache).length, 'items');
        } catch (e) {
            console.error('Failed to load persistent cache:', e);
            RAWG_CONFIG.persistentCache = {};
        }
    }
}

/**
 * Save current persistent cache to localStorage safely
 */
function savePersistentCache() {
    try {
        localStorage.setItem(RAWG_CONFIG.persistentKey, JSON.stringify(RAWG_CONFIG.persistentCache));
    } catch (e) {
        console.warn('⚠️ Persistent cache storage limit reached, pruning oldest entries...');
        try {
            const entries = Object.entries(RAWG_CONFIG.persistentCache)
                .sort((a, b) => (a[1]?.timestamp || 0) - (b[1]?.timestamp || 0));
            const half = Math.ceil(entries.length / 2);
            RAWG_CONFIG.persistentCache = Object.fromEntries(entries.slice(half));
            localStorage.setItem(RAWG_CONFIG.persistentKey, JSON.stringify(RAWG_CONFIG.persistentCache));
        } catch (retryError) {
            console.warn('⚠️ Clearing persistent RAWG cache after storage failure:', retryError);
            RAWG_CONFIG.persistentCache = {};
            try {
                localStorage.removeItem(RAWG_CONFIG.persistentKey);
            } catch (_) {}
        }
    }
}

/**
 * Get cached data if available and not expired
 */
function getCachedData(key) {
    const now = Date.now();

    // 1. Check in-memory session cache
    const cached = RAWG_CONFIG.cache.get(key);
    if (cached) {
        if (now - cached.timestamp < RAWG_CONFIG.cacheExpiry) {
            return cached.data;
        }
        RAWG_CONFIG.cache.delete(key);
    }

    // 2. Check persistent cache (with TTL and legacy validation)
    const persistentEntry = RAWG_CONFIG.persistentCache[key];
    if (persistentEntry) {
        if (
            persistentEntry.timestamp &&
            persistentEntry.data !== undefined &&
            now - persistentEntry.timestamp < RAWG_CONFIG.cacheExpiry
        ) {
            return persistentEntry.data;
        }
        delete RAWG_CONFIG.persistentCache[key];
        savePersistentCache();
    }

    return null;
}

/**
 * Cache data with timestamp
 */
function setCachedData(key, data, persistent = false) {
    const now = Date.now();

    // Save to session cache
    RAWG_CONFIG.cache.set(key, {
        data,
        timestamp: now
    });

    // Save to persistent cache if requested
    if (persistent) {
        RAWG_CONFIG.persistentCache[key] = {
            data,
            timestamp: now
        };
        savePersistentCache();
    }
}

/**
 * Clear all cached RAWG data
 */
function clearRAWGCache() {
    RAWG_CONFIG.cache.clear();
    RAWG_CONFIG.persistentCache = {};
    localStorage.removeItem(RAWG_CONFIG.persistentKey);
    console.log('🧹 RAWG Cache cleared successfully!');
}

// Expose to window for console usage
window.clearRAWGCache = clearRAWGCache;

// ============================================================================
// API REQUEST HELPERS
// ============================================================================

/**
 * Make a request to RAWG API via the Netlify Proxy
 * @param {string} endpoint - API endpoint (e.g., '/games')
 * @param {object} params - Query parameters
 * @param {boolean} persistent - Whether to cache result in localStorage
 * @returns {Promise<object>} API response data
 */
async function rawgRequest(endpoint, params = {}, persistent = false) {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const apiKey = localStorage.getItem('rawg-api-key');

    let url;

    // Use serverless proxy in production, or if no local API key is found
    // Supports Vercel (/api/rawg) and Netlify (/.netlify/functions/rawg)
    if (!isLocal || !apiKey) {
        const proxyPath = window.location.hostname.includes('vercel.app')
            ? '/api/rawg'
            : '/.netlify/functions/rawg';
        url = new URL(proxyPath, window.location.origin);
        url.searchParams.append('endpoint', endpoint);
        // Add other params
        Object.keys(params).forEach(key => {
            if (params[key] !== null && params[key] !== undefined) {
                url.searchParams.append(key, params[key]);
            }
        });
    } else {
        // Direct API call for local development with an API key
        url = new URL(RAWG_CONFIG.baseUrl + endpoint);
        url.searchParams.append('key', apiKey);
        Object.keys(params).forEach(key => {
            if (params[key] !== null && params[key] !== undefined) {
                url.searchParams.append(key, params[key]);
            }
        });
    }

    // Check cache
    const cacheKey = url.toString();
    const cached = getCachedData(cacheKey);
    if (cached) {
        console.log('📦 Using cached data for:', endpoint);
        return cached;
    }

    try {
        console.log(isLocal && apiKey ? '🌐 Fetching directly from RAWG:' : '🌐 Fetching via Serverless Proxy:', endpoint);
        const response = await fetch(url);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error || `Request error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        if (data && !data.error && !data.detail) {
            setCachedData(cacheKey, data, persistent);
        } else {
            throw new Error(data?.error || data?.detail || 'Invalid RAWG API payload');
        }
        return data;

    } catch (error) {
        console.error('❌ Request failed:', error);

        // If proxy fails and we have a local key, try direct as fallback
        if (!isLocal && apiKey && !endpoint.startsWith('https')) {
            console.log('🔄 Attempting direct fallback...');
            const fallbackUrl = new URL(RAWG_CONFIG.baseUrl + endpoint);
            fallbackUrl.searchParams.append('key', apiKey);
            Object.keys(params).forEach(key => {
                if (params[key] !== null && params[key] !== undefined) {
                    fallbackUrl.searchParams.append(key, params[key]);
                }
            });
            return await rawgRequestDirect(fallbackUrl, cacheKey, persistent);
        }

        return null;
    }
}

/**
 * Direct fallback for RAWG requests
 */
async function rawgRequestDirect(url, cacheKey, persistent) {
    try {
        const response = await fetch(url);
        if (!response.ok) return null;
        const data = await response.json();
        if (data && !data.error && !data.detail) {
            setCachedData(cacheKey, data, persistent);
        }
        return data;
    } catch (e) {
        return null;
    }
}

// ============================================================================
// GAME SEARCH & DETAILS
// ============================================================================

/**
 * Get popular games (Discovery), optionally filtered by RAWG genre slug and ordering
 * @param {number} page - Page number
 * @param {number} pageSize - Games per page
 * @param {string|null} genreSlug - Optional RAWG genre slug (e.g., 'action', 'role-playing-games-rpg')
 * @param {string} ordering - RAWG ordering ('-added', '-metacritic', '-released')
 * @returns {Promise<object>} RAWG response with games array
 */
async function fetchDiscoverGames(page = 1, pageSize = 20, genreSlug = null, ordering = '-added') {
    const todayStr = new Date().toISOString().split('T')[0];
    const params = {
        page: page,
        page_size: pageSize,
        ordering: ordering || '-added',
        dates: `2010-01-01,${todayStr}`
    };
    if (ordering === '-metacritic') {
        params.metacritic = '75,100';
    }
    if (genreSlug) {
        params.genres = genreSlug;
    }

    const data = await rawgRequest('/games', params, true); // Persistent cache for lists
    return data;
}

/**
 * Search for games by name
 * @param {string} query - Game name to search
 * @param {number} pageSize - Number of results (default: 10)
 * @returns {Promise<Array>} Array of game objects
 */
async function searchGames(query, pageSize = 10) {
    const data = await rawgRequest('/games', {
        search: query,
        page_size: pageSize
    });

    return data?.results || [];
}

/**
 * Get detailed game information by ID
 * @param {number|string} gameId - RAWG game ID or slug
 * @returns {Promise<object>} Game details
 */
async function getGameDetails(gameId) {
    return await rawgRequest(`/games/${gameId}`, {}, true); // Cache details personally
}

/**
 * Fetch games catalog for a developer/company by name
 * @param {string} companyName - Developer or studio name
 * @param {number} page - Page number
 * @param {number} pageSize - Results per page
 * @returns {Promise<{developer: object|null, results: Array, hasMore: boolean}>}
 */
async function getGamesByDeveloper(companyName, page = 1, pageSize = 18) {
    if (!companyName) return { developer: null, results: [], hasMore: false };

    const devRes = await rawgRequest('/developers', { search: companyName, page_size: 5 }, true);
    const devCandidates = devRes?.results || [];

    const lowerTarget = companyName.toLowerCase().trim();
    const pickBest = (list) =>
        list.find(d => d.name.toLowerCase().trim() === lowerTarget) ||
        [...list].sort((a, b) => (b.games_count || 0) - (a.games_count || 0))[0] ||
        null;

    let dev = pickBest(devCandidates);
    let filterKey = 'developers';

    if (!dev) {
        const pubRes = await rawgRequest('/publishers', { search: companyName, page_size: 5 }, true);
        dev = pickBest(pubRes?.results || []);
        filterKey = 'publishers';
    }

    if (!dev) {
        return { developer: null, results: [], hasMore: false };
    }

    const gamesRes = await rawgRequest('/games', {
        [filterKey]: dev.id,
        ordering: '-added',
        page,
        page_size: pageSize
    }, true);

    return {
        developer: dev,
        results: gamesRes?.results || [],
        hasMore: Boolean(gamesRes?.next)
    };
}

/**
 * Normalize a game title for reliable comparison
 * @param {string} title
 * @returns {string}
 */
function normalizeGameTitle(title) {
    return String(title || '')
        .toLowerCase()
        .replace(/\s*\([^)]*\)\s*/g, ' ') // strip (2018), (Remake), etc.
        .replace(/\.+$/, '')
        .replace(/[:\-–—'"`´’.,!?]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

/**
 * Score a RAWG candidate against target title and release year
 */
function scoreRAWGCandidate(candidate, targetNorm, targetYear) {
    if (!candidate || !candidate.name) return -999;
    const candNorm = normalizeGameTitle(candidate.name);
    let score = 0;

    // 1. Title similarity
    if (candNorm === targetNorm) {
        score += 100;
    } else if (candNorm.startsWith(targetNorm) || targetNorm.startsWith(candNorm)) {
        score += 65;
    } else if (candNorm.includes(targetNorm) || targetNorm.includes(candNorm)) {
        score += 35;
    }

    // 2. Release year proximity
    if (targetYear && candidate.released) {
        const candYear = parseInt(String(candidate.released).split('-')[0], 10);
        if (!Number.isNaN(candYear)) {
            const diff = Math.abs(candYear - targetYear);
            if (diff === 0) score += 60;
            else if (diff === 1) score += 35;
            else if (diff === 2) score += 10;
            else if (diff >= 5) score -= 35;
        }
    }

    // 3. Popularity & quality signal (prevents obscure 0-rating fan games from winning)
    const added = candidate.added || 0;
    score += Math.min(55, Math.log10(added + 1) * 16);
    if (candidate.metacritic) score += 15;
    if ((candidate.ratings_count || 0) >= 50) score += 10;

    return score;
}

/**
 * Find game by smart scoring (title + release year + popularity)
 * @param {string} gameName - Name of the game
 * @param {string|null} releaseDate - Optional YYYY-MM-DD release date
 * @returns {Promise<object|null>} Best matching game or null
 */
async function findGameByName(gameName, releaseDate = null) {
    const cleanQuery = String(gameName || '')
        .replace(/\s*\([^)]*\)\s*/g, ' ')
        .replace(/\.+$/, '')
        .trim() || gameName;

    let data = await rawgRequest('/games', {
        search: cleanQuery,
        search_precise: true,
        page_size: 15
    });
    let results = data?.results || [];

    if (results.length === 0) {
        results = await searchGames(cleanQuery, 15);
    }

    if (!results || results.length === 0) {
        console.log(`❌ No results found for: ${gameName}`);
        return null;
    }

    const targetNorm = normalizeGameTitle(gameName);
    const targetYear = releaseDate ? parseInt(String(releaseDate).split('-')[0], 10) : null;

    const ranked = [...results]
        .map(candidate => ({
            candidate,
            score: scoreRAWGCandidate(candidate, targetNorm, Number.isNaN(targetYear) ? null : targetYear)
        }))
        .sort((a, b) => b.score - a.score);

    const best = ranked[0].candidate;
    console.log(`✅ Matched "${gameName}" -> "${best.name}" (${best.released || 'N/A'}, score: ${ranked[0].score.toFixed(1)})`);
    return best;
}

// ============================================================================
// SCREENSHOTS & MEDIA
// ============================================================================

/**
 * Get screenshots for a game
 * @param {number} gameId - RAWG game ID
 * @param {number} count - Number of screenshots to fetch
 * @returns {Promise<Array>} Array of screenshot objects
 */
async function getGameScreenshots(gameId, count = 6) {
    const data = await rawgRequest(`/games/${gameId}/screenshots`, {
        page_size: count
    }, true);

    return data?.results || [];
}

/**
 * Get game trailers/videos
 * @param {number} gameId - RAWG game ID
 * @returns {Promise<Array>} Array of video objects
 */
async function getGameTrailers(gameId) {
    const data = await rawgRequest(`/games/${gameId}/movies`, {}, true);
    return data?.results || [];
}

// ============================================================================
// GAME SERIES & DLC
// ============================================================================

/**
 * Get games in the same series
 * @param {number} gameId - RAWG game ID
 * @returns {Promise<Array>} Array of related games
 */
async function getGameSeries(gameId) {
    const data = await rawgRequest(`/games/${gameId}/game-series`, {}, true);
    return data?.results || [];
}

/**
 * Get DLC and additions for a game
 * @param {number} gameId - RAWG game ID
 * @returns {Promise<Array>} Array of DLC/additions
 */
async function getGameDLC(gameId) {
    const data = await rawgRequest(`/games/${gameId}/additions`, {}, true);
    return data?.results || [];
}

// Canonical RAWG store catalog (store_id -> metadata)
const RAWG_STORE_CATALOG = {
    1: { name: 'Steam', slug: 'steam', category: 'pc', brand: 'steam' },
    2: { name: 'Xbox Store', slug: 'xbox-store', category: 'console', brand: 'xbox' },
    3: { name: 'PlayStation Store', slug: 'playstation-store', category: 'console', brand: 'ps' },
    4: { name: 'App Store', slug: 'apple-appstore', category: 'mobile', brand: 'mobile' },
    5: { name: 'GOG', slug: 'gog', category: 'pc', brand: 'pc' },
    6: { name: 'Nintendo Store', slug: 'nintendo', category: 'console', brand: 'nintendo' },
    7: { name: 'Xbox 360 Store', slug: 'xbox360', category: 'console', brand: 'xbox' },
    8: { name: 'Google Play', slug: 'google-play', category: 'mobile', brand: 'mobile' },
    9: { name: 'itch.io', slug: 'itch', category: 'pc', brand: 'pc' },
    11: { name: 'Epic Games', slug: 'epic-games', category: 'pc', brand: 'pc' }
};

function isValidHttpUrl(url) {
    return typeof url === 'string' && /^https?:\/\//i.test(url.trim());
}

/**
 * Extract Steam App ID from RAWG store links array
 * @param {Array} storeLinks
 * @returns {string|null}
 */
function extractSteamAppIdFromStores(storeLinks) {
    if (!Array.isArray(storeLinks)) return null;
    for (const store of storeLinks) {
        if (!store || typeof store.url !== 'string') continue;
        const match = store.url.match(/store\.steampowered\.com\/app\/(\d+)/i);
        if (match && match[1]) return match[1];
    }
    return null;
}

window.extractSteamAppIdFromStores = extractSteamAppIdFromStores;

/**
 * Get official verified store links for a game from RAWG
 * @param {number|string} gameId - RAWG game ID or slug
 * @returns {Promise<Array>} Array of { storeId, name, slug, category, brand, url }
 */
async function getGameStores(gameId) {
    if (!gameId) return [];
    const data = await rawgRequest(`/games/${gameId}/stores`, {}, true);
    const results = data?.results || [];
    const seenUrls = new Set();

    return results
        .map(entry => {
            const storeId = Number(entry?.store_id);
            const meta = RAWG_STORE_CATALOG[storeId];
            const url = typeof entry?.url === 'string' ? entry.url.trim() : '';
            if (!meta || !isValidHttpUrl(url) || seenUrls.has(url)) return null;
            seenUrls.add(url);
            return {
                storeId,
                name: meta.name,
                slug: meta.slug,
                category: meta.category,
                brand: meta.brand,
                url
            };
        })
        .filter(Boolean);
}

window.getGameStores = getGameStores;

/**
 * Get achievements for a game
 * @param {number} gameId - RAWG game ID
 * @returns {Promise<Array>} Array of achievements
 */
async function getGameAchievements(gameId) {
    const data = await rawgRequest(`/games/${gameId}/achievements`, { page_size: 20 }, true);
    return data?.results || [];
}

// ============================================================================
// ENRICH EXISTING GAME DATA
// ============================================================================

/**
 * Enrich a game object with RAWG data
 * @param {object} game - Your existing game object
 * @returns {Promise<object>} Enriched game object
 */
async function enrichGameData(game) {
    try {
        let rawgId = game.rawgId;
        let slug = null;

        // If we don't have a specific ID, we search by name
        if (!rawgId) {
            const rawgGame = await findGameByName(game.title, game.releaseDate);
            if (!rawgGame) {
                console.log(`⚠️ Could not enrich: ${game.title}`);
                return game;
            }
            rawgId = rawgGame.id;
            slug = rawgGame.slug;
        }

        // Fetch full details, screenshots, and official store links in parallel
        const [details, screenshots, storeLinksRaw] = await Promise.all([
            getGameDetails(rawgId),
            getGameScreenshots(rawgId, 6),
            getGameStores(rawgId)
        ]);
        if (!details) return game;

        // Build verified storeLinks (only entries with real URLs from RAWG)
        const storeLinks = Array.isArray(storeLinksRaw) ? [...storeLinksRaw] : [];
        const steamAppId = extractSteamAppIdFromStores(storeLinks);

        // Create enriched game object (always persist numeric details.id for downstream endpoints)
        const resolvedId = details.id || rawgId;
        const enriched = {
            ...game,
            rawg: {
                id: resolvedId,
                slug: details?.slug || slug,
                released: details?.released || null,
                tba: Boolean(details?.tba),
                rating: details?.rating,
                ratingsCount: details?.ratings_count,
                metacritic: details?.metacritic,
                playtime: details?.playtime,
                esrbRating: details?.esrb_rating?.name,
                screenshots: screenshots.map(s => ({
                    id: s.id,
                    image: s.image,
                    thumbnail: s.image.replace('/media/', '/media/resize/640/-/')
                })),
                platforms: details?.platforms?.map(p => ({
                    name: p.platform.name,
                    requirements: p.requirements || null
                })) || [],
                stores: details.stores?.map(s => s.store.name) || [],
                storeLinks,
                steamAppId,
                tags: details.tags?.slice(0, 5).map(t => t.name) || [],
                website: details?.website,
                reddit: details?.reddit_url,
                description: details?.description_raw,
                clip: details?.clip,
            }
        };

        console.log(`✅ Enriched: ${game.title}`);
        return enriched;

    } catch (error) {
        console.error(`❌ Error enriching ${game.title}:`, error);
        return game;
    }
}

/**
 * Enrich multiple games in batch
 * @param {Array} games - Array of game objects
 * @param {Function} onProgress - Progress callback (current, total)
 * @returns {Promise<Array>} Array of enriched games
 */
async function enrichGamesInBatch(games, onProgress = null) {
    const enriched = [];
    const total = games.length;

    console.log(`🚀 Starting batch enrichment of ${total} games...`);

    for (let i = 0; i < games.length; i++) {
        const game = games[i];
        const enrichedGame = await enrichGameData(game);
        enriched.push(enrichedGame);

        if (onProgress) {
            onProgress(i + 1, total);
        }

        // Rate limiting: wait 100ms between requests
        if (i < games.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    console.log(`✅ Batch enrichment complete: ${enriched.length}/${total} games`);
    return enriched;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get high-quality cover image URL
 * @param {object} rawgGame - RAWG game object
 * @param {string} size - Image size: 'original', 'large', 'medium', 'small'
 * @returns {string} Image URL
 */
function getCoverImage(rawgGame, size = 'large') {
    if (!rawgGame?.background_image) return null;

    const sizeMap = {
        original: rawgGame.background_image,
        large: rawgGame.background_image.replace('/media/', '/media/resize/1280/-/'),
        medium: rawgGame.background_image.replace('/media/', '/media/resize/640/-/'),
        small: rawgGame.background_image.replace('/media/', '/media/resize/420/-/')
    };

    return sizeMap[size] || sizeMap.large;
}

// ============================================================================
// WIKIPEDIA SUMMARY INTEGRATION (MULTILINGUAL FALLBACK)
// ============================================================================

const WIKI_SUMMARY_CACHE = new Map();

/**
 * Fetch a real localized game summary from Wikipedia (ES or EN)
 * @param {string} gameTitle - Title of the game
 * @param {string} lang - 'es' or 'en'
 * @returns {Promise<{extract: string, url: string|null, title: string}|null>}
 */
async function fetchWikipediaSummary(gameTitle, lang = 'es') {
    if (!gameTitle) return null;
    const targetLang = lang === 'en' ? 'en' : 'es';
    const cacheKey = `${targetLang}:${gameTitle.toLowerCase()}`;
    if (WIKI_SUMMARY_CACHE.has(cacheKey)) {
        return WIKI_SUMMARY_CACHE.get(cacheKey);
    }

    try {
        const searchTerm = `${gameTitle} ${targetLang === 'es' ? 'videojuego' : 'video game'}`;
        const searchUrl = `https://${targetLang}.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchTerm)}&srlimit=3&format=json&origin=*`;
        const searchRes = await fetch(searchUrl);
        if (!searchRes.ok) {
            WIKI_SUMMARY_CACHE.set(cacheKey, null);
            return null;
        }
        const searchData = await searchRes.json();
        const results = searchData?.query?.search || [];
        if (results.length === 0) {
            WIKI_SUMMARY_CACHE.set(cacheKey, null);
            return null;
        }

        const normalizedTarget = gameTitle.toLowerCase().replace(/[^a-z0-9]/g, '');
        const bestMatch = results.find(r => {
            const normalizedResult = r.title.toLowerCase().replace(/[^a-z0-9]/g, '');
            return normalizedResult.includes(normalizedTarget) || normalizedTarget.includes(normalizedResult);
        }) || results[0];

        const summaryUrl = `https://${targetLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestMatch.title)}`;
        const summaryRes = await fetch(summaryUrl);
        if (!summaryRes.ok) {
            WIKI_SUMMARY_CACHE.set(cacheKey, null);
            return null;
        }
        const summary = await summaryRes.json();

        if (!summary || summary.type === 'disambiguation' || !summary.extract || summary.extract.length <= 40) {
            WIKI_SUMMARY_CACHE.set(cacheKey, null);
            return null;
        }

        const result = {
            extract: summary.extract,
            url: summary.content_urls?.desktop?.page || null,
            title: summary.title
        };
        WIKI_SUMMARY_CACHE.set(cacheKey, result);
        return result;
    } catch (error) {
        console.warn('Wikipedia summary fetch failed:', error);
        WIKI_SUMMARY_CACHE.set(cacheKey, null);
        return null;
    }
}

window.fetchWikipediaSummary = fetchWikipediaSummary;

/**
 * Filter out obscure/underground games from the main Home feed
 * (Underground titles remain searchable via Search)
 */
function isMainstreamCatalogGame(rawgGame) {
    if (!rawgGame) return false;
    return (
        (rawgGame.added || 0) >= 80 ||
        (rawgGame.ratings_count || 0) >= 20 ||
        (rawgGame.metacritic || 0) >= 70
    );
}

window.isMainstreamCatalogGame = isMainstreamCatalogGame;

/**
 * Get cache statistics
 */
function getRAWGCacheStats() {
    return {
        entries: RAWG_CONFIG.cache.size,
        persistentEntries: Object.keys(RAWG_CONFIG.persistentCache).length,
        expiryHours: RAWG_CONFIG.cacheExpiry / (1000 * 60 * 60)
    };
}

// Initialize cache on load
loadPersistentCache();

// ============================================================================
// EXPORTS
// ============================================================================

// No auto-load needed for proxy
