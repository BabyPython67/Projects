# Unredacted – Englisch-Sprachtraining

Die Akten der Republik sind geschwärzt. Du stellst sie wieder her: Wort für Wort, richtig geschrieben. Ein Lernspiel für die Englisch-Klausur (GK, Q2) am 17.12.2026: Rechtschreibung, Grammatik, Wendungen, Analyse-Sprache und Hördiktat. Es läuft im Browser auf iPad und Handy, nach dem ersten Laden auch offline.

**Starten (lokal):** `cd spiele/englisch-sprachspiel && npm start`, dann <http://127.0.0.1:8792/> öffnen. Es gibt keinen Build-Schritt und keine Pakete.
**Tests:** `npm test` prüft die Logik: Stoff vollständig, Antwortprüfung, Diktatvergleich, Wiederholungsplan, Schicht.

**Neue Version ausgeben (nach jeder Änderung):** `node werkzeuge/version.mjs "Was ist neu"`. Ohne neue Nummer bekommt kein Gerät die Änderung; der Test „Version“ schlägt dann an.
**Fotos aller Bildschirme:** `node <werkstatt>/_werkstatt/werkzeuge/augen.mjs "http://127.0.0.1:8792/?seed=5&nosw" --aus fotos --schritte werkzeuge/foto-schritte.json`. Die Schritte löschen nur den Prüf-Fortschritt im Testbrowser.

## So spielst du

1. **Schicht beginnen:** 12 Akten, gemischt aus allen Bereichen, davon etwa drei Diktate. Es gibt keine Uhr und keinen Countdown.
2. **Akte:** Oben steht ein deutscher Hinweis, darunter ein englischer Satz mit einem schwarzen Balken. Tipp in den Balken, was dort hingehört, und drück Enter oder *Prüfen*.
   - **Richtig:** Der Balken löst sich, das Wort steht in Tinte, und ein Stempel erscheint. Wenn es mehrere richtige Varianten gibt, siehst du die anderen und die Regel dazu.
   - **Falsch:** Du siehst deine Fassung durchgestrichen und darunter das richtige Wort; die Buchstaben, die bei dir anders waren, sind rot. Danach schreibst du es einmal richtig in den Balken. Die Akte kommt in derselben Schicht noch einmal.
3. **Neues Hörwort (R1):** Beim ersten Mal steht das Wort sichtbar im Satz und wird vorgelesen. Präg es dir ein, drück *Schwärzen und selbst schreiben* und tipp es aus dem Kopf.
4. **Abgefangene Sendung (H1):** Hör den Satz an, so oft du willst, auch langsam, und schreib ihn genau auf. Satzzeichen und Groß- und Kleinschreibung zählen nicht, jedes Wort schon. Danach siehst du Wort für Wort, was gefehlt hat oder falsch war, und schreibst die geschwärzten Wörter einmal richtig nach.
5. **Archiv (Startseite) = dein Stand:** Jede Zeile ist ein Bereich mit Kürzel; jeder kleine Balken ist eine Stelle. Schwarz heißt noch geschwärzt, schraffiert heißt wackelig, eine dünne Linie heißt sitzt. Wenn du auf eine Zeile tippst, übst du nur diesen Bereich. Für das Lernprojekt reicht ein Bildschirmfoto dieser Seite.

**Wann eine Stelle sitzt:** Wenn du sie mit Abstand wieder richtig hast. Auf Anhieb gekonnt: Sie kommt erst nach einer Nacht (14 Stunden) wieder und sitzt, wenn du sie dann noch weißt. Ein Fehler: Sie kommt in derselben Schicht noch einmal, dann nach 15 Minuten, 4 Stunden und 20 Stunden, später nach 2 und 5 Tagen. Wer eine Stelle vor ihrem Termin übt, hebt sie damit nicht an.

**Was in eine Schicht kommt:** Höchstens die Hälfte Wiederholungen, solange es Neues gibt; zuerst deine Fehler. Neues beginnt mit deinen eigenen Klausurfehlern. Die Startseite sagt vorher, wie viel neu ist. Der Stand aus der ersten Fassung wird übernommen: Nur die Termine werden neu gerechnet, das Original bleibt auf dem Gerät als Sicherung (`unredacted.v1.vor-plan2`).

**Einstellungen (oben rechts):** Dort steht die laufende Version, und „Aktualisieren“ lädt eine neue Fassung auf Knopfdruck. Gibt es eine, steht oben rechts „Neue Version“. Der Stand bleibt erhalten.

**Stand zurücksetzen:** In den Einstellungen, mit Nachfrage. Bis zur ersten neuen Antwort lässt sich der alte Stand dort zurückholen.

## Was geübt wird

| Kürzel | Bereich | Stellen | Woher |
|---|---|---|---|
| R1 | Hörwörter: nach Klang geratene Schreibung | 22 | 13 eigene Fehler aus K 1/2 und den Übungen (courage, competitors, challenge, immediately, height, climbed, gaslight, serious, (ir)responsible, anecdote, metaphor, attention, college), dazu 9 Hörwörter aus dem Kurswortschatz (surveillance, suspicion, unprecedented …) |
| R2 | Schreibregeln: Doppelung, -ible/-able, be+ing, c statt k, its/it’s, cannot | 19 | eigene Fehler (propelled, being, introduction, its, cannot, metaphors) und weitere Wörter nach derselben Regel |
| G1 | Grammatik: falsche Stelle verbessern | 16 | Wortart (seriously, negatively), Zeitform beim Bericht (were not real), who bei Personen, most ohne Artikel, Randnotizen Q1 (Plural nach Aufzählung, Gerund nur bei gleichem Subjekt, narrator ≠ author), dazu typische Klausurfallen (feel safe, since + present perfect, if ohne would, whose) |
| W1 | Wendungen: deutsch gedacht → englisch gesagt | 27 | eigene Fehler (lag behind, take the view, make/cause, conclusion, concern, socio-economic …), Klammerwörter aus `vokabeln.md`, typische Übersetzungsfallen (make a decision, make sense, raise a question) |
| W2 | Präpositionen und Kollokationen | 22 | lack of, education on, train in, with the metaphor, follow … with, take as, dazu Kurswortschatz (discriminated against, responsibility for, appeal to) |
| W3 | Analyse-Sprache für Analyse, Charakterisierung und Comment | 29 | Redemittel auf Abitur-Niveau, selbst ergänzt: Atmosphäre (create, evoke, convey), Mittel → Wirkung (reflect, underline, suggest), Charakterisierung der Ich-Erzählerin (comes across as, submissive, stripped of), Comment (It could be argued, reminiscent of, On the other hand) |
| H1 | Hördiktat: genaue Originalwendung | 24 | selbst geschriebene Sätze aus dem Dystopie-Umfeld, in denen die Hörwörter und Fehlerformen vorkommen |

W4 (in eigenen Worten formulieren) ist bewusst nicht dabei, weil ein Spiel freies Formulieren nicht fair bewerten kann. Bei Wendungen und Übersetzungen zählen alle richtigen Varianten. Alle Sätze sind selbst geschrieben; aus Romanen stehen nur der Titel und einzelne Wörter darin.

## Entscheidungen und warum

- **Idee „Akten entschwärzen“ statt Quiz mit Dystopie-Kulisse.** Ich habe drei Richtungen verglichen: (1) Quiz mit Punkten im Überwachungsstaat, die naheliegendste, aber Verpackung statt Spielzug; (2) Wortgarten mit Pflanzen, die wachsen, wenn Wörter sitzen, aber ohne Bezug zum Klausurthema; (3) Akten entschwärzen. Ich habe die dritte gewählt, weil hier das richtige Wort selbst der Spielzug ist: Nur die richtige Schreibung löst den Balken. Sie passt außerdem zum Klausurthema, in dem Sprache Macht ist (Newspeak, Lese- und Schreibverbot). Wer schreibt, holt sich Wörter zurück. Die Geschichte ist nur ein Satz Würze.
- **Freies Tippen in den Balken, nie Ankreuzen.** Schreibung lernt man nur durch Schreiben. Autokorrektur, Großschreibung am Anfang und Rechtschreibprüfung sind in jedem Feld ausgeschaltet, sonst würde das iPad die Fehler heimlich verbessern.
- **Nach einem Fehler einmal richtig abschreiben.** So steht das Wort einmal richtig geschrieben unter deiner Hand; dagegen hilft die Hypothese H6 (Wörter oft gehört, nie geschrieben). Gezählt wird trotzdem nur der erste Versuch.
- **Richtiges bleibt richtig.** Eine Anstreichung in der Klausur macht eine Wendung nicht falsch (Anlass: „holds the position“, laut Oxford und Cambridge in Ordnung). Was riskant ist, zählt als gewusst und bekommt einen Hinweis; weitere Lösungen stehen in `js/varianten.js`. Kennt das Spiel eine richtige Antwort nicht, nimmt „War auch richtig“ den Fehler zurück (G1, W1–W3); gemerkte Antworten stehen in den Einstellungen.
- **Nichts vorsagen.** Hinweise nennen nur die deutsche Bedeutung, nie die Regel oder Bausteine der Lösung; bei Korrekturaufgaben ohne eindeutige Bedeutung steht keiner. Ein Anfangsbuchstabe („r…“) steht nur dort, wo sonst andere richtige Wörter passen würden. Der frühere Ankersatz (neues Hörwort vorher zeigen, aus `ernte.md` R1) ist auf Mirkos Wunsch weg: erst hören und schreiben, bei einem Fehler kommt die richtige Form. Der Test „Nichts wird vorgesagt“ prüft jede Aufgabe.
- **Ton als KI-Stimme, vorab aufgenommen.** Die Gerätestimme hat Endungen verschluckt (im Diktat klang „believed“ wie „believe“). Darum liegt jeder vorgelesene Text als Aufnahme der offenen KI-Stimme Kokoro-82M im Ordner `ton/` (Stimme bf_emma, britisch; Lizenz Apache 2.0, kostenlos, ohne Konto). Erzeugt am PC mit `npm install` und `npm run stimme`. Das Werkzeug hört jede Aufnahme mit einem Spracherkenner (Whisper) nach und nimmt sie langsamer neu auf, wenn ein Wort nicht wiedererkannt wird. „langsam“ ist eine eigene, langsamer gesprochene Aufnahme. Fehlt eine Aufnahme, spricht wie früher die Gerätestimme. Nach jeder Änderung an Sätzen in `js/stoff.js` einmal `npm run stimme` laufen lassen; der Test meldet sonst die fehlende Aufnahme.
- **Wiederholungsplan statt Punkten.** Der Fortschritt zeigt nur, was sitzt; eine Stelle, die einmal richtig war, sitzt noch nicht. Am Ende einer Schicht steht, wie viele Stellen im Archiv jetzt sicher sind, und welche Bereiche du berührt hast.
- **Aussehen:** Papier, Tinte, schwarze Balken und ein roter Stempel als einziger Farbakzent; Licht wie von einer Schreibtischlampe oben links und ein Aktenstapel für Tiefe. Der Dunkelmodus ist eigens gestaltet (dunkles Papier, helle Tinte, Balken mit Rand). Die Karte steht oben, weil die iPad-Tastatur die untere Hälfte verdeckt; zwei Kritiker-Runden wollten sie mittig, das habe ich deshalb abgelehnt. Bei „Bewegung reduzieren“ blendet der Balken nur aus.
- **Speicher:** Der Stand liegt im Browser des Geräts (localStorage) und bleibt beim Schließen des Tabs erhalten. Das Spiel bittet den Browser außerdem, ihn dauerhaft zu behalten.
- **Game-Anything:** Ich habe den Modus „native“ benutzt (Spiel direkt bauen). Das Spiel besteht die Prüfungen `launch`, `render`, `input` und `restart` (`ga verify --only launch,render,input,restart`). Für `render` und `input` gibt es unten rechts den **Peiler**: ein kleines Abhörgerät mit rotem Aufnahmepunkt und Signalbalken. Er zählt jede Sekunde den Empfang hoch; das ist die Leerlauf-Aktion „Empfang abhören“, die Game-Anything verlangt. Er passt zur Geschichte (abgefangene Sendungen), zeigt aber keine Uhr und keinen Countdown und wertet nichts. Bei „Bewegung reduzieren“ steht er still. Im Agenten-Prüfmodus (`?fast=1`) tickt er nicht, damit Wiederholungen gleich bleiben. Die übrigen Punkte der vollen Prüfreihe (Übersetzungstabellen, festgeschriebenes Pflichtenheft, Grafikplan usw.) gehören zu Game-Anythings eigenem Bauablauf mit KI-Testspielern und sind für dieses Tipp-Spiel nicht umgesetzt. Die Schnittstelle `window.__GA__` schreibt nur in einen eigenen Prüfspeicher, nie in deinen Fortschritt. Veröffentlicht wurde nichts (`ga publish` nicht benutzt).

## Prüfanleitung fürs iPad (5 Minuten)

1. Öffne <https://babypython67.github.io/Projects/spiele/englisch-sprachspiel/> in Safari. Wenn du willst, leg es über Teilen → *Zum Home-Bildschirm* ab.
2. **Ton:** Schalte den Stummschalter aus und dreh die Lautstärke hoch. Tipp auf *Schicht beginnen*. Bei einem Hörwort oder einer Sendung tippst du auf *Abhören*; du solltest eine natürliche britische Frauenstimme hören. Achte bei einer Sendung auf Endungen wie -ed und -s.
3. **Tippen:** Tipp absichtlich „hight“ oder „currage“. Die Eingabe darf nicht automatisch korrigiert werden, und das erste Wort darf nicht großgeschrieben werden.
4. **Speichern:** Spiel ein paar Akten, schließ den Tab ganz und öffne die Seite neu. Das Archiv muss die wackeligen Stellen noch zeigen.
5. **Offline:** Lade die Seite einmal mit Internet, schalte dann den Flugmodus ein und öffne sie neu. Sie muss laden, und der Ton muss weiter gehen.

## Was noch schwach ist

- **Ton nicht am iPad geprüft:** Am PC ist geprüft, dass das Spiel die Aufnahmen lädt und abspielt und dass der Spracherkenner jedes Wort wiederfindet. Ob es auf deinem iPad gut klingt, zeigt Schritt 2 der Prüfanleitung. Der Spracherkenner rät bei undeutlichen Stellen manchmal das grammatisch Passende; seine Prüfung ist eine gute Absicherung, aber kein Ersatz für dein Ohr.
- **Diktat ist kein echter Hörtext:** Es übt genaues Hinhören und Aufschreiben von Originalwendungen, aber nicht das Herausfiltern von „n ideas“ aus einem langen Hörtext (Teil von H1 in der Klausur).
- **Varianten-Listen sind von Hand gemacht:** Eine richtige Formulierung, an die ich nicht gedacht habe, wird als falsch gewertet. Die Liste „Auch richtig“ zeigt, was zählt. Wenn dir so etwas auffällt, gehört die Variante in `js/stoff.js`.
- **Bei langen Antworten verrät die Balkenbreite ungefähr die Länge**, aber nie die einzelnen Buchstaben.
- **Der Fortschritt gilt nur für ein Gerät;** iPad und Handy zählen getrennt.
- Ein privates Safari-Fenster löscht den Stand beim Schließen.
