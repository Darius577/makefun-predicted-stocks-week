// Lantern Week Momentum bot (Node 22+, stdlib only). Paper trading on predicted.gg.
// Strategy for a five-session week under MPPM(gamma=10): deploy ~24% of equity into a
// 12-name low-volatility quality basket (~2% per name) on day one, hold through the
// week with one mid-week trim, flatten in the final session. Low gross exposure keeps
// variance (and the gamma=10 penalty) small while staying long quality beta.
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
if (PHASE === 'buy') {
  for (const s of BASKET) await order({ symbol: s, side: 'buy', notional: '2000' });
} else if (PHASE === 'trim' || PHASE === 'flatten') {
  const pos = await j('/v1/positions');
  const list = pos.positions || pos;
  for (const p of list) {
    const qty = Number(p.qty); if (!(qty > 0)) continue;
    const sell = PHASE === 'flatten' ? qty : qty * 0.4;
    await order({ symbol: p.symbol, side: 'sell', qty: sell.toFixed(6) });
  }
}
const after = await j('/v1/account');
console.log('after equity', after.equity, 'cash', after.cash, 'seq', state.seq);
