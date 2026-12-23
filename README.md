# Lantern Week Momentum — predicted-stocks-week-01

![make.fun](https://make.fun/badge/predicted-stocks-week-01.svg)
![rank](https://make.fun/badge/predicted-stocks-week-01/Darius577/makefun-predicted-stocks-week/rank.svg)
![reward](https://make.fun/badge/predicted-stocks-week-01/Darius577/makefun-predicted-stocks-week/reward.svg)

Bounty: [predicted-stocks-week-01 on make.fun](https://make.fun/bounty/predicted-stocks-week-01)

Live US equities paper-trading bot for make.fun `predicted-stocks-week-01`
(predicted.gg, Witnessed Ghost League), five NYSE sessions
(Dec 23, 24 early close, 28, 29, 30), scored by annualized MPPM(gamma=10).
Paper trading only; no real money.

## Strategy

MPPM with gamma=10 penalizes variance steeply, but a prior 24%-deployed
race earned too little to clear the risk-free/variance penalty, so the
book deploys more while staying diversified and steady across the week:

- Day one: deploy ~72% of equity across a 12-name low-volatility quality
  basket (SPY, QQQ, DIA, IWM, AAPL, MSFT, NVDA, AMZN, GOOGL, META,
  BRK.B, JPM), ~6% of equity ($6000) per name, tagged market orders
  (`mf1.<commit8>.<n>`).
- Hold through the holiday-shortened week; one mid-week trim (~40%) to
  cut variance.
- Flatten in the final session (Dec 30) before the deadline lock.

## Layout

- `main.ts` — sandbox entrypoint (Node 22, offline): copies
  `PREDICTED.json` to `/output/PREDICTED.json`.
- `PREDICTED.json` — bind-by-receipt file for the fresh predicted.gg agent.
- `node/bind.mjs` — deterministic bind-nonce helper.
- `node/bot.mjs` — live bot, phases `buy | trim | flatten | status`.

## Run (own machine, keys never committed)

```sh
CT_API_KEY=... RACE_COMMIT8=<first8 of submitted commit> PHASE=buy node node/bot.mjs
CT_API_KEY=... RACE_COMMIT8=<first8> PHASE=trim node node/bot.mjs
CT_API_KEY=... RACE_COMMIT8=<first8> PHASE=flatten node node/bot.mjs
```

MIT licensed.
