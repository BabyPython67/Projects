# Kritik: Hauch

**Was ich gespielt habe.** Zuerst ohne Blick in den Code auf 390×844, nur nach den Hinweisen auf dem Schirm, mit echten Touch-Ereignissen: absichtlich ungeschickt (an einer Stelle heizen und weiterpusten) und danach vernünftig. Dann automatisiert über die Oberfläche: Weihnachten 1–7 (Handy hoch), 1–5 (iPad quer), 10–14 (iPad hoch), 30 (Handy hoch), 58–59 (Handy quer). Die Stände für 10, 30 und 58 hat die mitgelieferte Messung erzeugt, sie sind nicht von Hand erspielt. Dazu Regelsimulationen über 200–300 Familien mit je gut 60 Weihnachten. Bilder angesehen in 390×844, 844×390, 820×1180, 1180×820, dazu 360×640 und 667×375. „Neuling“ und „gute Hand“ sind unten die Bots aus `test/`, keine Menschen.

**Grenzen.** Hören kann ich nicht. Messbar ist: Alle 61 Klänge laden, der Ton läuft, das Signal übersteuert nicht (Spitze 0,41 vor dem Begrenzer). Ob er schön klingt, bleibt offen. Echte iPads und Handys hatte ich nicht.

## Urteile

**1. Einstieg: bestanden.** Die Hinweise folgen dem, was am Glas geschieht. Mein erstes Stück riss, die Meldung nannte den Grund. Das zweite kam auf Güte 70, mit gestricheltem Sollumriss und dem Satz „Oben am Hals zu dick“. Der Neulings-Bot erreicht mit den vier Startformen im Schnitt 71. Abzüge: Punkte 4, 5 und 6.

**2. Kernhandlung und Tiefe: nicht bestanden.** Das Blasen selbst ist hervorragend: eigenständig, körperlich, gut lesbar, und Können zählt (Neuling im Schnitt 119 Punkte, gute Hand 271, Zufall 28). Die Entscheidungen darum herum halten nicht mit. Planen bringt der guten Hand nur rund 10 % mehr Punkte (297 statt 271). In etwa einem Drittel der späten Jahre steht ein Wunsch da, den die Muster des Jahres nicht erfüllen können, und das Spiel lässt einen Stücke blasen, für die es keinen Haken gibt.

**3. Abwechslung nach vielen Partien: nicht bestanden.** Bei Partie 10 kommt noch viel Neues, bei 30 noch etwas. Die Chronik ist stark, und eine exakte Wiederholung gibt es fast nie. Aber die letzte neue Form kommt 1961 (etwa Partie 39), die Umstände sind bis etwa Partie 20 fast alle bekannt, und Punkte und Kerzen werden nach dem Ergebnisblatt nirgends mehr gezeigt und bewirken nichts. Es fehlt ein Grund, morgen besser sein zu wollen.

**4. Weihnachten im Kern: bestanden.** Christbaumschmuck blasen, Baum behängen, Bescherung, Wünsche der Familie, Erbstücke aus der Kiste: Ohne Weihnachten bliebe eine Glasübung ohne Ziel.

**5. Optik: nicht bestanden, knapp.** Glas, Glut, Scherenschnitte und Schrift haben eine eigene, ernst zu nehmende Handschrift. Der Maßstab „nichts überdeckt sich“ ist aber verfehlt: Auf dem Handy verdeckt das Ergebnisblatt den fertigen Baum, quer verdecken die Köpfe den unteren Schmuck, und die Jahreszahl liegt auf dem Fensterrahmen.

**6. Technik: bestanden.** Keine Fehler in der Konsole (nur Leistungswarnungen des Grafiktreibers beim Auslesen von Bildern). Neuladen im Ergebnis, mitten im Blasen und in der Bescherung verlor keinen Fortschritt. Offline-Start geht. Der Sicherungscode geht auch mit Zeilenumbruch, falsche Codes werden abgewiesen. Drehen beim Blasen und Wegschalten (Pause) funktionieren. Bildrate nur mit Software-Grafik messbar: am Handyformat 52–60, am iPad-Format 19–35 Bilder/s. Das sagt über echte Geräte wenig und gehört dort geprüft.

## Probleme, das Wichtigste zuerst

1. **Unerfüllbare Wünsche.**
   - *Wo:* 1937 (Partie 31) „Ganz oben etwas aus Stube“: Oben hält nur Leichtes, ein leichtes Stück der Gruppe Stube gibt es im ganzen Spiel nicht. 1850, beim allerersten Wunsch, „Dreimal Stube“: Die erste Stube-Form kommt erst 1853. Simulation: betroffen sind 13 % der Partien 1–10, 31 % der Partien 21–30 und rund ein Drittel danach. In Einzelfällen rettet ein passendes leichtes Kistenstück.
   - *Warum:* Wünsche entscheiden über die Kerzen. Wer sorgfältig plant, wird für etwas Unmögliches bestraft und merkt es nicht.
   - *Vorschlag:* Beim Anlegen des Jahres jeden Wunsch gegen Formen, Gewichte und Haken prüfen und sonst neu ziehen. Mindestens eine leichte Stube-Form ergänzen.

2. **Der oberste Haken ist oft nicht zu füllen, und das Spiel lässt einen vergeblich blasen.**
   - *Wo:* 1934 und 2021. In 25 % der Partien 21–30 und einem Drittel danach ist keine leichte Form im Jahresvorrat, oben hält aber nur Leichtes. Mein Bot blies dort über 20 Stücke hintereinander, die alle „an die Nachbarn“ gingen. Die Musterkarten warnen nicht; das erfährt man erst nach dem Blasen.
   - *Warum:* Verschwendete Arbeit ohne eigenen Fehler. „Voller Baum“-Wünsche werden ohne leichtes Kistenstück unmöglich.
   - *Vorschlag:* Immer mindestens eine leichte Form in den Vorrat. Karten ohne passenden freien Haken abdunkeln und beschriften.

3. **Punkte und Kerzen haben kein Nachleben.**
   - *Wo:* Nach „Weiter“ sind sie weg. Weder Titel noch Familie, Chronik oder Werkstattbuch zeigen sie; der Spielstand speichert sie nur. Null Kerzen haben dieselbe Folge wie vier.
   - *Warum:* Das ist der Hauptgrund, warum der Antrieb über Wochen fehlt.
   - *Vorschlag:* Kerzen je Jahr in der Chronik zeigen, Bestwert und Serien führen, und Kerzen etwas bewirken lassen (Form, Baum, Verzierung oder Familienereignis freischalten).

4. **Der erste Fehlerhinweis kann zu etwas raten, das noch nicht geht.**
   - *Wo:* 1847, Kugel mit Güte 59: „Zu kurz: heiß machen und länger ziehen.“ Ziehen gibt es erst ab dem zweiten Weihnachten; der Griff zeigt dann noch kein „lang“.
   - *Warum:* Der Neuling sucht in den ersten zwei Minuten eine Bedienung, die fehlt.
   - *Vorschlag:* Im ersten Jahr stattdessen „Spitze länger heizen, dann pusten“.

5. **Im ersten Jahr ist die vierte Kerze praktisch unerreichbar, und Missratenes bleibt hängen.**
   - *Wo:* Nötig sind 76 Punkte. Vier Stücke mit Güte 95 ergeben 72, mit Güte 100 genau 77. „Einschmelzen“ fehlt in diesem Jahr, obwohl keine Uhr läuft: Mein Stück mit Güte 0 musste an den Baum.
   - *Warum:* Das erste Ergebnis sagt auch bei sehr guter Arbeit „nicht genug“, und ein Fehlgriff ist nicht zu beheben.
   - *Vorschlag:* Grenze im ersten Jahr auf etwa 60 senken und Einschmelzen erlauben.

6. **Das Warnzeichen vor dem Reißen ist dort nicht zu sehen, wo es zählt.**
   - *Wo:* Die Meldung sagt „Was schillert, ist zu dünn“. Beim Reißen an einer überhitzten Stelle war diese einfarbig gelbweiß; ein Schillern sah ich nur an kühleren Stellen. Die Textwarnung „Zu dünn!“ kommt erst kurz vorher.
   - *Warum:* Der Spieler soll auf ein Zeichen achten, das die Glut überstrahlt.
   - *Vorschlag:* Schillern oder feine Risslinien über die Glut legen, dazu ein Knistern.

7. **Das Ergebnisblatt verdeckt den fertigen Baum.**
   - *Wo:* Handy hoch, ab sechs Haken: Die untere Baumhälfte ist weg. Handy quer: Die Köpfe der Familie stehen vor dem unteren Schmuck.
   - *Warum:* Der leuchtende Baum ist die Belohnung der ganzen Partie.
   - *Vorschlag:* Erst den ganzen Baum stehen lassen, Blatt einklappbar machen, die Köpfe quer kleiner oder neben den Baum setzen.

8. **Die Ansprüche steigen, ohne schwächere Spieler mitzunehmen.**
   - *Wo:* Mitgelieferte Messung: Der Neulings-Bot fällt von 1,4 Kerzen (Partie 1–5) auf 0,3 (Partie 21–30), auch die gut planende Hand von 3,5 auf 2,5. Der Bot lernt nicht dazu, ein Mensch schon.
   - *Warum:* Wer langsam lernt, sieht sich nur schlechter werden.
   - *Vorschlag:* Ansprüche an die eigenen letzten Ergebnisse koppeln oder Fortschritt gegen sich selbst zeigen.

9. **Nach etwa Partie 40 kommt kaum noch Neues.**
   - *Wo:* Messung für Partie 46–60: 0 neue Formen, 0 neue Wunscharten, 0,2 neue Umstände. Nach 2026 läuft es Jahr für Jahr gleich weiter.
   - *Warum:* Gerade das letzte Drittel vor dem Finale trägt nur noch die Chronik.
   - *Vorschlag:* Formen, Farben oder Techniken für 1970–2026 und einige seltene Umstände für spät aufheben.

10. **Kleinere Überdeckungen und abgeschnittene Teile.**
    - *Wo:* Die Jahreszahl liegt auf dem Fensterrahmen (Handy und iPad hoch). Auf dem iPad hoch liegt ein Haken samt „bis mittel“ auf dem Fenster. Handy quer ist der Brennerfuß unten abgeschnitten, und das klare Glas liegt vor dem hellen Fenster. Haken, Kerzen und Kugeln schweben teils neben den Zweigen in der Luft.
    - *Warum:* Es kostet Lesbarkeit und wirkt in sonst sorgfältigen Bildern unfertig.
    - *Vorschlag:* Fenster in diesen Formaten verschieben oder weglassen, äußere Haken nach innen rücken, Tischkante quer höher setzen.

11. **Die Kiste vergisst stillschweigend.**
    - *Wo:* Sie fasst 36 Stücke; bis 2026 kommen rund 60 dazu. Das schwächste verschwindet ohne Meldung.
    - *Warum:* Das Spiel lebt vom Gedanken des Erbstücks.
    - *Vorschlag:* Die Wahl dem Spieler geben oder den Abschied in die Chronik schreiben.

12. **Holpriger Satz in der Bescherung.** Im laufenden Spiel ergibt ein nicht erfüllter Wunsch „Name: schaut lange und sagt nichts.“ Der Doppelpunkt gehört nur vor wörtliche Rede. (Im Quelltext gesehen; im Ordner ist es seit 13:50 Uhr UTC bereits geändert, auf Port 8130 noch nicht.)
