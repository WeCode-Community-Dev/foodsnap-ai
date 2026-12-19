const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { handleRequest } = require('./api.cjs');

require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const app = express();
const port = Number(process.env.PORT || 3000);
const origins = (process.env.CORS_ORIGIN || process.env.FRONTEND_URL || '')
    .split(',').map(origin => origin.trim().replace(/\/$/, '')).filter(Boolean);

app.use(cors({ origin: origins.length ? origins : '*' }));
app.use(express.raw({ type: () => true, limit: 4 * 1024 * 1024 + 16 * 1024 }));
app.use(async (req, res) => {
    const response = await handleRequest(new Request(`http://localhost${req.originalUrl}`, {
        method: req.method,
        headers: req.headers,
        body: req.method === 'POST' ? req.body : undefined,
    }));
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.status(response.status).send(await response.text());
});
app.use((error, _req, res, next) => {
    if (res.headersSent) return next(error);
    const status = error.status >= 400 && error.status < 500 ? error.status : 500;
    const message = status === 413 ? 'The upload or request is too large.' : 'The request could not be read.';
    res.status(status).json({ error: message });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`FoodSnap AI backend listening on port ${port}`);
});
