'use strict';
// The Saco Scoop — website + owner dashboard
// Built by Real Easy Sites (getrealeasysites.com)

const express = require('express');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Database = require('better-sqlite3');
const seed = require('./content/seed');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'scoopadmin';
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || 'thesacoscoop@gmail.com';
const SITE_URL = (process.env.SITE_URL || '').replace(/\/$/, '');

if (!process.env.ADMIN_PASSWORD) {
  console.warn('[warn] ADMIN_PASSWORD is not set — using the default. Set it before launch.');
}

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'scoop.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS flavors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    descr TEXT DEFAULT '',
    tags TEXT DEFAULT '',
    sponsor TEXT DEFAULT '',
    color TEXT DEFAULT '#f3ead6',
    in_case INTEGER DEFAULT 1,
    sort INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
  CREATE TABLE IF NOT EXISTS requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    name TEXT, phone TEXT, email TEXT,
    details TEXT,
    status TEXT DEFAULT 'new',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS subscribers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS makers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    sells TEXT DEFAULT '',
    link TEXT DEFAULT '',
    sort INTEGER DEFAULT 0
  );
  CREATE TABLE IF NOT EXISTS stats (
    day TEXT, kind TEXT, count INTEGER DEFAULT 0,
    PRIMARY KEY (day, kind)
  );
`);

// Seed on first run
if (db.prepare('SELECT COUNT(*) n FROM flavors').get().n === 0) {
  const ins = db.prepare('INSERT INTO flavors (name, descr, tags, sponsor, color, sort) VALUES (?,?,?,?,?,?)');
  seed.flavors.forEach((f, i) => ins.run(f.name, f.desc, f.tags.join(','), f.sponsor, f.color, i));
}
{
  const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?,?)');
  for (const [k, v] of Object.entries(seed.settings)) ins.run(k, v);
}

const getSettings = () => Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(r => [r.key, r.value]));
const allFlavors = () => db.prepare('SELECT * FROM flavors ORDER BY sort, id').all();
const allMakers = () => db.prepare('SELECT * FROM makers ORDER BY sort, id').all();

// ---------- helpers ----------
const esc = s => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const clip = (s, n) => String(s == null ? '' : s).trim().slice(0, n);
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
const bump = kind => {
  db.prepare(`INSERT INTO stats (day, kind, count) VALUES (?,?,1)
    ON CONFLICT(day, kind) DO UPDATE SET count = count + 1`).run(today(), kind);
};

// Optional email alerts (set SMTP_HOST / SMTP_USER / SMTP_PASS)
let mailer = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER) {
  const nodemailer = require('nodemailer');
  mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
}
function notify(subject, lines) {
  if (!mailer) return;
  mailer.sendMail({
    from: `"Saco Scoop Website" <${process.env.SMTP_USER}>`,
    to: NOTIFY_EMAIL,
    subject,
    text: lines.filter(Boolean).join('\n') + `\n\nSee it in your dashboard: ${SITE_URL || ''}/admin`
  }).catch(err => console.error('[mail]', err.message));
}

// Simple per-IP rate limit for forms
const hits = new Map();
function limited(ip, max = 6, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > max;
}

// ---------- page rendering ----------
const TAG_LABELS = { gf: 'GF', nuts: 'Nuts', df: 'Dairy free' };

function flavorTub(f) {
  const tags = (f.tags || '').split(',').filter(Boolean);
  const chips = tags.map(t => `<span class="tag tag-${esc(t)}">${esc(TAG_LABELS[t] || t)}</span>`).join('');
  return `<li class="tub${f.in_case ? '' : ' is-out'}" data-tags="${esc(tags.join(' '))}">
      <span class="tub-scoop" style="--scoop:${esc(f.color)}" aria-hidden="true"></span>
      <span class="tub-body">
        <span class="tub-name">${esc(f.name)}</span>
        ${f.descr ? `<span class="tub-desc">${esc(f.descr)}</span>` : ''}
        ${f.sponsor ? `<span class="tub-sponsor">Sponsored by ${esc(f.sponsor)}</span>` : ''}
        <span class="tub-tags">${chips}${f.in_case ? '' : '<span class="tag tag-out">Back soon</span>'}</span>
      </span>
    </li>`;
}

const TEMPLATE_PATH = path.join(__dirname, 'views', 'index.html');
let template = fs.readFileSync(TEMPLATE_PATH, 'utf8');

function renderHome() {
  if (process.env.NODE_ENV !== 'production') template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const s = getSettings();
  const flavors = allFlavors();
  const scoops = flavors.filter(f => !(f.tags || '').includes('df'));
  const sorbets = flavors.filter(f => (f.tags || '').includes('df'));
  const inCase = scoops.filter(f => f.in_case);
  // In-case flavors first, then the "back soon" ones
  const ordered = [...inCase, ...scoops.filter(f => !f.in_case)];

  const closed = s.closed_today === '1';
  const statusText = closed
    ? (s.status_note || 'Closed today — see you soon!')
    : (s.status_note || `${inCase.length} flavors in the case today`);

  const makers = allMakers();
  const makerCards = makers.length
    ? makers.map(m => {
        const safe = /^https?:\/\//i.test(m.link || '') ? m.link : '';
        const inner = `<span class="maker-name">${esc(m.name)}</span>${m.sells ? `<span class="maker-sells">${esc(m.sells)}</span>` : ''}`;
        return `<li class="maker">${safe ? `<a href="${esc(safe)}" target="_blank" rel="noopener">${inner}<span class="maker-link">See their page →</span></a>` : inner}</li>`;
      }).join('\n')
    : '<li class="maker maker-empty"><span class="maker-name">Your table here?</span><span class="maker-sells">We\u2019re lining up local makers now. Apply below.</span></li>';
  const marketNote = s.market_note
    ? `<p class="market-note"><strong>Next up:</strong> ${esc(s.market_note)}</p>` : '';

  const banner = s.banner
    ? `<div class="banner" role="status"><span>${esc(s.banner)}</span></div>` : '';

  return template
    .replace(/{{BANNER}}/g, banner)
    .replace(/{{STATUS_CLASS}}/g, closed ? 'is-closed' : 'is-open')
    .replace(/{{STATUS_TEXT}}/g, esc(statusText))
    .replace(/{{FLAVOR_COUNT}}/g, String(inCase.length))
    .replace(/{{FLAVOR_TUBS}}/g, ordered.map(flavorTub).join('\n'))
    .replace(/{{SORBET_TUBS}}/g, sorbets.map(flavorTub).join('\n'))
    .replace(/{{MAKERS}}/g, makerCards)
    .replace(/{{MARKET_NOTE}}/g, marketNote)
    .replace(/{{HOURS_TEXT}}/g, esc(s.hours_text || ''))
    .replace(/{{HOURS_DETAIL}}/g, esc(s.hours_detail || ''))
    .replace(/{{SITE_URL}}/g, esc(SITE_URL))
    .replace(/{{YEAR}}/g, String(new Date().getFullYear()));
}

// ---------- app ----------
const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'SAMEORIGIN'
  });
  next();
});
app.use(express.json({ limit: '20kb' }));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d', index: false }));

app.get('/', (req, res) => {
  bump('view');
  res.type('html').send(renderHome());
});

// Short links
app.get('/flavors', (req, res) => res.redirect(302, '/#flavors'));
app.get('/menu', (req, res) => res.redirect(302, '/#menu'));
app.get('/parties', (req, res) => res.redirect(302, '/#parties'));
app.get('/about', (req, res) => res.redirect(302, '/#story'));

app.get('/robots.txt', (req, res) => res.type('text').send(
  `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n${SITE_URL ? `Sitemap: ${SITE_URL}/sitemap.xml\n` : ''}`));
app.get('/sitemap.xml', (req, res) => res.type('application/xml').send(
  `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${esc(SITE_URL || '')}/</loc><changefreq>daily</changefreq></url></urlset>`));
app.get('/healthz', (req, res) => res.send('ok'));

// Public JSON (used to refresh the board without a reload)
app.get('/api/flavors', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json(allFlavors().map(f => ({
    name: f.name, desc: f.descr, tags: (f.tags || '').split(',').filter(Boolean),
    sponsor: f.sponsor, color: f.color, inCase: !!f.in_case
  })));
});

// Tap tracking (call, directions, facebook)
app.post('/api/tap', (req, res) => {
  const kind = clip(req.body && req.body.kind, 20);
  if (['call', 'directions', 'facebook', 'email'].includes(kind)) bump('tap_' + kind);
  res.status(204).end();
});

// Forms: party request, flavor sponsor, general message
app.post('/api/request', (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true }); // honeypot
  if (limited(req.ip)) return res.status(429).json({ error: 'Too many requests. Please call us instead.' });

  const type = ['party', 'sponsor', 'vendor', 'message'].includes(b.type) ? b.type : 'message';
  const name = clip(b.name, 80);
  const phone = clip(b.phone, 30);
  const email = clip(b.email, 120);
  if (!name) return res.status(400).json({ error: 'Please add your name.' });
  if (!phone && !email) return res.status(400).json({ error: 'Please add a phone number or email so we can get back to you.' });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'That email doesn’t look right.' });

  const fields = {
    party: ['date', 'time', 'kids', 'birthday', 'notes'],
    sponsor: ['business', 'flavor', 'notes'],
    vendor: ['business', 'sells', 'link', 'dates', 'notes'],
    message: ['notes']
  }[type];
  const details = {};
  for (const k of fields) if (b[k]) details[k] = clip(b[k], 1000);
  if (type === 'party' && !details.date) return res.status(400).json({ error: 'Please pick a party date.' });
  if (type === 'vendor' && !details.sells) return res.status(400).json({ error: 'Tell us what you make or sell.' });
  if (type === 'sponsor' && !details.business) return res.status(400).json({ error: 'Please add your business name.' });

  db.prepare('INSERT INTO requests (type, name, phone, email, details) VALUES (?,?,?,?,?)')
    .run(type, name, phone, email, JSON.stringify(details));
  bump('req_' + type);

  const label = { party: 'New birthday party request', sponsor: 'New flavor sponsor inquiry', vendor: 'New local maker application', message: 'New message' }[type];
  notify(`${label} — ${name}`, [
    `${label} from the Saco Scoop website`, '',
    `Name: ${name}`, phone && `Phone: ${phone}`, email && `Email: ${email}`,
    ...Object.entries(details).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`)
  ]);
  res.json({ ok: true });
});

app.post('/api/subscribe', (req, res) => {
  const b = req.body || {};
  if (b.website) return res.json({ ok: true });
  if (limited(req.ip)) return res.status(429).json({ error: 'Too many requests.' });
  const email = clip(b.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email.' });
  db.prepare('INSERT OR IGNORE INTO subscribers (email) VALUES (?)').run(email);
  res.json({ ok: true });
});

// ---------- admin ----------
const sessions = new Map(); // token -> expires
const SESSION_MS = 30 * 24 * 60 * 60 * 1000;
function getCookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
function authed(req) {
  const t = getCookie(req, 'scoop_admin');
  const exp = t && sessions.get(t);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(t); return false; }
  return true;
}
function requireAuth(req, res, next) {
  if (!authed(req)) return res.status(401).json({ error: 'Signed out' });
  // Same-origin check for changes
  if (req.method !== 'GET') {
    const origin = req.headers.origin;
    if (origin && origin !== `${req.protocol}://${req.headers.host}`) return res.status(403).json({ error: 'Bad origin' });
  }
  next();
}
const safeEq = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

app.get('/admin', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

app.post('/api/admin/login', (req, res) => {
  if (limited('login:' + req.ip, 10)) return res.status(429).json({ error: 'Too many tries. Wait a few minutes.' });
  if (!safeEq((req.body && req.body.password) || '', ADMIN_PASSWORD)) return res.status(401).json({ error: 'Wrong password' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, Date.now() + SESSION_MS);
  res.set('Set-Cookie', `scoop_admin=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_MS / 1000}${req.secure ? '; Secure' : ''}`);
  res.json({ ok: true });
});
app.post('/api/admin/logout', (req, res) => {
  const t = getCookie(req, 'scoop_admin');
  if (t) sessions.delete(t);
  res.set('Set-Cookie', 'scoop_admin=; Path=/; Max-Age=0');
  res.json({ ok: true });
});
app.get('/api/admin/me', (req, res) => res.json({ authed: authed(req) }));

app.get('/api/admin/data', requireAuth, (req, res) => {
  res.set('Cache-Control', 'no-store');
  const since = new Date(Date.now() - 29 * 864e5).toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
  const statRows = db.prepare('SELECT kind, SUM(count) n FROM stats WHERE day >= ? GROUP BY kind').all(since);
  const daily = db.prepare("SELECT day, count FROM stats WHERE kind = 'view' AND day >= ? ORDER BY day").all(since);
  res.json({
    settings: getSettings(),
    flavors: allFlavors(),
    makers: allMakers(),
    requests: db.prepare('SELECT * FROM requests ORDER BY id DESC').all()
      .map(r => ({ ...r, details: JSON.parse(r.details || '{}') })),
    subscribers: db.prepare('SELECT * FROM subscribers ORDER BY id DESC').all(),
    stats: Object.fromEntries(statRows.map(r => [r.kind, r.n])),
    daily
  });
});

app.post('/api/admin/settings', requireAuth, (req, res) => {
  const allowed = ['closed_today', 'status_note', 'hours_text', 'hours_detail', 'banner', 'market_note'];
  const up = db.prepare('INSERT INTO settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const k of allowed) if (k in (req.body || {})) up.run(k, clip(req.body[k], 300));
  res.json({ ok: true, settings: getSettings() });
});

const cleanTags = t => (Array.isArray(t) ? t : String(t || '').split(','))
  .map(x => String(x).trim()).filter(x => ['gf', 'nuts', 'df'].includes(x)).join(',');
const cleanColor = c => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : '#f3ead6';

app.post('/api/admin/flavors', requireAuth, (req, res) => {
  const b = req.body || {};
  const name = clip(b.name, 60);
  if (!name) return res.status(400).json({ error: 'Flavor needs a name' });
  const max = db.prepare('SELECT COALESCE(MAX(sort), 0) m FROM flavors').get().m;
  const info = db.prepare('INSERT INTO flavors (name, descr, tags, sponsor, color, in_case, sort) VALUES (?,?,?,?,?,1,?)')
    .run(name, clip(b.descr, 140), cleanTags(b.tags), clip(b.sponsor, 60), cleanColor(b.color), b.top ? -1 : max + 1);
  res.json({ ok: true, id: info.lastInsertRowid });
});
app.patch('/api/admin/flavors/:id', requireAuth, (req, res) => {
  const f = db.prepare('SELECT * FROM flavors WHERE id = ?').get(req.params.id);
  if (!f) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  db.prepare('UPDATE flavors SET name=?, descr=?, tags=?, sponsor=?, color=?, in_case=? WHERE id=?').run(
    'name' in b ? (clip(b.name, 60) || f.name) : f.name,
    'descr' in b ? clip(b.descr, 140) : f.descr,
    'tags' in b ? cleanTags(b.tags) : f.tags,
    'sponsor' in b ? clip(b.sponsor, 60) : f.sponsor,
    'color' in b ? cleanColor(b.color) : f.color,
    'in_case' in b ? (b.in_case ? 1 : 0) : f.in_case,
    f.id);
  res.json({ ok: true });
});
app.post('/api/admin/flavors/bulk', requireAuth, (req, res) => {
  const v = req.body && req.body.in_case ? 1 : 0;
  db.prepare("UPDATE flavors SET in_case = ? WHERE tags NOT LIKE '%df%'").run(v);
  res.json({ ok: true });
});
// Save a new order: body { ids: [3, 1, 2, ...] }
app.post('/api/admin/flavors/order', requireAuth, (req, res) => {
  const ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
  const up = db.prepare('UPDATE flavors SET sort = ? WHERE id = ?');
  db.transaction(() => ids.forEach((id, i) => up.run(i, Number(id))))();
  res.json({ ok: true });
});
app.delete('/api/admin/flavors/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM flavors WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// Local makers shown on the site
const cleanLink = l => { l = clip(l, 200); if (l && !/^https?:\/\//i.test(l)) l = 'https://' + l; return l; };
app.post('/api/admin/makers', requireAuth, (req, res) => {
  const b = req.body || {};
  const name = clip(b.name, 60);
  if (!name) return res.status(400).json({ error: 'Maker needs a name' });
  const max = db.prepare('SELECT COALESCE(MAX(sort), 0) m FROM makers').get().m;
  db.prepare('INSERT INTO makers (name, sells, link, sort) VALUES (?,?,?,?)').run(name, clip(b.sells, 120), cleanLink(b.link), max + 1);
  res.json({ ok: true });
});
app.patch('/api/admin/makers/:id', requireAuth, (req, res) => {
  const m = db.prepare('SELECT * FROM makers WHERE id = ?').get(req.params.id);
  if (!m) return res.status(404).json({ error: 'Not found' });
  const b = req.body || {};
  db.prepare('UPDATE makers SET name=?, sells=?, link=? WHERE id=?').run(
    'name' in b ? (clip(b.name, 60) || m.name) : m.name,
    'sells' in b ? clip(b.sells, 120) : m.sells,
    'link' in b ? cleanLink(b.link) : m.link, m.id);
  res.json({ ok: true });
});
app.delete('/api/admin/makers/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM makers WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

app.patch('/api/admin/requests/:id', requireAuth, (req, res) => {
  const status = ['new', 'contacted', 'booked', 'done'].includes(req.body && req.body.status) ? req.body.status : 'new';
  db.prepare('UPDATE requests SET status = ? WHERE id = ?').run(status, req.params.id);
  res.json({ ok: true });
});
app.delete('/api/admin/requests/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
app.delete('/api/admin/subscribers/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM subscribers WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
app.get('/api/admin/subscribers.csv', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT email, created_at FROM subscribers ORDER BY id').all();
  res.set('Content-Disposition', 'attachment; filename="saco-scoop-mailing-list.csv"');
  res.type('text/csv').send('email,signed_up\n' + rows.map(r => `${r.email},${r.created_at}`).join('\n'));
});

app.use((req, res) => res.status(404).redirect('/'));

app.listen(PORT, () => console.log(`Saco Scoop running on http://localhost:${PORT}`));
