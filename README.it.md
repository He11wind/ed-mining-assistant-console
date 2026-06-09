# ED Mining Assistant Console 0.11.0

ED Mining Assistant Console e un companion locale per il mining in Elite
Dangerous. La versione **0.11.0** combina Journal, cargo e mercato locali con
dati community opzionali EDDN e Spansh.

## Funzioni Principali

- Piano mining unificato con mercati EDDN, hotspot Journal e zone Spansh.
- Valutazione Prospector live.
- Confronto mercati con controlli su domanda, eta dati, pad e distanza.
- Storico persistente di vendite e Mining run.
- Report di redditivita delle run completate.
- Interfaccia console in italiano, inglese, francese e tedesco.

## Avvio Dal Sorgente

```powershell
npm.cmd install
npm.cmd run build
.\start-eddn.cmd
```

Usare `start.cmd` per avviare senza listener EDDN live.

## Dati E Informazioni Legali

L'applicazione legge i file locali di Elite Dangerous e non richiede le
credenziali dell'account Frontier. I dati community opzionali provengono da
[EDDN](https://eddn.edcd.io/) e [Spansh](https://spansh.co.uk/). I dati community
possono essere incompleti, ritardati o errati.

Questo e un progetto indipendente della community, non un prodotto ufficiale
Frontier Developments. Il sorgente e disponibile con
[PolyForm Noncommercial License 1.0.0](LICENSE.md). Uso e fork commerciali
richiedono il previo consenso scritto di Fudus OÜ.

Copyright 2026 [Fudus OÜ](https://fudus.net).
