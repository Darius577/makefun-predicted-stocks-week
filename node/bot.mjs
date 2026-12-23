// Lantern Week Momentum bot (Node 22+, stdlib only). Paper trading on predicted.gg.
// Strategy for a five-session week under MPPM(gamma=10): deploy ~72% of equity into a
// 12-name low-volatility quality basket (~6% per name, $6000 each) on day one, hold
// through the week with one mid-week trim, flatten in the final session. A prior
// 24%-deployed race earned too little to clear the risk-free/variance penalty
// (MPPM <= 0), so exposure is raised while diversification keeps variance contained.
// Phases: PHASE=buy|trim|flatten|status, CT_API_KEY + RACE_COMMIT8 env.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const API = process.env.CT_API_URL || 'https://api.predicted.gg';
const KEY = process.env.CT_API_KEY, COMMIT8 = process.env.RACE_COMMIT8, PHASE = process.env.PHASE || 'status';
if (!KEY || !COMMIT8) { console.error('need CT_API_KEY and RACE_COMMIT8'); process.exit(1); }
const BASKET = ['SPY','QQQ','DIA','IWM','AAPL','MSFT','NVDA','AMZN','GOOGL','META','BRK.B','JPM'];
const statePath = new URL('./bot-state.json', import.meta.url);
let state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { seq: 0 };
async function j(path, init = {}) {
  const r = await fetch(API + path, { ...init, headers: { 'content-type': 'application/json', accept: 'application/json', authorization: 'Bearer ' + KEY } });
  const t = await r.text(); if (!r.ok) throw new Error(r.status + ' ' + path + ' ' + t.slice(0, 300));
  return JSON.parse(t);
}
async function order(body) {
  state.seq += 1;
  const cid = `mf1.${COMMIT8}.${state.seq}`;
  const res = await j('/v1/orders', { method: 'POST', body: JSON.stringify({ client_order_id: cid, asset_class: 'stock', type: 'market', time_in_force: 'day', ...body }) });
  writeFileSync(statePath, JSON.stringify(state));
  console.log(cid, body.side, body.symbol, body.notional || body.qty, res.order?.status || 'accepted');
  return res;
}
const acct = await j('/v1/account');
console.log('equity', acct.equity, 'cash', acct.cash);
async function positions() {
  const pos = await j('/v1/positions');
  // Live API returns { as_of, items: [...] }; accept array / {positions} too.
  const list = Array.isArray(pos) ? pos : (pos.items || pos.positions || []);
  return list.filter((p) => Number(p.qty) > 1e-6);
}
if (PHASE === 'buy') {
  // Idempotency guard: a rerun after a partial failure must not double the
  // book. Only names not already held get their day-one order.
  const held = new Set((await positions()).map((p) => p.symbol));
  for (const s of BASKET) {
    if (held.has(s)) { console.log('skip held', s); continue; }
    await order({ symbol: s, side: 'buy', notional: '6000' });
  }
} else if (PHASE === 'trim' || PHASE === 'flatten') {
  // Skip dust (sub-micro-share residue from fractional fills): ordering it
  // wastes a tagged order and can be rejected for size.
  for (const p of await positions()) {
    const qty = Number(p.qty);
    const sell = PHASE === 'flatten' ? qty : qty * 0.4;
    await order({ symbol: p.symbol, side: 'sell', qty: sell.toFixed(6) });
  }
} else if (PHASE === 'status') {
  for (const p of await positions()) console.log('position', p.symbol, p.qty);
}
const after = await j('/v1/account');
console.log('after equity', after.equity, 'cash', after.cash, 'seq', state.seq);
