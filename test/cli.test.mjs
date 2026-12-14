import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CFD_RISK_WARNING,
  CLI_VERSION,
  parseArgs,
  runCli,
} from '../src/cli.mjs';

const PKG_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function makeBufferStream() {
  let text = '';
  return {
    write(chunk) {
      text += String(chunk);
    },
    read() {
      return text;
    },
  };
}

function makeMockFetch(routes) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const urlStr = String(url);
    calls.push({ url: urlStr, init });
    const parsed = new URL(urlStr);
    const handler = routes[parsed.pathname + parsed.search] || routes[parsed.pathname];
    if (!handler) {
      return new Response(JSON.stringify({ error: 'Not found' }), {
        status: 404,
        headers: { 'content-type': 'application/json' },
      });
    }
    const res = typeof handler === 'function' ? handler(parsed, init) : handler;
    return new Response(JSON.stringify(res.body ?? res), {
      status: res.status ?? 200,
      headers: { 'content-type': 'application/json' },
    });
  };
  return { fetchImpl, calls };
}

test('parseArgs parses subcommands, flags, and rejects invalid options', () => {
  const parsed = parseArgs(['market-status', 'nyse', '--json', '--limit', '5']);
  assert.equal(parsed.command, 'market-status');
  assert.deepEqual(parsed.positionals, ['nyse']);
  assert.equal(parsed.json, true);
  assert.equal(parsed.limit, 5);

  assert.throws(() => parseArgs(['cfd-losses', '--limit', '0']), /positive integer/);
  assert.throws(() => parseArgs(['--bogus']), /Unknown option/);
});

test('--help and --version exit cleanly with canonical URLs', async () => {
  const outHelp = makeBufferStream();
  const errHelp = makeBufferStream();
  const codeHelp = await runCli(['--help'], { stdout: outHelp, stderr: errHelp });
  assert.equal(codeHelp, 0);
  assert.equal(errHelp.read(), '');
  assert.match(outHelp.read(), /https:\/\/tradinglookup\.com\/data\//);
  assert.match(outHelp.read(), /https:\/\/tradinglookup\.com\/mcp/);
  assert.match(outHelp.read(), /CC BY 4\.0/);

  const outVer = makeBufferStream();
  const codeVer = await runCli(['--version'], { stdout: outVer, stderr: makeBufferStream() });
  assert.equal(codeVer, 0);
  assert.equal(outVer.read().trim(), CLI_VERSION);
});

test('market-status queries /api/v1/market-hours in human and --json modes', async () => {
  const mock = makeMockFetch({
    '/api/v1/market-hours': {
      as_of_utc: '2026-12-13T22:00:00Z',
      canonical_url: 'https://tradinglookup.com/market-hours/',
      last_checked: '2026-12-08',
      license: 'CC BY 4.0',
      markets: [
        {
          slug: 'nyse',
          short: 'NYSE',
          name: 'New York Stock Exchange',
          local_date: '2026-12-13',
          local_time: '17:00',
          state: 'closed',
          reason: 'weekend',
        },
      ],
    },
  });

  const outText = makeBufferStream();
  const codeText = await runCli(['market-status', '--exchange', 'nyse'], {
    stdout: outText,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(codeText, 0);
  assert.equal(mock.calls[0].url, 'https://tradinglookup.com/api/v1/market-hours?exchange=nyse');
  assert.match(outText.read(), /NYSE/);
  assert.match(outText.read(), /CLOSED/);
  assert.match(outText.read(), /https:\/\/tradinglookup\.com\/market-hours\//);

  const outJson = makeBufferStream();
  const codeJson = await runCli(['market-status', 'nyse', '--json'], {
    stdout: outJson,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(codeJson, 0);
  const parsed = JSON.parse(outJson.read());
  assert.equal(parsed.command, 'market-status');
  assert.equal(parsed.markets[0].slug, 'nyse');
});

test('cfd-losses preserves verbatim FCA COBS 22.5 warning in text and --json modes', async () => {
  const mock = makeMockFetch({
    '/data/agent/cfd-loss-rates.json': {
      risk_warning: 'CFDs are complex instruments and come with a high risk of losing money rapidly due to leverage',
      updated: '2026-10-13',
      source_page: 'https://tradinglookup.com/brokers/cfd-loss-rates/',
      brokers: [
        { broker: 'IG', slug: 'ig', loss_pct: 68, regulator: 'FCA', checked: '2026-10-13' },
        { broker: 'Plus500', slug: 'plus500', loss_pct: 80, regulator: 'FCA', checked: '2026-10-13' },
      ],
    },
    '/api/v1/cfd-loss-rates?regulator=FCA': {
      last_checked: '2026-10-13',
      canonical_url: 'https://tradinglookup.com/brokers/cfd-loss-rates/',
      brokers: [{ broker: 'IG', slug: 'ig', loss_pct: 68, regulator: 'FCA', checked: '2026-10-13' }],
    },
  });

  const outText = makeBufferStream();
  const code1 = await runCli(['cfd-losses', '--limit', '1'], {
    stdout: outText,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(code1, 0);
  assert.ok(outText.read().includes(CFD_RISK_WARNING));
  assert.match(outText.read(), /IG/);
  assert.match(outText.read(), /68%/);

  const outJson = makeBufferStream();
  const code2 = await runCli(['cfd-losses', '--regulator', 'FCA', '--json'], {
    stdout: outJson,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(code2, 0);
  const parsed = JSON.parse(outJson.read());
  assert.equal(parsed.risk_warning, CFD_RISK_WARNING);
  assert.equal(parsed.brokers.length, 1);
  assert.equal(mock.calls[1].url, 'https://tradinglookup.com/api/v1/cfd-loss-rates?regulator=FCA');
});

test('next-fomc queries /api/v1/economic-calendar with event=fomc and date floor', async () => {
  const mock = makeMockFetch({
    '/api/v1/economic-calendar?event=fomc&from=2026-12-13&limit=2': {
      count: 2,
      total_matched: 7,
      canonical_url: 'https://tradinglookup.com/economic-calendar/',
      last_checked: '2026-12-08',
      license: 'CC BY 4.0',
      releases: [
        {
          date: '2027-01-27',
          time_local: '14:00',
          tz: 'America/New_York',
          datetime_utc: '2027-01-27T19:00Z',
          event_name: 'FOMC interest rate decision',
        },
        {
          date: '2027-03-17',
          time_local: '14:00',
          tz: 'America/New_York',
          datetime_utc: '2027-03-17T18:00Z',
          event_name: 'FOMC interest rate decision',
        },
      ],
    },
  });

  const fixedNow = () => new Date('2026-12-13T12:00:00Z');
  const outJson = makeBufferStream();
  const code = await runCli(['next-fomc', '--limit', '2', '--json'], {
    stdout: outJson,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
    now: fixedNow,
  });
  assert.equal(code, 0);
  const parsed = JSON.parse(outJson.read());
  assert.equal(parsed.next_release.date, '2027-01-27');
  assert.equal(parsed.releases.length, 2);
});

test('datasets queries /data/catalog.json and supports --search filter', async () => {
  const mock = makeMockFetch({
    '/data/catalog.json': {
      url: 'https://tradinglookup.com/data/',
      modified: '2026-12-08',
      licence: 'https://creativecommons.org/licenses/by/4.0/',
      dataset_count: 2,
      datasets: [
        {
          id: 'brokers-cfd-loss-rates',
          name: 'CFD loss-rate series',
          modified: '2026-10-13',
          page: 'https://tradinglookup.com/brokers/cfd-loss-rates/',
          keywords: ['CFD', 'FCA'],
          files: [{ format: 'csv', url: 'https://tradinglookup.com/data/cfd-loss-rates.csv' }],
        },
        {
          id: 'market-calendar',
          name: 'Open Market Calendar',
          modified: '2026-12-08',
          page: 'https://tradinglookup.com/market-hours/',
          keywords: ['NYSE', 'hours'],
          files: [{ format: 'json', url: 'https://tradinglookup.com/data/market-calendar.json' }],
        },
      ],
    },
  });

  const outJson = makeBufferStream();
  const code = await runCli(['datasets', '--search', 'cfd', '--json'], {
    stdout: outJson,
    stderr: makeBufferStream(),
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(code, 0);
  const parsed = JSON.parse(outJson.read());
  assert.equal(parsed.matched, 1);
  assert.equal(parsed.datasets[0].id, 'brokers-cfd-loss-rates');
});

test('unknown commands and HTTP errors return non-zero exit codes', async () => {
  const err1 = makeBufferStream();
  const code1 = await runCli(['not-a-command'], { stdout: makeBufferStream(), stderr: err1 });
  assert.equal(code1, 2);
  assert.match(err1.read(), /Unknown command/);

  const mock = makeMockFetch({});
  const err2 = makeBufferStream();
  const code2 = await runCli(['datasets'], {
    stdout: makeBufferStream(),
    stderr: err2,
    fetchImpl: mock.fetchImpl,
  });
  assert.equal(code2, 1);
  assert.match(err2.read(), /HTTP 404/);
});

test('Dockerfile OCI labels and compliance checks (no /go/ links, no promo codes, no exclamation marks in README)', () => {
  const dockerfile = readFileSync(resolve(PKG_ROOT, 'Dockerfile'), 'utf8');
  const readme = readFileSync(resolve(PKG_ROOT, 'README.md'), 'utf8');
  const cliSrc = readFileSync(resolve(PKG_ROOT, 'src/cli.mjs'), 'utf8');

  const requiredLabels = [
    'org.opencontainers.image.title="TradingLookup Read-Only Data CLI"',
    'org.opencontainers.image.url="https://tradinglookup.com/data/"',
    'org.opencontainers.image.documentation="https://tradinglookup.com/mcp"',
    'org.opencontainers.image.source="https://github.com/tradinglookup/tradinglookup-cli"',
    'org.opencontainers.image.licenses="MIT"',
    'org.opencontainers.image.vendor="TradingLookup"',
  ];
  for (const label of requiredLabels) {
    assert.ok(dockerfile.includes(label), `Missing OCI label: ${label}`);
  }

  for (const content of [dockerfile, readme, cliSrc]) {
    assert.ok(!/\/go\//i.test(content), 'Must not contain /go/ links');
    assert.ok(!/(?<![A-Za-z0-9])(LOOKUP|Q9H4CNB9H8|VET60|EPIC60|EPIC50)(?![A-Za-z0-9])/.test(content), 'Must not contain promo codes');
  }
  assert.ok(!readme.includes('!'), 'README must not contain exclamation marks');
  assert.ok(readme.includes(CFD_RISK_WARNING), 'README must include verbatim FCA COBS 22.5 warning');
  assert.ok(readme.includes('https://creativecommons.org/licenses/by/4.0/'), 'README must include CC BY 4.0 link');
});
