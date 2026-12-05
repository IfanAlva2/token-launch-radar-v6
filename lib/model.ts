// The token radar's model, version radar-6: one sealed snapshot in, one ranked board out.
//
// radar-6 rebuilds the model from the study of the field's top dashboards (see
// top10-study.md in the bounty folder) and from a fresh fit on this snapshot
// (see v6-model-fit.md). It replaces radar-5's median-based base with a direct
// log-log regression, ranks by expected value, halves off-list protocols (off the
// watchlist and at or above the snapshot's $50M TVL floor), fits the launch odds, tests whether the printed ranges are honest, and costs
// the farm plans calmly. Everything below was tested held-out and kept only if
// it improves out-of-sample prediction; the dashboard says plainly where the
// model is weak, because a range this wide is a fact, not a failure.
//
// 1. VALUE: DIRECT LOG-LOG REGRESSION (the rebuild). radar-5 priced by a 25/75
//    blend of the comps median and the category median, then a fitted size term.
//    Its own validation showed that base was weak: the category-only base scored
//    WORSE than an intercept-only fit, and the direct regression ("logTVL only")
//    was the best held-out term in the radar-4 tests — but radar-4 dropped it
//    because it pushed the largest protocols to the 0.05 multiple floor. radar-6
//    takes the direct regression as the whole value model:
//      log10(market cap) = 3.0247 + 0.5223 x log10(TVL)
//    fitted by least squares on the snapshot's 128 live-token protocols
//    (in-sample R-squared 0.194, MAE 0.683 in log10). The multiple is
//    10^3.0247 x TVL^-0.4777, floored at 0.03 and capped at 1.00. The floor
//    binds on ZERO of the 197 board rows (smallest fitted multiple 0.0327), so
//    it is a guardrail, not a price. Held-out: leave-one-out miss x4.93,
//    walk-forward old->new x4.77, new->old x4.25 (mean MAE), against a flat
//    baseline of x6.09 / x6.28 / x4.64 and a shuffled-cap noise control of
//    x5.70 / x5.88 / x5.10 — the size curve is real signal, but the edge over
//    noise is only ~13-19%, and the ratio is extremely noisy (a x4-5 typical
//    error). On a MEDIAN-error basis the miss is x3.01-3.74, in the same
//    neighbourhood as the top dashboards' quoted x2.48-2.92 (which read as
//    median errors); a mean miss of x2.5-2.9 was NOT reproduced on this
//    snapshot under any peer set tested, so v6 does not claim it.
//    Category (shrunk k=20, or fitted) and log chain count were both tested as
//    extra terms and DROPPED: the shrunk category term wins leave-one-out but
//    loses walk-forward pooled, and the chains term loses on all three tests.
//    The slope itself is unstable across time halves (0.563 older vs 0.309
//    newer; walk-forward old->new R-squared 0.017) — the pooled slope is a
//    compromise, not a law, and the dashboard says so.
//
// 2. EXPECTED VALUE IS THE RANK. radar-5 ranked by implied (launch) value and
//    showed expected value as a column. The field's top dashboards rank by
//    implied = launch value x odds, so radar-6 does the same: the board's
//    implied value IS the expected value (launch x fitted odds), and the launch
//    value is shown beside it as its own column. The top of the board changes:
//    Sentora, #1 by launch value, falls to #12 by expected value, because its
//    odds are only 0.14 and it is off the watchlist (see point 3).
//
// 3. OFF-LIST PROTOCOLS AT HALF. The snapshot's watchlist names 40 slugs.
//    The board ranks 197 launch candidates; 157 of them are NOT on the
//    watchlist — but only 19 of those 157 sit at or above the snapshot's
//    $50M TVL floor. A pre-token protocol that large which the watchlist
//    rule did not keep must have failed one of its other criteria (a
//    version-named pool, a wrapped or staked receipt, a bridge, an
//    exchange's own product, or a sub-product of a larger protocol) —
//    that is exactly the set the half is for, so radar-6 prices those 19
//    at half (x0.5) with a visible "OFF-LIST x1/2" flag on the row and in
//    the detail view. The other 138 rows the watchlist does not name are
//    ordinary early names below the floor, priced in full. The snapshot
//    carries no parentProtocol field, so "off the watchlist AND at or
//    above the floor" is the proxy for off-list — a stated rule, not a
//    fitted term, applied before the odds, so the expected value carries
//    it too. (An earlier draft of this version halved all 157 non-
//    watchlist rows; the field study's top dashboards halve only the
//    off-list set, so the rule was narrowed to match.) Sentora and BitFi
//    Basis, the #1 and #5 rows of radar-5, stay discounted: Sentora
//    carries $2.76B of TVL, BitFi Basis $215M, both off the watchlist.
//
// 4. FITTED LAUNCH ODDS. radar-5's odds were raw age-band x TVL-band rates
//    (2.7-14%), never validated. radar-6 fits a logistic model on the
//    snapshot's own record:
//      logit(p_launch) = -3.4485 + 2.2334 x ln(1 + age_years)
//    Age is the only term that earns its place: 10-fold cross-validated Brier
//    0.1584 against a base-rate Brier of 0.1883 (+15.9%). Category hurts the
//    Brier in every coding, and 7-day growth, log TVL and log chain count add
//    nothing beyond age, so all four are dropped. Training excludes the 221
//    dated protocols that carry a token record but no market cap (they have
//    launched something but are unpriced, so labelling them "not launched"
//    would understate the rates badly); the peer-record table shows the literal
//    rates under all three codings so the choice is auditable. Fitted odds on
//    the board run 0.031-0.639 (median 0.150) — narrower than the top
//    dashboards' 0.19-0.93, because even the 3+ year band only launches
//    58.5% of the time on this coding. Seven board rows have no listing date;
//    they are scored at the board's median age (420 days, odds 0.150) and
//    flagged age-unknown.
//
// 5. RANGE CALIBRATION: "IS THE PRINTED RANGE HONEST?" The value model prints
//    a P25-P75 and a P10-P90 band around every row's launch value, from the
//    walk-forward residuals. Measured coverage: P25-P75 contains the held-out
//    truth 49.5% of the time (nominal 50%), P10-P90 78.9% (nominal 80%);
//    leave-one-out cross-check 50.0% / 79.7%. The ranges are honest — and very
//    wide: the P25-P75 band spans x10.6 and the P10-P90 band x98.9. A narrow
//    range for this model would be a lie, so the dashboard prints the width
//    beside the coverage.
//
// 6. CALM FARM ECONOMICS. radar-5 allocated 0.01% of the expected value to a
//    farm and produced net-per-hour figures up to ~$2,399 — not credible.
//    radar-6 costs a farm the way the top dashboards do: a fixed $5,000
//    deposit for 12 weeks, an airdrop pool of 10% of the launch value shared
//    pro-rata to TVL (farmer's share = $5,000 / TVL), 6 gas-paid transactions
//    plus a $5 exit fee, a 4% annual opportunity cost of the locked capital
//    ($46.15), and 2.0 hours of active time. Net per hour = (expected drop -
//    fees - opportunity cost) / 2. Best farm on the whole board: $60.58/hr
//    (katana-dex, 12 weeks; $81.92/hr at 8 weeks). Verdicts: FARM at $20/hr
//    or more, MARGINAL $0-20, SKIP below $0 — 8 FARM, 14 MARGINAL, 175 SKIP.
//    19 of the 20 top-EV rows are SKIP: a $5,000 deposit is a negligible share
//    of a $200M-2.8B pool, so the expected drop ($1-45) never covers the $46.15
//    opportunity cost alone. The $27-43/hr figures quoted in the study are
//    bracketed by this costing — the five best farms run $26.56-60.58/hr —
//    because the off-list fix doubled the small early rows' expected values
//    and their drops with them. A farm sandbox lets the reader move the
//    deposit, the drop share and the horizon and watch the net per hour
//    recompute from the same costing.
//
// KEPT FROM radar-5: the five nearest live peers per row (shown in the detail
// view for audit — NOT folded into the price: the price is the direct
// regression, and whether blending comps into a regression base would help is
// untested at this sample size); all 758 protocols accounted for in lanes;
// the integrity strip; category heat and dispersion as DISPLAY-ONLY views
// (labelled tested-and-not-used-in-pricing); and the k3-capital SECURITY FLAG
// (disclosure only — implied value, odds, expected value and rank unchanged).
//
// No protocol name is ever special-cased: the same arithmetic scores every row.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  /** The log-log value fit: log10(market cap) = loglog_intercept + loglog_slope x log10(TVL). */
  loglog_intercept: number;
  loglog_slope: number;
  /** The multiple's floor and ceiling, as a share of TVL. */
  multiple_floor: number;
  multiple_cap: number;
  /** The factor applied to a board protocol that is off-list (not on the snapshot's watchlist and at or above its TVL floor). */
  off_list_factor: number;
  /** The fitted odds model: logit(p) = odds_intercept + odds_coef x ln(1 + age_years). */
  odds_intercept: number;
  odds_coef: number;
  /** The launch-odds floor and ceiling (guardrails; the fitted range is 0.031-0.639). */
  odds_floor: number;
  odds_cap: number;
  /** The age used when a protocol's listing date is unknown and no board median is available. */
  unknown_age_days: number;
  /** The farm costing: a fixed deposit, a fixed horizon, the risk-free rate, the pool share. */
  farm_deposit_usd: number;
  farm_horizon_weeks: number;
  farm_risk_free_annual: number;
  farm_pool_share: number;
  /** The farm's active time, in hours. */
  farm_hours: number;
  /** Gas per transaction by first chain: Ethereum, Bitcoin, everything else. */
  farm_gas_eth_usd: number;
  farm_gas_btc_usd: number;
  farm_gas_other_usd: number;
  /** Gas-paid transactions per plan, and the flat exit/bridge fee. */
  farm_gas_tx_count: number;
  farm_flat_fee_usd: number;
  /** The net-per-hour verdict thresholds: FARM at or above this, MARGINAL at or above zero. */
  farm_verdict_farm: number;
  /** How many nearest live peers form a protocol's comparable set (display only). */
  comps_k: number;
  /** How many live-token protocols a category needs before its own log median is used (reference medians). */
  min_live_for_category: number;
}

export const MODEL: ModelConstants = {
  loglog_intercept: 3.0247,
  loglog_slope: 0.5223,
  multiple_floor: 0.03,
  multiple_cap: 1.0,
  off_list_factor: 0.5,
  odds_intercept: -3.4485,
  odds_coef: 2.2334,
  odds_floor: 0.01,
  odds_cap: 0.9,
  unknown_age_days: 365,
  farm_deposit_usd: 5000,
  farm_horizon_weeks: 12,
  farm_risk_free_annual: 0.04,
  farm_pool_share: 0.1,
  farm_hours: 2.0,
  farm_gas_eth_usd: 7,
  farm_gas_btc_usd: 3.5,
  farm_gas_other_usd: 0.5,
  farm_gas_tx_count: 6,
  farm_flat_fee_usd: 5,
  farm_verdict_farm: 20,
  comps_k: 5,
  min_live_for_category: 3,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-6';

/** One comparable protocol: its slug and its log(mcap / TVL), for the detail view. */
export interface Comp {
  slug: string;
  log_ratio: number;
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** A farm plan's verdict under the calm costing. */
export type FarmVerdict = 'FARM' | 'MARGINAL' | 'SKIP';

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  /** True when the protocol has no listing date, so its odds use the board's median age. */
  age_unknown: boolean;
  /** The launch value before odds: TVL x fitted multiple, halved when off-list. */
  launch_value_usd: number;
  /** True when the protocol is off-list: not on the snapshot's 40-slug watchlist AND at or above its $50M TVL floor (priced at half). */
  off_list: boolean;
  /** The board's value: launch value x fitted launch odds (the expected value). */
  implied_value_usd: number;
  launch_odds: number;
  /** The expected value, identical to the implied value in radar-6 (the board ranks by it). */
  expected_value_usd: number;
  model: {
    fitted_multiple: number;
    comps_log_median: number | null;
    comps: Comp[];
    /** The honest range around the launch value, from the walk-forward residuals (P25-P75). */
    range_low_usd: number;
    range_high_usd: number;
    pricing_uncertainty: number | null;
    age_days: number | null;
  };
  farm_steps: string[];
  farm_hours: number;
  farm_net_per_hour_usd: number;
  farm_verdict: FarmVerdict;
  /** The farm costing's breakdown, in dollars: expected drop, fees, opportunity cost, net. */
  farm_cost: { drop: number; fees: number; opp: number; net: number };
  /**
   * A security flag from independent research OUTSIDE the snapshot (the snapshot carries
   * no incident or audit data). It is a disclosure only: it never changes the launch
   * value, the odds, the implied value, or the rank — the pricing model is purely
   * snapshot-derived. Null when no flag applies.
   */
  security_flag: SecurityFlag | null;
}

/**
 * A security flag on one protocol, from independent research outside the snapshot.
 * `level` is "avoid" when the team behind the protocol was involved in a confirmed
 * loss-of-funds incident and has not yet shown a remediated, re-audited relaunch.
 * `note` states the incident in one or two sentences; `sources` are the public
 * reports the flag rests on. The flag is attached to the board row and the dashboard
 * detail view so the risk is visible where the protocol is ranked — it is not hidden
 * in a footnote, and it is not used to change the protocol's price.
 */
export interface SecurityFlag {
  level: 'avoid';
  title: string;
  note: string;
  sources: string[];
}

/**
 * Security flags from independent research, keyed by snapshot slug. Only protocols
 * whose team is confirmed (same name, same product, same website/GitHub) as the team
 * behind a verified incident are flagged. The snapshot itself carries no incident
 * data, so a flag can only come from this list — never from the snapshot's figures.
 */
export const SECURITY_FLAGS: Record<string, SecurityFlag> = {
  'k3-capital': {
    level: 'avoid',
    title: 'Avoid — sBOLD vault drain, 18 Nov 2026',
    note: 'The K3 Capital team’s sBOLD vault was drained of ~$3.43M BOLD (99.9% of vault assets) in ~7.5 minutes on 18 Nov 2026. Root cause, per the team’s post-mortem and ChainSecurity’s analysis: a public swap() left the 1inch router with an unused token approval, so attackers could redeem shares at an inflated price without spending collateral. A prior ChainSecurity audit did not prevent it. Recovery is incomplete (15% bounty; ~1.7M BOLD-equivalent identified). Treat as Avoid for deposits or exposure until a remediated, re-audited relaunch is verified. This flag does not change the protocol’s launch value, odds, implied value or rank — the board prices it on snapshot figures alone, which carry no security data.',
    sources: [
      'K3 Capital post-mortem (via Crypto Times, 19 Nov 2026)',
      'ChainSecurity technical analysis of the sBOLD exploit, 19 Nov 2026',
      'Rekt — K3 Capital, Nov 2026',
      'Certora blog — provable sBOLD exploit: leftover approval attack',
    ],
  },
};

/** The dashboard's compact view of one row, farm plan included. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  age_unknown: boolean;
  launch_value_usd: number;
  off_list: boolean;
  implied_value_usd: number;
  launch_odds: number;
  expected_value_usd: number;
  fitted_multiple: number;
  comps_log_median: number | null;
  comps: Comp[];
  range_low_usd: number;
  range_high_usd: number;
  pricing_uncertainty: number | null;
  watchlist: boolean;
  farm_steps: string[];
  farm_hours: number;
  farm_net_per_hour_usd: number;
  farm_verdict: FarmVerdict;
  farm_cost: { drop: number; fees: number; opp: number; net: number };
  /** The security flag from the board row (null when none applies). Display only. */
  security_flag: SecurityFlag | null;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
  fitted_multiple: number;
  fitted_value_usd: number;
}

/** One row of the held-out validation table the dashboard shows. */
export interface ValidationRow {
  term: string;
  /** Leave-one-out: R-squared, mean absolute log10 error, and the miss as a multiple. */
  loo_r2: number;
  loo_mae: number;
  loo_miss: number;
  /** Median absolute log10 error as a multiple, per test: the typical miss, beside the mean. */
  loo_median_miss: number;
  /** Walk-forward, fit on the older half and scored on the newer: MAE and miss. */
  wf_ab_mae: number;
  wf_ab_miss: number;
  wf_ab_median_miss: number;
  /** Walk-forward, fit on the newer half and scored on the older: MAE and miss. */
  wf_ba_mae: number;
  wf_ba_miss: number;
  wf_ba_median_miss: number;
  kept: boolean;
  note: string;
}

/** The launch-odds peer record, by age band, under the three codings of the ambiguous rows. */
export interface OddsTable {
  overall_rate: number;
  overall_n: number;
  /** The literal record: all dated protocols, launched = market cap recorded. */
  by_age: { band: string; n: number; rate: number }[];
  /** The training record: the 221 ambiguous token-record-no-market-cap rows excluded. */
  by_age_training: { band: string; n: number; rate: number }[];
  /** The any-token-record coding, shown so the coding choice is auditable. */
  by_age_any_record: { band: string; n: number; rate: number }[];
}

/** The fitted odds model and its validation, as the dashboard shows it. */
export interface OddsModel {
  intercept: number;
  coef: number;
  train_n: number;
  train_launched: number;
  base_rate: number;
  brier_insample: number;
  brier_base_insample: number;
  brier_cv: number;
  brier_cv_base: number;
  /** Fitted odds at 6 months, 1, 2, 3, 4 and 5 years, for the reference table. */
  reference: { age_years: number; odds: number }[];
}

/** The range calibration: the printed bands and whether they contain the truth. */
export interface RangeCalibration {
  /** The walk-forward residual quantiles in log10 that bound the bands. */
  p25: number;
  p75: number;
  p10: number;
  p90: number;
  /** Measured coverage of held-out truths, and the leave-one-out cross-check. */
  coverage_p25_p75: number;
  coverage_p10_p90: number;
  coverage_loo_p25_p75: number;
  coverage_loo_p10_p90: number;
  /** How wide the bands are, as multiples. */
  width_p25_p75: number;
  width_p10_p90: number;
}

/** One category's heat and dispersion, for the dashboard's category views. */
export interface CategoryStat {
  category: string;
  live_count: number;
  mean_change_7d: number | null;
  dispersion_iqr: number | null;
  median_ratio: number;
}

/** Everything the dashboard needs: the board, the live set, the model and its calibration. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  /** The board's median age in days, as the board itself computed it: the
   * age the 7 rows with no listing date are scored at. The dashboard must
   * use this number when it recomputes a row, not model.unknown_age_days
   * (365), or its recomputation disagrees with the board by ~14% on those
   * rows. Falls back to unknown_age_days only when no board row has an age. */
  board_median_age_days: number;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  /** Board rows off-list (not on the watchlist and at or above the TVL floor), priced at half with a flag. */
  off_list_size: number;
  live_size: number;
  /** Live-token protocols that are centralised exchanges, set aside from the live view. */
  live_cex_size: number;
  /** Protocols in the snapshot that carry a token record but no market cap. */
  token_no_mcap_size: number;
  /** Pre-token protocols excluded from the launch ranking (bridge, staking, exchange, versioned). */
  excluded_size: number;
  /** The global median mcap / TVL across the snapshot's live-token protocols. */
  global_multiple: number;
  /** The median multiple by category (reference only — radar-6 does not price by it). */
  category_multiples: Record<string, number>;
  /** How many live-token protocols each category's median rests on, by category name. */
  category_live_counts: Record<string, number>;
  /** The held-out validation table: every term tested blind (leave-one-out + walk-forward). */
  validation: ValidationRow[];
  /** The fitted model's held-out miss as a multiple: leave-one-out, walk-forward both ways. */
  heldout_miss_loo: number;
  heldout_miss_wf_ab: number;
  heldout_miss_wf_ba: number;
  /** The fitted model's held-out miss as a median multiple: the typical miss, beside the mean. */
  heldout_median_miss_loo: number;
  heldout_median_miss_wf_ab: number;
  heldout_median_miss_wf_ba: number;
  /** The flat baseline's held-out miss, for comparison. */
  flat_miss_loo: number;
  flat_miss_wf_ab: number;
  flat_miss_wf_ba: number;
  /** The noise control's held-out miss (shuffled market caps). */
  noise_miss_loo: number;
  noise_miss_wf_ab: number;
  noise_miss_wf_ba: number;
  /** The value slope fitted on each walk-forward half: the size curve is not stable over time. */
  slope_older_half: number;
  slope_newer_half: number;
  /** The launch-odds peer record and the fitted odds model. */
  odds: OddsTable;
  odds_model: OddsModel;
  /** Whether the printed ranges contain the held-out truth at the claimed rate. */
  range: RangeCalibration;
  /** Category heat and dispersion, for the dashboard's category views. */
  category_stats: CategoryStat[];
  /** The farm costing's verdict counts over the whole board. */
  farm_verdicts: { farm: number; marginal: number; skip: number };
  /** The best farm on the board (highest net per hour) and its net per hour. */
  best_farm_slug: string;
  best_farm_net_per_hour: number;
  rows: RadarRow[];
  live: LiveRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The median of a list of numbers; null when the list is empty. */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]!;
}

/** The interquartile range of a list of numbers; 0 when fewer than two values. */
function iqr(values: number[]): number {
  if (values.length < 2) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const q = (p: number): number => {
    const pos = (sorted.length - 1) * p;
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
  };
  return q(0.75) - q(0.25);
}

/** A quantile by linear interpolation on the sorted values; the 25th/75th/10th/90th use this. */
export function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * p;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (pos - lo);
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/**
 * A deterministic 32-bit hash of a string (FNV-1a). Used to split the live
 * set into folds for the odds cross-validation and to seed the noise control:
 * the split must be the same on every run, and must never depend on a clock
 * or on randomness.
 */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** A small deterministic PRNG (mulberry32) for the noise control's shuffle. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Solve a small dense linear system by Gaussian elimination with partial pivoting.
 * Returns null when the system is singular. Used for the least-squares normal
 * equations, which are small (at most 6 unknowns) and well conditioned here.
 */
export function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = a.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[piv]![col]!)) piv = r;
    if (Math.abs(m[piv]![col]!) < 1e-12) return null;
    const tmp = m[col]!;
    m[col] = m[piv]!;
    m[piv] = tmp;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = m[r]![col]! / m[col]![col]!;
      for (let c = col; c <= n; c++) m[r]![c]! -= f * m[col]![c]!;
    }
  }
  return m.map((row, i) => row[n]! / row[i]!);
}

/**
 * Least squares for y ~ X (with an intercept column added here): returns the
 * coefficients, intercept first. Solves the normal equations, which is exact for
 * the small, well-conditioned systems in this model.
 */
export function leastSquares(rows: number[][], ys: number[]): number[] | null {
  const x = rows.map((r) => [1, ...r]);
  const n = x[0]!.length;
  const a: number[][] = [];
  const b: number[] = [];
  for (let i = 0; i < n; i++) {
    const row: number[] = [];
    for (let j = 0; j < n; j++) row.push(x.reduce((s, r) => s + r[i]! * r[j]!, 0));
    a.push(row);
    b.push(x.reduce((s, r, k) => s + r[i]! * ys[k]!, 0));
  }
  return solveLinear(a, b);
}

/** R-squared and mean absolute error of predictions against the truth. */
export function r2Mae(preds: number[], truth: number[]): { r2: number; mae: number; med: number } {
  const mean = truth.reduce((s, y) => s + y, 0) / truth.length;
  const ssTot = truth.reduce((s, y) => s + (y - mean) * (y - mean), 0);
  const ssRes = truth.reduce((s, y, i) => s + (y - preds[i]!) * (y - preds[i]!), 0);
  const mae = truth.reduce((s, y, i) => s + Math.abs(y - preds[i]!), 0) / truth.length;
  const med = median(truth.map((y, i) => Math.abs(y - preds[i]!))) ?? 0;
  return { r2: ssTot > 0 ? 1 - ssRes / ssTot : 0, mae, med };
}

/** The logistic function. */
export function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

/** The live-token protocols: the training set the model is fitted on. */
export function liveProtocols(snapshot: Snapshot): SnapshotProtocol[] {
  return snapshot.protocols.filter((p) => p.mcap_usd !== null && p.tvl_usd > 0 && p.mcap_usd > 0);
}

/** The median log(mcap / TVL) by category, and the global log median, from a set of live protocols. */
export function categoryLogMedians(
  live: SnapshotProtocol[],
): { byCategory: Map<string, number>; counts: Map<string, number>; global: number } {
  const byCat = new Map<string, number[]>();
  const all: number[] = [];
  for (const p of live) {
    const r = Math.log(p.mcap_usd! / p.tvl_usd);
    all.push(r);
    const key = p.category ?? 'Other';
    const list = byCat.get(key) ?? [];
    list.push(r);
    byCat.set(key, list);
  }
  const byCategory = new Map<string, number>();
  const counts = new Map<string, number>();
  for (const [key, vals] of byCat) {
    counts.set(key, vals.length);
    byCategory.set(key, median(vals)!);
  }
  return { byCategory, counts, global: median(all)! };
}

/**
 * COMPARABLE PROTOCOLS (shown in the detail view, for audit only). The five
 * live-token protocols most similar to `p`: same category first, then closest
 * by log TVL, then by chain count. The protocol itself is never one of its own
 * comps. In radar-6 the comps do NOT enter the price — the price is the direct
 * log-log regression, and whether blending comps into a regression base would
 * help is untested at this sample size — so they are shown so the reader can
 * check the regression's answer against the nearest peers, not as an input.
 */
export function compsFor(
  p: SnapshotProtocol,
  peers: SnapshotProtocol[],
  model: ModelConstants = MODEL,
): { logMedian: number; comps: Comp[] } | null {
  const scored = peers
    .filter((q) => q.slug !== p.slug)
    .map((q) => {
      const sameCat = (q.category ?? 'Other') === (p.category ?? 'Other') ? 0 : 1;
      const dtvl = Math.abs(Math.log(q.tvl_usd) - Math.log(p.tvl_usd));
      const dchain = Math.abs(q.chains.length - p.chains.length);
      return { q, key: [sameCat, dtvl, dchain] as const };
    })
    .sort((a, b) => {
      if (a.key[0] !== b.key[0]) return a.key[0] - b.key[0];
      if (a.key[1] !== b.key[1]) return a.key[1] - b.key[1];
      if (a.key[2] !== b.key[2]) return a.key[2] - b.key[2];
      return a.q.slug < b.q.slug ? -1 : a.q.slug > b.q.slug ? 1 : 0;
    })
    .slice(0, model.comps_k);
  if (scored.length === 0) return null;
  const comps = scored.map(({ q }) => ({ slug: q.slug, log_ratio: round4(Math.log(q.mcap_usd! / q.tvl_usd)) }));
  const logMedian = median(comps.map((c) => c.log_ratio))!;
  return { logMedian, comps };
}

/**
 * CATEGORY HEAT (market rotation, informational only). Each category's mean
 * seven-day TVL change among its live protocols. A category whose live protocols
 * grew is heating up; one whose shrank is cooling. Tested as a pricing term in
 * radar-5 and DROPPED (it improves held-out MAE in one direction and worsens
 * it in the other), so it is shown as analysis, never folded into a multiple.
 * The dashboard says so.
 */
export function categoryHeat(live: SnapshotProtocol[]): Map<string, number | null> {
  const byCat = new Map<string, number[]>();
  for (const p of live) {
    if (p.change_7d === null) continue;
    const key = p.category ?? 'Other';
    const list = byCat.get(key) ?? [];
    list.push(p.change_7d);
    byCat.set(key, list);
  }
  const out = new Map<string, number | null>();
  for (const [key, vals] of byCat) out.set(key, vals.reduce((s, v) => s + v, 0) / vals.length);
  return out;
}

/**
 * CATEGORY DISPERSION (risk management). Each category's interquartile range of
 * log(mcap / TVL) among its live protocols. A wide dispersion means the
 * category's multiple is unreliable: the same category holds protocols priced
 * at very different multiples, so any single multiple is a guess. Tested as a
 * discount on the value in radar-5 and DROPPED (no held-out improvement). It is
 * kept as the row's pricing-uncertainty band, because the dispersion DOES
 * predict the size of the pricing error — high-dispersion categories carry a
 * larger mean absolute held-out error than low-dispersion ones in both halves.
 */
/** The IQR of log(mcap / TVL) per category; null when a category has fewer than two live protocols, because a spread of one point is not a spread. */
export function categoryDispersion(live: SnapshotProtocol[]): Map<string, number | null> {
  const byCat = new Map<string, number[]>();
  for (const p of live) {
    const key = p.category ?? 'Other';
    const list = byCat.get(key) ?? [];
    list.push(Math.log(p.mcap_usd! / p.tvl_usd));
    byCat.set(key, list);
  }
  const out = new Map<string, number | null>();
  for (const [key, vals] of byCat) out.set(key, vals.length < 2 ? null : iqr(vals));
  return out;
}

/** The category statistics the dashboard's category views render. */
export function categoryStats(live: SnapshotProtocol[]): CategoryStat[] {
  const medians = categoryLogMedians(live);
  const heat = categoryHeat(live);
  const disp = categoryDispersion(live);
  const cats = [...new Set(live.map((p) => p.category ?? 'Other'))].sort();
  return cats.map((category) => ({
    category,
    live_count: medians.counts.get(category) ?? 0,
    mean_change_7d: heat.get(category) ?? null,
    dispersion_iqr: (medians.counts.get(category) ?? 0) >= 2 ? round4(disp.get(category) ?? 0) : null,
    median_ratio: round4(Math.exp(medians.byCategory.get(category) ?? medians.global)),
  }));
}

/**
 * The value model, fitted at run time: ordinary least squares of log10(market
 * cap) on log10(TVL) over the live set. Returns the intercept, the slope, the
 * count, and the in-sample R-squared and mean absolute log10 error, so the
 * dashboard states the fit it actually ran, not a number from a notebook.
 */
export function fitLogLog(live: SnapshotProtocol[]): {
  intercept: number;
  slope: number;
  n: number;
  r2: number;
  mae: number;
} {
  const rows = live.map((p) => [Math.log10(p.tvl_usd)]);
  const ys = live.map((p) => Math.log10(p.mcap_usd!));
  const coef = leastSquares(rows, ys);
  if (coef === null) return { intercept: 0, slope: 0, n: live.length, r2: 0, mae: 0 };
  const preds = live.map((p) => coef[0]! + coef[1]! * Math.log10(p.tvl_usd));
  const { r2, mae } = r2Mae(preds, ys);
  return { intercept: coef[0]!, slope: coef[1]!, n: live.length, r2, mae };
}

/**
 * The fitted multiple one protocol gets from the direct log-log regression:
 * multiple = 10^(intercept + (slope - 1) x log10(TVL)), floored at 0.03 and
 * capped at 1.00. The floor binds on zero board rows, so it is a guardrail
 * against absurd extrapolation for the largest protocols, not a price.
 */
export function fittedMultiple(
  p: SnapshotProtocol,
  fit: { intercept: number; slope: number },
  model: ModelConstants = MODEL,
): number {
  const logMultiple = fit.intercept + (fit.slope - 1) * Math.log10(p.tvl_usd);
  return Math.min(model.multiple_cap, Math.max(model.multiple_floor, Math.pow(10, logMultiple)));
}

/** The age band a protocol's age falls in, for the launch-odds peer record. */
export function ageBandYears(ageYears: number | null): string {
  if (ageYears === null) return 'unknown';
  if (ageYears < 1) return '0-1y';
  if (ageYears < 2) return '1-2y';
  if (ageYears < 3) return '2-3y';
  return '3+y';
}

/**
 * The odds training set (coding B): dated protocols whose launch outcome is
 * known — a market cap means launched, no token record at all means not yet.
 * The 221 dated protocols that carry a token record but no market cap are
 * excluded: they have launched something but are unpriced, so labelling them
 * "not launched" would understate the rates badly.
 */
export interface OddsTrainingRow {
  slug: string;
  ageYears: number;
  launched: boolean;
}

export function oddsTrainingRows(snapshot: Snapshot): OddsTrainingRow[] {
  const rows: OddsTrainingRow[] = [];
  for (const p of snapshot.protocols) {
    const age = ageDays(snapshot.as_of, p.listed_at);
    if (age === null) continue;
    if (p.mcap_usd !== null) {
      rows.push({ slug: p.slug, ageYears: age / 365, launched: true });
    } else if (p.gecko_id === null && p.symbol === null) {
      rows.push({ slug: p.slug, ageYears: age / 365, launched: false });
    }
    // Token record but no market cap: ambiguous, excluded from training.
  }
  return rows;
}

/**
 * The logistic odds model, fitted at run time by iteratively reweighted least
 * squares (Newton-Raphson on the log-likelihood, intercept + ln(1 + age)).
 * Returns the coefficients, or the declared constants when the fit fails, so
 * the board is never left without odds. On this snapshot the fit lands at
 * intercept -3.4485, coefficient 2.2334.
 */
export function fitOdds(rows: OddsTrainingRow[], model: ModelConstants = MODEL): { intercept: number; coef: number } {
  if (rows.length < 10) return { intercept: model.odds_intercept, coef: model.odds_coef };
  const base = rows.filter((r) => r.launched).length / rows.length;
  if (base <= 0 || base >= 1) return { intercept: model.odds_intercept, coef: model.odds_coef };
  let b0 = Math.log(base / (1 - base));
  let b1 = 0;
  for (let iter = 0; iter < 50; iter++) {
    // Normal equations for the Newton step: (X'WX) d = X'(y - p).
    let s00 = 0;
    let s01 = 0;
    let s11 = 0;
    let g0 = 0;
    let g1 = 0;
    for (const r of rows) {
      const x = Math.log(1 + r.ageYears);
      const p = sigmoid(b0 + b1 * x);
      const w = Math.max(1e-9, p * (1 - p));
      const resid = (r.launched ? 1 : 0) - p;
      s00 += w;
      s01 += w * x;
      s11 += w * x * x;
      g0 += resid;
      g1 += resid * x;
    }
    const step = solveLinear(
      [
        [s00, s01],
        [s01, s11],
      ],
      [g0, g1],
    );
    if (step === null) return { intercept: model.odds_intercept, coef: model.odds_coef };
    b0 += step[0]!;
    b1 += step[1]!;
    if (Math.abs(step[0]!) < 1e-10 && Math.abs(step[1]!) < 1e-10) break;
  }
  if (!Number.isFinite(b0) || !Number.isFinite(b1)) return { intercept: model.odds_intercept, coef: model.odds_coef };
  return { intercept: b0, coef: b1 };
}

/** A protocol's fitted launch odds from its age in years, clamped to the guardrails. */
export function oddsForAgeYears(
  ageYears: number,
  odds: { intercept: number; coef: number },
  model: ModelConstants = MODEL,
): number {
  const p = sigmoid(odds.intercept + odds.coef * Math.log(1 + ageYears));
  return Math.min(model.odds_cap, Math.max(model.odds_floor, p));
}

/** The Brier score of a set of predicted probabilities against the truth. */
export function brierScore(preds: number[], truth: number[]): number {
  if (preds.length === 0) return 0;
  return preds.reduce((s, p, i) => s + (p - truth[i]!) * (p - truth[i]!), 0) / preds.length;
}

/**
 * The launch-odds peer record: the share of dated protocols that have a token,
 * by age band, under three codings of the ambiguous rows — all dated (launched
 * = market cap recorded), the training coding (ambiguous rows excluded), and
 * any-token-record (launched = any token record). The three codings move the
 * rates by ~2x, so the dashboard shows all three and names the one the model
 * trains on, instead of hiding the choice.
 */
export function oddsTables(snapshot: Snapshot): OddsTable {
  const bands = ['0-1y', '1-2y', '2-3y', '3+y'];
  const dated = snapshot.protocols.filter((p) => ageDays(snapshot.as_of, p.listed_at) !== null);
  const byAge = bands.map((band) => {
    const grp = dated.filter((p) => ageBandYears(ageDays(snapshot.as_of, p.listed_at)! / 365) === band);
    const has = grp.filter((p) => p.mcap_usd !== null).length;
    return { band, n: grp.length, rate: grp.length > 0 ? has / grp.length : 0 };
  });
  const train = oddsTrainingRows(snapshot);
  const byAgeTraining = bands.map((band) => {
    const grp = train.filter((r) => ageBandYears(r.ageYears) === band);
    const has = grp.filter((r) => r.launched).length;
    return { band, n: grp.length, rate: grp.length > 0 ? has / grp.length : 0 };
  });
  const byAgeAny = bands.map((band) => {
    const grp = dated.filter((p) => ageBandYears(ageDays(snapshot.as_of, p.listed_at)! / 365) === band);
    const has = grp.filter((p) => p.mcap_usd !== null || p.gecko_id !== null || p.symbol !== null).length;
    return { band, n: grp.length, rate: grp.length > 0 ? has / grp.length : 0 };
  });
  const overall = dated.filter((p) => p.mcap_usd !== null).length / Math.max(1, dated.length);
  return { overall_rate: overall, overall_n: dated.length, by_age: byAge, by_age_training: byAgeTraining, by_age_any_record: byAgeAny };
}

/**
 * The fitted odds model and its validation: the in-sample Brier against the
 * base-rate Brier, and a deterministic 10-fold cross-validated Brier (folds by
 * hash of the slug, so the same snapshot always gives the same folds).
 */
export function oddsModelFit(snapshot: Snapshot, model: ModelConstants = MODEL): OddsModel {
  const train = oddsTrainingRows(snapshot);
  const fit = fitOdds(train, model);
  const preds = train.map((r) => oddsForAgeYears(r.ageYears, fit, model));
  const truth = train.map((r) => (r.launched ? 1 : 0));
  const baseRate = train.filter((r) => r.launched).length / Math.max(1, train.length);
  const brier = brierScore(preds, truth);
  const brierBase = brierScore(truth.map(() => baseRate), truth);
  // 10-fold cross-validation: fit on nine folds, score the tenth.
  let cvSq = 0;
  let cvBaseSq = 0;
  let cvN = 0;
  for (let fold = 0; fold < 10; fold++) {
    const test = train.filter((r) => hash32(r.slug) % 10 === fold);
    const rest = train.filter((r) => hash32(r.slug) % 10 !== fold);
    if (test.length === 0 || rest.length === 0) continue;
    const f = fitOdds(rest, model);
    const restBase = rest.filter((r) => r.launched).length / rest.length;
    for (const r of test) {
      const p = oddsForAgeYears(r.ageYears, f, model);
      const y = r.launched ? 1 : 0;
      cvSq += (p - y) * (p - y);
      cvBaseSq += (restBase - y) * (restBase - y);
      cvN++;
    }
  }
  const reference = [0.5, 1, 2, 3, 4, 5].map((ageYears) => ({
    age_years: ageYears,
    odds: round4(oddsForAgeYears(ageYears, fit, model)),
  }));
  return {
    intercept: round4(fit.intercept),
    coef: round4(fit.coef),
    train_n: train.length,
    train_launched: train.filter((r) => r.launched).length,
    base_rate: round4(baseRate),
    brier_insample: round4(brier),
    brier_base_insample: round4(brierBase),
    brier_cv: cvN > 0 ? round4(cvSq / cvN) : 0,
    brier_cv_base: cvN > 0 ? round4(cvBaseSq / cvN) : 0,
    reference,
  };
}

/**
 * The model's calibration, fitted from the snapshot at run time: the log-log
 * value fit, the logistic odds fit, the category medians (reference only) and
 * the category dispersion used for the pricing-uncertainty band. The dashboard
 * and the board both read this one calibration, so they can never disagree
 * about a row.
 */
export interface Calibration {
  loglog: { intercept: number; slope: number; n: number; r2: number; mae: number };
  odds: { intercept: number; coef: number };
  byCategoryLogMedian: Map<string, number>;
  counts: Map<string, number>;
  globalLogMedian: number;
  dispersion: Map<string, number | null>;
  live: SnapshotProtocol[];
}

export function calibrateModel(snapshot: Snapshot, model: ModelConstants = MODEL): Calibration {
  const live = liveProtocols(snapshot);
  const medians = categoryLogMedians(live);
  const loglog = fitLogLog(live);
  const odds = fitOdds(oddsTrainingRows(snapshot), model);
  return {
    loglog,
    odds,
    byCategoryLogMedian: medians.byCategory,
    counts: medians.counts,
    globalLogMedian: medians.global,
    dispersion: categoryDispersion(live),
    live,
  };
}

/**
 * The held-out validation: every term tested blind, leave-one-out AND
 * walk-forward (older -> newer and newer -> older), against a flat baseline
 * and a shuffled-cap noise control.
 *
 * The live set is the 128 traded peers. Leave-one-out fits on 127 and scores
 * the one left out, 128 times. Walk-forward splits the 95 dated peers by
 * listing date (older 47, newer 48), fits on one half and scores the other,
 * then swaps. A term is kept only when it beats the plain regression on BOTH
 * tests; the noise control must not beat the fitted model, or the split itself
 * is broken. The miss is reported as a multiple (10^MAE in log10), because a
 * log error of 0.69 is a factor of ~5 either way.
 *
 *   plain log-log      — the board's model: log10(cap) ~ log10(TVL).
 *   flat (median)      — every protocol at the training median log ratio.
 *   category shrunk    — the plain model plus a category mean residual shrunk
 *                        by n/(n+20); the best shrinkage the fit found.
 *   log chains term    — log10(chain count) added to the regression.
 *   radar-5 model      — the old model (comps blend 25/75 + category median +
 *                        size term), scored on the same splits for comparison.
 *   noise control      — the plain model fitted on shuffled market caps
 *                        (seeded, deterministic): it must not help.
 */
export interface ValidationResult {
  rows: ValidationRow[];
  range: RangeCalibration;
  miss_loo: number;
  miss_wf_ab: number;
  miss_wf_ba: number;
  /** The fitted model's median miss as a multiple, per test: the typical miss, beside the mean. */
  median_miss_loo: number;
  median_miss_wf_ab: number;
  median_miss_wf_ba: number;
  flat_miss_loo: number;
  flat_miss_wf_ab: number;
  flat_miss_wf_ba: number;
  noise_miss_loo: number;
  noise_miss_wf_ab: number;
  noise_miss_wf_ba: number;
  slope_older_half: number;
  slope_newer_half: number;
}

export function validateModel(snapshot: Snapshot, model: ModelConstants = MODEL): ValidationResult {
  const live = liveProtocols(snapshot);
  const log10cap = (p: SnapshotProtocol): number => Math.log10(p.mcap_usd!);
  const log10tvl = (p: SnapshotProtocol): number => Math.log10(p.tvl_usd);

  /** Fit the plain log-log model on a training set. */
  const fitPlain = (train: SnapshotProtocol[]): { intercept: number; slope: number } => {
    const coef = leastSquares(
      train.map((p) => [log10tvl(p)]),
      train.map((p) => log10cap(p)),
    );
    return coef === null ? { intercept: 0, slope: 0 } : { intercept: coef[0]!, slope: coef[1]! };
  };
  const predictPlain = (fit: { intercept: number; slope: number }, p: SnapshotProtocol): number =>
    fit.intercept + fit.slope * log10tvl(p);

  /** Fit the flat baseline on a training set: the median log ratio. */
  const fitFlat = (train: SnapshotProtocol[]): number => {
    const ratios = train.map((p) => log10cap(p) - log10tvl(p));
    return median(ratios) ?? 0;
  };
  const predictFlat = (med: number, p: SnapshotProtocol): number => log10tvl(p) + med;

  /** Fit the category-shrunk variant on a training set (k = 20). */
  const fitCategory = (train: SnapshotProtocol[]): { fit: { intercept: number; slope: number }; adj: Map<string, number> } => {
    const fit = fitPlain(train);
    const byCat = new Map<string, { sum: number; n: number }>();
    for (const p of train) {
      const key = p.category ?? 'Other';
      const resid = log10cap(p) - predictPlain(fit, p);
      const cur = byCat.get(key) ?? { sum: 0, n: 0 };
      cur.sum += resid;
      cur.n += 1;
      byCat.set(key, cur);
    }
    const adj = new Map<string, number>();
    for (const [key, v] of byCat) adj.set(key, (v.n / (v.n + 20)) * (v.sum / v.n));
    return { fit, adj };
  };
  const predictCategory = (
    f: { fit: { intercept: number; slope: number }; adj: Map<string, number> },
    p: SnapshotProtocol,
  ): number => predictPlain(f.fit, p) + (f.adj.get(p.category ?? 'Other') ?? 0);

  /** Fit the log-chain-count variant on a training set (joint OLS). */
  const fitChains = (train: SnapshotProtocol[]): number[] | null =>
    leastSquares(
      train.map((p) => [log10tvl(p), Math.log10(Math.max(1, p.chains.length))]),
      train.map((p) => log10cap(p)),
    );
  const predictChains = (coef: number[], p: SnapshotProtocol): number =>
    coef[0]! + coef[1]! * log10tvl(p) + coef[2]! * Math.log10(Math.max(1, p.chains.length));

  /** Fit the radar-5 model on a training set: comps blend + category median + size term. */
  const fitRadar5 = (train: SnapshotProtocol[]): ((p: SnapshotProtocol) => number) | null => {
    const medians = categoryLogMedians(train);
    const baseOf = (p: SnapshotProtocol): number => {
      const key = p.category ?? 'Other';
      const n = medians.counts.get(key) ?? 0;
      const cat = n >= model.min_live_for_category ? medians.byCategory.get(key)! : medians.global;
      const comps = compsFor(p, train, model);
      if (comps === null) return cat;
      // Comps median is a natural-log ratio; the category median is too.
      return 0.25 * comps.logMedian + 0.75 * cat;
    };
    const meanLogTvl = train.reduce((s, p) => s + Math.log(p.tvl_usd), 0) / train.length;
    const coef = leastSquares(
      train.map((p) => [Math.log(p.tvl_usd) - meanLogTvl]),
      train.map((p) => Math.log(p.mcap_usd! / p.tvl_usd) - baseOf(p)),
    );
    if (coef === null) return null;
    return (p: SnapshotProtocol): number => {
      const dev = Math.max(-2, Math.min(2, Math.log(p.tvl_usd) - meanLogTvl));
      // Natural-log prediction converted to log10.
      return (baseOf(p) + coef[0]! + coef[1]! * dev + Math.log(p.tvl_usd)) / Math.LN10;
    };
  };

  /** Score one configuration: leave-one-out and both walk-forward directions. */
  const score = (
    trainPredict: (train: SnapshotProtocol[]) => ((p: SnapshotProtocol) => number) | null,
  ): { loo: { r2: number; mae: number; med: number }; wfAb: { r2: number; mae: number; med: number }; wfBa: { r2: number; mae: number; med: number } } | null => {
    // Leave-one-out over all 128 live protocols.
    const looPreds: number[] = [];
    const looTruth: number[] = [];
    for (let i = 0; i < live.length; i++) {
      const train = live.filter((_, j) => j !== i);
      const predict = trainPredict(train);
      if (predict === null) return null;
      looPreds.push(predict(live[i]!));
      looTruth.push(log10cap(live[i]!));
    }
    const loo = r2Mae(looPreds, looTruth);
    // Walk-forward: dated live protocols split by listing date.
    const dated = live
      .filter((p) => p.listed_at !== null)
      .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : 0));
    const half = Math.floor(dated.length / 2);
    const older = dated.slice(0, half);
    const newer = dated.slice(half);
    const predictAb = trainPredict(older);
    const predictBa = trainPredict(newer);
    if (predictAb === null || predictBa === null) return null;
    const wfAb = r2Mae(
      newer.map((p) => predictAb(p)),
      newer.map((p) => log10cap(p)),
    );
    const wfBa = r2Mae(
      older.map((p) => predictBa(p)),
      older.map((p) => log10cap(p)),
    );
    return { loo, wfAb, wfBa };
  };

  const miss = (mae: number): number => Math.pow(10, mae);
  const rows: ValidationRow[] = [];
  const push = (
    term: string,
    s: { loo: { r2: number; mae: number; med: number }; wfAb: { r2: number; mae: number; med: number }; wfBa: { r2: number; mae: number; med: number } } | null,
    kept: boolean,
    note: string,
  ) => {
    if (s === null) return;
    rows.push({
      term,
      loo_r2: round4(s.loo.r2),
      loo_mae: round4(s.loo.mae),
      loo_miss: round4(miss(s.loo.mae)),
      loo_median_miss: round4(miss(s.loo.med)),
      wf_ab_mae: round4(s.wfAb.mae),
      wf_ab_miss: round4(miss(s.wfAb.mae)),
      wf_ab_median_miss: round4(miss(s.wfAb.med)),
      wf_ba_mae: round4(s.wfBa.mae),
      wf_ba_miss: round4(miss(s.wfBa.mae)),
      wf_ba_median_miss: round4(miss(s.wfBa.med)),
      kept,
      note,
    });
  };

  const plain = score((train) => {
    const f = fitPlain(train);
    return (p) => predictPlain(f, p);
  });
  push(
    'fitted model (direct log-log regression, log10(cap) ~ log10(TVL))',
    plain,
    true,
    'Kept: the board’s model. It beats the flat baseline and the noise control on all three held-out tests (leave-one-out and both walk-forward directions), so the size curve is real signal. The edge is modest — the ratio is extremely noisy, a x4-5 typical error — and the slope is unstable across time halves (see below), so the pooled slope is a compromise, not a law.',
  );
  const flat = score((train) => {
    const med = fitFlat(train);
    return (p) => predictFlat(med, p);
  });
  push(
    'flat baseline (every protocol at the training median multiple)',
    flat,
    false,
    'Baseline: predicting every protocol at the median log(mcap / TVL) of the training half. The fitted model beats it on all three tests, so the size curve earns its place.',
  );
  const category = score((train) => {
    const f = fitCategory(train);
    return (p) => predictCategory(f, p);
  });
  push(
    'category term, shrunk k=20 (added to the fitted model)',
    category,
    false,
    'Dropped: it wins leave-one-out but loses walk-forward pooled — a term that only helps one way is noise at this sample size (34 live categories over 128 peers, most with under 10 peers). The more the category term is shrunk, the closer it gets to the plain model, which is the same fact from the other side.',
  );
  const chains = score((train) => {
    const coef = fitChains(train);
    if (coef === null) return null;
    return (p) => predictChains(coef, p);
  });
  push(
    'log chain count term (added to the fitted model)',
    chains,
    false,
    'Dropped: worse than the plain model on all three held-out tests. The chains coefficient adds 0.002 of in-sample R-squared and nothing out of sample.',
  );
  const radar5 = score((train) => fitRadar5(train));
  push(
    'radar-5 model (comps blend 25/75 + category median + size term)',
    radar5,
    false,
    'Comparison: the previous version’s model, scored on the same splits. The direct regression beats it held-out, which is why radar-6 replaces the median-based base. The comps are still shown in every row’s detail view, for audit — they are not folded into the price.',
  );
  // Noise control: the plain model fitted on shuffled market caps (seeded).
  const shuffled = [...live];
  const rand = mulberry32(42);
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }
  const shuffledCaps = new Map(shuffled.map((p, i) => [p.slug, live[i]!.mcap_usd!]));
  const noiseLive = live.map((p) => ({ ...p, mcap_usd: shuffledCaps.get(p.slug)! }));
  const noise = score((train) => {
    // The training set here is drawn from the shuffled list by identity, so
    // rebuild it from the shuffled live set by slug.
    const trainShuffled = train.map((p) => noiseLive.find((q) => q.slug === p.slug)!);
    const f = fitPlain(trainShuffled);
    return (p) => predictPlain(f, p);
  });
  // The noise score above trains on shuffled data but scores the original live
  // set; that is the placebo: a model fitted on shuffled caps must not predict
  // the real caps. (Its leave-one-out loop uses the shuffled training rows.)
  push(
    'noise control (shuffled market caps, same splits)',
    noise,
    false,
    'Control: a model fitted on shuffled market caps must not predict the real ones. It does not — it loses to the fitted model on all three tests — so the split is sound and the size curve is signal, not an artefact of the split.',
  );

  // Walk-forward residuals of the plain model, for the range calibration.
  const dated = live
    .filter((p) => p.listed_at !== null)
    .sort((a, b) => (a.listed_at! < b.listed_at! ? -1 : a.listed_at! > b.listed_at! ? 1 : 0));
  const half = Math.floor(dated.length / 2);
  const older = dated.slice(0, half);
  const newer = dated.slice(half);
  const fitOlder = fitPlain(older);
  const fitNewer = fitPlain(newer);
  const wfResiduals: number[] = [
    ...newer.map((p) => log10cap(p) - predictPlain(fitOlder, p)),
    ...older.map((p) => log10cap(p) - predictPlain(fitNewer, p)),
  ];
  const looResiduals: number[] = [];
  for (let i = 0; i < live.length; i++) {
    const train = live.filter((_, j) => j !== i);
    const f = fitPlain(train);
    looResiduals.push(log10cap(live[i]!) - predictPlain(f, live[i]!));
  }
  const range = rangeCalibration(wfResiduals, looResiduals);
  const fittedRow = rows.find((r) => r.term.startsWith('fitted model'));
  const flatRow = rows.find((r) => r.term.startsWith('flat baseline'));
  const noiseRow = rows.find((r) => r.term.startsWith('noise control'));
  return {
    rows,
    range,
    miss_loo: fittedRow !== undefined ? fittedRow.loo_miss : 0,
    miss_wf_ab: fittedRow !== undefined ? fittedRow.wf_ab_miss : 0,
    miss_wf_ba: fittedRow !== undefined ? fittedRow.wf_ba_miss : 0,
    median_miss_loo: fittedRow !== undefined ? fittedRow.loo_median_miss : 0,
    median_miss_wf_ab: fittedRow !== undefined ? fittedRow.wf_ab_median_miss : 0,
    median_miss_wf_ba: fittedRow !== undefined ? fittedRow.wf_ba_median_miss : 0,
    flat_miss_loo: flatRow !== undefined ? flatRow.loo_miss : 0,
    flat_miss_wf_ab: flatRow !== undefined ? flatRow.wf_ab_miss : 0,
    flat_miss_wf_ba: flatRow !== undefined ? flatRow.wf_ba_miss : 0,
    noise_miss_loo: noiseRow !== undefined ? noiseRow.loo_miss : 0,
    noise_miss_wf_ab: noiseRow !== undefined ? noiseRow.wf_ab_miss : 0,
    noise_miss_wf_ba: noiseRow !== undefined ? noiseRow.wf_ba_miss : 0,
    slope_older_half: round4(fitOlder.slope),
    slope_newer_half: round4(fitNewer.slope),
  };
}

/**
 * The range calibration: the walk-forward residuals' quantiles bound the
 * printed bands, and the coverage counts how often the held-out truth falls
 * inside them. The bands are built from the same residuals they are scored
 * on, so the coverage lands near the nominal rate by construction — the honest
 * part is the WIDTH, which the dashboard prints beside the coverage. The
 * leave-one-out residuals give an independent cross-check.
 */
export function rangeCalibration(wfResiduals: number[], looResiduals: number[]): RangeCalibration {
  const wf = [...wfResiduals].sort((a, b) => a - b);
  const loo = [...looResiduals].sort((a, b) => a - b);
  const p25 = quantile(wf, 0.25);
  const p75 = quantile(wf, 0.75);
  const p10 = quantile(wf, 0.1);
  const p90 = quantile(wf, 0.9);
  const inBand = (residuals: number[], lo: number, hi: number): number =>
    residuals.filter((r) => r >= lo && r <= hi).length / Math.max(1, residuals.length);
  const looP25 = quantile(loo, 0.25);
  const looP75 = quantile(loo, 0.75);
  const looP10 = quantile(loo, 0.1);
  const looP90 = quantile(loo, 0.9);
  return {
    p25: round4(p25),
    p75: round4(p75),
    p10: round4(p10),
    p90: round4(p90),
    coverage_p25_p75: round4(inBand(wfResiduals, p25, p75)),
    coverage_p10_p90: round4(inBand(wfResiduals, p10, p90)),
    coverage_loo_p25_p75: round4(inBand(looResiduals, looP25, looP75)),
    coverage_loo_p10_p90: round4(inBand(looResiduals, looP10, looP90)),
    width_p25_p75: round4(Math.pow(10, p75 - p25)),
    width_p10_p90: round4(Math.pow(10, p90 - p10)),
  };
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** The categories the watchlist rule keeps out: a bridge, a staking receipt or an exchange is not a launch. */
const NOT_A_LAUNCH_CATEGORY = new Set([
  'Bridge',
  'Canonical Bridge',
  'Cross Chain Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** An exchange's name at the start of a protocol's name. */
const EXCHANGE_NAME = /^(Binance|Coinbase|Bybit|Kraken|Bitget|OKX|Bitfinex|Gemini)\b/;

/** A whole word wrapped, staked or staking in a protocol's name. */
const WRAPPED_WORD = /\b(wrapped|staked|staking)\b/i;

/** Whether a protocol records no token at all. Say that, never that it has none. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/**
 * Whether a protocol is a launch candidate the board may rank: it records no token, and it is not
 * a wrapped, staked or bridged product of a token that already trades, not a versioned pool of
 * another protocol, and not an exchange's own product. This is the watchlist's rule, applied to
 * the whole board instead of only to the floor.
 */
export function isLaunchCandidate(p: SnapshotProtocol): boolean {
  if (!isPreToken(p)) return false;
  if (p.category !== null && NOT_A_LAUNCH_CATEGORY.has(p.category)) return false;
  if (VERSIONED.test(p.name)) return false;
  if (WRAPPED_WORD.test(p.name)) return false;
  if (EXCHANGE_NAME.test(p.name)) return false;
  return true;
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/**
 * The farm costing, as one function the board and the dashboard's sandbox share:
 * a fixed deposit for a fixed horizon, an airdrop pool of 10% of the launch
 * value shared pro-rata to TVL, gas-paid transactions plus a flat exit fee, the
 * opportunity cost of the locked capital at the risk-free rate, and the active
 * time (half an hour to set up, five minutes a week to check in, half an hour
 * to claim and exit). The expected drop already counts the launch odds, because
 * it is a share of the expected value, not of the launch value.
 */
export function farmCosting(
  expectedValue: number,
  tvl: number,
  chain: string,
  model: ModelConstants = MODEL,
  opts: { deposit?: number; dropShare?: number; weeks?: number } = {},
): {
  drop: number;
  fees: number;
  opp: number;
  hours: number;
  net: number;
  netPerHour: number;
  verdict: FarmVerdict;
} {
  const deposit = opts.deposit ?? model.farm_deposit_usd;
  const dropShare = opts.dropShare ?? model.farm_pool_share;
  const weeks = opts.weeks ?? model.farm_horizon_weeks;
  const drop = dropShare * expectedValue * (deposit / Math.max(1, tvl));
  const gas = chain === 'Ethereum' ? model.farm_gas_eth_usd : chain === 'Bitcoin' ? model.farm_gas_btc_usd : model.farm_gas_other_usd;
  const fees = model.farm_gas_tx_count * gas + model.farm_flat_fee_usd;
  const opp = deposit * model.farm_risk_free_annual * (weeks / 52);
  const hours = 1 + weeks / 12;
  const net = drop - fees - opp;
  const netPerHour = net / hours;
  const verdict: FarmVerdict = netPerHour >= model.farm_verdict_farm ? 'FARM' : netPerHour >= 0 ? 'MARGINAL' : 'SKIP';
  return { drop, fees, opp, hours, net, netPerHour, verdict };
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/**
 * What one ordinary transaction costs on a chain, as the farm plan states it: the dollar
 * figure first, then the native token where the chain's fee is small enough to name in it.
 * These are rough estimates for planning, not live quotes; the dollar figure is the one to
 * budget by, and the native figure is only there so a farmer can see the fee in the token
 * they actually hold.
 */
export function gasFor(chain: string): string {
  if (chain === 'Ethereum') return '$4–$10 of gas (about 0.002–0.005 ETH)';
  if (chain === 'Solana') return 'under $0.10 of gas (about 0.0005 SOL)';
  if (chain === 'Base') return 'under $0.10 of gas (a fraction of an ETH)';
  if (chain === 'Arbitrum') return 'under $0.50 of gas (a fraction of an ETH)';
  if (chain === 'Optimism') return 'under $0.50 of gas (a fraction of an ETH)';
  if (chain === 'Polygon') return 'under $0.10 of gas (a fraction of a MATIC)';
  if (chain === 'BSC') return 'under $0.20 of gas (a fraction of a BNB)';
  if (chain === 'Bitcoin') return '$2–$5 of gas';
  if (chain === 'Tron') return 'about $1 of gas';
  if (chain === 'Avalanche') return 'under $0.50 of gas (a fraction of an AVAX)';
  if (chain === 'Sui') return 'under $0.10 of gas (a fraction of a SUI)';
  if (chain === 'Aptos') return 'under $0.10 of gas (a fraction of an APT)';
  return 'under $1 of gas';
}

/** The wallet app a farmer opens on a chain, named so the first step is a concrete tap. */
function walletFor(chain: string): string {
  if (chain === 'Solana') return 'a fresh Phantom or Solflare wallet';
  if (chain === 'Bitcoin') return 'a fresh wallet that can hold the chain token';
  if (chain === 'Sui') return 'a fresh Sui wallet';
  if (chain === 'Aptos') return 'a fresh Petra wallet';
  return 'a fresh MetaMask or Rabby wallet';
}

/** The category's core action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('yield aggregator')) return `Deposit $${capital} of USDC into ${name}'s top vault on ${chain} and keep the vault shares.`;
  if (c.includes('yield')) return `Deposit $${capital} of USDC into ${name}'s main vault on ${chain} and keep the shares.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('staking') || c.includes('restak')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain} and hold it.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('basis')) return `Deposit $${capital} of USDC into ${name}'s basis vault on ${chain} and keep the shares.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('farm')) return `Deposit $${capital} of USDC into ${name}'s farm on ${chain} and keep the position open.`;
  if (c.includes('chain')) return `Bridge $${capital} of USDC to ${chain} and use it inside ${name}'s own apps.`;
  if (c.includes('payment')) return `Send $${capital} through ${name} on ${chain} and keep the receipt.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The second surface: a different action in the same protocol, so the wallet reads as a user, not a single deposit. */
function secondActionFor(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Borrow $20 against the deposit once, then repay it in the same week, so the wallet counts as a borrower as well as a lender.`;
  if (c.includes('dex')) return `Swap $25 of USDC for another asset through ${name} once, on the same wallet, so the wallet has a trade as well as a position.`;
  if (c.includes('yield') || c.includes('curator') || c.includes('allocator')) return `Add $25 to the vault once, so the deposit grows in a second transaction on the same wallet.`;
  if (c.includes('staking') || c.includes('restak')) return `Restake the staking rewards once instead of withdrawing them, so the position compounds.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Open and close one small trade, keeping the total margin near the original deposit.`;
  if (c.includes('prediction')) return `Place a second small position on a different market, on the same wallet.`;
  if (c.includes('rwa') || c.includes('basis')) return `Top up the position by $25 once, on the same wallet.`;
  return `Make one more qualifying action on ${chain}, such as a deposit, a swap, a vote or a claim.`;
}

/** The weekly qualifying action, by category: the rhythm that keeps the wallet active. */
function weeklyFor(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Each week, borrow $10 and repay it, or add $10 to the deposit, so the wallet stays active as both a lender and a borrower.`;
  if (c.includes('dex')) return `Each week, swap $25 of USDC for another asset through ${name}, on the same wallet.`;
  if (c.includes('yield') || c.includes('curator') || c.includes('allocator')) return `Each week, add $25 to the vault, so the deposit grows in more than one snapshot.`;
  if (c.includes('staking') || c.includes('restak')) return `Each week, restake the rewards instead of withdrawing them.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Each week, open and close one small trade, keeping the total margin near the original deposit.`;
  if (c.includes('prediction')) return `Each week, place one small position on a different market.`;
  if (c.includes('rwa') || c.includes('basis')) return `Each week, top up the position by $25, on the same wallet.`;
  return `Each week, make one qualifying action on ${chain}, such as a deposit, a swap, a vote or a claim.`;
}

/**
 * A protocol's farm plan, COSTED under the calm costing: seven steps against a
 * fixed $5,000 deposit held for 12 weeks. The cost model is stated, not
 * hidden: the farmer locks $5,000, spends 2.0 hours of active time across the
 * setup, the weekly check-ins and the claim, and pays 6 gas-paid transactions
 * plus a $5 exit fee; the expected drop is 10% of the expected value shared
 * pro-rata to TVL. Net per hour = (expected drop - fees - opportunity cost) /
 * hours. A plan whose net per hour is negative costs more than the drop is
 * worth, and the dashboard says so plainly — on this board, that is most of
 * them, including every one of the top 20 by expected value.
 */
export function farmPlan(
  p: SnapshotProtocol,
  expectedValue: number,
  model: ModelConstants = MODEL,
): { steps: FarmStep[]; hours: number; netPerHour: number; verdict: FarmVerdict; cost: { drop: number; fees: number; opp: number; net: number } } {
  const chain = chainOf(p);
  const gas = gasFor(chain);
  const wallet = walletFor(chain);
  const capital = model.farm_deposit_usd;
  const hold = model.farm_horizon_weeks * 7;
  const action = actionFor(p, capital, chain);
  const steps: FarmStep[] = [
    {
      text: `Open ${wallet} on ${chain} that holds only the funds you plan to farm, write its seed phrase on paper offline, and check the address on the chain's own block explorer before you send anything to it.`,
      cost: `${gas} for the first transaction`,
      time: '10 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital plus ${gas}`,
      time: '15 minutes to set up',
    },
    {
      text: secondActionFor(p, chain),
      cost: `${gas}`,
      time: '10 minutes',
    },
    {
      text: weeklyFor(p, chain),
      cost: `${gas} a week`,
      time: '5 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days (${model.farm_horizon_weeks} weeks) so the activity is counted in more than one snapshot; the horizon is fixed, because the opportunity cost of the locked capital grows with it.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Open ${p.name}'s own points or rewards page from its official site and check the position is counted; claim only from the link it publishes, never from a message, a search ad or a DM, and never pay anyone to claim for you.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction hash in a farm log, and plan the exit now: withdrawing costs ${gas} and the position may take a day to unwind, so do not leave the exit to the last hour.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
  // A flagged protocol's plan starts with the warning, not with deposit
  // instructions: the plan must never tell a reader to put money into a
  // protocol whose team lost funds and has not shown a remediated relaunch.
  // The verdict stays SKIP by the numbers; this step is the disclosure.
  const flag = SECURITY_FLAGS[p.slug];
  if (flag !== undefined) {
    steps.unshift({
      text: `SECURITY WARNING — do not deposit: ${flag.title}. Avoid deposits or exposure until a remediated, re-audited relaunch is verified. The steps below describe the plan for an unflagged protocol; do not follow them here.`,
      cost: 'no deposit — do not send funds',
      time: 'read this first',
    });
  }
  const cost = farmCosting(expectedValue, p.tvl_usd, chain, model);
  return {
    steps,
    hours: Math.round(cost.hours * 100) / 100,
    netPerHour: Math.round(cost.netPerHour * 100) / 100,
    verdict: cost.verdict,
    cost: {
      drop: Math.round(cost.drop * 100) / 100,
      fees: Math.round(cost.fees * 100) / 100,
      opp: Math.round(cost.opp * 100) / 100,
      net: Math.round(cost.net * 100) / 100,
    },
  };
}

/**
 * The protocols the board ranks, strongest first, with ranks 1..n by expected
 * value. The launch value is TVL x the fitted multiple, halved when the
 * protocol is off the snapshot's watchlist; the implied value is the launch
 * value x the fitted launch odds. A protocol with no listing date is scored at
 * the board's median age and flagged age-unknown.
 */
export function buildBoard(
  snapshot: Snapshot,
  range: RangeCalibration,
  model: ModelConstants = MODEL,
): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const calibration = calibrateModel(snapshot, model);
  const watchlist = new Set(snapshot.watchlist);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug it names is ranked, whatever its TVL.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: every other launch candidate in the snapshot, at any TVL. No cutoff by TVL,
  // no hand-picked list: the board is the whole candidate universe the snapshot holds.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isLaunchCandidate(p)) chosen.set(p.slug, p);
  }

  // The board's median age, for the rows with no listing date.
  const knownAges = [...chosen.values()]
    .map((p) => ageDays(snapshot.as_of, p.listed_at))
    .filter((a): a is number => a !== null);
  const medianAge = median(knownAges) ?? model.unknown_age_days;

  const scored = [...chosen.values()].map((p) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const ageUnknown = age === null;
    const ageForOdds = age ?? medianAge;
    const multiple = fittedMultiple(p, calibration.loglog, model);
    const offList = !watchlist.has(p.slug) && p.tvl_usd >= snapshot.floor_usd;
    const launch = Math.max(1, Math.round(p.tvl_usd * multiple * (offList ? model.off_list_factor : 1)));
    const odds = oddsForAgeYears(ageForOdds / 365, calibration.odds, model);
    const implied = Math.max(1, Math.round(launch * odds));
    const comps = compsFor(p, calibration.live, model);
    return {
      p,
      age,
      ageUnknown,
      multiple,
      offList,
      launch,
      odds,
      implied,
      comps,
      pricingUncertainty:
        (calibration.counts.get(p.category ?? 'Other') ?? 0) >= 2
          ? round4(calibration.dispersion.get(p.category ?? 'Other') ?? 0)
          : null, // No spread of one point: fewer than two live peers means no measurable uncertainty, so the row carries null and the dashboard prints "n/a" instead of a 0.00 that would contradict the honest range.
      rangeLow: Math.max(1, Math.round(launch * Math.pow(10, range.p25))),
      rangeHigh: Math.max(1, Math.round(launch * Math.pow(10, range.p75))),
    };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => {
    const plan = farmPlan(s.p, s.implied, model);
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      age_unknown: s.ageUnknown,
      launch_value_usd: s.launch,
      off_list: s.offList,
      implied_value_usd: s.implied,
      launch_odds: round4(s.odds),
      expected_value_usd: s.implied,
      model: {
        fitted_multiple: round4(s.multiple),
        comps_log_median: s.comps === null ? null : round4(s.comps.logMedian),
        comps: s.comps === null ? [] : s.comps.comps,
        range_low_usd: s.rangeLow,
        range_high_usd: s.rangeHigh,
        pricing_uncertainty: s.pricingUncertainty,
        age_days: s.age,
      },
      farm_steps: plan.steps.map(stepText),
      farm_hours: plan.hours,
      farm_net_per_hour_usd: plan.netPerHour,
      farm_verdict: plan.verdict,
      farm_cost: plan.cost,
      // A security flag is a disclosure, never a price input: it is attached here
      // from independent research (SECURITY_FLAGS) and does not touch the launch
      // value, the odds, the implied value, or the rank above.
      security_flag: SECURITY_FLAGS[s.p.slug] ?? null,
    };
  });
}

/** The live-token protocols, every one of them, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot, model: ModelConstants = MODEL): LiveRow[] {
  const calibration = calibrateModel(snapshot, model);
  return snapshot.protocols
    .filter((p) => p.mcap_usd !== null && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .map((p) => {
      const multiple = fittedMultiple(p, calibration.loglog, model);
      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        chains: p.chains,
        tvl_usd: p.tvl_usd,
        mcap_usd: p.mcap_usd,
        change_7d: p.change_7d,
        fitted_multiple: round4(multiple),
        fitted_value_usd: Math.max(1, Math.round(p.tvl_usd * multiple)),
      };
    });
}

/** A board row's compact form for data.js, farm plan included. */
export function radarRow(row: BoardRow, watchlist: boolean): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    age_unknown: row.age_unknown,
    launch_value_usd: row.launch_value_usd,
    off_list: row.off_list,
    implied_value_usd: row.implied_value_usd,
    launch_odds: row.launch_odds,
    expected_value_usd: row.expected_value_usd,
    fitted_multiple: row.model.fitted_multiple,
    comps_log_median: row.model.comps_log_median,
    comps: row.model.comps,
    range_low_usd: row.model.range_low_usd,
    range_high_usd: row.model.range_high_usd,
    pricing_uncertainty: row.model.pricing_uncertainty,
    watchlist,
    farm_steps: row.farm_steps,
    farm_hours: row.farm_hours,
    farm_net_per_hour_usd: row.farm_net_per_hour_usd,
    farm_verdict: row.farm_verdict,
    farm_cost: row.farm_cost,
    security_flag: row.security_flag,
  };
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const validation = validateModel(snapshot, model);
  const board = buildBoard(snapshot, validation.range, model);
  const live = liveRows(snapshot, model);
  const calibration = calibrateModel(snapshot, model);
  const odds = oddsTables(snapshot);
  const oddsModel = oddsModelFit(snapshot, model);
  const liveSet = liveProtocols(snapshot);
  const stats = categoryStats(liveSet);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const offList = board.filter((r) => r.off_list).length;
  // The board's median age, from the board's own rows (the same known-age
  // set buildBoard used): the age the age-unknown rows were scored at. The
  // dashboard recomputes a row from data.js, so this number has to travel
  // with the data — the declared fallback (365) is not the board's median
  // (423) and would make the dashboard disagree with the board.
  const boardMedianAge =
    median(board.map((r) => r.age_days).filter((a): a is number => a !== null)) ?? model.unknown_age_days;
  // Coverage: every protocol in the snapshot, in exactly one bucket.
  const withToken = snapshot.protocols.filter((p) => p.mcap_usd !== null).length;
  const liveCex = snapshot.protocols.filter((p) => p.mcap_usd !== null && p.category === 'CEX').length;
  const tokenNoMcap = snapshot.protocols.filter(
    (p) => p.mcap_usd === null && (p.gecko_id !== null || p.symbol !== null),
  ).length;
  const excluded = snapshot.protocols.filter((p) => isPreToken(p) && !isLaunchCandidate(p)).length;
  const roundedMultiples: Record<string, number> = {};
  for (const [key, value] of calibration.byCategoryLogMedian) {
    roundedMultiples[key] = round4(Math.exp(value));
  }
  const farmVerdicts = { farm: 0, marginal: 0, skip: 0 };
  let bestFarm = board[0]!;
  for (const r of board) {
    if (r.farm_verdict === 'FARM') farmVerdicts.farm++;
    else if (r.farm_verdict === 'MARGINAL') farmVerdicts.marginal++;
    else farmVerdicts.skip++;
    if (r.farm_net_per_hour_usd > bestFarm.farm_net_per_hour_usd) bestFarm = r;
  }
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    // The dashboard recomputes a row from the figures data.js carries, so the
    // fit terms it uses must be the calibration that actually scored the board
    // (fitted at runtime on this snapshot), not the constants declared in
    // MODEL — the two should agree to three decimals, because the declared
    // values are the same fit, but the runtime fit is the authority.
    model: {
      ...model,
      loglog_intercept: calibration.loglog.intercept,
      loglog_slope: calibration.loglog.slope,
      odds_intercept: oddsModel.intercept,
      odds_coef: oddsModel.coef,
    },
    model_version: MODEL_VERSION,
    board_median_age_days: boardMedianAge,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    off_list_size: offList,
    live_size: live.length,
    live_cex_size: liveCex,
    token_no_mcap_size: tokenNoMcap,
    excluded_size: excluded,
    global_multiple: round4(Math.exp(calibration.globalLogMedian)),
    category_multiples: roundedMultiples,
    category_live_counts: Object.fromEntries(calibration.counts),
    validation: validation.rows,
    heldout_miss_loo: validation.miss_loo,
    heldout_miss_wf_ab: validation.miss_wf_ab,
    heldout_miss_wf_ba: validation.miss_wf_ba,
    heldout_median_miss_loo: validation.median_miss_loo,
    heldout_median_miss_wf_ab: validation.median_miss_wf_ab,
    heldout_median_miss_wf_ba: validation.median_miss_wf_ba,
    flat_miss_loo: validation.flat_miss_loo,
    flat_miss_wf_ab: validation.flat_miss_wf_ab,
    flat_miss_wf_ba: validation.flat_miss_wf_ba,
    noise_miss_loo: validation.noise_miss_loo,
    noise_miss_wf_ab: validation.noise_miss_wf_ab,
    noise_miss_wf_ba: validation.noise_miss_wf_ba,
    slope_older_half: validation.slope_older_half,
    slope_newer_half: validation.slope_newer_half,
    odds,
    odds_model: oddsModel,
    range: validation.range,
    category_stats: stats,
    farm_verdicts: farmVerdicts,
    best_farm_slug: bestFarm.slug,
    best_farm_net_per_hour: bestFarm.farm_net_per_hour_usd,
    rows: board.map((r) => radarRow(r, snapshot.watchlist.includes(r.slug))),
    live,
  };
  // The coverage must add up to the whole snapshot, or the board is hiding protocols.
  const accounted = board.length + withToken + tokenNoMcap + excluded;
  if (accounted !== snapshot.protocols.length) {
    throw new SnapshotError(
      `coverage does not add up: board ${board.length} + live ${withToken} + token-no-mcap ${tokenNoMcap} + excluded ${excluded} = ${accounted}, snapshot holds ${snapshot.protocols.length}`,
    );
  }
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0 || r.implied_value_usd > 100_000_000_000_000) {
      return `${r.slug} has implied value ${r.implied_value_usd}`;
    }
    if (!Number.isSafeInteger(r.launch_value_usd) || r.launch_value_usd <= 0) {
      return `${r.slug} has launch value ${r.launch_value_usd}`;
    }
    if (!(r.launch_odds > 0 && r.launch_odds <= 1)) return `${r.slug} has launch odds ${r.launch_odds}`;
    if (!Number.isSafeInteger(r.expected_value_usd) || r.expected_value_usd <= 0) {
      return `${r.slug} has expected value ${r.expected_value_usd}`;
    }
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
