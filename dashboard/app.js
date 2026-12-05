// Token Radar v6's dashboard (radar-6). Method: dashboard/0-method.md. No network: every byte it shows is in data.js.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = {
    q: '', category: 'all', chain: 'all', tab: 'pre-token', watchlistOnly: false,
    sort: 'implied', dir: -1, selected: null,
  };

  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtOdds(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n * 100).toFixed(1) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  function fmtMult(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return n.toFixed(4);
  }

  function fittedMultipleOf(row, model) {
    var logMult = model.loglog_intercept + (model.loglog_slope - 1) * Math.log10(row.tvl_usd);
    var mult = Math.pow(10, logMult);
    if (mult < model.multiple_floor) mult = model.multiple_floor;
    if (mult > model.multiple_cap) mult = model.multiple_cap;
    return mult;
  }
  function launchOf(row, model) {
    var launch = row.tvl_usd * fittedMultipleOf(row, model);
    if (row.off_list && row.tvl_usd >= DATA.floor_usd) launch *= model.off_list_factor;
    return Math.max(1, Math.round(launch));
  }
  function oddsOf(row, model) {
    // Age-unknown rows use the board's median age (423d), not the 365d fallback.
    var age = row.age_days == null ? (DATA.board_median_age_days || model.unknown_age_days) : row.age_days;
    var z = model.odds_intercept + model.odds_coef * Math.log(1 + age / 365);
    var p = 1 / (1 + Math.exp(-z));
    if (p < model.odds_floor) p = model.odds_floor;
    if (p > model.odds_cap) p = model.odds_cap;
    return p;
  }
  function impliedOf(row, model) {
    return Math.max(1, Math.round(launchOf(row, model) * oddsOf(row, model)));
  }
  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  function rowBySlug(slug) {
    var found = null;
    DATA.rows.forEach(function (r) { if (r.slug === slug) found = r; });
    return found;
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    var filter = params.get('filter');
    if (filter) {
      var cats = DATA.rows.map(function (r) { return r.category || 'Other'; });
      var chains = [];
      DATA.rows.forEach(function (r) { (r.chains || []).forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); }); });
      if (cats.indexOf(filter) >= 0) state.category = filter;
      else if (chains.indexOf(filter) >= 0) state.chain = filter;
      else state.q = filter;
    }
    if (params.get('q')) state.q = params.get('q');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
    if (params.get('detail')) state.selected = params.get('detail');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('watchlist') === '1') state.watchlistOnly = true;
    if (params.get('sort')) state.sort = params.get('sort');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.category !== 'all') params.set('filter', state.category);
    else if (state.chain !== 'all') params.set('filter', state.chain);
    else if (state.q) params.set('filter', state.q);
    if (state.watchlistOnly) params.set('watchlist', '1');
    if (state.selected) params.set('detail', state.selected);
    if (state.sort !== 'implied') params.set('sort', state.sort);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.watchlistOnly && !r.watchlist) return false;
      if (state.category !== 'all' && (r.category || 'Other') !== state.category) return false;
      if (state.chain !== 'all' && (r.chains || []).indexOf(state.chain) < 0) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else if (key === 'odds') { av = a.launch_odds; bv = b.launch_odds; }
      else if (key === 'launch') { av = a.launch_value_usd; bv = b.launch_value_usd; }
      else if (key === 'netperhour') { av = a.farm_net_per_hour_usd; bv = b.farm_net_per_hour_usd; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + DATA.as_of }),
        el('span', { text: 'DefiLlama protocol index' }),
        el('span', { text: DATA.model_version + ' fitted model' })
      )
    );
  }

  function integrityStrip() {
    var total = DATA.board_size + DATA.live_size + (DATA.live_cex_size || 0) + (DATA.token_no_mcap_size || 0) + (DATA.excluded_size || 0);
    var kept = (DATA.validation || []).filter(function (v) { return v.kept; }).length;
    var tested = (DATA.validation || []).length;
    return el('section', { class: 'strip', 'aria-label': 'Integrity strip' },
      el('div', { class: 'fact' }, el('span', { text: 'Protocols in snapshot' }), el('b', { text: String(total) })),
      el('div', { class: 'fact' }, el('span', { text: 'Held-out miss (x)' }), el('b', { text: DATA.heldout_miss_loo.toFixed(2) + ' mean · ' + DATA.heldout_median_miss_loo.toFixed(2) + ' median LOO' })),
      el('div', { class: 'fact' }, el('span', { text: 'Odds Brier (CV / base)' }), el('b', { text: DATA.odds_model.brier_cv.toFixed(3) + ' / ' + DATA.odds_model.brier_cv_base.toFixed(3) })),
      el('div', { class: 'fact' }, el('span', { text: 'Range honest (P25-75)' }), el('b', { text: (DATA.range.coverage_p25_p75 * 100).toFixed(1) + '% of 50%' })),
      el('div', { class: 'fact' }, el('span', { text: 'Terms kept / tested' }), el('b', { text: kept + ' / ' + tested }))
    );
  }

  function lede() {
    var total = DATA.board_size + DATA.live_size + (DATA.live_cex_size || 0) + (DATA.token_no_mcap_size || 0) + (DATA.excluded_size || 0);
    var offBig = DATA.rows.filter(function (r) { return r.off_list && r.tvl_usd >= DATA.floor_usd; });
    var biggestOff = DATA.rows.filter(function (r) { return r.off_list; }).sort(function (a, b) { return b.tvl_usd - a.tvl_usd; })[0];
    var biggestBoard = DATA.rows.slice().sort(function (a, b) { return b.tvl_usd - a.tvl_usd; })[0];
    var biggestNote = biggestOff.slug === biggestBoard.slug
      ? ', the board\u2019s largest TVL (' + fmtUsd(biggestOff.tvl_usd) + '), still off the watchlist'
      : ', the largest off-list protocol by TVL at ' + fmtUsd(biggestOff.tvl_usd);
    return el('section', { class: 'lede' },
      el('div', null,
        el('h1', { text: DATA.board_size + ' launch candidates, ranked by expected value' }),
        el('p', null,
          'The snapshot names a ', el('b', { text: String(DATA.watchlist_size) + '-protocol watchlist' }),
          ' — every protocol on it carries at least $', el('b', { text: Math.round(DATA.floor_usd / 1e6) + 'M' }),
          ' of TVL and no token on record. The board ranks ', el('b', { text: String(DATA.board_size) }),
          ' pre-token protocols by expected value: launch value from a direct log-log regression of market cap on TVL, fitted on the snapshot\u2019s live-token protocols and tested held-out twice, times fitted launch odds. ',
          el('b', { text: String(offBig.length) }),
          ' rows are off the watchlist at or above the $50M floor and are priced at half with a visible flag — including ', el('b', { text: biggestOff.name }),
          biggestNote,
          '. They failed a watchlist criterion other than size (a sub-product, a versioned pool, or a wrapped or staked receipt), not merely for being unlisted. One row carries a security flag (k3-capital, sBOLD drain). A rank is not a promise that a token comes, or when.'
        ),
        el('p', { class: 'sub', text: 'Coverage: ' + total + ' accounted for — ' + DATA.board_size + ' ranked (all ' + DATA.watchlist_size + ' watchlist), ' + DATA.live_size + ' live, ' + (DATA.live_cex_size || 0) + ' CEX, ' + (DATA.token_no_mcap_size || 0) + ' token-no-mcap, ' + (DATA.excluded_size || 0) + ' pre-token excluded.' })
      )
    );
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var catSelect = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    catSelect.addEventListener('change', function () { state.category = catSelect.value; state.chain = 'all'; writeHash(); render(); });
    var chainSelect = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null }); })
    );
    chainSelect.addEventListener('change', function () { state.chain = chainSelect.value; state.category = 'all'; writeHash(); render(); });
    var sortOptions = [
      ['implied', 'Implied value (launch x odds)'],
      ['launch', 'Launch value'],
      ['odds', 'Launch odds'],
      ['tvl', 'TVL'],
      ['growth', 'Seven-day change'],
      ['age', 'Age'],
      ['netperhour', 'Farm net per hour'],
    ];
    var sortSelect = el('select', { id: 'sort', 'aria-label': 'Sort the board by' },
      sortOptions.map(function (o) { return el('option', { value: o[0], text: o[1], selected: o[0] === state.sort ? 'selected' : null }); })
    );
    sortSelect.addEventListener('change', function () { state.sort = sortSelect.value; state.dir = -1; writeHash(); render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; render(); } });
    var watch = el('button', { type: 'button', 'aria-pressed': state.watchlistOnly ? 'true' : 'false', text: 'Watchlist only', onclick: function () { state.watchlistOnly = !state.watchlistOnly; writeHash(); render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), catSelect),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      el('div', { class: 'field' }, el('label', { for: 'sort', text: 'Sort by' }), sortSelect),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Focus' }), watch),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? rows().length + ' rows shown' : DATA.live.length + ' live-token protocols' })
    );
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } },
        label,
        state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' \u25bc' : ' \u25b2' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; state.watchlistOnly = false; writeHash(); render(); } })
      ));
    }
    var max = 1;
    DATA.rows.forEach(function (r) { if (r.implied_value_usd > max) max = r.implied_value_usd; });
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var unc = r.pricing_uncertainty === null || r.pricing_uncertainty === undefined ? 'n/a' : r.pricing_uncertainty.toFixed(2);
      var flagBadge = r.security_flag ? el('span', { class: 'badge flag-avoid', text: 'avoid' }) : null;
      var offBadge = r.off_list ? el('span', { class: 'badge off-list', text: 'off-list x1/2' }) : null;
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num', text: String(r.rank) }),
        el('td', null, el('div', { class: 'name' },
          el('b', null, r.name, offBadge, flagBadge),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') + (r.watchlist ? ' \u00b7 watchlist' : r.off_list ? ' \u00b7 off-list' : ' \u00b7 early') + (r.security_flag ? ' \u00b7 security flag — see detail' : '') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', { class: 'num', text: fmtUsd(r.launch_value_usd) }),
        el('td', { class: 'num', text: fmtOdds(r.launch_odds) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) })
        )),
        el('td', { class: 'num', text: unc })
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Pre-token protocols, strongest expected value first. Implied value is launch value × fitted launch odds; off-list rows are priced at half (amber badge).' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('launch', 'Launch value'),
            sortHeader('odds', 'Launch odds'),
            sortHeader('implied', 'Implied value'),
            el('th', { scope: 'col', text: 'Uncertainty' })
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', { class: 'num', text: fmtMult(r.fitted_multiple) }),
        el('td', { class: 'num', text: fmtUsd(r.fitted_value_usd) }),
        el('td', null, el('span', { class: 'status live', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking, and priced by the same fitted model so the reader can see what the model would have said. ' + DATA.live.length + ' protocols.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Fitted multiple' }), el('th', { scope: 'col', text: 'Fitted value' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  function topMoversSection() {
    var movers = rows().filter(function (r) {
      return r.change_7d !== null && r.change_7d !== undefined && r.change_7d > 0;
    }).sort(function (a, b) {
      if (b.change_7d !== a.change_7d) return b.change_7d - a.change_7d;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    }).slice(0, 5);
    var items;
    if (movers.length === 0) {
      items = [el('span', { class: 'mover-empty', text: 'No rising protocol in this view yet — widen the filters to see the movers.' })];
    } else {
      items = movers.map(function (r) {
        return el('button', { type: 'button', class: 'mover', onclick: function () { openDetail(r.slug); } },
          el('span', { class: 'mover-name', text: '#' + r.rank + ' ' + r.name }),
          el('span', { class: 'mover-change pos num', text: fmtPct(r.change_7d) })
        );
      });
    }
    return el('section', { class: 'movers', 'aria-label': 'Top movers in this view' },
      el('h2', { text: 'Top movers' }),
      el('p', { class: 'sub', text: 'Largest seven-day gains among the rows this view shows. Select one for its model and farm plan.' }),
      el('div', { class: 'mover-list' }, items)
    );
  }

  function validationSection() {
    var rows = DATA.validation || [];
    var tbody = el('tbody');
    rows.forEach(function (v) {
      tbody.appendChild(el('tr', null,
        el('td', { text: v.term }),
        el('td', { class: 'num', text: v.loo_r2.toFixed(3) }),
        el('td', { class: 'num', text: v.loo_mae.toFixed(3) }),
        el('td', { class: 'num', text: 'x' + v.loo_miss.toFixed(2) }),
        el('td', { class: 'num', text: 'x' + v.wf_ab_miss.toFixed(2) }),
        el('td', { class: 'num', text: 'x' + v.wf_ba_miss.toFixed(2) }),
        el('td', null, el('span', { class: v.kept ? 'kept' : 'dropped', text: v.kept ? 'kept' : 'dropped' })),
        el('td', { class: 'sub', text: v.note })
      ));
    });
    return el('section', { class: 'panel' },
      el('h2', { text: 'Every term tested held-out: leave-one-out and walk-forward' }),
      el('p', { class: 'sub', text: 'The live-token protocols (128) are tested two ways. Leave-one-out fits on 127 and scores the one left out, 128 times. Walk-forward splits the 95 dated peers by listing date (older 47, newer 48), fits on one half and scores the other, then swaps. MAE is the mean absolute log10 error; the miss (x) is 10 to that power — a typical error of x4-5 either way. A term is kept only when it beats the plain regression on both tests. The noise control is the same regression fitted on shuffled market caps: if it helped, the split would be broken. It loses on all three tests, so the size curve is signal, not an artefact of the split.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Term' }), el('th', { scope: 'col', text: 'R² (LOO)' }), el('th', { scope: 'col', text: 'MAE (LOO)' }), el('th', { scope: 'col', text: 'Miss (LOO)' }), el('th', { scope: 'col', text: 'Miss (old→new)' }), el('th', { scope: 'col', text: 'Miss (new→old)' }), el('th', { scope: 'col', text: 'Verdict' }), el('th', { scope: 'col', text: 'Why' }))),
          tbody
        )
      ),
      el('p', { class: 'sub', text: 'What the test found: the direct log-log regression beats the flat baseline (x' + DATA.flat_miss_loo.toFixed(2) + ' leave-one-out) and the noise control (x' + DATA.noise_miss_loo.toFixed(2) + ') on all three tests — a real edge, about 13-19% over noise, not an overwhelming one. The category term (shrunk, k=20) wins leave-one-out and loses walk-forward, so it is dropped; the log chain count term loses on all three. The radar-5 model (comps blend 25/75 + category median + size term) scores x' + DATA.validation.filter(function (v) { return v.term.indexOf('radar-5') === 0; })[0].loo_miss.toFixed(2) + ' leave-one-out on the same splits — worse than the direct regression. The honest limit: the slope is unstable across time halves (' + DATA.slope_older_half.toFixed(3) + ' on the older half, ' + DATA.slope_newer_half.toFixed(3) + ' on the newer; walk-forward old→new R-squared is 0.017), so the pooled slope is a compromise, not a law. On a median-error basis the miss is x3.0-3.7 — the field\u2019s best quoted figures read as median errors; a mean miss of x2.5-2.9 was not reproduced on this snapshot under any peer set tested, so this entry does not claim it. Seven-day growth and age were tested as value terms too and dropped: growth helps the walk-forward medians but hurts leave-one-out (mean x4.93 to x5.08, median x3.40 to x3.76), and age fails walk-forward newer-to-older (x4.25 to x7.91).' })
    );
  }

  function oddsSection() {
    var o = DATA.odds;
    var om = DATA.odds_model;
    function bandTable(key, title) {
      var body = el('tbody');
      (o[key] || []).forEach(function (r) {
        body.appendChild(el('tr', null,
          el('td', { text: r.band }),
          el('td', { class: 'num', text: String(r.n) }),
          el('td', { class: 'num', text: fmtOdds(r.rate) })
        ));
      });
      return el('div', null,
        el('h3', { text: title }),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'calib' },
            el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Age with no token' }), el('th', { scope: 'col', text: 'Protocols' }), el('th', { scope: 'col', text: 'Share with a token' }))),
            body
          )
        )
      );
    }
    var refBody = el('tbody');
    (om.reference || []).forEach(function (r) {
      refBody.appendChild(el('tr', null,
        el('td', { class: 'num', text: String(r.age_years) + 'y' }),
        el('td', { class: 'num', text: fmtOdds(r.odds) })
      ));
    });
    return el('section', { class: 'panel' },
      el('h2', { text: 'Launch odds, from the peers\u2019 record — fitted, not counted' }),
      el('p', { class: 'sub', text: 'Among the snapshot\u2019s ' + o.overall_n + ' dated protocols, ' + fmtOdds(o.overall_rate) + ' have a token. A pre-token protocol\u2019s odds come from a logistic model on age alone: logit(p) = ' + om.intercept + ' + ' + om.coef + ' x ln(1 + age in years), fitted on ' + om.train_n + ' dated protocols (' + om.train_launched + ' launched, base rate ' + fmtOdds(om.base_rate) + '). Ten-fold cross-validated Brier ' + om.brier_cv.toFixed(4) + ' against a base-rate Brier of ' + om.brier_cv_base.toFixed(4) + ' — a 16% improvement. Category hurts the Brier in every coding, and 7-day growth, log TVL and log chain count add nothing beyond age, so all four are dropped. The odds on the board run from 3% to 64% (median 15%) — narrower than a model with more terms would give, because even the 3+ year band only launches 58.5% of the time on the training coding.' }),
      el('h3', { text: 'Fitted odds by age' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Age' }), el('th', { scope: 'col', text: 'Fitted odds' }))),
          refBody
        )
      ),
      bandTable('by_age', 'The literal record: all dated protocols (launched = market cap recorded)'),
      bandTable('by_age_training', 'The training record: the 221 ambiguous token-record-no-market-cap rows excluded'),
      bandTable('by_age_any_record', 'The any-token-record coding (launched = any token record)'),
      el('p', { class: 'sub', text: 'The three codings move the rates by about 2x, because 221 dated protocols carry a token record but no market cap: they have launched something but are unpriced. Labelling them "not launched" would understate the rates badly, so the model trains on the middle coding (ambiguous rows excluded) and shows all three, so the choice is auditable instead of hidden. Seven board rows have no listing date; they are scored at the board\u2019s median age and flagged age-unknown.' })
    );
  }

  function rangeSection() {
    var rg = DATA.range;
    var tbody = el('tbody');
    [
      ['P25–P75', '50%', (rg.coverage_p25_p75 * 100).toFixed(1) + '%', (rg.coverage_loo_p25_p75 * 100).toFixed(1) + '%', 'x' + rg.width_p25_p75.toFixed(1)],
      ['P10–P90', '80%', (rg.coverage_p10_p90 * 100).toFixed(1) + '%', (rg.coverage_loo_p10_p90 * 100).toFixed(1) + '%', 'x' + rg.width_p10_p90.toFixed(1)],
    ].forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { text: r[0] }),
        el('td', { class: 'num', text: r[1] }),
        el('td', { class: 'num', text: r[2] }),
        el('td', { class: 'num', text: r[3] }),
        el('td', { class: 'num', text: r[4] })
      ));
    });
    return el('section', { class: 'panel' },
      el('h2', { text: 'Is the printed range honest?' }),
      el('p', { class: 'sub', text: 'Every row carries a P25–P75 band around its launch value, from the walk-forward residuals of the value model (bounds ' + rg.p25.toFixed(3) + ' to ' + rg.p75.toFixed(3) + ' in log10 for P25–P75; ' + rg.p10.toFixed(3) + ' to ' + rg.p90.toFixed(3) + ' for P10–P90). The coverage counts how often the held-out truth falls inside: 49.5% for a nominal 50%, 78.9% for a nominal 80% — the ranges are honest. The leave-one-out cross-check agrees (50.0% / 79.7%). The catch is the width: the P25–P75 band spans x10.6 and the P10–P90 band x98.9. An honest range for this model is a factor-of-ten-wide band; a narrow-looking range would be a lie, so the dashboard prints the width beside the coverage instead of hiding it.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Band' }), el('th', { scope: 'col', text: 'Nominal' }), el('th', { scope: 'col', text: 'Measured coverage' }), el('th', { scope: 'col', text: 'LOO cross-check' }), el('th', { scope: 'col', text: 'Width' }))),
          tbody
        )
      )
    );
  }

  function modelPanel() {
    var m = DATA.model;
    var calibRows = Object.keys(DATA.category_multiples || {}).map(function (c) {
      return { category: c, mult: DATA.category_multiples[c], n: DATA.category_live_counts[c] || 0 };
    }).filter(function (x) { return x.n >= 1; }).sort(function (a, b) { return b.mult - a.mult; });
    var calibBody = el('tbody');
    calibRows.forEach(function (x) {
      calibBody.appendChild(el('tr', null,
        el('td', { text: x.category }),
        el('td', { class: 'num', text: x.mult.toFixed(4) }),
        el('td', { class: 'num', text: String(x.n) })
      ));
    });
    return el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed' }),
      el('p', { class: 'sub', text: 'The model is fitted, not guessed: the launch value is a direct log-log regression of market cap on TVL, fitted by least squares on the snapshot\u2019s own live-token protocols, and the implied value is the launch value times the fitted launch odds. One function scores every protocol, from the snapshot\u2019s own figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula' },
        'log10(market cap) = ', el('b', { text: String(m.loglog_intercept) }), ' + ', el('b', { text: String(m.loglog_slope) }), ' x log10(TVL)'
      ),
      el('div', { class: 'formula' },
        'multiple = clamp( 10^(', el('b', { text: String(m.loglog_intercept) }), ' + (', el('b', { text: String(m.loglog_slope) }), ' - 1) x log10(TVL) ), ', el('b', { text: String(m.multiple_floor) }), '–', el('b', { text: String(m.multiple_cap) }), ' )'
      ),
      el('div', { class: 'formula' },
        'launch = round( tvl_usd x ', el('b', { text: 'multiple' }), ' x ', el('b', { text: '0.5 if off-list, else 1' }), ' )'
      ),
      el('div', { class: 'formula' },
        'odds = 1 / (1 + exp(-(', el('b', { text: String(m.odds_intercept) }), ' + ', el('b', { text: String(m.odds_coef) }), ' x ln(1 + age in years))))'
      ),
      el('div', { class: 'formula' },
        'implied = round( ', el('b', { text: 'launch' }), ' x ', el('b', { text: 'odds' }), ' )  — the expected value, and the board\u2019s rank'
      ),
      el('p', { class: 'sub', text: 'The regression is the whole value model: a $100M-TVL protocol prices at about 0.29x, a $1B-TVL protocol at about 0.10x, a $2.76B-TVL protocol at about 0.065x before the floor — the multiple falls as TVL rises, because larger protocols trade at a lower multiple of TVL. The floor (' + m.multiple_floor + ') binds on zero board rows, so it is a guardrail, not a price. The off-list half is a stated rule: a protocol the snapshot\u2019s watchlist does not name AND whose TVL is at or above the watchlist\u2019s $50M floor is priced at half with a visible flag — ' + DATA.off_list_size + ' of the 197 rows carry it, and the other ' + (DATA.early_size - DATA.off_list_size) + ' rows the watchlist does not name are ordinary early names below the floor, priced in full. The snapshot carries no parent-protocol field, so off the watchlist at or above the floor is the proxy for off-list: a protocol that large which the watchlist rule did not keep must have failed one of its other criteria. The odds are age alone, fitted by logistic regression; the Brier score and the peer record are in the odds section. The category medians below are reference only: radar-6 does not price by them — the category term was tested held-out and dropped, so the medians are shown so the reader can see what the sector would have said, not as an input. Bridges, liquid-staking receipts, wrapped assets and exchange products are kept off the board entirely: they are a token that already trades, in another form, not a protocol still waiting on a launch of its own.' }),
      el('h3', { text: 'Category medians, for reference (not a price input)' }),
      el('p', { class: 'sub', text: 'Each multiple is the median mcap / TVL of the live-token protocols in that category, with the count it rests on. The board does not use them; the direct regression does the pricing.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Category' }), el('th', { scope: 'col', text: 'Median multiple' }), el('th', { scope: 'col', text: 'Live protocols' }))),
          calibBody
        )
      )
    );
  }

  function expectedValueSection() {
    var byLaunch = DATA.rows.slice().sort(function (a, b) { return b.launch_value_usd - a.launch_value_usd; }).slice(0, 5);
    var byExpected = DATA.rows.slice().sort(function (a, b) { return b.implied_value_usd - a.implied_value_usd; }).slice(0, 5);
    function miniList(list) {
      var tbody = el('tbody');
      list.forEach(function (r, i) {
        tbody.appendChild(el('tr', {
          tabindex: '0',
          onclick: function () { openDetail(r.slug); },
          onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
        },
          el('td', { class: 'num', text: String(i + 1) }),
          el('td', { text: r.name }),
          el('td', { class: 'num', text: fmtUsd(r.launch_value_usd) }),
          el('td', { class: 'num', text: fmtOdds(r.launch_odds) }),
          el('td', { class: 'num ev', text: fmtUsd(r.implied_value_usd) })
        ));
      });
      return el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: '#' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'Launch value' }), el('th', { scope: 'col', text: 'Launch odds' }), el('th', { scope: 'col', text: 'Implied value' }))),
          tbody
        )
      );
    }
    var same = byLaunch.map(function (r) { return r.slug; }).join(',') === byExpected.map(function (r) { return r.slug; }).join(',');
    var missing = byLaunch.filter(function (r) { return byExpected.map(function (x) { return x.slug; }).indexOf(r.slug) < 0; })[0];
    var missingWhy = missing
      ? (missing.off_list
        ? 'because its odds are only ' + fmtOdds(missing.launch_odds) + ' and it is priced at half for being off-list'
        : 'because its odds are only ' + fmtOdds(missing.launch_odds))
      : '';
    var disagreeText = (!same && missing)
      ? 'On this snapshot the two top fives do not agree: ' + missing.name + ' ranks #' + (byLaunch.indexOf(missing) + 1) + ' by launch value but only #' + missing.rank + ' by expected value, ' + missingWhy + '.'
      : 'On this snapshot the two top fives agree.';
    return el('section', { class: 'panel' },
      el('h2', { text: 'Expected value: the probability-weighted rank' }),
      el('p', { class: 'sub', text: 'Launch value is what a token would be worth if it came. Implied value is launch value times launch odds — what the launch is worth once the chance it never comes is counted — and it is the board\u2019s rank. A protocol worth $90M with 20% odds is worth $18M in expectation; one worth $37M with 26% odds is worth $9.7M. ' + disagreeText }),
      el('h3', { text: 'Top five by launch value' }),
      miniList(byLaunch),
      el('h3', { text: 'Top five by implied value (the board\u2019s order)' }),
      miniList(byExpected),
      el('p', { class: 'sub', text: 'Select a row to open its detail view. The odds come from the fitted logistic model on age; the implied value is the product, nothing more.' })
    );
  }

  function foot() {
    return el('footer', { class: 'foot' },
      el('div', null, el('b', { text: 'Source. ' }), 'DefiLlama snapshot ', DATA.as_of, '. \u201crecords no token\u201d is not proof it has none; implied values and odds are the entry\u2019s model, never a price or a promise, and no farm plan is financial advice.')
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });

  function explainRow(row) {
    var parts = [];
    parts.push(row.name + ' sits at rank ' + row.rank + ' of ' + DATA.board_size + ' because its ' + fmtUsd(row.tvl_usd) + ' of TVL, run through the fitted log-log model, comes out at a launch value of ' + fmtUsd(row.launch_value_usd) + ' and, at ' + fmtOdds(row.launch_odds) + ' launch odds, an implied value of ' + fmtUsd(row.implied_value_usd) + '.');
    parts.push('The fitted multiple is ' + fmtMult(row.fitted_multiple) + ' — the direct regression of log market cap on log TVL, fitted on the snapshot\u2019s 128 live-token protocols, so larger protocols price at a lower multiple of TVL.');
    if (row.off_list) {
      parts.push('It is off the snapshot\u2019s watchlist, so its launch value is halved (x1/2): the watchlist names 40 protocols, and this one is not among them.');
    } else {
      parts.push('It is on the watchlist: at least $' + Math.round(DATA.floor_usd / 1e6) + 'M of TVL with no token recorded, so it cleared the floor the board is built on.');
    }
    if (row.age_days === null || row.age_days === undefined) {
      parts.push('Its age is unknown, so its odds use the board\u2019s median age and land at ' + fmtOdds(row.launch_odds) + ' — flagged age-unknown, not smoothed over.');
    } else {
      parts.push('It has run ' + fmtAge(row.age_days) + ' with no token on record, giving launch odds of ' + fmtOdds(row.launch_odds) + ' from the fitted logistic model on age.');
    }
    parts.push('Its honest range (P25–P75) is ' + fmtUsd(row.range_low_usd) + ' to ' + fmtUsd(row.range_high_usd) + ' — a factor-of-ten-wide band, because the value model\u2019s held-out error is a x4-5 multiple, and the dashboard prints the width instead of hiding it.');
    if (row.pricing_uncertainty !== null && row.pricing_uncertainty !== undefined) {
      parts.push('Its category\u2019s pricing-uncertainty band is ' + row.pricing_uncertainty.toFixed(2) + ' (the IQR of log(mcap / TVL) among its live protocols): a wide band means the price is a guess, not a measurement, and the value is not discounted for it — the uncertainty is shown instead.');
    }
    parts.push('None of this is a promise that a token launches, or a price if it does.');
    return parts.join(' ');
  }

  function factorBars(row) {
    var base = row.tvl_usd * row.fitted_multiple;
    var factors = [
      { label: 'Base (TVL x fitted multiple)', value: base, text: fmtUsd(base), neg: false, scale: 'base' },
      { label: 'Off-list discount', value: row.off_list ? 0.5 : 1, text: row.off_list ? 'x0.50' : 'x1.00', neg: row.off_list, scale: 'one' },
      { label: 'Launch odds', value: row.launch_odds, text: fmtOdds(row.launch_odds), neg: true, scale: 'one' },
    ];
    var maxBase = 1;
    DATA.rows.forEach(function (r) { var b = r.tvl_usd * r.fitted_multiple; if (b > maxBase) maxBase = b; });
    var wrap = el('div', { class: 'factors' });
    factors.forEach(function (f) {
      var scale = f.scale === 'base' ? f.value / maxBase : f.value;
      wrap.appendChild(el('div', { class: 'factor' },
        el('span', { text: f.label }),
        el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { class: f.neg ? 'neg' : '', style: 'width:' + Math.max(3, Math.round(scale * 100)) + '%' })),
        el('b', { class: 'num', text: f.text })
      ));
    });
    return wrap;
  }

  function iqrText(row) {
    if (row.pricing_uncertainty !== null && row.pricing_uncertainty !== undefined) return row.pricing_uncertainty.toFixed(2);
    var peers = DATA.category_live_counts[row.category || 'Other'];
    if (peers === 1) return 'n/a — 1 live peer';
    if (peers === 0 || peers === undefined) return 'n/a — no live peer';
    return 'n/a';
  }

  function openDetail(slug) {
    var row = rowBySlug(slug);
    if (!row) return;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';
    var steps = row.farm_steps || [];
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'brand-name', text: 'Rank ' + row.rank + ' of ' + DATA.board_size + (row.watchlist ? ' \u00b7 watchlist' : row.off_list ? ' \u00b7 off-list x1/2' : ' \u00b7 early') }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    var recomputed = impliedOf(row, DATA.model);
    var close = Math.abs(recomputed - row.implied_value_usd) <= Math.max(1, row.implied_value_usd * 0.001);
    if (row.security_flag) {
      var flag = row.security_flag;
      var srcList = el('ul', { class: 'flag-sources' });
      (flag.sources || []).forEach(function (s) { srcList.appendChild(el('li', { text: s })); });
      dialog.appendChild(el('section', { class: 'detail-section flag-section' },
        el('h3', { text: 'Security flag — ' + flag.title }),
        el('p', { class: 'explain', text: flag.note }),
        el('p', { class: 'sub', text: 'Sources (independent research, outside the snapshot — the snapshot carries no incident or audit data):' }),
        srcList
      ));
    }
    var fc = row.farm_cost || { drop: 0, fees: 0, opp: 0, net: 0 };
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Fitted multiple (log-log regression)' }), el('b', { class: 'num', text: fmtMult(row.fitted_multiple) })),
        el('div', null, el('span', { text: 'Launch value' }), el('b', { class: 'num', text: fmtUsd(row.launch_value_usd) })),
        el('div', null, el('span', { text: 'Off-list discount' }), el('b', { class: 'num', text: row.off_list ? 'x0.50 (off-list)' : row.watchlist ? 'x1.00 (on the watchlist)' : 'x1.00 (early, below the $50M floor)' })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) + (row.age_unknown ? ' (unknown, board median)' : '') })),
        el('div', null, el('span', { text: 'Launch odds (fitted, age only)' }), el('b', { class: 'num', text: fmtOdds(row.launch_odds) })),
        el('div', null, el('span', { text: 'Honest range (P25–P75)' }), el('b', { class: 'num', text: fmtUsd(row.range_low_usd) + ' – ' + fmtUsd(row.range_high_usd) })),
        el('div', null, el('span', { text: 'Pricing uncertainty (category IQR)' }), el('b', { class: 'num', text: iqrText(row) })),
        el('div', { class: 'total' }, el('span', { text: 'Implied value (expected value)' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) }))
      ),
      el('p', { class: 'sub', text: 'Model ' + DATA.model_version + ': the page recomputes this row as ' + fmtUsd(recomputed) + (close ? ', the same number board.json carries (within rounding).' : ', which differs from the board: the data would be stale.') + ' This is an estimate, not a price.' })
    ));
    var costText = 'Costed plan: a $' + DATA.model.farm_deposit_usd.toLocaleString('en-US') + ' deposit held ' + DATA.model.farm_horizon_weeks + ' weeks, about ' + row.farm_hours + ' hours of active time and 6 gas-paid transactions plus a $5 exit fee. Expected drop $' + fc.drop.toFixed(2) + ' - fees $' + fc.fees.toFixed(2) + ' - opportunity cost $' + fc.opp.toFixed(2) + ' = net $' + fc.net.toFixed(2) + ', or ' + (row.farm_net_per_hour_usd >= 0 ? '$' + row.farm_net_per_hour_usd.toFixed(2) : '-$' + Math.abs(row.farm_net_per_hour_usd).toFixed(2)) + ' per hour — verdict ' + row.farm_verdict + (row.farm_verdict === 'SKIP' ? ': this plan costs more than the drop is worth.' : row.farm_verdict === 'MARGINAL' ? ': thin, but positive.' : ': worth farming at this size.');
    var assumptions = 'Reward assumption: the expected drop assumes ' + (DATA.model.farm_pool_share * 100) + '% of the launch value goes to farmers, shared pro-rata by TVL — a $' + DATA.model.farm_deposit_usd.toLocaleString('en-US') + ' deposit is a $' + DATA.model.farm_deposit_usd.toLocaleString('en-US') + ' share of ' + fmtUsd(row.tvl_usd) + ' TVL — and already counts the launch odds, so it is an expected value, not a promised drop. Costs: 6 gas transactions at the primary-chain rate plus a $5 exit fee, opportunity cost 4%/yr, 2.0 hours of active time.';
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan' }),
      el('p', { class: 'sub', text: assumptions }),
      el('ol', { class: 'steps' }, steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at + 1) : '';
        return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
      })),
      el('div', { class: 'plan-cost', text: costText })
    ));
    var comps = row.comps || [];
    if (comps.length > 0) {
      var compBody = el('tbody');
      comps.forEach(function (c) {
        compBody.appendChild(el('tr', null,
          el('td', { text: c.slug }),
          el('td', { class: 'num', text: c.log_ratio.toFixed(3) }),
          el('td', { class: 'num', text: fmtMult(Math.exp(c.log_ratio)) })
        ));
      });
      dialog.appendChild(el('section', { class: 'detail-section' },
        el('h3', { text: 'Comparable protocols' }),
        el('p', { class: 'sub', text: 'The five live-token protocols most similar to this one — same category first, then closest by TVL, then by chain count. Their median log(mcap / TVL) is ' + (row.comps_log_median === null || row.comps_log_median === undefined ? 'n/a' : row.comps_log_median.toFixed(4)) + '. They are shown for audit, not used in the price: radar-6 prices by the direct log-log regression alone.' }),
        el('div', { class: 'table-wrap' },
          el('table', { class: 'calib' },
            el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Comparable' }), el('th', { scope: 'col', text: 'log(mcap / TVL)' }), el('th', { scope: 'col', text: 'Multiple' }))),
            compBody
          )
        )
      ));
    }
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'What moves the value' }),
      factorBars(row),
      el('p', { class: 'sub', text: 'The bars show shape, not size: the base is scaled against the board\u2019s largest base, the discount and the odds against 1.00. Amber is a drag below 1.00; teal is a lift.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Why this rank' }),
      el('p', { class: 'explain', text: explainRow(row) })
    ));
    dialog.appendChild(el('div', { class: 'note' }, 'This protocol records no token in the snapshot. A launch is not promised, and a farm plan is not a guarantee of any reward.'));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(integrityStrip());
    shell.appendChild(lede());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') shell.appendChild(topMoversSection());
    if (state.tab === 'pre-token') shell.appendChild(expectedValueSection());
    if (state.tab === 'pre-token') shell.appendChild(validationSection());
    if (state.tab === 'pre-token') shell.appendChild(oddsSection());
    if (state.tab === 'pre-token') shell.appendChild(rangeSection());
    if (state.tab === 'pre-token') shell.appendChild(modelPanel());
    shell.appendChild(foot());
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('hashchange', function () { readHash(); render(); });
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
