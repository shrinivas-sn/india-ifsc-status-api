import { execFileSync } from 'node:child_process';
import { existsSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const FRONTEND = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(FRONTEND, 'public', 'og-image.png');
const TMP_HTML = join(FRONTEND, '.og-image-render.html');

const BROWSER_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

const html = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      body {
        margin: 0;
        width: 1200px;
        height: 630px;
        background: #f7f5f0;
        color: #0f2922;
        font-family: system-ui, -apple-system, sans-serif;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        padding: 58px 66px;
        box-sizing: border-box;
        border-top: 12px solid #0f5c45;
      }
      .tag {
        display: inline-block;
        padding: 8px 16px;
        border-radius: 4px;
        background: #f5ebd8;
        color: #9e6b1e;
        border: 1px solid #e2cfa8;
        font-family: ui-monospace, monospace;
        font-size: 20px;
        font-weight: 700;
        letter-spacing: 0.04em;
      }
      h1 {
        font-size: 60px;
        line-height: 1.08;
        margin: 26px 0 18px;
      }
      p {
        font-size: 27px;
        color: #4a5d56;
        margin: 0;
        max-width: 960px;
        line-height: 1.35;
      }
      .stats {
        display: flex;
        gap: 44px;
        margin-top: 30px;
        font-family: ui-monospace, monospace;
      }
      .stat strong { display: block; font-size: 36px; color: #0f5c45; }
      .stat span { font-size: 18px; color: #4a5d56; }
      .footer {
        display: flex;
        justify-content: space-between;
        font-family: ui-monospace, monospace;
        font-size: 21px;
        color: #4a5d56;
        border-top: 1px solid #d8d1c2;
        padding-top: 22px;
      }
    </style>
  </head>
  <body>
    <div>
      <span class="tag">KEYLESS REST API · CORS * · PUBLIC DOMAIN</span>
      <h1>India IFSC Status API</h1>
      <p>Check whether an Indian IFSC code is still listed in razorpay/ifsc releases and view sourced merger replacements.</p>
      <div class="stats">
        <div class="stat"><strong>202,883</strong><span>Tracked Codes</span></div>
        <div class="stat"><strong>14,446</strong><span>Merger Pairs</span></div>
        <div class="stat"><strong>23</strong><span>Releases Compared</span></div>
      </div>
    </div>
    <div class="footer">
      <span>GET /v1/ifsc/{code} · /v1/mergers · /v1/meta</span>
      <span>india-ifsc-status-api.vercel.app</span>
    </div>
  </body>
</html>`;

const browser = BROWSER_CANDIDATES.find((p) => existsSync(p));
if (!browser) throw new Error('No headless browser found. Set CHROME_PATH.');

writeFileSync(TMP_HTML, html, 'utf8');
try {
  execFileSync(
    browser,
    ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars', '--window-size=1200,630', `--screenshot=${OUT}`, `file://${TMP_HTML.replace(/\\/g, '/')}`],
    { stdio: 'pipe' },
  );
  console.log(`Saved ${OUT} (${statSync(OUT).size} bytes)`);
} finally {
  if (existsSync(TMP_HTML)) unlinkSync(TMP_HTML);
}
