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

## Canonical Dataset and Tool Deep Links

Direct links to verified TradingLookup datasets, calculators, and technical documentation (CC BY 4.0 reference data, not financial advice):

| Surface | Canonical URL | Scope |
| --- | --- | --- |
| Open Data Catalog | https://tradinglookup.com/data/ | CC BY 4.0 CSV, JSON, and Frictionless datasets with source receipts |
| Markets Overview | https://tradinglookup.com/markets/ | Multi-asset market reference hub across equities, futures, forex, and crypto |
| Global Market Hours | https://tradinglookup.com/market-hours/ | Official exchange session schedules, holidays, early closes, and ICS feeds |
| Economic Calendar | https://tradinglookup.com/economic-calendar/ | Scheduled central bank decisions, macro releases, and prop firm news rules |
| CFD Loss-Rate Disclosures | https://tradinglookup.com/brokers/cfd-loss-rates/ | Regulator-mandated retail CFD account loss rates from 2018 to 2026 |
| Prop Firm Tools | https://tradinglookup.com/prop-firms/tools/ | Evaluation calculators, rule-comparison helpers, and drawdown modeling tools |
| MCP Server Endpoint | https://tradinglookup.com/mcp | Unauthenticated read-only Streamable HTTP Model Context Protocol endpoint |
| AI Agents and MCP Hub | https://tradinglookup.com/for-ai-agents/ | OpenAPI 3.1 specification, MCP server card, and SDK reference |

## License and Attribution

- **CLI code and Dockerfile:** MIT License (see [LICENSE](LICENSE)).
- **Data:** Creative Commons Attribution 4.0 International ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Credit **TradingLookup** and link to the canonical dataset page (for example <https://tradinglookup.com/data/>).

Every figure is read from each provider's or official agency's published pages on the check date shown. Reference data only, not financial or trading advice.
