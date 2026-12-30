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
| In den Schacht werfen (auf der Treppe) | Ding antippen, dann der Knopf | 1 oder 2, dann F |
| Mit dem Schirm hinab (nach dem ersten Wunsch) | Knopf rechts; im Flug lenkt der linke Daumen | Q; lenken mit W A S D, landen mit Q oder Leertaste |

## Leitidee

Jede Stufe ist eine Entscheidung über Zeit. Ein einziges Gesetz (tiefer = schneller) trägt alles: Wege, Rätsel, Belohnungen und das, was ganz unten wartet.

## Handschrift

- **Papier statt Oberfläche.** Alles Geschriebene liegt auf Dingen, die es im Keller gibt: Einmachetiketten mit blauer Doppellinie, Zettel in fünf verschiedenen Handschriften, ein Kellerbuch, Wachssiegel. Keine Karten, keine Symbolleisten.
- **Farben aus dem Keller:** Schiefer, kaltes Papier, Königsblau vom Etikett, Siegelrot, Kerzenlicht. Je tiefer, desto wärmer.
- **Schrift:** Grenze Gotisch und Grenze, eine Mischung aus Fraktur und Antiqua, dazu die Handschriften der Hausbewohner.
- **Ton der Texte:** trocken, freundlich, nie belehrend. Misslingen ist eine Pointe, keine Strafe.
- **89 eigene Modelle** für die Zustände der Dinge, in Code gebaut, damit man die Alterung wirklich sieht.

## Recherche

Geöffnet und gelesen am 29.12.2026.

1. [Roquefort: Les secrets](https://www.roquefort.fr/le-roquefort-aop/les-secrets/) (kein Spiel): In den Höhlen machen Temperatur, Feuchte und Luftzug aus demselben Laib einen anderen Käse. Übernommen: Bei der Verwandlung entscheidet das Klima des Raums, in dem man steht.
2. [Quinta da Regaleira](https://en.wikipedia.org/wiki/Quinta_da_Regaleira) (kein Spiel): ein „umgekehrter Turm“, 27 m tief, Wendeltreppe um einen offenen Schacht. Übernommen: die Form des Kellers. Man sieht von oben, wohin man noch nicht darf.
3. [Teather, Roth, MacKenzie 2017](https://yorku.ca/mack/ec2017.html) (Studie zur Steuerung): Zwei virtuelle Daumenfelder waren am schnellsten, aber Finger rutschen ab und verdecken das Bild. Übernommen: Der linke Daumen hat kein festes Feld, das Feld entsteht unter dem Finger, und auf der Treppe reicht ein Daumen, weil der Blick der Wendel folgt.
4. [Teather, MacKenzie 2014](https://www.yorku.ca/mack/ie2014.html) (Studie zur Steuerung): Steuern über die Position macht weniger Fehler als Steuern über die Geschwindigkeit (16,6 gegen 23,5 %). Übernommen: Umsehen folgt dem Finger direkt.
5. [Blue Prince](https://store.steampowered.com/app/1569580/Blue_Prince/) (Spiel): Ein Haus, das man jeden Tag neu betritt und dessen Regeln man selbst herausfindet. Übernommen: Das Kellerbuch zeigt nur, was man selbst erlebt hat.
6. [The Binding of Isaac](https://en.wikipedia.org/wiki/The_Binding_of_Isaac_(video_game)) (Spiel): der Keller als Monsterverlies über acht Etagen. Übernommen: nur die acht Etagen. Das Verlies ist das, was alle bauen.
7. [The Basement](https://forcepowerinteractive.itch.io/the-basement) und [Thebasement](https://szokka.itch.io/thebasement) (Spiele): aufwachen, Taschenlampe, entkommen. Übernommen: nichts, sie zeigen das Naheliegende.

Nicht zu öffnen waren unter anderem die Smithsonian-Seite über alten Honig (403), ein Artikel über Leuchtpilze (Roboter-Sperre) und eine Arbeit über Erdställe. Diese Fakten stehen im Spiel deshalb nur als Spielregel, nicht als Behauptung. Ein Spiel mit demselben Kern (Zeit hängt von der Tiefe ab, Dinge reifen beim Tragen) habe ich nicht gefunden.

## Wie die Idee entstand

**Liste 1, was man in einem Keller tun kann:** 1 klopfen, 2 tragen, 3 lauschen, 4 graben, 5 füllen und ablassen, 6 reifen lassen, 7 sortieren, 8 Licht lenken, 9 züchten, 10 stapeln, 11 anketten, 12 abdichten, 13 tauschen, 14 verstecken, 15 stimmen, 16 schmuggeln.

**Liste 2, Stimmungen:** 1 geborgen, 2 feierlich, 3 schelmisch, 4 wehmütig, 5 gierig, 6 andächtig, 7 übermütig, 8 misstrauisch, 9 schlaftrunken, 10 fiebrig, 11 trotzig, 12 ehrfürchtig vor der Zeit, 13 häuslich, 14 verschwörerisch.

**Gewürfelt (Zufallsgenerator des Rechners):** 7 sortieren und 14 verschwörerisch.

| Idee | Urteil |
|---|---|
| Dunkler Keller mit Taschenlampe, aus dem man entkommen muss | **gestrichen, das Naheliegendste:** Es ist das, was bei „Keller“ zuerst kommt, und genau das zeigten auch die gefundenen Spiele |
| Hehlerkeller: Fundstücke so sortieren, dass Schmuggelware nicht auffällt (aus dem Würfelwurf) | gute Stimmung, aber nach einer Stunde bleibt nur Sortieren |
| Klopfen: Jemand klopft zurück | starker Moment, trägt nicht über Wochen und braucht Ton |
| Wasserstand: Räume fluten und ablassen | gutes Rätselspiel, aber schon oft gebaut |
| Leuchtpilze züchten und Licht lenken | hübsch, wenig Entscheidungen |
| Ein Modell des Kellers im Keller | ein großer Einfall, aber jedes Rätsel wäre Handarbeit und nicht ausbaufähig |
| Mauerdurchbrüche: alle Keller einer Straße sind verbunden | schöne Geschichte, die Handlung bleibt Laufen |
| Echo-Keller: Räume über den Klang erkennen | ohne Ton nicht spielbar |
| **Zeit-Keller: tiefer = schneller, man trägt Dinge zum richtigen Alter** | **gewählt** |

**Warum diese:** Sie steht und fällt mit etwas, das nur ein Keller kann (hinuntergehen, reifen lassen), und eine einzige Regel erzeugt alles Weitere: Wege, Timing, Reihenfolgen, Kombinationen. Neues entsteht durch neue Dinge, nicht durch neue Regeln. Ehrlich dazu: Der Gedanke war schon vor dem Würfeln da. Der Wurf hat eine eigene Idee geliefert und ist mit den Zetteln „ohne Absender“ ein Stück weit im Spiel gelandet, die Wahl hat er nicht entschieden.

## Was das Spiel reizvoll macht

1. **Das gewisse Etwas:** Man sieht dem Ding in der Hand beim Altwerden zu und steuert das Tempo mit den eigenen Füßen. Umkehren heißt nicht, dass es aufhört.
2. **Können zählt:** Auf jedem Etikett ist ein Stück des Balkens golden. Wer sein Ding genau dann oben hat, liefert „auf den Punkt“ und bekommt ein goldenes Siegel. Wer zwei Wünsche auf einem Gang erfüllt, bekommt eins dazu. Wer übt, bekommt ein Hilfsmittel dafür, das zeigt, wie das Ding ankäme.
3. **Der Schacht gehört dazu:** Hinunter geht es nicht nur zu Fuß, sondern auch im Schwebeflug am Regenschirm, mit eigenem Tempo und Landung, wo man will.
4. **Fesselt über Wochen:** 19 Wünsche mit einer kleinen Geschichte, 89 Zustände im Kellerbuch, jeden Tag ein Wunsch des Tages, danach Stammgäste mit 45 eigens geschriebenen und vielen erzeugten Bestellungen. Mehr dazu unten im zugeklappten Teil.
5. **Tiefe:** Tiefe, Raumklima, Nachbarn auf dem Tablett, Kerzenlänge und Gläser greifen ineinander. Die Frage ist selten „was“, sondern „wo, wie lange und neben wem“.
6. **Andere würden es spielen:** Es erklärt sich in einer Minute (Milch hinunter, Käse herauf), niemand stirbt, nichts geht für immer verloren, und die Verwandlungen sind lustig.
7. **Der Ort lebt mit:** Jeder erfüllte Wunsch hinterlässt etwas Sichtbares im Vorkeller.
8. **Ausbaufähig:** Ein neues Ding ist eine Zeile Regeln und ein Modell. Wünsche, Bitten und Chronik holen sich Neues von selbst dazu.

<details><summary>Spoiler: Was später kommt</summary>

- Ganz unten lebt ein winziges Volk. Für die Leute vergehen Zeitalter, während man eine Treppe geht. Wirft man etwas in den Schacht, fällt die Kamera mit, das Ding altert durch alle Ebenen, und unten begründet es ein neues Zeitalter: eigener Baustil, Denkmal, Eintrag in der Chronik.
- 89 Zeitalter, dazu Sätze für Reihenfolgen und Pausen. Wer Tage später wiederkommt, findet Millionen Jahre Geschichte vor.
- Das Volk schickt Bitten herauf. Erfüllte lassen die Siedlung in acht Stufen wachsen und bringen sieben Andenken, die etwas können.
- Der letzte Wunsch dreht die Aufgabe um: Etwas soll unten ankommen, das noch jung ist.
- Die Bitten von unten schweben als kleine Papierlaternen den Schacht herauf. Man fängt sie von der Treppe aus oder im Flug.
- Acht Seiten des verschwundenen Vorgängers hängen in den Räumen, eine liegt am Grund. Zusammen verraten sie, wer er war und was aus ihm wurde. Den Hinweis kann man vorher schon in den Wunschzetteln entdecken.
- Goldene Siegel bringen neue Muster für den Schirm, alle acht Seiten ein besonderes.

</details>

## Stationen

Die Leitfrage je Station: Würde jemand dafür bezahlen?

| Station | Fertig heißt |
|---|---|
| 1 Ankommen | Vom Antippen bis zum ersten eigenen Schritt unter 20 Sekunden, ohne Textwand; jeder Hinweis ergibt sich aus dem, was gerade fehlt |
| 2 Gehen und Umsehen | Mit einem Daumen vom Vorkeller bis ins zweite Podest, ohne hängen zu bleiben; mit Maus und Tastatur ebenso |
| 3 Das Reifen (Kernhandlung) | Jede Verwandlung ist am Modell, am Etikett und im Klang zu merken; man weiß, warum etwas zu alt wurde |
| 4 Liefern und Lohn | Vom Aufzug bis zum Dank unter vier Sekunden; jeder Wunsch bringt etwas, das die nächste Fahrt verändert |
| 5 Räume und Licht | Jeder der sieben Räume ist auf einem Foto ohne Beschriftung zu unterscheiden, Kerzenlicht wirft bewegte Schatten |
| 6 Dinge | 89 Zustände, jeder auf dem Tablett ohne Etikett von seinem Nachbarn zu unterscheiden |
| 7 Alle Formate | Handy und iPad hoch und quer, Computer: nichts überlappt, nichts ist abgeschnitten, Tippflächen ab 44 px |
| 8 Papier (Zettel, Buch, Einstellungen) | Kein überlaufendes Wort, lesbar auf Armlänge, jeder Rat nur auf Wunsch |
| 9 Klang | Echte Aufnahmen, jede Handlung hat einen eigenen Klang, ohne Ton fehlt keine Information |
| 10 Später im Spiel | im zugeklappten Teil |

<details><summary>Spoiler: Station 10 und der beste Moment</summary>

| Station | Fertig heißt |
|---|---|
| 10a Der Wurf (bester Moment) | Kamera fällt ohne Schnitt mit, mindestens drei Verwandlungen im Flug, unten sichtbar neue Stadt mit eigenem Baustil |
| 10b Stadt und Chronik | Neun Baustile und acht Größen sind zu unterscheiden, jedes Zeitalter hat einen eigenen Satz |
| 10c Bitten und Andenken | Jede Bitte ist mit dem eigenen Regal erfüllbar, jedes Andenken verändert etwas Spürbares |
| 10d Danach | Nach dem letzten Wunsch sind immer mindestens zwei neue offen |

</details>

## Kritik

Jede Runde macht ein frischer Unteragent, der das Spiel zum ersten Mal sieht. Er bekommt eine Kopie ohne README, Tests und Werkzeuge, ein Skript zum Spielen mit echten Finger- und Mausereignissen und Spielstände von früh bis spät.

### Runde 1 (19:19 bis 19:30): noch nicht herzeigbar

Bestanden: Einstieg (knapp), Kernhandlung, das gewisse Etwas, Technik, Ankommen, Gehen und Umsehen, Reifen, Liefern und Lohn. Nicht bestanden: Steuerung, Optik, alle Formate, Papier. Teils oder nicht geprüft: Räume und Licht, Dinge, Abwechslung auf lange Sicht.

| Mangel | Was danach geändert wurde |
|---|---|
| Nahe der Wand wird das Bild grellgelb | Kerzenlicht wird unter 1,15 m Abstand nicht mehr heller |
| Handy quer: Zettel abgeschnitten | eigene, flachere Aufteilung; die Knöpfe bleiben immer sichtbar |
| Schwarzer Balken am verschlossenen Gitter | man bleibt mit etwas Abstand davor stehen |
| Hinweis liegt auf dem Raumnamen | der Hinweis wartet, bis der Raumname weg ist |
| Etiketten überdecken sich, Siegel auf dem Text | Etiketten rücken auseinander, Siegel sitzt höher |
| Kopfzeile auf hellem Grund kaum lesbar | dunkler Verlauf dahinter, kräftigerer Schatten |
| Steuerung wird nicht erklärt | der erste Hinweis nennt sie, bis man die ersten Schritte gegangen ist |
| Unpassender Hinweis beim Antippen des Eimers | bleibt still, solange man noch nichts trägt |
| Kleine Schrift auf dem iPad | größere Schrift ab 700 px Breite |

<details><summary>Spoiler: Runde 1, späterer Teil</summary>

Der Wurf und die Stadt: nicht bestanden. Auf dem Handy quer verdeckte die Karte die Stadt, im Hochformat stand die Treppe im Bild. Danach: Karte links, Stadt rechts, und die Kamera endet immer auf der Seite, auf der die Treppe hinter der Stadt aufsteigt (alle Winkel rundum verglichen). Außerdem kam vieles als Staub an und brachte immer dasselbe Zeitalter. Jetzt gibt es 13 verschiedene Staub-Zeitalter, je nachdem, was der Staub einmal war.

</details>

### Runde 2 (19:35 bis 19:48): noch nicht auf dem Maßstab eines bezahlten Spiels

Neuer Unteragent, Fassung 0.1.0-47d1462, alle fünf Formate und vier Spielstände. Urteil im Schlusssatz: Idee, Räume, Bedienung und Ziel tragen, vier Dinge fallen sofort negativ auf (die ersten vier Zeilen der Tabelle).

Bestanden: Einstieg, Ankommen, Steuerung und Gehen, Reifen mit Kernhandlung und Tiefe, Liefern und Lohn, Räume und Licht, das gewisse Etwas; knapp: Abwechslung auf lange Sicht, Technik. Nicht bestanden: Dinge, alle Formate, Papier, Optik. Nicht geprüft: Klang (kann er nicht hören).

| Mangel | Was danach geändert wurde |
|---|---|
| Weiße Streifen auf dem Boden in den ersten Sekunden | Rechenfehler am Rand der Lichtstrahlen behoben, Bildaufbau dagegen abgesichert, Test ergänzt |
| Podeste fast schwarz | Kerze und Grundlicht heller |
| Vier Weinflaschen kaum zu unterscheiden | Großer Jahrgang mit Wachs und Goldrand, Essig im Korbgeflecht, die beiden anderen haben verschiedene Etiketten |
| Kellerbuch wirkt wie eine Liste, Kacheln versetzt | Kacheln auf einer Linie, Verwandtes nebeneinander |
| Zeitangabe in der Salzkammer kaum lesbar | dunkler Grund hinter der Kopfzeile |
| Etiketten brechen hässlich um | feste Umbrüche, auf dem iPad breiter und größer |
| Wunschtexte klingen nach Lückentext | zwölf neue Sätze, in denen der Name für sich steht |
| Name doppelt über dem Holzschild | dort steht jetzt „Nehmen“ |
| Fassungsnummer in den Einstellungen | entfernt |

Nach diesen Änderungen gab es keine dritte Runde mehr, weil das Nutzungslimit des Abends fast aufgebraucht war. Ich habe die ersten vier Punkte selbst nachgestellt und angesehen. Auch vermutete Mängel sind bearbeitet: Das leere Glas rechts auf dem Tablett trägt jetzt seinen Namen. Offen bleibt: Manche Dinge sind gröber gebaut als andere.

<details><summary>Spoiler: Runde 2, späterer Teil</summary>

Stadt und „Danach“: bestanden. Wurfflug, Chronik und Bitten: nicht geprüft, weil das Prüfskript erst nach der Landung Bilder macht und der Klick auf die Chronik in die Zeitgrenze lief. Beides läuft im Test `tests/spaeter.mjs` durch, von einem Kritiker angesehen ist es nicht. Mängel: Bei Staub war das Denkmal nur ein heller Klumpen (jetzt steht dort das Rohding, aus dem der Staub wurde); die Karte verdeckte am Computer den Rand der Stadt (jetzt links, Stadt rechts); der Buch-Knopf wirkte während der Karte tot (jetzt ausgeblendet).

</details>

### Runde 3 (30.12.2026): ein kleiner Preis wäre gerechtfertigt, Bedienung noch nicht

Davor stand Mirkos Urteil: ab und zu Ruckler auf dem iPad, eine komische Kamera auf der Treppe, und dem Spiel fehlt der Reiz. Darauf kamen der Schwebeflug, die goldenen Siegel, die Laternen, die Spuren des Vorgängers und eine neue Treppenkamera dazu. Dann spielte ein neuer Unteragent die Fassung 0.1.0-eb5ac78: von vorn sieben Wünsche, dazu drei spätere Stände, in allen fünf Formaten.

Noten: Kernhandlung 2, Aussehen 2+, Umfang 2, Reiz 2–, Verständlichkeit 2–, Texte 1–, Bedienung 3–. Ruckler und Klang konnte er nicht beurteilen.

| Mangel | Was danach geändert wurde |
|---|---|
| Ein Tipp auf die Dose wirft das Ding in den Schacht | geworfen wird nur noch mit dem Knopf oder der Taste F |
| Ein Tipp aufs Tablett nimmt Ware aus dem Regal dahinter | das Tablett fängt jeden Tipp ab |
| iPad hoch: Das Tablett verdeckt, was man abgestellt hat | der Blick senkt sich vor Regal und Bord von selbst, und man bleibt mit mehr Abstand stehen |
| Man merkt nicht, ob man gut war | der Dank zeigt den Reifebalken mit der Stelle, an der das Ding ankam, und wie viel fehlte |
| Ab der Mitte ähneln sich die Wünsche | neue Arten: zwei Dinge zusammen, genau auf den Punkt, nach Merkmal statt Name |
| Der Blick auf der Treppe hinab zeigt vor allem Wand | mehr Blick in den Schacht und auf die Stufen |
| Nach der Landung am Weinkeller steht man vor der Wand | die Kamera dreht sich zur Tür |
| Moos flackert und wirkt klötzchenhaft | feiner, gedämpfter, langsamer |
| Salzkammer überstrahlt | dunkler, gebändert |
| Zettel und Schilder im Kerzenlicht blass | dunkleres Papier, kräftigere Schrift |
| Immer derselbe Tipp zum Siegel | höchstens zweimal, danach nur noch der Balken |

<details><summary>Spoiler: Runde 3, späterer Teil</summary>

Stärkste Momente: der Wurf, die Laterne mit Zettel, das Ende am Grund. Am nächsten Tag käme er wegen der Stadt wieder, nicht wegen der Wünsche oben. Mängel: Das Ende sah aus wie jede andere Gabe (jetzt eine eigene Szene: Lichter steigen aus der Stadt auf, und die Kamera steigt mit ihnen durch alle Keller bis nach oben). Der Rat zu den Bitten von unten war immer gleich (jetzt passend zur Bitte). Keine einzige Seite des Vorgängers gefunden (sie hängen jetzt an der Stirnwand über dem Bord, zittern im Luftzug, und die erste wird einmal angekündigt). Dass unten weiter Zeit vergeht, während man weg ist, fiel ihm nicht auf (steht jetzt schon auf dem Titelbild).

</details>

### Runde 4 (30.12.2026): ein kleiner Preis ja, Meisterstufe knapp verfehlt

Neuer Unteragent, Fassung aus Commit b56c448, von vorn und mit mehreren späteren Ständen. Noten: Aussehen 1, Kernhandlung 2, Verständlichkeit 2, Texte 2+ (Handgeschriebenes 1, Schablonen 3 bis 4), Reiz 2–, Umfang 2–, Bedienung 3. Er würde am nächsten Tag weiterspielen, bis die Geschichte zu Ende ist.

| Mangel | Was danach geändert wurde |
|---|---|
| Startet man auf der Treppe schräg, bleibt der Blick an der Wand hängen | der Blick findet aus jeder Richtung ruhig in Laufrichtung; ein Test prüft 20 Startrichtungen |
| Wünsche nach Schablone fallen neben den geschriebenen ab | 45 eigens geschriebene Bestellungen, jede mit eigenem Dank; nichts, was frisch im Regal steht, keine schnelle Wiederholung |
| Kein Grund, einen Gang gut zu planen | wer auf einem Gang zwei Wünsche erfüllt, bekommt ein goldenes Siegel extra |
| Man weiß nicht, worauf man hinarbeitet | das Kellerbuch zeigt oben, was als Nächstes zu holen ist |
| Im Käsekeller steht man mit der Nase im Regal | mehr Abstand, auch in Vorrats- und Weinkeller |
| Etikett der leeren Dose weiß auf weiß, im Querformat gedrängt | dunkles, kleineres Schild; das Tablett sitzt etwas höher |
| Raumname in der Salzkammer hell auf hell | dunkler Schein dahinter |
| Rotes Zeichen für „passt“ wirkt wie ein Fehler | grünes Häkchen |
| Der Hinweis zum goldenen Teil bleibt stehen, obwohl er nicht mehr stimmt | er verschwindet, sobald er veraltet ist |
| Am Flöz bricht die Felswand hart ab | der Fels läuft rundum weiter bis zur Höhlendecke |
| Ein Blatt an der Wand lässt sich nur aus der Nähe antippen | im selben Raum aus jeder Entfernung |

<details><summary>Spoiler: Runde 4, späterer Teil</summary>

Stärkste Momente: der erste Wurf, das Ende, der Schirmflug und das Rätsel der Seiten. Mängel: Wer das Ende abbrach, sah es nie wieder (jetzt kommt es beim nächsten Start von selbst, und im Kellerbuch kann man es noch einmal ansehen). Beim letzten Wunsch war unklar, was am Grund zu tun ist (jetzt führen Hinweise dorthin, die Zwiebel blüht sichtbar auf, und der Knopf bietet das Richtige von selbst an). Das Volk versprach eine rote Fahne, es kam keine (jetzt wehen acht). Derselbe Witz über das Schachspiel kam zweimal kurz hintereinander (jetzt nicht mehr; jede der 32 Bitten hat einen eigenen Dank). Beim Nacharbeiten fiel auf, dass nur jedes zehnte Geschenk an das vorige anknüpft: Mit 43 neuen Sätzen sind es unter den ersten fünfzehn gut ein Drittel, danach gut ein Viertel. Der Brief nach einer Pause kommt schon nach einer Stunde statt nach drei.

</details>

Diese Änderungen hat kein weiterer Kritiker gesehen. Ich habe sie selbst in Bildern geprüft, den Anfang mit Fingern durchgespielt und alle Tests laufen lassen.

## Messung

**Ruckler, vorher und nachher.** `node werkzeug/ruckler.mjs 4` misst jedes einzelne Bild einer Runde (Milch nehmen, Treppe hinab, Käsekeller, wieder hinauf), Prozessor auf ein Viertel gedrosselt. 30.12.2026, zwei Durchgänge der neuen Fassung:

| | vorher | jetzt |
|---|---|---|
| längste Hänger | 828, 584, 573 und 462 ms | 34 bis 85 ms je Abschnitt |
| Kamera auf der Treppe hinab: schnellste Drehung | 626 °/s | 189 bis 195 °/s |
| Kamera: Richtungswechsel auf einem Weg | 17 | 1 |

Die Hänger kamen von Dingen und Farben, die erst im Moment der Verwandlung gebaut wurden. Jetzt entstehen sie hinter dem Titelbild und in kleinen Stücken nebenbei. Der Preis dafür: Ein erneuter Start dauert gedrosselt etwa 3 statt 1,3 Sekunden, und Chrome belegt auf diesem PC rund 850 statt 690 MB Grafikspeicher. Davon gehören 160 MB dem Spiel selbst, der Rest sind Zwischenbilder und übersetzte Programme. Auf einem echten iPad ist beides ungeprüft.

**Bildrate und Ladegröße.** Gemessen am 29.12.2026 mit `node werkzeug/messen.mjs` auf diesem PC (Laptop, RTX 3050, Chrome). Bildrate: Je Ort werden fünf Sekunden lang alle gezeichneten Bilder gezählt, mit dem größten Spielstand. Der Bildschirmtakt begrenzt die Messung nach oben.

| Gerät | Vorkeller | Treppe, gehend | Weinkeller | ganz unten |
|---|---|---|---|---|
| Computer, 1920 × 1080 | 125 | 118 | 127 | 126 |
| Annäherung ans Handy: 390 × 844, dreifache Pixeldichte, Rechenleistung auf ein Viertel gedrosselt | 120 | 121 | 120 | 126 |

95 % der Bilder waren in beiden Fällen nach höchstens 11 ms fertig. Die Drosselung bremst nur den Prozessor, nicht die Grafikkarte: Ein altes Handy kann deshalb langsamer sein. Dafür schaltet das Spiel in drei Stufen selbst zurück, wenn ein Bild im Schnitt länger als 23 ms braucht.

Der Safari-Kern (WebKit für Windows) schafft hier nur 10 bis 17 Bilder je Sekunde. Die Ursache ist die Bildausgabe dieser Windows-Fassung: Mit völlig leerer Szene sind es auch nur 15, ganz ohne Zeichnen 64. Über das iPad sagt die Zahl nichts, dort muss es sich zeigen.

**Ladegröße bis zum Spielbeginn** (veröffentlichte Seite, leerer Zwischenspeicher, Summe der übertragenen Bytes bis zum Startknopf): 3,0 MB in 58 Dateien. Das dauerte ungedrosselt 1,5 s, mit nachgestelltem 4G (9 Mbit/s, 170 ms Verzögerung) 4,4 s. Klänge (etwa 1 MB) laden erst nach „Mit Ton spielen“.

## Prüfen auf dem iPad

Hier nicht prüfbar waren ein echtes iPad und wie es klingt. Der Safari-Kern (WebKit) läuft auf diesem PC und spielt die Tests mit, hat unter Windows aber keine Tonausgabe. Bitte anschauen:

1. In Safari öffnen, „Mit Ton spielen“, Lautlos-Schalter aus: Sind Schritte, Verwandlungen und Glocke angenehm und nicht zu laut?
2. Eine Runde bis zum zweiten Podest und zurück: Bleibt das Bild flüssig? Falls nicht, hilft „Einfachere Grafik“ in den Einstellungen.
3. iPad drehen, während man auf der Treppe steht: Sitzen Tablett und Etiketten richtig?
4. Teilen, „Zum Home-Bildschirm“, dort öffnen: Startet es ohne Leisten? Die App beginnt mit einem eigenen Stand, der Sicherungscode nimmt den alten mit.
5. Safari schließen, neu öffnen: Steht man noch an derselben Stelle?

## Ehrliche Einschätzung

**Was trägt:** Die eine Regel (tiefer = schneller) ist nach einer Minute verstanden und macht lange Neues möglich. Dem Ding beim Altwerden zuzusehen, fühlt sich gut an, und der Fall durch den Schacht ist der beste Moment.

**Was schwach ist:** Die Wege wiederholen sich, denn es gibt nur eine Treppe. Schirmflug, Seilzug und das Siegel für zwei Wünsche auf einem Gang mildern das, heben es aber nicht auf. Einige Modelle sind einfacher als andere (Torf, Marmor, Kopal). Die Hausbewohner kennt man nur aus ihren Zetteln.

**Was fehlt:** Mirko hat am 30.12.2026 die erste Fassung auf dem iPad gespielt und Ruckler, eine komische Kamera auf der Treppe und fehlenden Reiz gemeldet. Ob die neue Fassung das dort behebt, ist noch nicht bestätigt. Die Klänge hat Mirko am 29.12.2026 in der Hörprobe ausgewählt und alle so gelassen, wie sie eingebaut sind; wie sie zusammen im Spiel wirken, ist noch offen. Es gibt keine Musik, nur Geräusche und einen tiefen Raumton. Ob es wirklich über Wochen trägt, ist eine Schätzung aus der Menge des Inhalts, nicht erlebt.

## Starten, bauen, testen

```
npm install                      # three, esbuild, playwright (nur zum Bauen und Testen)
node werkzeug/bauen.mjs          # quelle/ → spiel.js, sw.js, Fassungsnummer
node --test tests/logik.test.mjs
node tests/browser.mjs           # Anfang auf fünf Geräten, Chrome und Safari-Kern (WebKit)
node tests/spaeter.mjs           # alte und späte Spielstände, Flug, Laterne, Wurf
node tests/grafik-weg.mjs        # Gerät nimmt dem Spiel die Grafik weg: Es muss sich selbst erholen
node werkzeug/ruckler.mjs 4      # jedes einzelne Bild einer Runde, Prozessor auf ein Viertel gedrosselt, und die Unruhe der Kamera
node werkzeug/treppe.mjs         # Bilder und Kamerawerte beim Gehen auf der Treppe
node werkzeug/finale.mjs         # Bilder der Schlussszene
node werkzeug/speicher.mjs       # Grafikobjekte und Speicher nach Start und Rundgang
node werkzeug/portraets.mjs      # Bilderbogen fürs Kellerbuch, nach jeder Änderung an einem Ding
node werkzeug/messen.mjs         # Bildrate und Ladegröße
```

Die Seite ist statisch: `index.html` über einen beliebigen Webserver öffnen.

## Quellen und Lizenzen

- **Modelle und Texturen:** Poly Haven, CC0, einzeln in [modelle/QUELLEN.md](modelle/QUELLEN.md).
- **Klänge:** echte Aufnahmen, CC0 oder gemeinfrei, einzeln in [klang/QUELLEN.md](klang/QUELLEN.md). [Hörprobe mit Alternativen](https://babypython67.github.io/Projects/spiele/jahrgang/hoerprobe/), Mirkos Wahl vom 29.12.2026: überall die eingebaute Fassung.
- **Schriften** (SIL Open Font License 1.1, über Fontsource): Grenze und Grenze Gotisch (Omnibus-Type), La Belle Aurore (Kimberly Geswein), Kalam (Indian Type Foundry), Mansalva (Carolina Short), Courier Prime (Alan Dague-Greene).
- **Bibliothek:** three.js 0.188, MIT-Lizenz, in `spiel.js` eingebunden.
