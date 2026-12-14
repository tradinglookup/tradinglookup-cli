export const CLI_VERSION = '0.1.0';
export const DEFAULT_BASE_URL = 'https://tradinglookup.com';
export const CC_BY_4_0_URL = 'https://creativecommons.org/licenses/by/4.0/';
export const CFD_RISK_WARNING =
  'CFDs are complex instruments and come with a high risk of losing money rapidly due to leverage.';

const CFD_WARNING_PREFIX =
  'CFDs are complex instruments and come with a high risk of losing money rapidly due to leverage';

export const CANONICAL_URLS = Object.freeze({
  data: 'https://tradinglookup.com/data/',
  markets: 'https://tradinglookup.com/markets/',
  marketHours: 'https://tradinglookup.com/market-hours/',
  economicCalendar: 'https://tradinglookup.com/economic-calendar/',
  cfdLossRates: 'https://tradinglookup.com/brokers/cfd-loss-rates/',
  propFirmTools: 'https://tradinglookup.com/prop-firms/tools/',
  mcp: 'https://tradinglookup.com/mcp',
});

export function getHelpText() {
  return [
    `TradingLookup Read-Only Data CLI v${CLI_VERSION}`,
    'Unauthenticated read-only queries against TradingLookup CC BY 4.0 open financial datasets.',
    '',
    'Usage:',
    '  docker run --rm tradinglookup/cli <command> [options]',
    '  node bin/tl-cli.mjs <command> [options]',
    '',
    'Commands:',
    '  market-status [exchange]   Check live exchange open/closed status (/api/v1/market-hours)',
    '  cfd-losses                 List retail CFD account loss rates with FCA COBS 22.5 warning',
    '  next-fomc                  Show upcoming Federal Reserve FOMC decision dates',
    '  datasets                   List open CC BY 4.0 datasets from /data/catalog.json',
    '  help                       Show this help message',
    '',
    'Options:',
    '  --json                     Emit machine-readable JSON output',
    '  --exchange <slug>          Filter market-status by exchange slug (e.g. nyse, lse, cme)',
    '  --broker <name>            Filter cfd-losses by broker name or slug',
    '  --regulator <code|name>    Filter cfd-losses by regulator (e.g. FCA, CySEC)',
    '  --from <YYYY-MM-DD>        Start date for next-fomc (defaults to today UTC)',
    '  --search <term>            Filter datasets by id, name, or keyword',
    '  --limit <n>                Maximum rows to print (default: 10 for tables, 5 for next-fomc)',
    '  --base-url <url>           Override API origin (default: https://tradinglookup.com)',
    '  --timeout <ms>             Request timeout in milliseconds (default: 15000)',
    '  -h, --help                 Show this help message',
    '  -v, --version              Show CLI version',
    '',
    'Canonical URLs:',
    `  Open Data Catalog:   ${CANONICAL_URLS.data}`,
    `  Global Market Hours: ${CANONICAL_URLS.marketHours}`,
    `  Economic Calendar:   ${CANONICAL_URLS.economicCalendar}`,
    `  CFD Loss Rates:      ${CANONICAL_URLS.cfdLossRates}`,
    `  Prop Firm Tools:     ${CANONICAL_URLS.propFirmTools}`,
    `  MCP Endpoint:        ${CANONICAL_URLS.mcp}`,
    '',
    `Code license: MIT. Data license: CC BY 4.0 (${CC_BY_4_0_URL}).`,
    'Reference data only, not financial or trading advice.',
  ].join('\n');
}

export function parseArgs(argv) {
  const args = Array.isArray(argv) ? [...argv] : [];
  const options = {
    command: null,
    positionals: [],
    json: false,
    help: false,
    version: false,
    exchange: null,
    broker: null,
    regulator: null,
    from: null,
    search: null,
    limit: null,
    baseUrl: process.env.TRADINGLOOKUP_BASE_URL || DEFAULT_BASE_URL,
    timeoutMs: 15000,
  };

  const takeValue = (idx, flag) => {
    const val = args[idx + 1];
    if (val === undefined || val.startsWith('-')) {
      throw new Error(`Option ${flag} requires a value.`);
    }
    return val;
  };

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token === '-h' || token === '--help') {
      options.help = true;
    } else if (token === '-v' || token === '--version') {
      options.version = true;
    } else if (token === '--json') {
      options.json = true;
    } else if (token === '--exchange') {
      options.exchange = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--exchange=')) {
      options.exchange = token.slice('--exchange='.length);
    } else if (token === '--broker') {
      options.broker = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--broker=')) {
      options.broker = token.slice('--broker='.length);
    } else if (token === '--regulator') {
      options.regulator = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--regulator=')) {
      options.regulator = token.slice('--regulator='.length);
    } else if (token === '--from') {
      options.from = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--from=')) {
      options.from = token.slice('--from='.length);
    } else if (token === '--search') {
      options.search = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--search=')) {
      options.search = token.slice('--search='.length);
    } else if (token === '--limit') {
      options.limit = parsePositiveInt(takeValue(i, token), '--limit');
      i += 1;
    } else if (token.startsWith('--limit=')) {
      options.limit = parsePositiveInt(token.slice('--limit='.length), '--limit');
    } else if (token === '--base-url') {
      options.baseUrl = takeValue(i, token);
      i += 1;
    } else if (token.startsWith('--base-url=')) {
      options.baseUrl = token.slice('--base-url='.length);
    } else if (token === '--timeout') {
      options.timeoutMs = parsePositiveInt(takeValue(i, token), '--timeout');
      i += 1;
    } else if (token.startsWith('--timeout=')) {
      options.timeoutMs = parsePositiveInt(token.slice('--timeout='.length), '--timeout');
    } else if (token.startsWith('-')) {
      throw new Error(`Unknown option: ${token}`);
    } else if (!options.command) {
      options.command = token.toLowerCase();
    } else {
      options.positionals.push(token);
    }
  }

  return options;
}

function parsePositiveInt(raw, flagName) {
  const num = Number.parseInt(String(raw), 10);
  if (!Number.isFinite(num) || num <= 0 || String(num) !== String(raw).trim()) {
    throw new Error(`Option ${flagName} must be a positive integer.`);
  }
  return num;
}

function normalizeCfdWarning(rawWarning) {
  const w = typeof rawWarning === 'string' ? rawWarning.trim() : '';
  if (!w || !w.includes(CFD_WARNING_PREFIX) || w === CFD_WARNING_PREFIX) {
    return CFD_RISK_WARNING;
  }
  return w;
}

function buildUrl(baseUrl, path, query = {}) {
  const cleanBase = String(baseUrl || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${cleanBase}${cleanPath}`);
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      url.searchParams.set(k, String(v).trim());
    }
  }
  return url.toString();
}

export async function fetchJson(url, { fetchImpl = globalThis.fetch, timeoutMs = 15000 } = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('Global fetch is unavailable in this Node runtime.');
  }
  const init = {
    method: 'GET',
    headers: {
      accept: 'application/json',
      'user-agent': `tradinglookup-docker-cli/${CLI_VERSION}`,
    },
  };
  if (timeoutMs > 0 && typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    init.signal = AbortSignal.timeout(timeoutMs);
  }
  let res;
  try {
    res = await fetchImpl(url, init);
  } catch (err) {
    throw new Error(`Network error requesting ${url}: ${err?.message || String(err)}`);
  }
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} requesting ${url}: ${text.slice(0, 200)}`);
  }
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`Invalid JSON returned by ${url}: ${err?.message || String(err)}`);
  }
}

function pad(value, width) {
  const str = String(value ?? '');
  if (str.length >= width) return str;
  return str + ' '.repeat(width - str.length);
}

function renderTable(headers, rows) {
  const widths = headers.map((h, i) =>
    Math.max(h.length, ...rows.map((r) => String(r[i] ?? '').length)),
  );
  const headerLine = headers.map((h, i) => pad(h, widths[i])).join('  ');
  const divider = widths.map((w) => '-'.repeat(w)).join('  ');
  const bodyLines = rows.map((r) => r.map((cell, i) => pad(cell, widths[i])).join('  '));
  return [headerLine, divider, ...bodyLines].join('\n');
}

export async function runMarketStatus(opts, deps = {}) {
  const exchange = opts.exchange || opts.positionals[0] || null;
  const url = buildUrl(opts.baseUrl, '/api/v1/market-hours', exchange ? { exchange } : {});
  const payload = await fetchJson(url, deps);
  const allMarkets = Array.isArray(payload?.markets) ? payload.markets : [];
  const limit = opts.limit ?? (exchange ? allMarkets.length : 12);
  const markets = allMarkets.slice(0, limit);

  const result = {
    command: 'market-status',
    as_of_utc: payload?.as_of_utc ?? null,
    last_checked: payload?.last_checked ?? null,
    canonical_url: payload?.canonical_url || CANONICAL_URLS.marketHours,
    license: payload?.license || 'CC BY 4.0',
    total_markets: allMarkets.length,
    shown: markets.length,
    markets,
  };

  if (opts.json) {
    return `${JSON.stringify(result, null, 2)}\n`;
  }

  const lines = [
    `TradingLookup Global Market Status (as of ${result.as_of_utc || 'unknown'})`,
    `Showing ${markets.length} of ${allMarkets.length} exchanges`,
    '',
  ];
  if (markets.length === 0) {
    lines.push('No matching exchanges found.');
  } else {
    lines.push(
      renderTable(
        ['EXCHANGE', 'STATE', 'LOCAL TIME', 'REASON'],
        markets.map((m) => [
          m.short || m.slug || m.name || '',
          String(m.state || 'unknown').toUpperCase(),
          `${m.local_date || ''} ${m.local_time || ''}`.trim(),
          m.reason || '',
        ]),
      ),
    );
  }
  lines.push(
    '',
    `Source: ${result.canonical_url} (CC BY 4.0, checked ${result.last_checked || 'dated in feed'}).`,
    'Reference data only, not financial or trading advice.',
  );
  return `${lines.join('\n')}\n`;
}

export async function runCfdLosses(opts, deps = {}) {
  const hasFilter = Boolean(opts.broker || opts.regulator);
  const url = hasFilter
    ? buildUrl(opts.baseUrl, '/api/v1/cfd-loss-rates', {
        broker: opts.broker,
        regulator: opts.regulator,
      })
    : buildUrl(opts.baseUrl, '/data/agent/cfd-loss-rates.json');
  const payload = await fetchJson(url, deps);
  const riskWarning = normalizeCfdWarning(payload?.risk_warning);
  const allBrokers = Array.isArray(payload?.brokers) ? payload.brokers : [];
  const limit = opts.limit ?? allBrokers.length;
  const brokers = allBrokers.slice(0, limit);

  const result = {
    command: 'cfd-losses',
    risk_warning: riskWarning,
    updated: payload?.updated || payload?.last_checked || null,
    canonical_url: payload?.canonical_url || payload?.source_page || CANONICAL_URLS.cfdLossRates,
    license: payload?.license || payload?.licence || `CC BY 4.0 (${CC_BY_4_0_URL})`,
    total_brokers: allBrokers.length,
    shown: brokers.length,
    brokers,
  };

  if (opts.json) {
    return `${JSON.stringify(result, null, 2)}\n`;
  }

  const lines = [
    'TradingLookup Retail CFD Account Loss Rates',
    `Risk warning (FCA COBS 22.5): ${riskWarning}`,
    `Showing ${brokers.length} of ${allBrokers.length} providers`,
    '',
  ];
  if (brokers.length === 0) {
    lines.push('No matching CFD providers found.');
  } else {
    lines.push(
      renderTable(
        ['BROKER', 'LOSS %', 'REGULATOR', 'CHECKED'],
        brokers.map((b) => [
          b.broker || b.slug || '',
          b.loss_pct != null ? `${b.loss_pct}%` : 'n/a',
          b.regulator || 'Not stated',
          b.checked || result.updated || '',
        ]),
      ),
    );
  }
  lines.push(
    '',
    `Source: ${result.canonical_url} (CC BY 4.0, updated ${result.updated || 'dated in feed'}).`,
    'Reference data only, not financial or trading advice.',
  );
  return `${lines.join('\n')}\n`;
}

export async function runNextFomc(opts, deps = {}) {
  const nowFn = deps.now || (() => new Date());
  const fromDate = opts.from || nowFn().toISOString().slice(0, 10);
  const limit = opts.limit ?? 5;
  const url = buildUrl(opts.baseUrl, '/api/v1/economic-calendar', {
    event: 'fomc',
    from: fromDate,
    limit,
  });
  const payload = await fetchJson(url, deps);
  const releases = Array.isArray(payload?.releases) ? payload.releases : [];

  const result = {
    command: 'next-fomc',
    from: fromDate,
    count: releases.length,
    total_matched: payload?.total_matched ?? releases.length,
    last_checked: payload?.last_checked ?? null,
    canonical_url: payload?.canonical_url || CANONICAL_URLS.economicCalendar,
    license: payload?.license || 'CC BY 4.0',
    next_release: releases[0] ?? null,
    releases,
  };

  if (opts.json) {
    return `${JSON.stringify(result, null, 2)}\n`;
  }

  const lines = [
    `TradingLookup Upcoming FOMC Policy Decisions (from ${fromDate})`,
    '',
  ];
  if (releases.length === 0) {
    lines.push(`No scheduled FOMC releases found on or after ${fromDate}.`);
  } else {
    lines.push(
      renderTable(
        ['DATE', 'LOCAL TIME', 'TIMEZONE', 'UTC', 'EVENT'],
        releases.map((r) => [
          r.date || '',
          r.time_local || '',
          r.tz || '',
          r.datetime_utc || '',
          r.event_name || r.short || 'FOMC interest rate decision',
        ]),
      ),
    );
  }
  lines.push(
    '',
    `Source: ${result.canonical_url} (CC BY 4.0, checked ${result.last_checked || 'dated in feed'}).`,
    'Reference data only, not financial or trading advice.',
  );
  return `${lines.join('\n')}\n`;
}

export async function runDatasets(opts, deps = {}) {
  const url = buildUrl(opts.baseUrl, '/data/catalog.json');
  const payload = await fetchJson(url, deps);
  let datasets = Array.isArray(payload?.datasets) ? payload.datasets : [];

  if (opts.search && opts.search.trim()) {
    const q = opts.search.trim().toLowerCase();
    datasets = datasets.filter((ds) => {
      const hay = [
        ds.id,
        ds.name,
        ds.description,
        ...(Array.isArray(ds.keywords) ? ds.keywords : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  const totalMatched = datasets.length;
  const limit = opts.limit ?? datasets.length;
  const shownDatasets = datasets.slice(0, limit).map((ds) => ({
    id: ds.id || '',
    name: ds.name || '',
    modified: ds.modified || '',
    page: ds.page || CANONICAL_URLS.data,
    files: Array.isArray(ds.files) ? ds.files.map((f) => ({ format: f.format, url: f.url })) : [],
  }));

  const result = {
    command: 'datasets',
    catalog_url: payload?.url || CANONICAL_URLS.data,
    modified: payload?.modified ?? null,
    license: payload?.licence || payload?.license || CC_BY_4_0_URL,
    total_datasets: payload?.dataset_count ?? totalMatched,
    matched: totalMatched,
    shown: shownDatasets.length,
    datasets: shownDatasets,
  };

  if (opts.json) {
    return `${JSON.stringify(result, null, 2)}\n`;
  }

  const lines = [
    `TradingLookup Open Data Catalog (${result.total_datasets} CC BY 4.0 datasets, modified ${result.modified || 'dated in feed'})`,
    `Showing ${shownDatasets.length} of ${totalMatched} matching datasets`,
    '',
  ];
  if (shownDatasets.length === 0) {
    lines.push('No matching datasets found.');
  } else {
    lines.push(
      renderTable(
        ['ID', 'NAME', 'MODIFIED', 'CANONICAL URL'],
        shownDatasets.map((ds) => [ds.id, ds.name, ds.modified, ds.page]),
      ),
    );
  }
  lines.push(
    '',
    `Catalog: ${CANONICAL_URLS.data} | MCP: ${CANONICAL_URLS.mcp}`,
    `License: CC BY 4.0 (${CC_BY_4_0_URL}). Reference data only, not financial advice.`,
  );
  return `${lines.join('\n')}\n`;
}

export async function runCli(argv, deps = {}) {
  const stdout = deps.stdout || process.stdout;
  const stderr = deps.stderr || process.stderr;

  let opts;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    stderr.write(`Error: ${err.message}\nRun with --help for usage.\n`);
    return 2;
  }

  if (opts.version) {
    stdout.write(`${CLI_VERSION}\n`);
    return 0;
  }

  if (opts.help || !opts.command || opts.command === 'help') {
    stdout.write(`${getHelpText()}\n`);
    return 0;
  }

  const fetchDeps = {
    fetchImpl: deps.fetchImpl || globalThis.fetch,
    timeoutMs: opts.timeoutMs,
    now: deps.now,
  };

  try {
    let output;
    switch (opts.command) {
      case 'market-status':
        output = await runMarketStatus(opts, fetchDeps);
        break;
      case 'cfd-losses':
        output = await runCfdLosses(opts, fetchDeps);
        break;
      case 'next-fomc':
        output = await runNextFomc(opts, fetchDeps);
        break;
      case 'datasets':
        output = await runDatasets(opts, fetchDeps);
        break;
      default:
        stderr.write(`Unknown command: ${opts.command}\nRun with --help for usage.\n`);
        return 2;
    }
    stdout.write(output);
    return 0;
  } catch (err) {
    stderr.write(`Error: ${err?.message || String(err)}\n`);
    return 1;
  }
}
