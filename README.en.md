# ED Mining Assistant Console

ED Mining Assistant Console is a local mining companion for Elite Dangerous. It
combines local game files with optional EDDN and Spansh community data to help
commanders plan mining, assess prospected asteroids, compare markets, and track
completed mining runs.

Current version: **1.0.1**

## Main Features

- Local Journal state reconstruction and live file monitoring.
- Cargo and current-market analysis.
- Optional live EDDN market cache.
- Sell recommendations with demand, data age, landing-pad, and distance checks.
- Mining plan combining EDDN markets, Journal hotspots, and Spansh mining zones.
- Live Prospector assessment with `MINE`, `CONSIDER`, or `SKIP` guidance.
- Persistent sales and mining-run history.
- CSV and JSON exports.
- Italian, English, French, and German console interface.

## Requirements and Quick Start

- Windows 10 or Windows 11.
- Node.js 20 or newer for source builds.
- Access to:

```text
%USERPROFILE%\Saved Games\Frontier Developments\Elite Dangerous
```

Install and run from source:

```powershell
npm.cmd install
npm.cmd run build
.\start-eddn.cmd
```

Use `start.cmd` to run without the live EDDN listener.

## Data and Privacy

The application reads Elite Dangerous Journal files, `Cargo.json`, and
`Market.json` locally. It does not request Frontier account credentials.

Optional community data comes from:

- [EDDN](https://eddn.edcd.io/) for live community market messages.
- [Spansh](https://spansh.co.uk/) for searchable body, ring, reserve, and hotspot data.

Market and hotspot information may be incomplete, delayed, or inaccurate. The
application provides planning assistance only and does not guarantee prices,
demand, routes, hotspot yield, or profit.

Runtime data is stored under `.runtime`. This can include configuration, market
cache, hotspot cache, sales history, mining-run history, and Spansh search cache.

## Source and License

The source is publicly visible under the
[PolyForm Noncommercial License 1.0.0](LICENSE.md). This is a source-available
license, not an OSI-approved open-source license.

Noncommercial use, study, modification, forks, and redistribution are permitted
subject to the license. Commercial use, commercial forks, paid redistribution,
or incorporation into a commercial product require prior written permission from
Fudus OÜ. Copyright, license terms, and the required attribution notice must be
preserved.

See:

- [Legal information](LEGAL.en.md)
- [Acknowledgements and notices](NOTICE.md)
- [Third-party software](THIRD_PARTY_NOTICES.md)

Copyright 2026 [Fudus OÜ](https://fudus.net).
