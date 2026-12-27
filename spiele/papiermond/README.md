# Papiermond

Du faltest den Mond, schneidest ihn mit dem Finger ein und hängst ihn auf. Beim Entfalten wird aus einem Schnitt ein ganzes Muster, sein Licht fällt durch die Löcher, und wo es hinfällt, wächst dein Land.

- Spielen: https://babypython67.github.io/Projects/spiele/papiermond/
- Lokal starten: im Ordner `spiele/papiermond` den Befehl `node werkzeug/server.mjs 8080` ausführen, dann http://localhost:8080/ öffnen. Es gibt keinen Bauschritt und keine Abhängigkeiten.
- Tests: `npm test`. Die Browser-Tests brauchen Playwright mit Chromium.

Hinweis: Die eingeklappten Stellen verraten spätere Inhalte. Wer selbst entdecken will, lässt sie zu.

## Recherche

Gelesen im Dezember 2026. „Geöffnet“ heißt: Die Seite wurde geladen und gelesen, nicht nur in der Trefferliste gesehen.

### Neue Incremental Games

| Spiel | Erschienen | Gelobt | Kritisiert | Quelle |
|---|---|---|---|---|
| Scritchy Scratchy | 18.03.2026 | Das Rubbeln selbst fühlt sich gut an, gemütlich | nach den ersten Stunden eintönig, kaum Grund für ein zweites Mal | [Steam](https://store.steampowered.com/app/3948120/), [Spielerstimmen](https://vaporlens.app/app/3948120/scritchy_scratchy.md), geöffnet |
| Orc Incremental | 08.09.2026 | zieht drei Stunden am Stück hinein | „a build-variety problem dressed as a build-variety feature“: Ein Weg schlägt alle anderen | [KeenGamer](https://www.keengamer.com/articles/reviews/orc-incremental-review-a-great-horde-ruined-by-one-great-orc/), geöffnet |
| Fracture Field | 20.04.2026 | solides Gerüst | „feels more like busywork than it should“ | [The Geekly Grind](https://www.thegeeklygrind.com/all-posts/fracture-field-review), geöffnet |
| DataFall | 17.04.2026 | am Anfang vergnüglich | „simplicity turns into repetition fast“ | [The Geekly Grind](https://www.thegeeklygrind.com/all-posts/datafall-review), geöffnet |
| Incremental Infinity | 20.07.2026 | Fähigkeitenbaum, Klang | nach dem zweiten Aufstieg eintönig und zäh | [Steam](https://store.steampowered.com/app/4210010/Incremental_Infinity/), [Spielerstimmen](https://vaporlens.app/app/4210010/incremental_infinity.md), geöffnet |
| A Game About Feeding A Black Hole | 15.12.2025 | runder Kern | gerade Fähigkeitenbäume, nach zwei Stunden vorbei | [Steam](https://store.steampowered.com/app/3694480/), [Spielerstimmen](https://vaporlens.app/app/3694480/a_game_about_feeding_a_black_hole.md), geöffnet |
| Astro Prospector | 14.07.2025 | Tempo, Politur | kurz (rund fünf Stunden), spät unübersichtlich | [Steam](https://store.steampowered.com/app/3503440/), [Spielerstimmen](https://vaporlens.app/app/3503440/astro_prospector.md), geöffnet |

Die Spielerstimmen stammen von einer Seite, die Steam-Rezensionen zusammenfasst. Sie wiegen weniger als ein gelesener Test.

Was keines macht, soweit es die Berichte zeigen: Das Wachstum passiert in Zahlen und Bäumen. Keines lässt die Vervielfachung mit den eigenen Händen geschehen, und keines hinterlässt etwas, das man selbst gestaltet hat und das bei anderen anders aussieht. Der häufigste Vorwurf ist Wiederholung.

### Quellen dazu, was hängen bleibt

| Quelle | Was ich übernommen habe |
|---|---|
| [Väkevä u. a., „An Experience That Could Not be Found Anywhere Else“, CHI 2026](https://goodlife.cs.aalto.fi/resources/pdfs/CHI26_Resonance.pdf), geöffnet | In Erinnerung bleibt, was nur als Spiel geht und etwas mit einem selbst zu tun hat. Deshalb tut die Hand den entscheidenden Schritt, und das Ergebnis gehört einem. |
| [Davis und Bainbridge, „Memory for artwork is predictable“, PNAS 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10334794), geöffnet | Schönheit sagt nicht voraus, was hängen bleibt, Interesse schon. Deshalb ein seltsames Bild (Mond aus Papier) statt mehr Effekte. |
| [Davis, Chen und Bainbridge, Psychological Science 2026, Mitteilung](https://www.eurekalert.org/news-releases/1152339), geöffnet | Einfachere Bilder mit weniger Wiederholung und weniger Symmetrie bleiben besser hängen. Deshalb ist die Faltlinie frei wählbar und erzeugt keine perfekten Kaleidoskope. |
| [Christopher Alexander, „The Timeless Way of Building“, Auszug](https://www.dgp.toronto.edu/public_user/modjeska/Cities/alexander.way.intro.html), geöffnet | Lebendiges entsteht durch viele kleine eigene Handlungen. Deshalb behält das Land die Spur jeder Nacht. |
| [University of Chicago News, 12.07.2023](https://college.uchicago.edu/news/uchicago-student-led-study-finds-art-has-intrinsic-memorability), geöffnet | Menschen sind sich erstaunlich einig, was sie sich merken. Ein klares Hauptbild lohnt also die Arbeit. |

Nicht zu öffnen waren unter anderem ein Artikel im Epic Games Store (Fehler 403) und die Museumsseiten zur Lochplatten-Spieldose (403 und leere Antwort). Eine weitere geöffnete Quelle steht eingeklappt unter „Was das Spiel reizvoll macht“, weil sie etwas verrät. Von einem Bericht von PC Gamer über 54 Idle Games in einer Woche war nur die Überschrift lesbar.

## Wie die Idee entstand

Würfelbefehl: `python3 werkzeug/anker.py`, das mit `secrets.randbelow` je einen Eintrag aus beiden Listen zieht. Ergebnis: **„verabreden (Termine legen)“ und „Stille“**.

- Tätigkeiten (14): schneiden, zuhören, falten, umleiten, weglassen, stimmen (ein Instrument), werfen, verabreden (Termine legen), nachzeichnen, tauschen, ausbalancieren, warten im richtigen Moment, verbinden, vererben
- Was wachsen kann (14): ein Wald, ein Lied, eine Sprache, ein Riss, eine Freundschaft, ein Schwarm, eine Landkarte, Stille, ein Gerücht, eine Küste, eine Familie über Generationen, ein Gedächtnis, ein Schatten, ein Fest

Ideen:

1. ~~Gestein abbauen, der Klickkreis wächst, dazu Fähigkeitenbaum und Neustart mit Bonus.~~ Gestrichen, weil es das Naheliegendste ist: Fähigkeitenbäume stehen auch bei Spielen aus der Tabelle, und den Vorwurf der Wiederholung bekommen fast alle.
2. **Stille verabreden** (aus dem Anker): Du legst die Termine der Geräusche einer Stadt so, dass Pausen entstehen. Gewisses Etwas: In der Pause traut sich etwas Scheues heraus, und man hält selbst die Luft an.
3. **Küste aus Sand:** Du leitest einen Fluss um, und er baut Land. Gewisses Etwas: Die Landkarte ist die eigene Handschrift.
4. **Steine im Teich:** Wo sich Wellen treffen, geht eine Seerose auf und klingt. Gewisses Etwas: Man wirft einen Stein und bekommt einen Akkord.
5. **Vogellied über Generationen:** Jedes Küken lernt deine Melodie ein wenig falsch. Gewisses Etwas: Nach Wochen singt ein ganzer Wald etwas, das einmal von dir war.
6. **Wandernde Schatten:** Du stellst Dinge auf, deren Schatten Pflanzen durch den Tag bringen. Gewisses Etwas: Man baut für etwas, das man nicht anfassen kann.
7. **Risse vergolden:** Du füllst Sprünge, neue Sprünge folgen den alten. Gewisses Etwas: Das Schönste ist die kaputteste Stelle.
8. **Papiermond:** Du faltest und schneidest den Mond, sein Lochmuster lässt das Land wachsen. Gewisses Etwas: Man sieht erst beim Entfalten, was man getan hat.

Gewählt habe ich Papiermond. Das exponentielle Wachstum, von dem dieses Genre lebt, ist hier eine Handbewegung: Jeder Falz verdoppelt, was ein Schnitt bewirkt. Jede Nacht hat eine kleine Überraschung, niemand sonst hat denselben Mond, und Bild, Klang und Wirtschaft sind dasselbe Ding. Die Stille-Idee war der stärkste Gegner. Sie hat mir den ruhigen Ton und die Schläfer mitgegeben, die man nicht wecken soll. Als Haupthandlung war Termine legen aber zu trocken für einen Finger.

## Das gewisse Etwas

Was den Spielen aus der Recherche fehlt, soll hier im Mittelpunkt stehen: **Du vermehrst mit den Händen, und was dabei entsteht, hast du gemacht.** Beim Falten legst du Schicht auf Schicht, ein Schnitt geht durch alle, und erst beim Entfalten siehst du, was du getan hast. Dieser Augenblick kommt jede Nacht wieder und ist jede Nacht anders.

Der Mond ist dabei drei Dinge zugleich: ein Scherenschnitt, eine Lampe für dein Land und die Lochscheibe einer Spieluhr. Jeder Mond klingt so, wie er aussieht, weil Winkel und Abstand der Löcher Takt und Tonhöhe sind. Das Land wächst im Muster deiner Falze zu, nach zwei Wochen sieht man ihm die eigene Hand an.

Einem Freund würde ich sagen: „Du schneidest einen Mond aus Papier, hängst ihn auf, und dann spielt er dir vor, was du geschnitten hast.“

## Was das Spiel reizvoll macht

- **Über Wochen fesselnd:** Eine Nacht dauert ein bis anderthalb Minuten und passt in jede Pause. Alle paar Nächte erfüllt sich ein Wunsch, kommt etwas Neues dazu oder ist eine Nacht anders als die anderen, und immer wieder beginnt ein Ort mit eigenen Regeln. Jeden Tag gibt es außerdem einen „Mond des Tages“ mit demselben Land für alle und drei Versuchen. Fortschritt über die Orte hinweg bleibt für immer.
- **Tiefe zum Meistern:** Jeder Schnitt zählt den Wert seiner Blüten mal ihre Anzahl. Also will man viele übereinanderlegen. Große Löcher säen, leuchten aber schwach, kleine ernten hell. Schläfer machen eine Kette kaputt, die Papiersorten geben und nehmen etwas. Am Morgen steht da, was am meisten gekostet hat, und auf Wunsch spielt das Spiel vor, wie derselbe Garten mehr gebracht hätte.
- **Andere würden es spielen:** Die Regel passt in einen Satz, die erste Belohnung kommt nach zwei Gesten, und es gibt kein Verlieren. Die Monde lassen sich als Bild teilen, der Mond des Tages lässt sich vergleichen.
- **Ausbaufähig:** Bewohner, Papiersorten, besondere Nächte und Regeln der Orte sind kleine Einträge in `js/regeln.js`. Naheliegend wären ein gemeinsamer Himmel mit Freunden, Jahreszeiten im Mond des Tages oder das Zusammenlegen zweier Monde.

<details><summary>Spätere Inhalte (verrät alles)</summary>

- Jeder erfüllte Wunsch ist ein Falz im großen Blatt. Es ist 0,1 mm dick und verdoppelt sich jedes Mal. Nach 42 Falzen reicht es bis zum Mond. Der Mond, bei dem man ankommt, ist aus den eigenen Monden aller Länder zusammengesetzt. Danach geht es bis Falz 103 weiter, einmal quer durch das sichtbare All, mit zwei Eigenheiten je Land. Wer dann noch faltet, misst das Blatt in ganzen Weltallen.
- Ein Land endet mit der Großen Nacht. Einer der eigenen Monde wird zur Karte des nächsten Landes: Wo Löcher waren, ist Wasser.
- Bewohner: Schläfer (Land 1), Glimmerpilz (2), Zwillinge (3), Glühwürmchen (4), Königin der Nacht (5), Nebel (6), Nachtfalter (7), Zählblume (8). Zehn Papiersorten bis Land 7, neun Eigenheiten.
- Besondere Nächte: Alle vier bis fünf Nächte ist eine anders, am Abend davor kündigt sie sich an. Sternschnuppen (ab Land 2), Vollmond (3), Regen (4), Sturm (5), Nordlicht (6), Kraniche (7). Jede ändert für eine Nacht, was sich lohnt: Im Sturm etwa faltet der Wind den ersten Falz, bei Vollmond kosten große Löcher kein Licht.
- Beim Umzug nimmt man ein Werkzeug mit, das in jedem weiteren Land schon da ist. Welches, hängt an der gewählten Eigenheit, die Entscheidung hat also zwei Seiten.
- Der Nachtfalter setzt sich neben die Blüte, die zuletzt aufging. Wer ihn Nacht für Nacht trifft, plant also einen Zug voraus. Die Zählblume macht die Reihenfolge der Schnitte wichtig.

Quelle zum großen Blatt: [Phil Plait, „How many paper folds would get you to the moon?“, Scientific American, 07.08.2026](https://www.scientificamerican.com/article/how-many-paper-folds-would-get-you-to-the-moon/), geöffnet. Übernommen: Verdopplung wird begreifbar, wenn man sie an Papier sieht.

</details>

## Handschrift

Ich brenne für Dinge, bei denen man etwas aus Papier in der Hand hält und nicht weiß, was es wird, bis man es aufmacht. Das ist der Scherenschnitt aus der Grundschule, und der war schon immer ein Spiel über Verdopplung, es hat nur nie jemand dazugesagt.

Daran habe ich alles gemessen. Es gibt keine Prozentwolken über dem Bild, keine Tagesaufgabenliste, keine Glücksräder. Die Zahlen stehen am Morgen, die Nacht gehört dem Mond. Nichts straft das Wegbleiben. Der Ton ist leise und ein bisschen ernst, und wer schläft, wird nicht gern geweckt. Alle Bilder malt das Spiel selbst, damit Papier, Land und Licht aus einer Hand kommen.

## Entscheidungen

- **Wenn das Spiel zu ist:** Der letzte Mond scheint weiter. Je Stunde kommen 20 % vom Tau der letzten Nacht dazu, höchstens zehn Stunden lang, und nach vier Stunden sind alle Blüten ausgeruht. Es stirbt nichts und es wächst nichts ohne dich. Eine zurückgestellte Uhr gibt nichts und nimmt nichts.
- **Speichern:** nach jedem Zug, und der Ertrag einer Nacht schon vor ihrer Animation. Beendet Safari die Seite mittendrin, ist er da. Der vorige Stand liegt als Ersatz daneben. Zwei offene Fenster überschreiben sich nicht.
- **Umzug:** Der Sicherungscode enthält das ganze Spiel mit Prüfsumme. Nach vielen Wochen ist er rund 12.000 Zeichen lang.
- **Neue Fassungen:** `sw.js` trägt eine Prüfsumme über alle Dateien. Eine neue Fassung wird als Ganzes geladen und übernimmt erst dann, nie mitten in einer Nacht. Alten Ständen fehlende Felder bekommen die heutigen Vorgaben. Nach jeder Änderung `npm run fassung`, ein Test passt darauf auf.
- **Wer festhängt:** Wünsche werden bescheidener, wenn lange keiner aufgeht, und erfüllen sich sofort, wenn die eigene Bestleistung dann reicht. Können verkürzt den Weg, Geduld reicht aber auch.
- **Klang im Hintergrund:** Zuerst lief je Land eine Aufnahme von 26 Sekunden im Kreis, dazu ohne Ende das Lied des letzten Monds. Das stört auf Dauer. Jetzt hat jedes Land drei Grundklänge und eigene Rufe. Alle halbe bis ganze Minute löst einer den anderen weich ab, kommt näher oder rückt weg, und zwischendurch wird es fast still. Tiere rufen selten und nie zweimal gleich, manchmal antwortet eines von der anderen Seite. Nur an manchen Morgen singen Vögel. Bei Regen und Sturm schweigen die Tiere. Mit der Zeit tritt alles zurück, und wenn niemand spielt, erst recht. Das Lied des letzten Monds erklingt einmal ganz und danach mit langen Pausen und jedes Mal anders. Im Mittel ist der Hintergrund deutlich leiser als vorher, nur für Augenblicke wird er so laut wie früher. Im Menü lassen sich die „Klänge der Nacht“ allein leiser und aus stellen.
- **Große Klangdateien:** Die Nachtaufnahmen sind zusammen 9 MB groß. Sie kommen erst nach und nach, zuerst die des Landes, in dem man ist. Einmal geladen bleiben sie da, auch ohne Netz und über neue Fassungen hinweg. Fehlt eine, spielen die anderen.
- **Was hier nicht prüfbar war:** Es gab kein echtes iPad und kein Safari, nur Chromium in den passenden Bildschirmgrößen. Hören kann ich nicht. Instrument, Papier und die ersten Nachtaufnahmen hat ein Mensch in einer Hörprobe ausgesucht. Die späteren Nachtklänge hat vor dem Einbau niemand gehört: Ein Erkennungsmodell für Geräusche hat 83 Aufnahmen nach Stimmen, Motoren und Schlägen abgesucht, und zehn Minuten Nacht je Land sind durchgerechnet und an Klangbild und Lautheit geprüft.

## Messung

`node werkzeug/messen.mjs 330 6` spielt 330 Nächte mit je sechs Startwerten. Das sind bei fünf bis zehn Nächten am Tag fünf bis neun Wochen. Die Bots benutzen dieselben Regeln wie das Spiel. „Klug“ sucht unter vielen Faltungen die beste und kauft nach Nutzen, „mittel“ sucht flüchtig, „wahllos“ faltet und schneidet auf zufällige Blüten und kauft, was gerade geht. Fortschritt ist die Zahl der erfüllten Wünsche.

**(a) Verstehen lohnt sich.** Werte sind die Mitte aus sechs Läufen:

| | Nacht 30 | Nacht 60 | Nacht 120 | Nacht 240 | Nacht 330 | beste Nacht |
|---|---|---|---|---|---|---|
| klug | 16 | 30 | 55 | 109 | 155 | 394 Brd. Tau |
| mittel | 13 | 25 | 50 | 92 | 135 | 2,15 Brd. Tau |
| wahllos | 6 | 12 | 23 | 41 | 57 | 720 Mio. Tau |

Der schlechteste kluge Lauf (140) liegt weit über dem besten wahllosen (60). Klug und mittel liegen näher beieinander, denn wer das Prinzip verstanden hat, kommt auch flüchtig gut voran.

**(b) Neues kommt regelmäßig.** Längste Strecke in Nächten über alle Läufe:

| | ohne Kauf, Wunsch oder Neues | ohne Wunsch, neuen Ort oder neue Art |
|---|---|---|
| klug | 3 bis 6 | 7 bis 14 |
| mittel | 5 bis 9 | 7 bis 11 |
| wahllos | 5 bis 10 | 18 bis 23 |

Bei „klug“ kommt um Nacht 6, 13, 17, 28, 29, 40, 43, 54, 57, 66, 67, 82, 85 und 95 etwas grundlegend Neues dazu, dazwischen neue Orte und Papiersorten. Ab etwa Nacht 95 kommt keine neue Art mehr. Dann tragen neue Orte mit zwei Regeln zugleich, etwa alle dreizehn Nächte einer, und die besonderen Nächte dazwischen.

**(c) Die Mitte war zäh und ist es weniger.** Ein Prüfer und die Messung sagten dasselbe: Der dritte und vierte Ort dauerten zu lange, und die Nächte darin glichen sich. Verändert wurden deshalb die Regeln, nicht nur die Preise. Es gibt besondere Nächte, man nimmt beim Umzug etwas mit, und Wünsche sind in der Mitte kleiner. Die längste Strecke ohne Wunsch, neuen Ort oder neue Art sank bei „klug“ von 12 bis 20 auf 7 bis 14 Nächte, bei „mittel“ von 16 bis 25 auf 7 bis 11. Die Kehrseite: Alles Spätere kommt früher, das große Ziel etwa bei Nacht 94 statt 137. Und wer ganz wahllos spielt, wartet weiterhin lange, einmal 10 Nächte lang ohne Kauf, Wunsch oder Neues.

<details><summary>Zeitplan mit Namen (verrät alles)</summary>

Klug, Mitte aus sechs Läufen: Schläfer 6, Land 2 und Glimmerpilz 13, Goldpapier 14, Sternschnuppen 17, Land 3 25, Pergament 27, Zwillinge 28, Vollmond 29, Land 4 39, Glühwürmchen 40, Altpapier 41, Regennacht 43, Land 5 50, Löschpapier und Sturmnacht 54, Königin 57, Land 6 63, Nordlicht 66, Nebel 67, Rußpapier 68, Land 7 mit Nachtfalter 82, Notenpapier 83, Kraniche 85, Falz 42 bei 94, Land 8 mit Zählblume 95, Land 9 110, Land 10 129, Land 12 156, Land 15 203, Land 20 257, Land 25 312 (in fünf von sechs Läufen erreicht). Falz 103 liegt etwa bei Nacht 230.

</details>

## Kritik

Ein frisch gestarteter Kritiker hat den Stand vor dieser Überarbeitung gespielt, ohne README und ohne Begründungen von mir. Sein Urteil gilt für jenen Stand und bleibt so stehen. Danach ist alles, was man sieht, hört und anfasst, neu gebaut worden.

| Kriterium | Urteil | Was ich danach geändert habe |
|---|---|---|
| Einstieg | bestanden (knapp) | Liegen die Blüten im ersten Zug daneben, sagt das Spiel das jetzt und zeigt den Weg zurück. |
| Kernhandlung und Tiefe | bestanden | Die Meldung beim Schneiden kommt aus derselben Rechnung wie die Abrechnung. Ein Schnitt ins Leere kostet nichts. Am Morgen stehen alle Faktoren. |
| Abwechslung und Tempo auf lange Sicht | nicht bestanden | Zwei neue Bewohner, zwei Papiersorten und zwei Regeln für spätere Orte. Wünsche werden kleiner, wenn lange keiner aufgeht. |
| Das gewisse Etwas | bestanden | nichts |
| Optik | nicht bestanden | Die Kopfleiste passt sich langen Zahlen an. Die Morgenkarte lässt den Garten frei. Wünsche liegen auf ruhigem Grund und sind auch quer auf dem Handy zu sehen. Mit zwei Fingern kann man vergrößern. |
| Technik | nicht bestanden | Ertrag aus der Abwesenheit kommt in jeder Lage an und wird begrüßt. Zurücknehmen geht nach dem Neuladen. Zwei Fenster überschreiben sich nicht. Der Sicherungscode ist etwa halb so lang. Falten braucht bei vierfach gebremstem Prozessor in meiner Messung rund 19 ms je Bild, der Kritiker hatte 128 ms gemessen. |

Nach dem Neubau haben weitere Prüfer gespielt, jeder frisch und ohne Vorwissen, und zehn Stationen und sechs Kriterien einzeln bewertet:

| Runde | Bestanden | Woran es lag | Was ich danach geändert habe |
|---|---|---|---|
| 1 | 12 von 16 | Am Morgen endete das Land mitten im Bild. Eine ganz ausgeschnittene Blüte zählte manchmal nicht. Der Umzug war ein harter Schnitt. | Das Land reicht in jedem Format bis zum Rand. Was gezeichnet ist, zählt auch. Der Umzug ist eine eigene Szene. |
| 2 | 12 von 16 | Die Wunschtafel lag auf dem iPad über dem Mond. Meldungen verdeckten den Schnitt. Große Momente waren auf dem Handy weniger sorgfältig. | Der Mond bleibt überall frei, Meldungen stehen daneben, die großen Momente sind je Format eigens aufgeteilt. |
| 3 | 14 von 16 | Die allererste Feier lief hinter einer Karte ab. Auf dem Handy quer passte der Tisch spät nicht mehr ins Bild. Außerdem: „Die Mitte ist zäh.“ | Karten warten auf Feiern. Der Tisch passt auch bei 740 × 360 und 667 × 375 Punkten. Die Mitte hat neue Regeln bekommen, siehe Messung (c). |
| 4 | 15 von 16 | Beim Mond des Tages war ein Knopftext abgeschnitten. Sätze am Tisch standen ohne Grund auf hellen Blüten. Gras im Vordergrund endete auf einer sichtbaren Kante. | Jeder Satz steht auf einem eigenen Streifen Papier, das Gras läuft ins Dunkel aus. Nach dem Falten tritt das Land hinter den Stapel zurück. Der Tastatur-Fokus ist überall zu sehen, und mit der Maus zeigt der Zeiger das Werkzeug. |
| 5 | 14 von 16 | Der letzte Knopf nach dem Finale war auf den meisten Handys abgeschnitten. Auf kargem Boden brachte jeder zweite Kauf nichts. | Die Worte stehen am unteren Rand, und das Bild darüber nimmt, was übrig bleibt, geprüft auf 25 Bildgrößen. Jede Stufe bringt überall etwas. Die Feier nennt jetzt den Gewinn. In der ersten Nacht klappt ein verfehlter Falz von selbst wieder auf. |
| 6 | 14 von 16 | Am Tisch war nicht zu sehen, was eine Blüte wert ist, obwohl das Spiel nach Wert mal Kette rechnet. Der Mond des Tages bezahlte in einem neuen Land den ganzen Ausbau auf einmal. | Jede Stufe hat eine eigene Gestalt, von viel Grün bis zum goldenen Herzen. Antippen oder Zeigen nennt den Wert, beim Umkreisen läuft er mit, und nach dem Schnitt steht die Rechnung da. Der Mond des Tages misst sich am Land, in dem man steht. Der letzte Wunsch eines Landes hat einen eigenen Auftritt. |
| 7 | 16 von 16 | Alles bestanden. Übrig blieben drei mittlere und elf kleine Mängel, der größte: Nach sieben Falzen lagen die Blüten wie ein Haufen übereinander. | Im gefalteten Blatt werden die Blüten kleiner gezeichnet, und die Schere gibt dafür ein wenig nach. Auf Goldpapier haben sie eine dunkle Kante. „Neue Saat“ steht nur noch da, wo auch etwas keimt. Quer liegt die Papierwahl neben dem Garten. Wer mitten in der Nacht geht, erfährt beim Wiederkommen, was sie gebracht hat. |

Nach dem Neubau rechnet eine Nacht bei vierfach gebremstem Prozessor im Mittel 2,5 ms je Bild, 95 % der Bilder bleiben unter 10 ms, das längste brauchte 78 ms (vorher 185 ms). Gemessen ist der Hauptprozessor, die Grafikkarte war hier nicht messbar.

<details><summary>Zum vollständigen Bericht (verrät spätere Inhalte)</summary>

[kritik.md](kritik.md)

</details>

## Prüfen auf dem iPad

1. Seite in Safari öffnen, „Anfangen“ tippen. Kommt Ton, auch nach dem Sperren und Entsperren?
2. Die ersten zwei Nächte falten und schneiden: Folgt das Papier dem Finger ohne Verzögerung? Rasten Blüten ein, ohne zu kleben? Mit dem Stift ausprobieren.
3. Mit zwei Fingern vergrößern und danach schneiden. Es darf sich nichts von selbst falten.
4. In einer Nacht hinhören: Ist die Spieluhr angenehm, auch bei vielen Tönen? Nach zehn Minuten noch einmal: Stört ein Geräusch im Hintergrund, und welches?
5. iPad drehen, auch mit halb gefaltetem Mond. Läuft etwas über den Rand?
6. Mitten in der Nacht Safari schließen und wieder öffnen: Der Tau der Nacht muss da sein.
7. Über „Teilen“ auf den Home-Bildschirm legen, vorher den Sicherungscode kopieren und in der App einspielen.
8. In der App das WLAN ausschalten und neu starten.
9. Am nächsten Tag wiederkommen: Begrüßt dich das Spiel mit dem Tau der Nacht?

## Ehrliche Einschätzung

- **Gewisses Etwas:** Das Entfalten trägt, das würde ich mit gutem Gewissen herzeigen. Dass der Mond auch Spieluhr ist, merkt man ohne Hinweis vielleicht erst spät. Instrument und Papier sind nach Gehör gewählt, die meisten Nachtklänge nicht. Ob sie so angenehm sind, wie sie gemessen aussehen, muss sich beim Spielen zeigen.
- **Über Wochen fesselnd:** Die ersten rund 95 Nächte tragen, weil ständig etwas dazukommt. Das sind bei fünf bis zehn Nächten am Tag zehn bis neunzehn Tage. Danach leben die Nächte vom Können, von den besonderen Nächten und vom Mond des Tages. Neue Orte kommen weiter, neue Arten nicht mehr. Das ist die schwächste Stelle. Ob Menschen wirklich Wochen bleiben, kann ein Bot nicht zeigen.
- **Tiefe zum Meistern:** Falten auf Ketten, Säen gegen Ernten und die Papierwahl sind echte Abwägungen, und die Messung bestätigt den Abstand. Zwischen gut und sehr gut ist er kleiner, als ich es gern hätte.
- **Andere würden es spielen:** Der Einstieg ist kurz und das Bild eigen. Auf einem kleinen Handy wird es spät eng, das Vergrößern hilft nur teilweise. Am besten sitzt es auf dem iPad.
- **Ausbaufähig:** Neues lässt sich leicht einbauen. Ein gemeinsamer Himmel bräuchte einen Server, den es hier bewusst nicht gibt.
- **Handschrift:** Der ruhige Ton zieht sich durch. Jeder Ort hat eigene Pflanzen, eigenes Gelände und eigenes Licht.

Bis zur Veröffentlichung fehlt: eine Runde auf einem echten iPad, vier bis fünf Leute, die ohne Erklärung anfangen, und danach eine Nachjustierung der Preise mit ihren echten Spielständen.

## Bilder, Klänge, Schrift

- Alle Bilder und Icons malt das Spiel selbst (`js/ort.js`, `js/pflanzen.js`, `js/bild.js`, `werkzeug/icons.mjs`).
- Alle Klänge sind Aufnahmen: Vibraphon, Buchseiten, Papier und 31 Stücke aus echten Nächten und Morgen. Alle sind gemeinfrei, CC0 oder ohne Einschränkung freigegeben. Jede Datei mit Aufnahme, Quelle und Lizenz steht in [klang/QUELLEN.md](klang/QUELLEN.md). Geschnitten werden sie mit `werkzeug/klang_schneiden.py` und `werkzeug/nacht_schneiden.py`.
- Schriften: Averia Serif Libre von Dan Sayers (`fonts/OFL-Averia.txt`) für Sätze und Londrina Solid von Marcelo Magalhães (`fonts/OFL-Londrina.txt`, [Quelle](https://github.com/marcelommp/Londrina-Typeface)) für Zahlen und Überschriften, beide SIL Open Font License 1.1, bezogen über Fontsource.

## Aufbau

| Datei in `js/` | Aufgabe |
|---|---|
| `feste.js` | wie die besonderen Nächte aussehen und beginnen |
| `geo.js`, `regeln.js`, `bot.js`, `stand.js` | Falten und Schneiden, alle Spielregeln, der Mitspieler, Speichern und Sicherungscode |
| `buehne.js`, `einfach.js` | Zeichnen mit der Grafikkarte (WebGL 2, ohne Bibliothek) und der Ersatz für Geräte ohne |
| `ort.js`, `szene.js`, `pflanzen.js`, `papier.js`, `bild.js`, `malen.js`, `ueber.js` | Land, Himmel, Pflanzen, gewölbtes Blatt, Mond, Malhilfen, Meldungen über dem Bild |
| `gesicht.js` | welche Farben, Höhen, Pflanzen und Töne zu welchem Land gehören |
| `titel.js`, `tisch.js`, `nacht.js`, `morgen.js` | die vier Szenen |
| `feier.js`, `stapel.js`, `vergleich.js`, `umzug.js`, `ansicht.js` | erfüllte Wünsche und das große Blatt, die Dinge daneben, der Weg ins nächste Land, Standbilder der Szene für Karten und zum Teilen |
| `leiste.js`, `boegen.js`, `schmuck.js`, `kern.js` | Kopfleiste und Werkzeuge, Karten, ihre Bilder, gemeinsamer Zustand |
| `klang.js`, `nachtklang.js`, `spiel.js` | Ton der Hände und des Mondes, die Nacht im Hintergrund, Ablauf |

Mit `?pruefen&saat=5&tempo=4` läuft das Spiel mit festem Zufall und schneller, in der Konsole hilft dann `papiermond.vorspulen(10)`.
