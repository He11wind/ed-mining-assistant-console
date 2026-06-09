# ED Mining Assistant Console 0.11.0

ED Mining Assistant Console is a local mining companion for Elite Dangerous.
Version **0.11.0** combines local Journal, cargo, and market files with optional
EDDN and Spansh community data.

## Highlights

- Unified mining plan using EDDN markets, Journal hotspots, and Spansh zones.
- Live Prospector assessment.
- Sell-market comparison with demand, data age, landing-pad, and distance checks.
- Persistent sales and mining-run history.
- Completed-run profitability reports.
- Italian, English, French, and German console interface.

## Run From Source

```powershell
npm.cmd install
npm.cmd run build
.\start-eddn.cmd
```

Use `start.cmd` to run without the live EDDN listener.

## Data and Legal Notice

The application reads local Elite Dangerous files and does not request Frontier
account credentials. Optional community data comes from
[EDDN](https://eddn.edcd.io/) and [Spansh](https://spansh.co.uk/). Community data
may be incomplete, delayed, or incorrect.

This is an independent community project, not an official Frontier Developments
product. Source is available under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md). Commercial use and commercial
forks require prior written permission from Fudus OÜ.

Copyright 2026 [Fudus OÜ](https://fudus.net).
