// Netlify Serverless Function Proxy for Steam Store API
exports.handler = async function (event) {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600'
    };

    const { appids, cc = 'US', filters = '' } = event.queryStringParameters || {};

    if (!appids || !/^\d+$/.test(String(appids))) {
        return {
            statusCode: 400,
            headers,
            body: JSON.stringify({ error: 'Valid numeric appids parameter is required' })
        };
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
            return {
                statusCode: response.status,
                headers,
                body: JSON.stringify({ error: `Steam API error: ${response.status} ${response.statusText}` })
            };
        }

        const data = await response.json();
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(data)
        };
    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Error connecting to Steam Store API' })
        };
    }
};
