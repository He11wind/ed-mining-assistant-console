# ED Mining Assistant Console

ED Mining Assistant Console e un companion locale per il mining in Elite
Dangerous. Combina i file locali del gioco con dati community opzionali EDDN e
Spansh per aiutare i commander a pianificare il mining, valutare gli asteroidi
prospettati, confrontare i mercati e registrare le Mining run completate.

Versione corrente: **1.0.1**

## Funzioni Principali

- Ricostruzione dello stato dal Journal locale e monitoraggio live dei file.
- Analisi del cargo e del mercato corrente.
- Cache opzionale dei mercati EDDN live.
- Consigli di vendita con controlli su domanda, eta dei dati, pad e distanza.
- Piano mining che combina mercati EDDN, hotspot Journal e zone Spansh.
- Valutazione Prospector live con indicazioni `MINE`, `CONSIDER` oppure `SKIP`.
- Storico persistente di vendite e Mining run.
- Esportazioni CSV e JSON.
- Interfaccia console in italiano, inglese, francese e tedesco.

## Requisiti E Avvio Rapido

- Windows 10 o Windows 11.
- Node.js 20 o successivo per le build dal sorgente.
- Accesso a:

```text
%USERPROFILE%\Saved Games\Frontier Developments\Elite Dangerous
```

Installazione e avvio dal sorgente:

```powershell
npm.cmd install
npm.cmd run build
.\start-eddn.cmd
```

Usare `start.cmd` per avviare senza il listener EDDN live.

## Dati E Privacy

L'applicazione legge localmente Journal, `Cargo.json` e `Market.json` di Elite
Dangerous. Non richiede le credenziali dell'account Frontier.

I dati community opzionali provengono da:

- [EDDN](https://eddn.edcd.io/) per i messaggi mercato live della community.
- [Spansh](https://spansh.co.uk/) per dati ricercabili su corpi, anelli, riserve e hotspot.

Le informazioni su mercati e hotspot possono essere incomplete, ritardate o
inesatte. L'applicazione offre solo supporto alla pianificazione e non garantisce
prezzi, domanda, rotte, resa degli hotspot o profitti.

I dati runtime sono salvati in `.runtime` e possono includere configurazione,
cache mercati e hotspot, storico vendite e Mining run e cache delle ricerche
Spansh.

## Codice Sorgente E Licenza

Il codice sorgente e pubblicamente visibile con licenza
[PolyForm Noncommercial 1.0.0](LICENSE.md). Si tratta di una licenza
source-available, non di una licenza open source approvata OSI.

Uso, studio, modifica, fork e redistribuzione non commerciali sono consentiti nei
limiti della licenza. Uso commerciale, fork commerciali, redistribuzione a
pagamento o inclusione in prodotti commerciali richiedono il previo consenso
scritto di Fudus OÜ. Copyright, licenza e attribuzione obbligatoria devono essere
mantenuti.

Consultare:

- [Informazioni legali](LEGAL.it.md)
- [Ringraziamenti e avvisi](NOTICE.md)
- [Software di terze parti](THIRD_PARTY_NOTICES.md)

Copyright 2026 [Fudus OÜ](https://fudus.net).
