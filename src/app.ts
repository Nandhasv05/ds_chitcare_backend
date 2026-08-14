import path from 'path';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './routes';
import { errorHandler } from './middleware/errorHandler';

dotenv.config();

/***************************CREATE APP**********************************/
const app = express();

/***************************CONFIGURE ORIGINS**********************************/
const configuredOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

/***************************CHECK IF DEVELOPMENT**********************************/
const isDev = process.env.NODE_ENV !== 'production';

/***************************USE CORS**********************************/
app.use(
  cors({
    origin(origin, callback) {
      // Non-browser tools, configured frontends, and all origins in development
      if (!origin || configuredOrigins.includes(origin) || isDev) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
  })
);

/***************************USE JSON**********************************/
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

/***************************USE STATIC**********************************/
app.use('/assets', express.static(path.join(__dirname, 'assets')));

/***************************GET HOME**********************************/
app.get('/', (_req, res) => {
  res.type('html').send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DsChitFund API</title>
  <style>
    :root {
      --bg: #0b1f1a;
      --panel: #122e26;
      --accent: #2dd4a0;
      --text: #e8f5ef;
      --muted: #8fb5a5;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      font-family: "Segoe UI", system-ui, sans-serif;
      color: var(--text);
      background:
        radial-gradient(ellipse at 20% 10%, #1a4a3a 0%, transparent 45%),
        radial-gradient(ellipse at 80% 90%, #0f3328 0%, transparent 40%),
        var(--bg);
      overflow: hidden;
    }
    .wrap {
      text-align: center;
      padding: 2.5rem 2rem;
      max-width: 28rem;
      animation: rise 0.7s ease-out both;
    }
    .logo {
      width: 120px;
      height: auto;
      margin-bottom: 1.25rem;
      filter: drop-shadow(0 8px 24px rgba(45, 212, 160, 0.25));
      animation: float 3.2s ease-in-out infinite;
    }
    .status {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      margin: 0.75rem 0 1rem;
      padding: 0.45rem 0.9rem;
      border-radius: 999px;
      background: rgba(45, 212, 160, 0.12);
      border: 1px solid rgba(45, 212, 160, 0.35);
      color: var(--accent);
      font-size: 0.85rem;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .dot {
      width: 0.55rem;
      height: 0.55rem;
      border-radius: 50%;
      background: var(--accent);
      box-shadow: 0 0 0 0 rgba(45, 212, 160, 0.55);
      animation: pulse 1.6s ease-out infinite;
    }
    h1 {
      font-size: 1.65rem;
      font-weight: 700;
      margin-bottom: 0.5rem;
    }
    p {
      color: var(--muted);
      line-height: 1.55;
      font-size: 0.98rem;
    }
    .links {
      margin-top: 1.5rem;
      display: flex;
      gap: 0.75rem;
      justify-content: center;
      flex-wrap: wrap;
    }
    a {
      color: var(--bg);
      background: var(--accent);
      text-decoration: none;
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.55rem 1rem;
      border-radius: 0.5rem;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }
    a:hover {
      transform: translateY(-1px);
      box-shadow: 0 8px 20px rgba(45, 212, 160, 0.3);
    }
    a.secondary {
      background: transparent;
      color: var(--accent);
      border: 1px solid rgba(45, 212, 160, 0.45);
    }
    .rings {
      position: fixed;
      inset: 0;
      pointer-events: none;
      display: grid;
      place-items: center;
      z-index: -1;
    }
    .ring {
      position: absolute;
      width: 18rem;
      height: 18rem;
      border-radius: 50%;
      border: 1px solid rgba(45, 212, 160, 0.12);
      animation: expand 3.5s ease-out infinite;
    }
    .ring:nth-child(2) { animation-delay: 1.1s; }
    .ring:nth-child(3) { animation-delay: 2.2s; }
    @keyframes rise {
      from { opacity: 0; transform: translateY(16px); }
      to { opacity: 1; transform: translateY(0); }
    }
    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(45, 212, 160, 0.55); }
      70% { box-shadow: 0 0 0 10px rgba(45, 212, 160, 0); }
      100% { box-shadow: 0 0 0 0 rgba(45, 212, 160, 0); }
    }
    @keyframes expand {
      0% { transform: scale(0.55); opacity: 0.55; }
      100% { transform: scale(2.2); opacity: 0; }
    }
  </style>
</head>
<body>
  <div class="rings" aria-hidden="true">
    <div class="ring"></div>
    <div class="ring"></div>
    <div class="ring"></div>
  </div>
  <main class="wrap">
    <img class="logo" src="/assets/DSR_Chit_Funds_Logo_transparent.png" alt="DSR Chit Funds" />
    <div class="status"><span class="dot" aria-hidden="true"></span> Server running</div>
    <h1>DsChitFund API is live</h1>
    <p>Backend is up and connected. Use the API routes under <strong>/api</strong> from the frontend app.</p>
    <div class="links">
      <a href="/api/health">Check health</a>
      <a class="secondary" href="/api">API root</a>
    </div>
  </main>
</body>
</html>`);
});

/***************************USE ROUTES**********************************/
app.use('/api', routes);
app.use(errorHandler);

export default app;
