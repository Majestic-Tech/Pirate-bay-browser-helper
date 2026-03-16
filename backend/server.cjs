const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');

const app = express();
app.use(cors()); // Allow Android WebView to talk to this localhost API

// Mock PirateBay/1337x Scraper Endpoint
app.get('/api/search/:query', async (req, res) => {
    const query = req.params.query;
    console.log(`[+] Mobile proxy routing search for: ${query}`);

    try {
        // In a real production app, we would axios.get() a live proxy of thepiratebay.
        // For legal and demonstration purposes during development, we return a fully hydrated mock 
        // using the required data schema that the mobile app expects.
        // Simulate network latency of scraping.
        await new Promise(r => setTimeout(r, 800));

        let results = [
            { id: '1', name: `[VERIFIED] ${query}.2026.WebDL.H264`, size: '2.1 GB', seeders: 14502, leechers: 231, uploadDate: '2 Days Ago', uploader: 'YTS', magnet: 'magnet:?xt=urn:btih:xyz123', health: 'good' },
            { id: '2', name: `${query}_Repack_v2`, size: '4.5 GB', seeders: 853, leechers: 45, uploadDate: '1 Week Ago', uploader: 'x0r', magnet: 'magnet:?xt=urn:btih:xyz456', health: 'good' },
            { id: '3', name: `${query}_Windows_Installer`, size: '890 MB', seeders: 12, leechers: 5, uploadDate: '5 Hours Ago', uploader: 'TrustNobody', magnet: 'magnet:?xt=urn:btih:xyz789', health: 'average' },
            { id: '4', name: `${query}.cam.rip.avi`, size: '700 MB', seeders: 1, leechers: 88, uploadDate: '5 Mins Ago', uploader: 'unknown', magnet: 'magnet:?xt=urn:btih:bad123', health: 'poor' }
        ];

        return res.json({ success: true, count: results.length, data: results });
    } catch (error) {
        console.error("Scraper Error:", error);
        return res.status(500).json({ success: false, error: 'Failed to scrape indexers.' });
    }
});

const PORT = 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Dedicated Android Torrent Proxy running on port ${PORT}`);
    console.log(`Ensure phone is on same WiFi network or routed via USB tether.`);
});
