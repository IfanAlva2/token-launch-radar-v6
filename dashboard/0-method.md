# Method: how this radar prices 197 pre-token protocols

## 1. Valuation

log10(market cap) = 3.0247 + 0.5223 × log10(TVL), fitted on 128 live-token protocols (in-sample R² 0.194, MAE 0.683 log10). Launch value = fitted multiple × TVL; the multiple is clamped to [0.03, 1.00] and binds on 0 of 197 rows (lowest 0.0327).

Held-out miss as a multiple (lower is better; LOO R² 0.170):

| Test | Fitted mean / median | Flat | Noise |
|---|---|---|---|
| Leave-one-out | ×4.93 / ×3.40 | ×6.09 | ×6.27 |
| Walk-forward older → newer | ×4.77 / ×3.06 | ×6.28 | ×5.40 |
| Walk-forward newer → older | ×4.25 / ×3.74 | ×4.70 | ×7.21 |

Beats flat and noise on all three tests — the size curve is real signal — but the error is large (typical miss ×3–4) and the slope is unstable (§5).

## 2. Launch odds

logit(odds) = −3.4489 + 2.2329 × ln(1 + age in years), fitted on 424 protocols with a known listing date, 106 launched (base rate 25%). Brier 0.1582 (10-fold CV) vs 0.1879 base rate; in-sample 0.1573 vs 0.1875. Reference odds: 0.5y 7.3%, 1y 13.0%, 2y 27.0%, 3y 41.3%, 4y 53.6%, 5y 63.5%. Board odds 3.1%–63.9%, median 15.0%.

Peer record by age band (training set):

| Age | n | Rate |
|---|---|---|
| 0–1y | 121 | 10.7% |
| 1–2y | 135 | 16.3% |
| 2–3y | 86 | 26.7% |
| 3+y | 82 | 58.5% |

Category, growth, TVL and chain count were each added and tested; none improved the CV Brier score. Age is the only term that survives.

## 3. Expected value

Implied value = launch value × launch odds; the board is ranked by implied value. Top 10 by EV ($M): Steakhouse 17.63, Veda 15.46, Gauntlet 13.18, USDD 12.14, Upshift 9.67, Polymarket 9.36 (off-list), Lofty 9.09, Symbiotic 8.62, Hive 7.94, Opentrade 6.60. Totals: launch $2,053.0M, EV $372.8M. Example: Sentora Curator is #5 by launch ($45.1M) but #12 by EV ($6.5M) — odds 14.5%. A rank is a probability-weighted value, not a promise that a token comes, or when.

## 4. Validation — 6 approaches scored, 1 kept

Each candidate was scored leave-one-out and walk-forward both ways, kept only if it beat the flat baseline and the noise control on all three tests. Only the fitted log-log model does. Dropped: the category term (wins LOO ×4.84, loses both WF — noise at this sample size: 34 live categories over 128 peers); the log chain-count term (worse on all three); the previous comps-blend model (×6.11 / ×5.72 / ×5.65). Seven-day growth and age were also tested as value terms and dropped: growth improves the walk-forward medians but hurts leave-one-out (mean ×4.93→×5.08, median ×3.40→×3.76), and age fails walk-forward newer→older (×4.25→×7.91); both coefficients are insignificant (growth t=−1.62, age t=−0.55). v6.3 retested growth damped (coefficient shrunk ×0.75–×0.10, contribution capped ±0.10–±0.02, and in the odds model, CV Brier): every variant still loses leave-one-out mean and still loses to age-only odds, so growth stays out of the value and the odds. All three of the brief's figures — TVL, growth, age — were tested as value terms; only TVL survives.

## 5. Uncertainty

Each row carries a P25–P75 range from the walk-forward residuals: it covers 49.5% of held-out outcomes (nominal 50%); P10–P90 covers 78.9% (nominal 80%); LOO cross-check 50.0% / 79.7%. Band widths ×10.6 and ×98.9. Slope instability: fitting each walk-forward half separately gives 0.563 (older, n=47) vs 0.309 (newer, n=48); WF old→new R² 0.017. The pooled slope 0.522 is a compromise, not a law. Categories with fewer than two live protocols show "n/a" for pricing uncertainty.

## 6. Farming

Fixed deposit $5,000 held 12 weeks. The expected drop assumes 10% of the launch value goes to farmers, shared pro-rata by TVL (farmer share = $5,000 / TVL), then multiplied by the launch odds — an expected value, not a promised drop. Costs: 6 gas transactions at the primary-chain rate (Ethereum $7, Bitcoin $3.50, other $0.50 each) plus a $5 exit fee ($47, $26 or $8); opportunity cost 4%/yr on $5,000 for 12 weeks ($46.15); 2.0 hours. Net/hr = (expected drop − fees − opp. cost) / 2.0. Verdicts: FARM ≥ $20/hr, MARGINAL $0–20/hr, SKIP < $0. Result: 8 FARM / 14 MARGINAL / 175 SKIP; best katana-dex $60.58/hr.

## 7. Data, reconciliation, limits

Source: a DefiLlama snapshot as of 2026-11-14, 758 protocols. The watchlist names 40 protocols, each with at least $50M TVL and no token on record. All 758 are accounted for: 197 ranked + 133 live with a market cap + 11 live centralised exchanges set aside + 272 with a token but no market cap + 145 pre-token excluded (bridge, staking receipt, exchange, versioned pool). The 19 ranked rows off the watchlist at or above the $50M floor are priced at half with a visible flag — they failed a watchlist criterion other than size (sub-product, versioned pool, or wrapped/staked receipt), not merely for being unlisted; the other 138 early rows below the floor rank at full value.

Limits: one snapshot, one day — no time series, no growth history beyond 7 days; 128 peers is a small training set and the ratio is extremely noisy (median held-out miss ×3.4); the slope is unstable; the odds model uses age only (range 3–64%); farm returns assume the 10% pool and the pro-rata split, neither promised by any protocol.

## 8. Security flag

1 security flag: k3-capital — the same team as K3 Capital sBOLD, drained ~$3.43M BOLD on 18 Nov 2026 (a public swap() left an unused approval on the 1inch router v6; the ChainSecurity audit did not prevent it; recovery incomplete). Disclosure only: it does not change the implied value, the odds, or the rank. The k3 farm plan starts with a security warning (do not deposit) instead of deposit instructions.
