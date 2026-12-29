# Jahrgang

Ein Kellerspiel in 3D für iPad, Handy und Computer. Unter einem alten Haus führt eine Wendeltreppe in die Tiefe, und mit jeder Stufe nach unten vergeht die Zeit schneller. Du trägst ein Tablett mit einer Kerze und zwei Dingen. Milch wird Käse, Saft wird Wein, und wer zu lange wartet, bringt Staub nach oben.

**Spielen:** https://babypython67.github.io/Projects/spiele/jahrgang/

## Steuerung

| | Handy und iPad | Computer |
|---|---|---|
| Gehen | linker Daumen, ziehen | W A S D oder Pfeile, schneller mit Umschalt |
| Umsehen | rechter Daumen, ziehen | Maus |
| Nehmen, abstellen, öffnen | kurz tippen | Klick oder E |
| Plätze auf dem Tablett tauschen | beide nacheinander antippen | 1, 2, 3 |

## Starten, bauen, testen

```
npm install                      # three, esbuild, playwright (nur zum Bauen und Testen)
node werkzeug/bauen.mjs          # quelle/ → spiel.js, sw.js, Fassungsnummer
node --test tests/logik.test.mjs
node tests/browser.mjs           # Chrome und Safari-Kern (WebKit)
```

Die Seite ist statisch: `index.html` über einen beliebigen Webserver öffnen.

## Quellen und Lizenzen

- **Modelle und Texturen:** Poly Haven, CC0, einzeln in [modelle/QUELLEN.md](modelle/QUELLEN.md).
- **Klänge:** echte Aufnahmen, CC0 oder gemeinfrei, einzeln in [klang/QUELLEN.md](klang/QUELLEN.md). [Hörprobe mit Alternativen](https://babypython67.github.io/Projects/spiele/jahrgang/hoerprobe/).
- **Schriften** (SIL Open Font License 1.1, über Fontsource): Grenze und Grenze Gotisch (Omnibus-Type), La Belle Aurore (Kimberly Geswein), Kalam (Indian Type Foundry), Mansalva (Carolina Short), Courier Prime (Alan Dague-Greene).
- **Bibliothek:** three.js 0.188, MIT-Lizenz, in `spiel.js` eingebunden.
