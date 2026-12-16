// Shared data for the Zip leaderboard, kept in Upstash Redis via its REST API (no npm dependencies).
// GET  /api/data            -> { players: {id: {...}}, results: {id: {...}} }
// POST /api/data {op, ...}  -> same shape, after the change

const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const P = 'zipfuturea:players';
const R = 'zipfuturea:results';

async function redis(commands) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands)
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  const out = await r.json();
  const err = out.find(x => x.error);
  if (err) throw new Error(err.error);
  return out.map(x => x.result);
}

const toObj = flat => {
  const o = {};
  for (let i = 0; i < (flat || []).length; i += 2) {
    try { o[flat[i]] = JSON.parse(flat[i + 1]); } catch {}
  }
  return o;
};

async function readAll() {
  const [p, r] = await redis([['HGETALL', P], ['HGETALL', R]]);
  return { players: toObj(p), results: toObj(r) };
}

const isName = s => typeof s === 'string' && s.trim().length > 0 && s.length <= 40;
const isKey = s => typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s);
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const isInt = (n, max) => Number.isInteger(n) && n > 0 && n <= max;

function cleanPlayer(p) {
  if (!p || !isKey(p.id) || !isName(p.name)) return null;
  return { id: p.id, name: p.name.trim() };
}
function cleanResult(r) {
  if (!r || !isDate(r.date) || !isName(r.name) || !isInt(r.secs, 5999)) return null;
  const [d, k] = String(r.id).split('_');
  if (d !== r.date || !isKey(k)) return null;
  const out = { id: r.id, date: r.date, name: r.name.trim(), secs: r.secs, ts: Date.now() };
  if (isInt(r.n, 99999)) out.n = r.n;
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) {
    return res.status(500).json({ error: 'Database non configurato: collega Upstash Redis al progetto su Vercel.' });
  }
  try {
    if (req.method === 'GET') return res.status(200).json(await readAll());
    if (req.method !== 'POST') return res.status(405).json({ error: 'Metodo non consentito' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    let cmd;
    if (b.op === 'setPlayer') {
      const p = cleanPlayer(b.item);
      if (p) cmd = ['HSET', P, p.id, JSON.stringify(p)];
    } else if (b.op === 'setResult') {
      const r = cleanResult(b.item);
      if (r) cmd = ['HSET', R, r.id, JSON.stringify(r)];
    } else if (b.op === 'delPlayer' && isKey(b.id)) {
      cmd = ['HDEL', P, b.id];
    } else if (b.op === 'delResult' && typeof b.id === 'string' && b.id.length <= 80) {
      cmd = ['HDEL', R, b.id];
    }
    if (!cmd) return res.status(400).json({ error: 'Dati non validi' });

    await redis([cmd]);
    return res.status(200).json(await readAll());
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Errore del database' });
  }
};
