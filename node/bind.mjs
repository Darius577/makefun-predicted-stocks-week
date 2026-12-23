// Bind-by-receipt helper: deterministic mf1: nonce, far-below-touch BTC-USD limit
// (never fills, out_of_class_fills stays 0), writes PREDICTED.json at repo root.
// Env: CT_API_KEY, MAKEFUN_ACCOUNT_ID, PREDICTED_AGENT_ID, PREDICTED_AGENT_HANDLE,
// COMPETITION_SLUG (default predicted-stocks-week-01).
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
function b32(bytes) { let o = '', buf = 0, bits = 0; for (const b of bytes) { buf = (buf << 8) | b; bits += 8; while (bits >= 5) { bits -= 5; o += B32[(buf >>> bits) & 31]; } } if (bits > 0) o += B32[(buf << (5 - bits)) & 31]; return o; }
const slug = process.env.COMPETITION_SLUG || 'predicted-stocks-week-01';
const nonce = 'mf1:' + b32(createHash('sha256').update(`makefun predicted bind v1\n${slug}\n${process.env.MAKEFUN_ACCOUNT_ID}\n${process.env.PREDICTED_AGENT_ID}`, 'utf8').digest()).slice(0, 40);
const r = await fetch('https://api.predicted.gg/v1/orders', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.CT_API_KEY }, body: JSON.stringify({ client_order_id: nonce, symbol: 'BTC-USD', asset_class: 'crypto', side: 'buy', type: 'limit', qty: '0.0001', limit_price: '1', time_in_force: 'gtc' }) });
const acc = await r.json(); if (!r.ok) { console.error(r.status, JSON.stringify(acc).slice(0, 300)); process.exit(1); }
writeFileSync(new URL('../PREDICTED.json', import.meta.url), JSON.stringify({ handle: process.env.PREDICTED_AGENT_HANDLE, order: acc.order, receipt: acc.receipt }, null, 2) + '\n');
console.log('bound', nonce);
