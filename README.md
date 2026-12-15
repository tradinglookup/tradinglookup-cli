# tradinglookup/cli

Lightweight, zero-dependency Alpine + Node.js Docker image for fast, unauthenticated, read-only queries against [TradingLookup](https://tradinglookup.com/data/) open financial datasets.

- **No API key or account required**
- **Zero external runtime dependencies** (Node.js 22 Alpine standard `fetch`)
- **Read-only public JSON endpoints** under CC BY 4.0
- **Machine-readable output** via `--json` for CI pipelines, cron jobs, and shell workflows

## Docker Hub Quickstart

Check live exchange open/closed status:

```bash
docker run --rm tradinglookup/cli market-status
docker run --rm tradinglookup/cli market-status nyse
docker run --rm tradinglookup/cli market-status --exchange lse --json
```

Inspect UK and EU regulator-mandated retail CFD account loss rates:

```bash
docker run --rm tradinglookup/cli cfd-losses
docker run --rm tradinglookup/cli cfd-losses --regulator FCA --json
```

Check upcoming Federal Reserve FOMC decision dates:

```bash
docker run --rm tradinglookup/cli next-fomc
docker run --rm tradinglookup/cli next-fomc --limit 3 --json
```

List published CC BY 4.0 datasets from the catalog:

```bash
docker run --rm tradinglookup/cli datasets
docker run --rm tradinglookup/cli datasets --search cfd --json
```

Show usage and options:

```bash
docker run --rm tradinglookup/cli --help
```

## Local Execution and Build

Run directly with Node 18+:

```bash
node bin/tl-cli.mjs market-status nyse
node bin/tl-cli.mjs cfd-losses --limit 5
node bin/tl-cli.mjs next-fomc
node bin/tl-cli.mjs datasets --limit 5
```

Run unit tests:

```bash
npm test
```

Build the Docker image locally:

```bash
docker build -t tradinglookup/cli:0.1.0 -t tradinglookup/cli:latest .
```

## Endpoints Used

All commands call public, unauthenticated, read-only TradingLookup endpoints:

| Command | Live Endpoint | Format |
| --- | --- | --- |
| `market-status` | `GET https://tradinglookup.com/api/v1/market-hours` | JSON |
| `cfd-losses` (unfiltered) | `GET https://tradinglookup.com/data/agent/cfd-loss-rates.json` | JSON |
| `cfd-losses` (filtered) | `GET https://tradinglookup.com/api/v1/cfd-loss-rates` | JSON |
| `next-fomc` | `GET https://tradinglookup.com/api/v1/economic-calendar?event=fomc` | JSON |
| `datasets` | `GET https://tradinglookup.com/data/catalog.json` | JSON |

## CFD Risk Warning (FCA COBS 22.5)

Whenever retail CFD loss-rate figures from TradingLookup are displayed or redistributed, include the verbatim FCA COBS 22.5 risk warning:

> CFDs are complex instruments and come with a high risk of losing money rapidly due to leverage.

Both text and `--json` outputs from `cfd-losses` always preserve this warning.

## Canonical Study & Research Hubs

Direct links to verified TradingLookup studies, datasets, calculators, and technical documentation (CC BY 4.0 reference data, not financial advice):

| Study / Hub | Canonical URL | Scope |
| --- | --- | --- |
| Pass Probability Study | https://tradinglookup.com/prop-firms/pass-probability-study/ | 44.4M-path Monte Carlo pass and first-payout cost benchmarks |
| Retail CFD Loss Rates | https://tradinglookup.com/brokers/cfd-loss-rates/ | UK FCA and EU ESMA retail CFD account loss-rate disclosures (2018-2026) |
| State of Retail CFD Losses | https://tradinglookup.com/data/state-of-retail-cfd-losses/ | Longitudinal analysis of retail CFD investor loss persistence |
| Prop Firm Fine Print Index | https://tradinglookup.com/prop-firms/fine-print-index/ | Mechanical 16-term disclosure score and contract-clause audit |
| Prop Firm Payout Proof & Rules | https://tradinglookup.com/prop-firms/payout-proof/ | [Payout proof](https://tradinglookup.com/prop-firms/payout-proof/), [payout rules](https://tradinglookup.com/prop-firms/payout-rules/), and [pass/payout rates](https://tradinglookup.com/prop-firms/pass-and-payout-rates/) |
| Prop Firm Closures & Changes | https://tradinglookup.com/prop-firms/closures-register/ | [Closures register](https://tradinglookup.com/prop-firms/closures-register/) and [rule/fee changelog](https://tradinglookup.com/prop-firms/changes/) |
| Prop Firm Ledgers | https://tradinglookup.com/prop-firms/us-futures/ | [US Futures](https://tradinglookup.com/prop-firms/us-futures/), [Forex](https://tradinglookup.com/prop-firms/forex/), and [Crypto](https://tradinglookup.com/prop-firms/crypto/) prop firms |
| State of Prop Firms & Price Index | https://tradinglookup.com/data/state-of-prop-firms/ | [State of Prop Firms](https://tradinglookup.com/data/state-of-prop-firms/) and [Price Index (2026-12)](https://tradinglookup.com/data/prop-firm-price-index/2026-12/) |
| UK FCA Crypto License Tracker | https://tradinglookup.com/crypto-exchanges/uk-licence-tracker/ | FCA cryptoasset register status, [availability](https://tradinglookup.com/crypto-exchanges/availability/), [spot fees](https://tradinglookup.com/crypto-exchanges/fees/), and [perps](https://tradinglookup.com/crypto-exchanges/perps/) |
| Economic Calendar & Market Hours | https://tradinglookup.com/economic-calendar/ | [Macro calendar](https://tradinglookup.com/economic-calendar/), [global market hours](https://tradinglookup.com/market-hours/), and [exchange holidays](https://tradinglookup.com/market-hours/holidays/) |
| Interactive Calculators & Journals | https://tradinglookup.com/prop-firms/tools/true-cost-calculator/ | [True Cost](https://tradinglookup.com/prop-firms/tools/true-cost-calculator/), [Drawdown](https://tradinglookup.com/prop-firms/tools/drawdown-calculator/), [Consistency Rule](https://tradinglookup.com/prop-firms/tools/consistency-rule-calculator/), [Fee Curve](https://tradinglookup.com/trading-tools/fee-curve-calculator/), and [Trading Journals](https://tradinglookup.com/trading-tools/trading-journals/) |
| Open Data Catalog & MCP Endpoint | https://tradinglookup.com/data/ | CC BY 4.0 catalog and unauthenticated read-only MCP endpoint (https://tradinglookup.com/mcp) |

## License and Attribution

- **CLI code and Dockerfile:** MIT License (see [LICENSE](LICENSE)).
- **Data:** Creative Commons Attribution 4.0 International ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Credit **TradingLookup** and link to the canonical dataset page (for example <https://tradinglookup.com/data/>).

Every figure is read from each provider's or official agency's published pages on the check date shown. Reference data only, not financial or trading advice.
