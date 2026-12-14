// --- Advanced Search Functions ---
function loadSearchHistory() {
    const saved = localStorage.getItem('gamewiki-search-history');
    if (saved) {
        try {
            currentState.searchHistory = JSON.parse(saved);
        } catch (e) {
            console.error('Failed to load search history:', e);
        }
    }
}

function saveSearchHistory() {
    localStorage.setItem('gamewiki-search-history', JSON.stringify(currentState.searchHistory));
}

function addToSearchHistory(query) {
    if (!query || query.trim().length < 2) return;

    // Remove duplicates and add to beginning
    currentState.searchHistory = currentState.searchHistory.filter(q => q !== query);
    currentState.searchHistory.unshift(query);

    // Keep only last 10 searches
    currentState.searchHistory = currentState.searchHistory.slice(0, 10);
    saveSearchHistory();
}

function clearSearchHistory() {
    currentState.searchHistory = [];
    saveSearchHistory();
}

function removeFromSearchHistory(query) {
    currentState.searchHistory = currentState.searchHistory.filter(q => q !== query);
    saveSearchHistory();
}
