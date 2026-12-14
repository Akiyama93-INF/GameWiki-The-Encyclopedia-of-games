// Vercel Serverless Function Proxy for Steam Store API
module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'public, max-age=3600');

    const { appids, cc = 'US', filters = '' } = req.query || {};

    if (!appids || !/^\d+$/.test(String(appids))) {
        return res.status(400).json({ error: 'Valid numeric appids parameter is required' });
    }

    const searchParams = new URLSearchParams({
        appids: String(appids),
        cc: String(cc).slice(0, 5)
    });
    if (filters) {
        searchParams.set('filters', String(filters));
    }

    const targetUrl = `https://store.steampowered.com/api/appdetails?${searchParams.toString()}`;

    try {
        const response = await fetch(targetUrl);
        if (!response.ok) {
            return res.status(response.status).json({ error: `Steam API error: ${response.statusText}` });
        }

        const data = await response.json();
        return res.status(200).json(data);
    } catch (error) {
        return res.status(500).json({ error: 'Error connecting to Steam Store API' });
    }
};
