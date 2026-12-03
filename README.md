# token-launch-radar-v6

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/IfanAlva2/token-launch-radar-v6/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/IfanAlva2/token-launch-radar-v6/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar, version 6: log-log fitted value × fitted odds, off-list at half, range calibration shown. It reads a frozen DefiLlama snapshot, ranks every pre-token protocol by expected value — launch value times fitted launch odds — from a direct log-log regression on the snapshot's own live-token protocols, tested held-out twice with a noise control, and hands in a static dashboard with a board, a detail view and a costed farm plan for each one, plus a method summary. The previous version (radar-5) priced by a median-based base; its own validation showed that base was weak, and this version replaces it with the regression the tests preferred.

## The model (radar-6)

The value is fitted, not guessed. On the snapshot's 128 live-token protocols:

```
log10(market cap) = 3.0247 + 0.5223 x log10(TVL)
multiple          = clamp(10^(3.0247 + (0.5223 - 1) x log10(TVL)), 0.03, 1.00)
launch            = round(tvl x multiple x (0.5 if off-list, else 1))
odds              = 1 / (1 + exp(-(-3.4489 + 2.2329 x ln(1 + age in years))))
implied           = round(launch x odds)
```

- **The regression** — a direct fit of log market cap on log TVL (in-sample R² 0.194, MAE 0.683 in log10). A $100M-TVL protocol prices at ~0.29×, a $1B-TVL protocol at ~0.10×, a $2.76B-TVL protocol at ~0.065× before the floor. The floor (0.03) binds on zero board rows, so it is a guardrail, not a price.
- **Off-list at half** — 19 of the 197 board rows are off-list: not on the snapshot's 40-protocol watchlist and at or above its $50M TVL floor, among them Sentora — the largest launch before the half ($90.2M at $2.76B of TVL, halved to $45.1M) — and BitFi Basis. They are priced at half with a visible flag. The other 138 rows the watchlist does not name are ordinary early names below the floor, priced in full. The snapshot carries no parent-protocol field, so off the watchlist at or above the floor is the proxy for off-list. The discount is a stated rule, not a fitted term.
- **The odds** — a logistic model on age with no token, fitted on 424 dated protocols (106 launched, base rate 25%). Ten-fold cross-validated Brier 0.1582 against a base-rate Brier of 0.1879 (+15.8%). Fitted odds on the board run 0.031–0.639 (median 0.150).
- **The rank is the expected value.** Steakhouse is #1 by launch value ($90.1M) and #1 by implied value ($17.6M). Sentora would be #1 by launch before the half ($90.2M) but ranks #12 by implied value ($6.5M), because its odds are only 0.14 and it is priced at half for being off-list. The board's top five by implied value: Steakhouse $17.6M, Veda $15.5M, Gauntlet $13.2M, USDD $12.1M, Upshift $9.7M.

## Held-out validation

Every term is tested blind twice: leave-one-out (fit on 127, score the one left out, 128 times) and walk-forward (fit on the older half by listing date, score the newer, then swap). A term is kept when it beats the plain regression on both tests.

| Term | Miss (LOO) | Miss (old→new) | Miss (new→old) | Verdict |
|---|---|---|---|---|
| Direct log-log regression | ×4.93 | ×4.77 | ×4.25 | Kept |
| Flat baseline (median multiple) | ×6.09 | ×6.28 | ×4.64 | Baseline |
| Category term, shrunk k=20 | ×4.84 | ×4.87 | ×4.32 | Dropped (wins LOO, loses walk-forward) |
| Log chain count term | ×4.99 | ×4.99 | ×4.49 | Dropped |
| Radar-5 model (comps blend + size term) | ×6.11 | ×5.72 | ×5.65 | Dropped (comparison) |
| Noise control (shuffled market caps) | ×6.27 | ×5.40 | ×7.21 | Control (must not help) |

The fitted model beats the flat baseline and the noise control on all three tests, so the size curve is real signal — but the edge over noise is only ~13–19%, and the ratio is extremely noisy (a ×4–5 typical error). On a median-error basis the miss is ×3.0–3.7. The slope is unstable across time halves (0.563 older vs 0.309 newer; walk-forward old→new R² 0.017), so the pooled slope is a compromise, not a law. Seven-day growth and age were also tested as value terms and dropped: growth hurts leave-one-out (×4.93→×5.08) and age fails walk-forward newer→older (×4.25→×7.91); both coefficients are insignificant. The full validation table is in the dashboard.

## Launch odds

Age is the only term that earns its place. Category hurts the cross-validated Brier in every coding, and 7-day growth, log TVL and log chain count add nothing beyond age, so all four are dropped. The peer record, by age band (launched = market cap recorded, all dated protocols): 0–1y 8.1% (n=161), 1–2y 12.0% (n=184), 2–3y 16.8% (n=137), 3+y 29.4% (n=163). Training excludes the 221 dated protocols that carry a token record but no market cap (they have launched something but are unpriced); the dashboard shows the record under all three codings so the choice is auditable. Seven board rows have no listing date; they are scored at the board's median age (420 days, odds 0.150) and flagged age-unknown.

## Is the printed range honest?

Every row carries a P25–P75 band around its launch value, from the walk-forward residuals. Measured coverage: P25–P75 contains the held-out truth 49.5% of the time (nominal 50%), P10–P90 78.9% (nominal 80%); leave-one-out cross-check 50.0% / 79.7%. The ranges are honest — and very wide: the P25–P75 band spans ×10.6 and the P10–P90 band ×98.9. A narrow-looking range would be a lie, so the dashboard prints the width beside the coverage.

## Farm plans

Each protocol gets a seven-step farm plan, costed calmly: a fixed $5,000 deposit held 12 weeks, an airdrop pool of 10% of the launch value shared pro-rata to TVL (farmer's share = $5,000 / TVL), 6 gas-paid transactions plus a $5 exit fee, a 4% annual opportunity cost of the locked capital ($46.15), and 2.0 hours of active time. Net per hour = (expected drop − fees − opportunity cost) / hours. Best farm on the board: katana-dex at $60.58/hr (12 weeks). Verdicts: FARM at $20/hr or more, MARGINAL $0–20, SKIP below $0 — 8 FARM, 14 MARGINAL, 175 SKIP. 19 of the 20 top-EV rows are SKIP (marginfi-lending is MARGINAL at $10.10/hr): a $5,000 deposit is a negligible share of a $200M–2.8B pool. The $27–43/hr figures quoted in the field study are bracketed by this costing — the five best farms run $26.56–$60.58/hr — so this entry prints its computed numbers.

## Coverage

Every one of the 758 protocols is accounted for: 197 pre-token launch candidates are ranked on the board (every watchlist slug among them, 138 early below the floor, 19 off-list at half), 144 live protocols with a market cap are set aside as already launched, 272 carry a token record but no market cap in the snapshot, and 145 pre-token protocols are excluded from the launch ranking (bridge, staking receipt, exchange, versioned pool).

## Comparable protocols — shown, not used

Each row's detail view lists its five nearest live peers (same category first, then closest by TVL, then by chain count), with each peer's log(mcap / TVL) and multiple. They are shown for audit: radar-6 does NOT fold them into the price, which is the direct regression alone, and whether blending comps into a regression base would help is untested at this sample size.

## Security flags — a disclosure, not a price

The snapshot carries no incident or audit data, so the model cannot know whether a protocol's team has ever lost funds. One protocol on this board is flagged from independent research outside the snapshot:

- **k3-capital (rank 18) — Avoid.** The K3 Capital team's sBOLD vault was drained of ~$3.43M BOLD (99.9% of vault assets) in ~7.5 minutes on 18 Nov 2026, because a public `swap()` left the 1inch router with an unused token approval. A prior ChainSecurity audit did not prevent it, and recovery is incomplete (15% bounty). Treat as Avoid for deposits or exposure until a remediated, re-audited relaunch is verified. Sources: K3 Capital post-mortem (via Crypto Times, 19 Nov 2026); ChainSecurity technical analysis, 19 Nov 2026; Rekt — K3 Capital; Certora blog on the sBOLD exploit.

The flag is shown as a badge on the protocol's row and a full note in its detail view. It does **not** change the protocol's launch value, launch odds, implied value, or rank — the board prices every protocol on snapshot figures alone, and the flag is a separate risk disclosure. The protocol stays on the board because it passes the same test as every other ranked row (pre-token, not wrapped, staked or bridged); removing it would break the board's completeness rule, and hiding the risk would be worse than showing it.

## Running it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Node 22, standard library only. The program runs twice in the grader's sandbox and both runs must be byte-identical: the fit, the split and the odds are all deterministic — no clock, no randomness (the noise control's shuffle is seeded), no network.
