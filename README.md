# Band-Trainer

Übungs-App für Keyboard in der Coverband: pro Song Akkordraster mit Abschnitten für die rechte Hand, Notenblätter (PDF/Scan) mit Freihand-Notizen, Bassline für die linke Hand (Notenbild im Bassschlüssel), Aufnahmen/Stems zum Mitspielen mit Tempo und Loop, Guide-Videos, Notizen, Setlist und Auftrittsmodus. Single-File-HTML-App (`index.html`), installierbar als PWA, offline nutzbar, Abgleich über Google Drive (Scope `drive.file`). Aufbau und Abläufe wie bei der Gesangs-App.

Adresse: **https://krohnoshub.github.io/band-trainer/**

## Einrichtung / Veröffentlichung

Die App besteht aus mehreren Dateien, die **zusammen im Hauptverzeichnis des GitHub-Pages-Repositories** `KrohnosHub/band-trainer` (Branch `main`) liegen:

| Datei / Ordner | Zweck |
|---|---|
| `index.html` | die App (CSP-Hashes der Inline-Skripte stehen im `<meta>`-Tag) |
| `sw.js` | Service Worker (Offline-Betrieb; `VERSION` und `VENDOR_CACHE` werden beim Release gesetzt) |
| `manifest.webmanifest` + `icons/` | Installation als App auf Handy/Tablet («Zum Startbildschirm») |
| `vendor/` | abcjs 6.7.2 (Notensatz + Synth, MIT) und pdf.js 6.3.289 (Notenblätter; inkl. Wasm-Decoder und Ersatzschriften, Apache-2.0) lokal – kein CDN nötig, Voraussetzung für Offline; Lizenzdateien liegen bei |
| `tests/` | automatisierte Tests (siehe «Tests») |
| `tools/finalize.py` | Release-Hilfsskript (CSP-Hashes + `sw.js`-Version) |
| `tools/check-version.py` | prüft bei Pull Requests, dass die Version erhöht wurde |
| `tools/make-icons.py` | erzeugt die Icons neu (nur bei Änderung des Icons nötig, braucht Pillow) |
| `.github/workflows/tests.yml` | GitHub Action: Testsuite bei jedem Push/Pull Request |
| `CLAUDE.md` | verbindliche Regeln für die Weiterentwicklung mit Claude |

**Erstes Einrichten (einmalig):**

1. Repository `KrohnosHub/band-trainer` auf GitHub anlegen (öffentlich, leer) und diesen Stand nach `main` pushen.
2. Im Repository unter Settings → Pages: «Deploy from a branch», Branch `main`, Ordner `/ (root)`.
3. Google: nichts weiter nötig. Die App verwendet dieselbe OAuth-Client-ID wie die Gesangs-App; der JavaScript-Ursprung `https://krohnoshub.github.io` ist dort bereits eingetragen und gilt für alle Pfade. Dein Google-Konto muss wie bei der Gesangs-App als Testnutzer freigeschaltet sein.
4. YouTube-Vorschläge und «Aus Drive»: Die App verwendet den API-Schlüssel der Gesangs-App (gleiches Cloud-Projekt). Einschränkung in der Cloud Console: *Websites* = `https://krohnoshub.github.io/*` **und** `https://docs.google.com/*` (der Drive-Auswahldialog läuft dort in einem eingebetteten Fenster), *APIs* = YouTube Data API v3, Google Picker API und Google Drive API. Nicht auf einen Unterordner wie `…/gesangs-app/*` einschränken: Browser senden bei fremden Servern nur die Domain, der Pfad fehlt.
5. App im Browser öffnen, auf Handy/Tablet «Zum Startbildschirm hinzufügen», im Menü (⋯) «Mit Google Drive verbinden».

**Veröffentlichen (pro Version):** GitHub Pages liefert direkt den Stand von `main` aus.

1. Änderung in `index.html` (und ggf. weiteren Dateien); `APP_VERSION` erhöhen und oben im Änderungslog einen Eintrag `### vX.Y.Z – …` ergänzen (sonst schlägt der Test in `01-static` fehl).
2. `python3 tools/finalize.py` – berechnet die CSP-Hashes neu (ohne sie startet die App nicht) und setzt die Version in `sw.js`.
3. `node tests/run.js` (Playwright + Chromium; Dauer ca. 1 Minute, optional Filter wie `node tests/run.js 05`).
4. Commit und Push nach `main`; GitHub Pages veröffentlicht automatisch. Parallel läuft die GitHub Action **«Tests»**: Sie prüft, dass `tools/finalize.py` nichts mehr ändert, und führt die Testsuite aus (Ergebnis im Tab «Actions»).

**Strengerer Ablauf (optional):** Änderungen auf einem Branch machen und per Pull Request nach `main` einspielen; mit einer Branch-Schutzregel («Require status checks to pass», Check `Tests`) lässt sich ein Merge bei roten Tests sperren. Solange direkt auf `main` gepusht wird, veröffentlicht GitHub Pages **vor** dem Testergebnis.

**Updates auf dem Gerät:** Die App lädt eine neue Version beim nächsten Öffnen mit Internet und aktualisiert sich im Leerlauf selbst; sonst erscheint «Neue Version – hier antippen». Im Menü steht die laufende Version; «Neu laden / Update suchen» erzwingt die Prüfung.

## Bedienung

**Songliste.** Suche, Filter «Alle / Setlist / To Do», «+ Song». 23 Songs der Band sind mit Titel, Interpret und (wo bekannt) BPM vorbefüllt, dazu ein Demo-Song. Tonarten, Akkorde, Basslines und Videos sind bewusst leer – eingetragen wird nur, was du geprüft hast.

**Setlist-Reihenfolge.** Filter «Setlist» → «Reihenfolge»: Einträge am Griff (⠿) ziehen oder mit ▲/▼ verschieben. Die Reihenfolge gilt für die Liste und den Auftrittsmodus und wird synchronisiert.

**Song → Noten.**
- *Akkorde (rechte Hand):* unter «Akkorde bearbeiten» zeilenweise eintragen, ein Takt pro Feld: `| A7 | D7 | A7 | A7 |`. Abschnitte stehen in eckigen Klammern auf einer eigenen Zeile (`[Intro]`, `[Verse]`; Zeilen ohne `|` gelten ebenfalls als Abschnitt) und werden hervorgehoben. Wiederholungen hinter der Zeile: `| Bm A | E |  (x4)` (auch `x4`, `4x`). A−/A+ ändert die Grösse.
- *Akkord-Quelle und Status:* im selben Bereich eine URL als Quelle und den Status «ungeprüft / geprüft» hinterlegen; der Status erscheint als Badge beim Song und in der Liste.
- *Transponieren:* −/+ verschiebt die Anzeige in Halbtönen (wird pro Song gespeichert), «♯/♭» wechselt die Schreibweise, «Original» setzt zurück. Die Eingabe bleibt in der Originaltonart; das Notenbild und die Wiedergabe der Bassline folgen. Schreibweise der Akkorde: `C`, `F#`, `Bb`, `Am7`, `D/F#` (deutsches «H» wird nicht erkannt – `B` schreiben).
- *Bassline (linke Hand):* in ABC-Notation eintragen (Kurzhilfe in der App, vollständiges Beispiel im Demo-Song). «Bass anhören» spielt sie ab – online mit E-Bass-Klang (Soundfont von paulrosen.github.io), offline mit einem einfachen Synth-Bass.
- *Wach:* hält den Bildschirm an.

**MIDI-Trainer** (Tab «Noten» → «Trainer»; Chrome auf Android oder PC, Keyboard per USB oder Bluetooth-MIDI).
1. *Verbinden:* Keyboard anschliessen, «Trainer» öffnen, MIDI-Zugriff erlauben. Unten steht der Name des Geräts; sonst «MIDI verbinden». Klingt dein Keyboard selbst, «Klang der App» ausschalten.
2. *Hände wählen:* «Links» (nur Bass), «Rechts» (nur Akkorde) oder «Beide». Bei «Beide» gilt der Trennpunkt «Rechte Hand ab»; «Auto» nimmt ihn aus dem Keyboard-Setup, sonst C3.
3. *Warten:* Akkord greifen; stimmt er, kommt der nächste. Richtige Töne leuchten im Akzent, falsche rot, darunter steht, was falsch ist oder fehlt. «Abschnitt» beschränkt auf einen Songteil, «Griff zeigen» blendet Vorschlag und Töne aus. → überspringt, Esc schliesst.
4. *Mit Musik:* braucht Audio und eine Akkord-Zeitleiste («Einklopfen»). «Start mit Einzähler», Tempo unten wählbar; ein Loop A–B gilt auch hier. Bis 0,5 s nach dem Wechsel zählt als getroffen, danach als spät.
- *Was gilt als richtig?* Links: tiefster Ton = Basston (bei `D/F#` also F#), Oktave egal. Rechts: alle Akkordtöne ohne fremde Töne, Umkehrung und Lage egal. Ab vier Tönen darf die Quinte fehlen, beidhändig auch der Grundton.
- *Grenzen:* Bewertet wird der gleichzeitig liegende Griff, keine Arpeggien, kein Rhythmus und keine Basslinien. N.C. wird nicht gewertet. Ergebnisse werden nicht gespeichert.

**Song → Blätter.**
- *Notenblätter:* pro Song beliebig viele PDFs oder Bilder (Scan, Foto – auf dem Handy bietet die Dateiauswahl auch die Kamera an) mit Bezeichnung und Typ (Leadsheet/Akkorde, Klaviernoten, Bassnoten/Tabs, Sonstiges). «Öffnen» zeigt das Blatt bildschirmfüllend: blättern mit ‹ ›, Wischen, Pfeiltasten oder Bild↑/Bild↓, Zoom −/+, Umschalter «Seitenbreite / Ganze Seite», Esc schliesst.
- *Freihand-Notizen:* Stift, Marker und Radierer (löscht ganze Striche), je vier Farben, Rückgängig. Gespeichert wird pro Blatt und Seite; «Lesen» schaltet zurück auf Scrollen/Blättern.
- *✎:* Bezeichnung und Typ ändern, das Blatt für den Auftrittsmodus wählen oder entfernen.
- *Quellen:* Suchlinks zu Hooktheory TheoryTab, Musicnotes und Sheet Music Direct (jeweils als Google-Suche mit `site:`) sowie Ultimate Guitar. Songtexte und Melodien sind urheberrechtlich geschützt – gekaufte oder selbst gedruckte Blätter als PDF/Scan hinterlegen, nur für den eigenen Gebrauch.

**Song → Audio.** Drei Slots: Original, Bass-Stem, Ohne Bass. Eigene Dateien laden (MP3, M4A, WAV, FLAC, OGG), pro Slot an/aus und Lautstärke. Player unten: Tempo 50–100 % ohne Tonhöhenänderung, A-B-Loop, ±5 s, Metronom und Einzähler (brauchen BPM). Stems erzeugst du extern (z. B. Moises, LALAL.AI, Demucs/UVR).

**Song → Videos.**
- *Referenzvideo:* YouTube-Link einfügen, wird eingebettet.
- *Vorschläge:* Beim ersten Öffnen des Tabs sucht die App über die YouTube Data API nach «Titel Interpret keyboard tutorial» und «… bass tutorial» (ergänzt um «… bass cover», falls weniger als drei Treffer) und zeigt je die besten drei Treffer als «Vorschlag». «Ansehen» bettet ein, «Übernehmen» legt den Link unter «Meine Links» ab, «Verwerfen» blendet ihn dauerhaft aus, «Neu suchen» holt frische Treffer. Es werden nur echte API-Treffer gezeigt; sie sind ungeprüft. Die Suche kostet API-Kontingent (pro Song 200–300 von standardmässig 10 000 Einheiten pro Tag, gemeinsam mit der Gesangs-App) – deshalb wird das Ergebnis gespeichert und nicht bei jedem Öffnen neu gesucht.
- *Suchen:* fertige Suchlinks (YouTube, Hooktheory, Musicnotes, Sheet Music Direct, Ultimate Guitar, Songsterr) – funktionieren auch ohne Schlüssel.

**Auftrittsmodus.** «▶ Auftritt» in der Liste (ab dem ersten Setlist-Song) oder im Song: Akkordraster im Vollbild mit Notizen, Bildschirm bleibt wach. Hat ein Song Notenblätter, wählst du oben zwischen «Akkordraster» und einem Blatt (wird pro Song gemerkt); beim Blatt blättern Wischen/Tasten/Pedal zuerst durch dessen Seiten und dann zum nächsten Song. Weiter/zurück: wischen, Pfeiltasten, Bild↑/Bild↓, Leertaste (auch Bluetooth-Pedale, die diese Tasten senden) oder die Knöpfe unten. Beenden mit ✕ oder Esc.

**Google Drive.** Menü (⋯) → «Mit Google Drive verbinden». Die App legt beim ersten Anmelden den Ordner **«Band-Trainer»** an (bzw. findet ihn auf einem weiteren Gerät über den Namen) und merkt sich seine ID:

| In Drive | Inhalt |
|---|---|
| `library.json` | Songs (inkl. Akkorde, Basslines, Links, Notizen, Reihenfolge, Transposition) und Einstellungen |
| `Stems/` | Audiodateien, die du pro Slot mit «In Drive sichern» hochlädst |
| `Notenblätter/` | Notenblätter (PDF/Bild) und daneben pro Blatt die Freihand-Notizen als `….annotations.json`; entsteht mit dem ersten Blatt |
| `Backups/` | tägliche Sicherung `library-JJJJ-MM-TT.json`, die letzten 14 bleiben |

- **Der Ordner darf in Drive verschoben werden, z. B. nach «04_Band».** Die App findet ihn weiterhin: Sie hat ihn selbst erstellt, und seine ID ändert sich beim Verschieben nicht. Bitte nicht umbenennen und die Dateien nicht von Hand bearbeiten. (Der Hinweis erscheint einmalig auch in der App.)
- Abgleich: automatisch kurz nach jeder Änderung, beim Start, beim Zurückkehren in die App und nach Wiederverbindung. Pro Song gewinnt der zuletzt geänderte Stand; Löschungen werden als Löschmarken übertragen. Der Knopf oben rechts zeigt den Zustand («✓ Drive», «● offen», «Offline», «Anmelden») – antippen gleicht sofort ab.
- Offline-first: Ohne Netz oder Anmeldung läuft alles lokal; Änderungen werden gemerkt und später abgeglichen. Das Google-Token gilt ca. 1 Stunde und wird still erneuert; klappt das nicht, genügt ein Tipp.
- Stems: Audiodateien liegen lokal im Browser-Speicher. «In Drive sichern» lädt eine Datei in deinen Drive, auf einem anderen Gerät holt «Aus Drive laden» sie zurück. Nur für den eigenen Gebrauch – Dateien nicht weitergeben.
- Notenblätter: werden beim Abgleich automatisch in den Unterordner «Notenblätter» hochgeladen und auf anderen Geräten automatisch geholt (damit sie am Auftritt offline bereitliegen). Bei den Freihand-Notizen gewinnt pro Blatt der zuletzt geänderte Stand; gleichzeitiges Zeichnen auf zwei Geräten am selben Blatt wird nicht zusammengeführt.
- «Sicherungen» im Menü: Stand eines Tages zurückholen (auch Gelöschtes; Songs, die es nur heute gibt, bleiben).
- Die App sieht in Drive ausschliesslich Dateien, die sie selbst angelegt hat (Scope `drive.file`).

**Export/Import (JSON)** im Menü: Sicherung ohne Drive bzw. Übertrag zwischen Geräten (ohne Audiodateien und Notenblätter).

**Akkorde importieren (JSON)** im Menü: liest eine Datei der Form `{"songs":[{"title":"…","artist":"…","key":"Bm","chords":"[Intro]\n| Bm A | E |","chordSource":"https://…","chordStatus":"ungeprüft"}]}` (`chords` als Text oder als Liste von Zeilen; `chordStatus` «geprüft»/`checked` oder «ungeprüft»/`unchecked`). Die Einträge werden über Titel + Interpret den vorhandenen Songs zugeordnet – unabhängig von Gross-/Kleinschreibung, Satzzeichen, Klammerzusätzen, «The», «&/N/and» und Abkürzungen wie «CCR». Eine Vorschau zeigt pro Eintrag den zugeordneten Song und was sich ändert; überschrieben werden nur Tonart, Akkorde, Akkord-Quelle und Status der angehakten Songs. Weicht der Interpret ab, ist der Eintrag nicht vorausgewählt; ohne Treffer wird nichts angelegt.

## Rechtliches (keine Rechtsberatung)

Das Repository enthält nur Code und ein eigenes, generisches Demo-Beispiel – keine Songtexte, kein Audio, keine Transkriptionen. Audiodateien und Notenblätter stammen aus deinen eigenen, legal erworbenen Dateien und bleiben auf deinem Gerät bzw. in deinem privaten Drive. YouTube wird nur über die offizielle Einbettung und API genutzt. Eigene Akkord- und Bassnotizen gehören in deine Daten, nicht ins öffentliche Repository.

## Tests

`node tests/run.js [Filter]` startet einen eigenen lokalen Server und führt alle `tests/*.test.js` mit Playwright/Chromium aus. Voraussetzung: Playwright (global `npm i -g playwright` oder lokal `npm install --no-save playwright@1 && npx playwright install chromium`). Google und YouTube werden gestubbt (Token-Client-Attrappe, Drive-API als In-Memory-Attrappe in `tests/fixture.js`); es gehen keine Anfragen nach aussen.

| Datei | prüft |
|---|---|
| `01-static` | Version/Änderungslog, CSP-Hashes und erlaubte Hosts, keine Inline-Handler/CDN, `sw.js`-Version, Pflichtdateien, Konfiguration |
| `02-app` | Songliste, Suche/Filter, Anlegen/Bearbeiten/Löschen, Setlist-Reihenfolge (▲▼ und Ziehen), Import, Handy-Hochformat 390×844 |
| `03-player` | WAV-Stems laden (IndexedDB), Wiedergabe, Tempo, A-B-Loop, Mischung, Metronom, Entfernen |
| `04-noten` | ABC-Notenbild, Akkordraster, Transponieren, Bass-Wiedergabe (Oszillator-Ersatz), Auftrittsmodus |
| `05-sync` | Anmelden, Ordner/Unterordner, Merge zweier Geräte, Löschmarken, Offline → später abgleichen, 401, stille Anmeldung, Stems hoch/runter, Sicherungen (14 behalten, Wiederherstellen) |
| `06-videos` | Vorschläge aus der (gestubbten) YouTube-API, übernehmen/verwerfen/neu suchen, ohne Schlüssel und bei API-Fehler |
| `07-offline` | Service Worker: Start und Notenbild ohne Netz, pdf.js samt Worker/Wasm/Schriften aus dem Cache |
| `08-blaetter` | Notenblätter: Test-PDF über pdf.js rendern, Bild-Upload, Blättern/Zoom/Seitenbreite, Freihand-Notizen speichern/laden, Drive-Abgleich (Attrappe) mit zwei Geräten, Abschnitte + Transponieren, Quellen-Links, Akkord-Import mit Zuordnung und Vorschau, Notenblatt im Auftrittsmodus |

Nicht automatisiert prüfbar (einmal von Hand auf den echten Geräten testen): echte Google-Anmeldung und Drive, echte YouTube-Treffer, die Suchlinks zu den Noten-Quellen, Zeichnen mit Stift/Finger und Kamera-Aufnahme auf Handy/Tablet, Soundfont-Klang, Tempoänderung ohne Tonhöhenänderung nach Gehör, Wake Lock/Vollbild auf iOS/Android, Installation als PWA.

## Änderungslog

### v1.38.0 – Vier Jazz-Bass-Klänge zum Vergleichen
- Fender Jazz Bass über Ampeg-Röhrenverstärker aus «Meta Electric Bass» (CC0): **Jazz Bass Finger**, **Vintage**, **Rock** und **Plektrum**. Im Pegel an die übrigen Bässe angeglichen.

### v1.37.0 – Bass-Klänge aufgeräumt
- Entfernt: «E-Bass Plektrum», «Synth-Bass» und «Kontrabass gezupft». Es bleiben «E-Bass Rock» und «E-Bass Flatwound».
- Bestehende Setups und Vorlagen werden automatisch umgestellt: Synth-Bass und Plektrum auf «E-Bass Rock», Kontrabass auf «E-Bass Flatwound». Lautstärke und Stummschaltung bleiben.

### v1.36.0 – Neuer Klang «E-Bass Flatwound»
- E-Bass mit geschliffenen Saiten, warm und singend, aus «Swagbass» (CC0), aufbereitet und im Pegel an die übrigen Bässe angeglichen.

### v1.35.1 – Einzelne Töne nicht mehr lauter
- **Behoben:** Nach einem Songwechsel wurden die Klänge nicht vorgeladen; der erste Anschlag jeder Taste spielte einen lauteren Ersatzklang. Jetzt wird beim Songwechsel vorgeladen (auch bei Oktavlage und Transposition), und der Ersatzklang ist gleich laut.
- **Behoben:** Dieselbe Taste mehrmals mit getretenem Pedal stapelte die Töne.
- **Behoben:** Unterschiedlich laute Aufnahmen: Kontrabass (bis 9 dB zwischen Nachbartasten), Orgel, Streicher und Klavier sind angeglichen.
- Bass reagiert nur noch halb so stark auf den Anschlag (wie mit Kompressor). Hammond Jazz: Perkussion auf dem ersten Ton dezenter.

### v1.35.0 – Schlankeres Keyboard-Setup, mehr Platz für die Noten
- **Keyboard-Setup als ein Knopf** in der Kopfzeile statt zwei Leisten: Name, klingende Instrumente und Statuspunkt (grün = Keyboard verbunden). Antippen öffnet Setups, Klänge, Leslie, «Klang & MIDI» und «Setup bearbeiten».
- Der Knopf steht jetzt auch **über dem Notenblatt**. Setup- und Klangwechsel im Auftritt laden das Blatt nicht mehr neu; die Seite bleibt.
- Blattansicht: Im Lesemodus ist nur noch «Stift» sichtbar; Marker, Radierer und Rückgängig erscheinen beim Zeichnen (auf breiten Bildschirmen weiterhin immer).
- Auftritt: Interpret, BPM und Tonart stehen in der Kopfzeile unter dem Titel.
- **Akkord-Zeitleiste** ist einklappbar und standardmässig zu (pro Gerät gemerkt).
- **Schnellwahl** im Tab «Audio» entfernt.

### v1.34.0 – Musik-Lautstärke, zwischen Blättern wechseln
- Neuer Regler **«Musik»** in der Player-Leiste (alle Tabs, Auftritt, Notenblatt-Vollbild): Lautstärke aller Spuren gemeinsam. Der Keyboard-Klang bleibt gleich laut. Pro Gerät gemerkt; die Regler der einzelnen Stems bleiben unabhängig.
- **Mehrere Blätter:** In der Blattansicht und im Auftritt stehen oben Reiter für alle Blätter des Songs. Ein Tipp wechselt, die Musik läuft weiter, jedes Blatt merkt sich seine Seite. Taste B = nächstes Blatt. Im Auftritt gilt der Wechsel nur vorübergehend, das gespeicherte Auftrittsblatt bleibt.

### v1.33.0 – Stabiler Klang, Keyboard-Setup auf der Songseite
- **Behoben:** Verklungene Töne wurden weiter mitgerechnet. Die Last stieg mit jedem gespielten Ton, bis der Klang hackte und aussetzte. Betraf auch Metronom und Drum-Groove.
- **Behoben:** Derselbe Hammond-Klang in zwei Zonen teilte sich einen Verstärker; die linke Hand veränderte so die Lautstärke der rechten. Jede Zone hat jetzt ihren eigenen.
- **Keyboard-Leiste auf der Songseite** in allen Tabs: Setup wählen und bearbeiten, Klang & MIDI, Klänge stumm, Leslie.
- **Selbstheilung:** Steht der Tonausgang still, baut die App den Klang neu auf. «Klang & MIDI» nochmals antippen startet ihn von Hand neu.
- **Audiopuffer** pro Gerät wählbar (kurz, mittel, gross). Die Statuszeile zeigt Aussetzer (sofern der Browser sie meldet) und Neustarts.
- Bei lange getretenem Pedal klingen höchstens rund 40 Töne weiter.

### v1.32.1 – Loop: Ton bleibt in jedem Durchgang
- **Behoben:** Endete ein kürzerer Stem (z. B. ein Ausschnitt) vor oder bei B, blieb er ab dem zweiten Durchgang stumm. Dasselbe beim Zurückspringen mit −5 s oder am Positionsregler.
- **Behoben:** Ein Loop bis ans Dateiende springt jetzt zurück, statt zu stoppen.
- Mehrere Spuren: Auf Geräten, die beim Springen länger brauchen, korrigiert die App nicht mehr endlos nach.

### v1.32.0 – Hammond mit Leslie, zwei E-Bässe, Pegel abgeglichen
- **Hammond neu aufgebaut:** gemeinsame Röhren-Vorstufe, Scanner-Chorus und drehender Leslie-Lautsprecher (Horn und Trommel getrennt, stereo, mit Anlaufzeit). Tonräder gleichstufig gestimmt, hohe Teiltöne fallen wie beim Original eine Oktave zurück. Anschlagstärke ändert die Lautstärke der Orgel nicht mehr.
- Neuer Klang **«Hammond Rock»** (888600000, leicht angezerrt).
- **Leslie langsam/schnell:** Knopf im Auftritt und im Keyboard-Setup, linkes Pedal (CC67) oder Modulationsrad (CC1).
- Neue Klänge **«E-Bass Rock»** (Finger) und **«E-Bass Plektrum»** aus «Black And Blue Basses» (CC0), mit Verstärker-Charakter aufbereitet.
- **Behoben:** «Bass gezupft» (jetzt «Kontrabass gezupft») und «Strings» klangen eine Oktave zu hoch und viel zu leise.
- Alle Klänge im Pegel abgeglichen; weicher Übersteuerungsschutz am Ausgang. Bestehende Lautstärke-Regler allenfalls nachstellen.

### v1.31.0 – Player im Auftritt und über dem Notenblatt
- Player-Leiste im Auftrittsmodus und in der Vollbildansicht von Notenblättern (PDF/Bild): Start/Pause, 5 s zurück, Position, Spur (Original, Bass, Keys, Ohne Bass oder eingestellte Mischung), Tempo 50–100 % und Loop A–B. Taste M = Musik an/aus.
- Einklappbar auf einen runden Knopf unten rechts (pro Gerät gemerkt); das Blatt wird neu eingepasst. Ohne Audiodatei erscheint nichts; liegt die Datei nur in Drive, gibt es «Aus Drive laden».
- Beim Wechsel zwischen Song und Auftritt läuft die Wiedergabe mit Position und Tempo weiter. Ein anderer Song stoppt sie.
- Nach einem Drive-Abgleich bleibt das Akkordblatt im Auftritt auf seiner Seite.

### v1.30.0 – MIDI-Trainer
- Neuer Knopf **«Trainer»** im Tab «Noten»: Akkorde und Basstöne am angeschlossenen Keyboard üben, beide Hände getrennt ausgewertet. Bedienung siehe Abschnitt «MIDI-Trainer».
- **Warten:** Die App geht erst zum nächsten Akkord, wenn der Griff stimmt. Abfolge aus dem Akkordblatt, wahlweise nur ein Abschnitt. Danach Auswertung mit den schwierigsten Akkorden und «Schwierige üben».
- **Mit Musik:** Das Audio läuft, jeder Wechsel der Akkord-Zeitleiste wird als getroffen, spät oder verpasst gewertet.
- Klang der App abschaltbar (wenn das Keyboard selbst klingt), Trennpunkt der Hände automatisch aus dem Keyboard-Setup oder frei wählbar.

### v1.29.0 – Bühnen-Nachtmodus
- Neuer Mond-Knopf im Auftritt mit drei Stufen: aus → Nacht → sehr dunkel. Schwarzer Hintergrund, gedämpftes Bernstein statt Mint und Weiss. Pro Gerät gemerkt, wirkt nur im Auftritt und unabhängig vom hellen/dunklen Thema.
- Notenblätter (PDF/Bild) werden im Nachtmodus umgekehrt: schwarzes Papier, helle Noten. Farben der Stift-Notizen bleiben erkennbar.
- Die Bildschirmhelligkeit selbst kann eine Web-App nicht verstellen – zusätzlich am Gerät reduzieren.
- Farbe der Statusleiste an die neue Palette angepasst.
- Behoben: Am Handy blieb das Akkordblatt leer, wenn der Auftritt direkt aus der Liste gestartet wurde.

### v1.28.1 – Keyboard-Setup übersichtlich
- Dialog in Abschnitte gegliedert (Setup, Klang und MIDI, Zonen, Vorlagen); jede Zone als eigene Karte mit beschrifteten Feldern statt einer breiten Tabelle.
- Klänge als Kacheln: Häkchen und Lautstärke-Regler je Klang untereinander, nichts überlappt mehr; aktive Klänge farbig markiert.

### v1.28.0 – Neuer Look, Schritt 1: Farben, Schrift, Symbole
- Neue Farbpalette «Studio» (dunkel, Mint als Akzent für «jetzt / aktiv / Hauptaktion», Orange für Bass, Blau für Keys); helles Thema passend angeglichen.
- Schriften Inter (Text) und JetBrains Mono (Akkorde, Zeiten) lokal in `vendor/fonts/` (SIL OFL 1.1, Lizenz in `vendor/fonts/LICENSE.txt`), offline zwischengespeichert – keine neue externe Quelle.
- Reiter als Unterstrich statt Kacheln, aktive Knöpfe getönt statt vollflächig, Abschnittstitel in Akkordblättern im Akzent.
- Einheitliche Strich-Symbole statt Emojis (Menü, Wach, Lexikon, Mehr, Keyboard-Setup, Schliessen) und App-Logo in der Seitenleiste.

### v1.27.0 – Keyboard-Vorlagen geräteübergreifend
- Keyboard-Vorlagen werden jetzt mit den übrigen Daten synchronisiert (Drive, mehrere Geräte) statt nur im Browser. Gelöschte Vorlagen bleiben über Löschmarken gelöscht.
- Vorhandene Vorlagen vom Browser werden beim ersten Start automatisch übernommen.

### v1.26.0 – Keyboard-Setup: Mixer, Halbton, Anschlag, MIDI-Filter, Vorlagen
- **Mixer:** Gesamtregler je Setup (wirkt auf alle Klänge, Zonen- und Klangregler bleiben erhalten); Lautstärke je Klang in jeder Zone.
- **Halbton** je Zone (−12 bis +12), zusätzlich zur Oktavlage.
- **Anschlagbereich** je Zone (min–max): leise Begleitung, laute Bassstimme.
- **Stummschalten** einzelner Klänge im Auftritt («Klänge ein/aus»-Leiste), ohne den Setup-Wechsel.
- **Setup-Wechsel ohne Abbruch:** Gehaltene Töne klingen beim Wechsel weiter aus.
- **MIDI:** Kanalfilter je Setup, Sustain-Pedal je Setup abschaltbar, Program Change wählt das Setup (0 = Setup 1).
- **Vorlagen:** Setup auf diesem Gerät als Vorlage speichern und in anderen Songs einfügen.
- Editor: Zonen-Tabelle ab 1100 px als Karten.

### v1.25.2 – Keyboard-Setup: Latenz, Layout, bessere Klänge
- **Latenz:** Samples des aktiven Setups werden beim Aktivieren und bei jedem Setup-Wechsel vorab geladen. Ist ein Sample noch nicht da, spielt ein Synth-Ersatz sofort. Der Audio-Kontext nutzt «interaktive» Latenz; die ungefähre Audio-Latenz steht in der Statuszeile.
- **Layout:** Zonen-Tabelle auf schmalen Geräten als Karten, grössere Bedienelemente, Lautstärke als Prozentwert.
- **Klänge:** Streicher (VSCO 2 CE, gehaltenes Vibrato) und Bass gezupft (VSCO 2 CE, Kontrabass) als Samples, beide CC0. Chor, E-Piano und Hammond bleiben Synthese.
- **Lizenznennung:** Die Lizenzen der Klänge stehen in der Seitenleiste; Details in `samples/*/LICENSE.txt`.

### v1.25.1 – Einklopfen mit Einzähler
- «Einklopfen» startet den Song nicht mehr sofort: Zuerst erscheint die Bedienung mit der Akkordfolge, dann «▶ Start mit Einzähler» (oder Leertaste). Die App zählt einen Takt ein (4 Schläge im Song-Tempo, ohne BPM-Angabe mit 100 BPM), danach beginnt der Song. Während des Einzählens zählen Tipps noch nicht. Neu auch «Abbrechen».

### v1.25.0 – Neue Klänge ohne Samples
- Neu für Setups und Layer: **E-Piano**, **Wurlitzer**, **Synth-Bass**, **Bass gezupft**, **Strings** und **Chor**. Sie entstehen per Synthese im Browser: keine Audiodateien, keine Lizenzfragen, kaum Speicherplatz.
- Neu: **Hammond Jazz** und **Hammond hell** als Registrierungs-Presets. Die Hammond wie bisher folgt den Registerzügen des Sound-Setups.
- Die Klänge sind Ausgangspunkte: Klangfarbe und Lautstärke müssen nach Gehör angepasst werden (Werte im Block «SYNTH» und «HAM_PRESET»).
- Bestehende Setups, die «Synth-Bass» oder «Strings» verwenden, nutzen beim Übernehmen die neuen Klänge.

### v1.24.0 – Keyboard-Setup: Setups, Zonen, Layer, MIDI
- Neu im Song (Sound-Setup, Button «Keyboard-Setup bearbeiten») und im Auftrittsmodus (Leiste unter dem Song-Kopf): mehrere **Setups pro Song** (z. B. Strophe, Refrain, Solo), mit ‹ › umschalten, ohne den Song zu verlassen.
- **Zonen** mit Bereich Von–Bis, Oktavlage (−2 … +2) und Lautstärke. Überlappende Zonen schichten sich.
- **Layer:** pro Zone beliebig viele Klänge (Klavier, Orgel, Hammond) gleichzeitig.
- **MIDI-Eingang** über Web MIDI (Chrome auf Android und Desktop; auf iPhone/iPad nicht verfügbar). «Klang & MIDI» startet den Klang und verbindet die Geräte. Sustain-Pedal (CC 64) und Panic (CC 123) werden unterstützt.
- Tastatur zum Testen im Auftrittsmodus: A W S E D F T G Z H U J K (ab C3), Pfeiltasten wechseln Songs.
- Bestehende Songs werden automatisch übernommen: Split, Links und Rechts ergeben das erste Setup «Standard».
### v1.23.2 – Zeitleiste immer fixiert
- Die Karte «Akkord-Zeitleiste» bleibt jetzt immer oben stehen, auch solange noch keine Wechsel eingeklopft sind (Hinweistext gekürzt).

### v1.23.1 – Zeitleiste bleibt oben
- Die Akkord-Zeitleiste bleibt beim Scrollen oben fixiert (unter den Tabs); Akkorde und Liedtext scrollen darunter durch. Am Handy ist sie dabei kompakter (ohne Überschrift, kleinere Klaviatur); bei sehr wenig Höhe (Handy quer) scrollt sie normal mit. Das mitlaufende Akkordraster hält die aktuelle Zeile unterhalb der Zeitleiste sichtbar.

### v1.23.0 – Akkord-Zeitleiste (wie Chordify)
- Neue Karte oben im Tab «Noten»: Die Akkorde laufen zur Musik mit – aktueller Akkord gross, die nächsten zwei daneben, Fortschrittsbalken bis zum nächsten Wechsel und der Griff auf der Mini-Klaviatur (links Bass, rechts Voicing). Darunter alle Wechsel als Leiste zum Antippen (springt zur Stelle). Transponieren gilt auch hier.
- «Einklopfen»: Song abspielen und bei jedem Akkordwechsel tippen (oder Leertaste). Die Akkordfolge kommt aus dem Akkordblatt (Wiederholungen wie «x4» ausgeschrieben); weicht der Song ab, den richtigen Akkord antippen. Rückgängig, Zurückspulen ersetzt spätere Wechsel; 0,1 s Tipp-Verzögerung wird abgezogen.
- «Bearbeiten»: Zeit und Akkord pro Wechsel ändern, «⟲ jetzt» auf die aktuelle Position setzen, ▶ ab 1 s davor anhören, einfügen, löschen, alle ±0,1 s verschieben und am Takt-Raster (BPM + «1 tippen») einrasten.
- Die Zeitleiste gehört zum Song und wird mit Drive abgeglichen; sie gilt für Original und Stems. Automatische Akkord-Erkennung aus der Audiodatei folgt als Versuch.

### v1.22.0 – Keys-Stem
- Im Tab «Audio» gibt es neben dem Bass-Stem eine eigene Spur «Keys-Stem» (laden, aus Drive, An/Aus, Lautstärke, ▶ allein abspielen, automatisch in Drive gesichert, Offline-Kopie) und in der Schnellwahl «Nur Keys».

### v1.21.1 – Blatt-Typ «Keys»
- Der Blatt-Typ «Klaviernoten» heisst jetzt «Keys» (gilt für alle Keyboard-Sounds). Bestehende Blätter behalten ihren Typ und zeigen automatisch die neue Bezeichnung.

### v1.21.0 – Offline-Auswahl für alle Geräte; zuletzt geöffnete Songs offline
- «⤓ Offline» bei einer Liste gilt jetzt für alle Geräte (wird mit Drive abgeglichen): z. B. am PC die Setliste vorbereiten und offline markieren – das Tablet lädt die Audiodateien beim nächsten Abgleich von selbst. Eine bisher nur auf einem Gerät gesetzte Wahl wird einmalig übernommen.
- Zusätzlich sind alle Songs offline, die in den letzten 14 Tagen auf irgendeinem Gerät geöffnet wurden (auch im Auftrittsmodus).
- Im Menü («⋯ Mehr») steht der Gesamtstand für dieses Gerät (Songs vollständig, Grösse, noch zu laden).
- **Fehler behoben:** Reine Änderungen an Listen (ohne gleichzeitige Song-Änderung) wurden beim Abgleich nicht erkannt und darum nicht übertragen.
- Nur im Code und in den automatischen Tests geprüft, nicht am echten Gerät.

### v1.20.0 – Offline-Kopie pro Liste
- In einer Liste (z. B. der Setliste) gibt es den Schalter «⤓ Offline». Ist er an, lädt die App alle in Drive gesicherten Audiodateien der Songs dieser Liste auf dieses Gerät und hält sie aktuell: nach jedem Abgleich, beim Start und sobald das Internet zurückkommt – auch für neu hinzugefügte Songs oder ersetzte Dateien.
- Unter der Liste steht der Stand, z. B. «8 von 10 Songs vollständig · 240 MB», während des Ladens mit Fortschritt; Dateien, die nur auf einem anderen Gerät liegen (nicht in Drive gesichert), werden gemeldet. In der Listenübersicht sind Offline-Listen mit «⤓ offline» markiert.
- Die Wahl gilt pro Gerät (eigener Speicherschlüssel, getrennt von den anderen Apps). Beim Einschalten bittet die App den Browser, den Speicher nicht automatisch zu leeren. Notenblätter, Akkorde und Songdaten waren schon bisher auf jedem Gerät offline verfügbar.
- **Fehler behoben:** Eigene Listen (Setlisten) wurden seit v1.3.0 nicht nach Drive übertragen und blieben auf dem Gerät, auf dem sie angelegt wurden. Jetzt werden sie mit Drive abgeglichen; beim ersten Abgleich werden die Listen aller Geräte zusammengeführt (pro Liste gilt der neuere Stand).
- Nur im Code und in den automatischen Tests geprüft, nicht am echten Gerät.

### v1.19.0 – Netzstatus-Anzeige
- Kleine Pille oben (Seitenleiste; am Handy/schmal auch im Song-Kopf, dort bei sehr schmalem Bildschirm nur als farbiger Punkt): grün «Online», wenn Internet erreichbar ist, rot «Offline», wenn nicht. Geprüft mit einer echten Anfrage an Google alle 15 s und beim Wechsel des Netzes/beim Zurückkehren in die App – nicht nur mit dem WLAN-Status des Geräts (WLAN ohne Internet zeigt also «Offline»). Hotspot und Heim-WLAN kann der Browser nicht unterscheiden.
- Wird die Verbindung wieder erreichbar und sind lokale Änderungen offen, gleicht die App einmal automatisch mit Drive ab.
- Nur im Code und in den automatischen Tests geprüft, nicht am echten Gerät.

### v1.18.0 – Anmeldung stört beim Üben nicht mehr
- Ein Tippen öffnet kein Google-Fenster mehr, solange ein Song/Blatt offen ist, der Auftrittsmodus läuft oder Wiedergabe/Bass läuft; Anmelden dann nur über «Anmelden»/Hinweis, in der Songliste weiter beim nächsten Tipp
- Stille Erneuerung der Anmeldung beginnt früher (15 statt 5 Minuten vor Ablauf) und versucht es nach einem Fehlschlag schneller erneut
- Änderungen bleiben in der Zwischenzeit lokal gesichert und werden nach der Anmeldung abgeglichen (wie in der Gesangs-App v2.63.0)

### v1.17.7 – Auftrittsmodus am Tablet quer kompakt
- Die kompakte Darstellung des Auftrittsmodus (schmale Kopfzeile mit ‹ ›, keine Zusatzzeilen, kleine Blätterleiste, keine grossen Knöpfe unten) gilt jetzt auch für Tablets im Querformat – die Doppelseite wird deutlich grösser.

### v1.17.6 – Robuster Start
- Schlägt das Wiederherstellen des zuletzt offenen Songs fehl, startet die App auf der Startseite statt hängen zu bleiben.
- Bei einem Startfehler erscheint statt eines weissen Bildschirms eine Notseite mit «Neu laden» und «Ohne letzten Stand starten»; der Fehler wird beim nächsten Start kurz angezeigt. Updates kommen auch nach einem Startfehler an (Service Worker wird trotzdem registriert).

### v1.17.5 – YouTube-Anmeldung für Premium in der App
- Beim ersten «▶ In der App» fragt die App einmal pro Gerät nach der YouTube-Anmeldung: «Bei YouTube anmelden ↗» öffnet die Google-Anmeldung für YouTube im selben Browser (neuer Tab), «Bin schon angemeldet» oder «Später». Unter jedem Video gibt es zusätzlich den Knopf «Bei YouTube anmelden ↗».
- Hintergrund: Der eingebettete Player kennt nur die YouTube-Anmeldung des Browsers (Cookies), nicht die Drive-Anmeldung der App. Ob die Anmeldung wirkt, kann die App nicht erkennen; in Safari (iPhone/iPad) werden die nötigen Cookies blockiert.

### v1.17.4 – Audio: ohne Erklärtexte
- Bei «Original», «Bass-Stem» und «Ohne Bass» stehen keine ergänzenden Erklärungen mehr; angezeigt werden nur noch Dateiname und Grösse, sobald eine Datei geladen ist.

### v1.17.3 – Notenblätter: überall «Seitenbreite» als Standard
- Notenblätter öffnen auf allen Geräten mit «Seitenbreite» – jetzt auch in der Doppelseite (Tablet/PC quer), bisher dort «Ganze Seite». Einmalig werden alle bisher gemerkten «Ganze Seite»-Einstellungen zurückgesetzt; danach merkt sich die App eine Umstellung wieder pro Blatt.

### v1.17.2 – Auftrittsmodus am Handy quer
- Bei wenig Höhe (Handy im Querformat) ist der Auftrittsmodus kompakt: eine schmale Kopfzeile mit ‹ › zum Songwechsel, keine Zusatzzeilen (Interpret, Sound, Ablauf) und keine grossen Knöpfe unten; die Blätterleiste des Notenblatts ist klein. So bleibt fast die ganze Höhe für die Seiten.

### v1.17.1 – Auftrittsmodus: Akkordblatt als A4-Seiten; Liedtext ausblendbar
- Im Auftrittsmodus wird das Akkordblatt auf Seiten im Format A4 (Hochformat) verteilt, so gross wie der Bildschirm erlaubt. Eine Seite steht in der Mitte; bei mehreren Seiten erscheinen zwei nebeneinander (Doppelseite). Am Handy im Hochformat eine Seite nach der anderen.
- Blättern wie bei Notenblättern (Wischen, Pfeiltasten, Bild↑/↓, Pedal); nach der letzten Seite folgt der nächste Song, zurück landet man auf der letzten Seite des vorherigen. Seitenzahl unten rechts. A−/A+ ändert die Schrift, die Seiten werden neu aufgeteilt.
- Abschnittstitel bleiben beim folgenden Block (nie allein am Seitenende). Behebt auch den links abgeschnittenen Rand.
- «Akkorde / Lyrics bearbeiten» öffnet einen grossen Bearbeitungsdialog (mit Anleitung, Quelle und Status); das Eingabefeld ist sonst nicht mehr sichtbar. Der Knopf «Aus Zwischenablage einfügen» und der UG-Hinweis sind entfernt – einfach ins Feld einfügen.
- Sobald die Akkorde von Hand angepasst werden, verschwinden Quellenangabe und Status («Akkorde ungeprüft/geprüft») – auch im Auftrittsmodus. Ein späterer Akkord-Import zeigt sie wieder an.
- Knopf «Text» (bei Akkordblättern mit Liedtext, im Tab «Noten» und im Auftrittsmodus): blendet den Text aus und zeigt nur die Akkorde, nochmals tippen blendet ihn wieder ein. Gilt für alle Songs und wird abgeglichen.

### v1.17.0 – Akkordblätter im Stil von Ultimate Guitar
- Im Tab «Noten» lassen sich Akkordblätter im UG-Format einfügen (Akkordzeile über Textzeile, Abschnitte wie `[Verse 1]`): Die Akkorde stehen wie bei UG über der richtigen Silbe, farbig, antippbar (Töne) und transponierbar. Am Handy bricht eine lange Zeile um, ohne die Zuordnung zu verlieren.
- Knopf «Aus Zwischenablage einfügen» unter «Akkorde bearbeiten»; `[ch]`/`[tab]`-Markierungen aus UG-Kopien werden entfernt, «x4» am Zeilenende gilt als Wiederholung.
- Bassline-Vorschlag, Abschnitte und Ablaufplan nutzen die Akkorde aus solchen Blättern ebenfalls.
- Das Blatt wird nur lokal und im eigenen Drive gespeichert (nicht im App-Code); bitte nur für den eigenen Gebrauch.

### v1.16.0 – Weitermachen, wo man war; Audio direkt abspielen; automatisch in Drive
- Audio: Jede geladene Datei hat in der Liste einen eigenen ▶-Knopf – spielt sie direkt (allein) ab, nochmals tippen = Pause. «An/Aus» und Lautstärke bleiben fürs Mischen.
- Neu geladene Audiodateien werden bei verbundenem Google Drive automatisch beim nächsten Abgleich in Drive gesichert und sind so auf anderen Geräten verfügbar (Notenblätter wurden schon bisher automatisch gesichert). Der lange Hinweistext unter den Audiodateien ist entfernt.
- Wird die App im Hintergrund vom Handy beendet (häufig bei wenig Speicher, z. B. mit offenen PDFs oder nach dem Wechsel zu YouTube/Ultimate Guitar), startet sie wieder im selben Song, im selben Tab, mit dem offenen Notenblatt auf derselben Seite und an derselben Scrollposition (bis 12 Stunden danach).
- Neue App-Versionen laden nur noch automatisch neu, wenn kein Song offen ist; sonst erscheint der Hinweis zum Antippen. Auch dann geht es danach an derselben Stelle weiter.

### v1.15.1 – Videos: Meine Links oben, mit Vorschaubild; Player nur im Audio-Tab offen
- «Meine Links» stehen jetzt zuoberst (nach Spotify), vor Referenzvideo und Vorschlägen.
- Links werden wie die Vorschläge mit Mini-Vorschaubild, Titel und Kanal angezeigt, ohne die YouTube-Adresse. Andere Links zeigen die Website.
- Klarere Knöpfe: «▶ In der App» spielt das Video hier ab, «In YouTube ↗» öffnet es in YouTube (App oder Website). Gilt auch für die Vorschläge.
- Player unten: im Tab «Audio» aufgeklappt, in allen anderen Tabs eingeklappt. Von Hand umschalten geht weiterhin, gilt bis zum nächsten Tabwechsel.

### v1.15.0 – Bildschirm dauerhaft wach halten
- Neuer Knopf «☀︎ Wach» unten in der Seitenleiste (und wie bisher bei den Akkorden): hält den Bildschirm an, solange die App offen und sichtbar ist. Die Einstellung gilt pro Gerät und wird nicht abgeglichen.
- Standard: an auf Handy und Tablet (Touch als Hauptbedienung), aus am PC. Im Auftrittsmodus bleibt der Bildschirm immer an.
- Nach dem Zurückwechseln in die App wird das Wachhalten automatisch erneuert (der Browser hebt es beim Verlassen auf).

### v1.14.0 – Ultimate-Guitar-Link pro Song
- Pro Song lässt sich der eigene Ultimate-Guitar-Link hinterlegen (z. B. die «Official»-Version aus dem Pro-Abo): «UG-Link hinterlegen» unter dem Akkordraster oder im Song-Dialog. Danach öffnet «Ultimate Guitar öffnen ↗» die Seite direkt – am Handy mit installierter App in der Ultimate-Guitar-App (sofern das Gerät UG-Links der App zuordnet). Im Auftrittsmodus Knopf «UG ↗». Ohne Link: «Auf Ultimate Guitar suchen».
- Inhalte von UG werden nicht in die App kopiert oder eingebettet (Login/Abo bei UG); für eine Offline-Kopie im eigenen Gebrauch kann ein Blatt als PDF unter «Blätter» abgelegt werden.

### v1.13.0 – Bassline kleiner/einstellbar und mitverfolgbar, Player einklappbar
- **Bassline-Noten:** standardmässig deutlich kleiner (mehr Takte pro Zeile, kleinere Überschrift); mit A−/A+ in der Karte «Linke Hand · Bassline» frei einstellbar (gemerkt).
- **Bassline mitverfolgen:** Beim «Bass anhören» wird die aktuelle Note farbig markiert (bei Bedarf ins Bild gescrollt). Note antippen = ab dieser Note abspielen (blau markiert, «Start ab Takt n»; «von vorne» setzt zurück) – auch mit «Wiederholen».
- **Player einklappen:** Knopf ▾ oben am Player klappt ihn auf eine schmale Leiste (Play, Zeit, Position) zusammen, ▴ klappt wieder auf; der Zustand wird gemerkt.

### v1.12.0 – Drum-Groove, Ablaufplan, Probennotizen
- **Drum-Groove** (Player → «Tempo»): synthetisches Schlagzeug im Songtempo zum Üben der linken Hand auf die Bassdrum – Rock (Achtel), Rock treibend, Ballade (Halftime), Blues-Shuffle, Country (Train-Beat), Four-on-the-Floor, Soul/Funk; Stil pro Song gemerkt, eigene Lautstärke. Folgt dem Takt-Raster, wenn eine Aufnahme mit Raster läuft; sonst frei nach BPM × Tempo %.
- **Ablauf** (Tab «Noten»): Songteile in Reihenfolge mit Takten, Dynamik (leise/mittel/voll), Rolle der rechten Hand (Akkorde, Fläche, Stabs, Hook/Riff, Fills, Solo, Pause) und Notiz; dazu «Einzählen» und «Schluss». «Aus Akkordblatt» übernimmt die Abschnitte. Mit Takt-Raster läuft das Akkordraster dem Ablauf nach (aktueller Teil markiert). Im Auftrittsmodus als farbige Leiste sichtbar.
- **Probennotizen** (Tab «Info»): datierte Notizen pro Song, abhakbar; im Auftrittsmodus mit «✎» direkt notieren (Zahl = offene Notizen). In geöffneten Listen zeigt ✎n offene Punkte.

### v1.11.0 – Seitenleiste wie Gesangs-App: fixierte Fusszeile, Reiter, Filter, kompakte Einträge
- **Fusszeile fixiert:** «♫ Akkord-Lexikon», Hell/Dunkel, «⋯ Mehr» und die Version stehen immer unten; nur die Song-Einträge scrollen.
- **Reiter «Songs» / «Listen»:** Songs mit Suche und Filterzeile – Sortierung (Titel A–Z, Interpret A–Z, zuletzt geändert, gemerkt), Interpret-Filter, ★ nur Favoriten. Listen als Übersicht (Name, Anzahl) mit «+ Neue Liste»; in einer Liste «‹ Listen» zurück und die Werkzeuge (Reihenfolge, Songs wählen, Teilen/PDF, Umbenennen, Löschen, ▶ Auftritt).
- **Kompakter:** Seitenleiste etwas breiter (360 px), Song-Einträge kleiner (Titel/Interpret einzeilig, kleinere Schrift), aktiver Song farbig markiert. Gilt auch für die Liste am Handy.

### v1.10.0 – Seitenleiste wie in der Gesangs-App, Doppelseite ganz
- **Seitenleiste:** Auf breiten Bildschirmen (ab 900 px: Desktop, Tablet quer) bleibt die Songliste mit Suche, Favoriten und Listen immer links sichtbar; der geöffnete Song ist markiert. Unten: «♫ Akkord-Lexikon», Hell/Dunkel und «⋯ Mehr» (Daten, Sicherungen, Google Drive, Spotify, Hinweise) – darunter die App-Version. Am Handy ist die Liste die Startseite; im Song öffnet ☰ die Seitenleiste als Schublade (damit ist «Mehr» auch im Song erreichbar).
- **Zwei-Seiten-Ansicht:** beide Seiten jetzt standardmässig ganz sichtbar (wie Gesangs-App, «Ganze Seiten»); per Knopf auf Seitenbreite umstellbar, pro Blatt gemerkt. Einzelseite weiterhin Seitenbreite als Standard.

### v1.9.1 – Ansicht pro Blatt gemerkt
- Standard ist «Lesen» + Seitenbreite – jetzt auch im Auftrittsmodus. Stellst du bei einem Blatt um, merkt sich die App das **für dieses Blatt** (im Auftrittsmodus separat); andere Blätter starten weiter in Seitenbreite. Alte, blattübergreifend gespeicherte Einstellungen (vor v1.9.0) werden ignoriert.

### v1.9.0 – Notenblätter: Seitenbreite als Standard, Zwei-Seiten-Ansicht
- Hochgeladene Blätter öffnen immer im Modus «Lesen» und in **Seitenbreite** (vorher wurde die zuletzt gewählte Ansicht gemerkt). Im Auftrittsmodus weiterhin ganze Seite, damit beim Spielen nichts gescrollt werden muss. Umschalten wie bisher per Knopf.
- **Zwei Seiten nebeneinander** (Knopf ▯▯, wie in der Gesangs-App): im Querformat (Tablet quer, Desktop) Seiten paarweise 1–2, 3–4 …; Blättern springt um zwei Seiten, Notizen sind auf beiden Seiten sichtbar. Beim Zeichnen (Stift/Marker/Radierer) automatisch einseitig. Die Einstellung wird gemerkt und gilt auch im Auftrittsmodus.

### v1.8.2 – Akkorde auf Tablet und Desktop kleiner
- Standardgrösse der Akkorde in der Song-Ansicht und im Auftrittsmodus ab 600 px Breite um zwei A−-Stufen verkleinert (×0,7). Handy unverändert (v1.8.1); A−/A+ wie bisher.

### v1.8.1 – Akkorde am Handy kompakter
- In der Akkordansicht und im Auftrittsmodus sind Schrift, Kacheln, Abstände und Abschnittstitel unter 600 px Breite deutlich kleiner (Auftrittsmodus ca. ⅓ kleiner). Mit A−/A+ lässt sich weiter verkleinern (bis 50 %) oder vergrössern.

### v1.8.0 – Akkorde anhören (Klavier, Orgel, Gitarre, Hammond)
- **▶ im Akkord-Lexikon** (pro Zeile), im Antipp-Fenster eines Akkords und auf den Voicing-Karten: Der Akkord erklingt zuerst zusammen, danach die Töne einzeln aufsteigend (Arpeggio abschaltbar).
- **Vier Klänge** (im Lexikon wählbar, gemerkt): **Klavier** – Samples «Salamander Grand Piano V3» (CC BY 3.0, wie in der Gesangs-App); **Orgel (leise)** – echte Pfeifenorgel, leise Registrierung (VSCO 2 CE, CC0, wie Notator «Orgel – sanft»); **Gitarre** – gezupfte Saite (Karplus-Strong, wie Gesangs-App); **Hammond** – Synthese nach Registerzügen (Standard 888000000, im Song die Registerzüge aus dem Sound-Setup), mit Perkussion, Tastenklick und Chorus-Vibrato.
- Samples (`samples/piano`, `samples/organ`, je mit LICENSE.txt) werden erst beim ersten Anhören geladen und danach offline zwischengespeichert.

### v1.7.0 – Akkord-Lexikon, Töne direkt an den Akkorden
- **Akkord-Lexikon** (Symbol ♫ in der Kopfzeile der Songliste, Link unter dem Akkordraster): alle gängigen Akkordtypen – Dur, Moll, Powerchord, vermindert, übermässig, sus2/sus4, 6, m6, 7, maj7, m7, m(maj7), halbvermindert (m7♭5), vermindert-sept (dim7), 7sus4, add9, 6/9, 9, m9, maj9, 7♭9, 7♯9, 11, m11, 13 – mit Tönen, Aufbau (1 ♭3 5 …), alternativen Schreibweisen und Klaviatur (Zeile antippen). Grundton frei wählbar (auch ♯/♭).
- **Töne an den Akkord-Kacheln:** Mit der Maus auf einen Akkord zeigen = Tooltip mit den Tönen (z. B. «C: C E G»); antippen = kleines Fenster mit Tönen, Aufbau und Klaviatur (nochmals tippen oder daneben schliesst). Funktioniert auch transponiert und bei Folgen ohne Taktstriche.
- Töne werden nach Stufen geschrieben (E♭-Moll = E♭ G♭ B♭, C°7 enthält B𝄫); dieselbe Akkordtabelle nutzen Voicing-Hilfe und Bassline-Vorschlag. «6/9» wird nicht mehr als Slash-Akkord missverstanden.

### v1.6.0 – Setlist teilen/PDF, Song aus Spotify-Link, Dateien aus Drive, Tonhöhe des Playbacks
- **Teilen / PDF** (bei gewählter Liste): Setlist als Text teilen (Teilen-Menü des Handys bzw. Zwischenablage) oder als Druckansicht – im Druckdialog «Als PDF speichern». Wählbar: Tonart (wie angezeigt, inkl. Transponieren), BPM, Sound-Setup, Notizen, Akkordblätter anhängen (je Song eine Seite).
- **Song aus Spotify-Link:** Im Song-Dialog Spotify-Link einfügen → «Übernehmen» füllt Titel und Interpret (braucht Spotify-Zugangsdaten); der Link wird als bestätigter Spotify-Titel gespeichert.
- **Aus Drive wählen:** Audiodateien (pro Slot «Aus Drive») und Notenblätter («Aus Drive wählen», mehrere auf einmal) direkt aus deiner Drive-Ablage übernehmen; die Auswahl startet in «04_Band/Audio & Stems» bzw. «04_Band/Noten & Tabs». Technisch: Google-Dateiauswahl (Picker) – gibt der App genau die gewählten Dateien frei, Scope bleibt `drive.file`. **Voraussetzung:** Im Google-Cloud-Projekt muss die «Google Picker API» aktiviert und für den Browser-Schlüssel erlaubt sein.
- **Tonhöhe Audio** (Player → «Tempo»): Playback in Halbtönen verschieben (−12 … +12), unabhängig vom Tempo; «= Akkorde» übernimmt die Transposition der Akkordanzeige. Läuft als AudioWorklet (`pitch-worklet.js`) in Echtzeit – Klang für Übezwecke gut, leichte Artefakte möglich.

### v1.5.0 – Sound-Setup, Voicing-Hilfe, Bassline-Vorschlag
- **Sound-Setup pro Song** (Tab «Noten»): Split-Punkt, Sound links/rechts (mit Vorschlagsliste), Orgel-Registerzüge (9 Ziffern 0–8, als Balken dargestellt) und Sound-Notizen. Erscheint im Auftrittsmodus gross unter dem Titel.
- **Griffe · Voicing-Hilfe:** Jeder Akkord des Songs einmal auf einer Mini-Klaviatur – rechte Hand als Umkehrung mit möglichst kleinen Wegen zum vorherigen Akkord (Voice Leading, Lage F3–C6), linke Hand Grundton bzw. Basston bei Slash-Akkorden. Folgt dem Transponieren. Akkorde mit unbekanntem Zusatz werden genannt statt falsch dargestellt.
- **Bassline-Vorschlag:** Unter «Bassline bearbeiten» aus den Akkorden eine Bassline erzeugen – Stile Rock-Achtel, Grundton–Quinte, Country «Boom-Chick», Blues-Shuffle, Walking. Ergibt ABC im Bassschlüssel (Lage E2–D#3, Akkordsymbole über den Noten, Abschnitte als Kommentar), sofort anhörbar. Generiert, keine Transkription – als Startpunkt; vorhandene Bassline wird nur nach Rückfrage ersetzt.

### v1.4.0 – Takt-Raster, Abschnitts-Loops, Metronom im Songtakt, mitlaufendes Akkordraster
- **Takt-Raster** (Player → «Tempo»): Beim Abspielen auf eine «1» tippen («1 tippen»). Das erste Tippen legt Takt 1 fest (am besten die erste «1» des Songs); weiteres Tippen auf irgendeine «1» korrigiert nur die Phase. Feinjustierung ◀ ▶ (20 ms), Taktart 4/4 · 3/4 · 6/4. Grundlage ist die BPM-Angabe des Songs.
- **Abschnitte:** «+ Abschnitt» setzt an der aktuellen Stelle eine Marke (mit Raster auf den Takt gerundet; Namen aus dem Akkordblatt oder Intro/Strophe/Refrain/…). Antippen springt hin, ⟲ spielt den Abschnitt in Schleife (bis zum nächsten Abschnitt bzw. Songende), ✎ zum Umbenennen, Verschieben, Löschen.
- **Metronom im Songtakt:** Mit Raster und geladenem Audio klickt das Metronom genau auf den Schlägen des Songs (auch bei reduziertem Tempo), Betonung auf der 1. Ohne Raster wie bisher frei nach BPM.
- **Mitlaufendes Akkordraster:** Der aktuelle Takt wird im Akkordraster hervorgehoben und bei Bedarf ins Bild gescrollt; Anzeige «Takt n · Abschnitt». Mit Abschnittsmarken wird der passende Abschnitt im Akkordblatt gesucht (auch Strophe = Verse, Refrain = Chorus) – so stimmt es auch, wenn das Blatt jeden Abschnitt nur einmal aufführt. Ohne Marken läuft es linear über die ausgeschriebenen Takte (Wiederholungen mitgezählt). Funktioniert für Akkordzeilen mit Taktstrichen «|»; «Mitlaufen» lässt sich ausschalten.

### v1.3.1 – Favoriten-Stern korrigiert
- Ein Favorit zeigte einen farbigen Kasten statt des Sterns (allgemeiner «aktiv»-Knopfstil griff). Jetzt nur noch ein gelber, ausgefüllter Stern ★ – in der Übersicht und in der Song-Ansicht, hell und dunkel.

### v1.3.0 – Eigene Listen, Favoriten, kompakte Übersicht
- **Listen:** Statt der festen Status «Setlist»/«To Do» gibt es frei anlegbare Listen («+ Liste»). Pro Liste: Songs wählen (Häkchen-Auswahl mit Filter), Reihenfolge (Ziehen, ▲/▼, ✕ zum Entfernen), Umbenennen, Liste löschen (Songs bleiben). Ein Song kann in mehreren Listen stehen; im Song-Dialog per Häkchen. Der Auftrittsmodus spielt die gewählte Liste (sonst die erste). Bisherige Daten werden automatisch zu den Listen «Setlist» und «To Do» (gleiche Reihenfolge).
- **Favoriten:** Stern ☆/★ in der Übersicht und in der Song-Ansicht, Filter «★ Favoriten» (wie in der Gesangs-App).
- **Übersicht:** Zwei Zeilen pro Titel (Titel / Interpret); BPM, Tonart, Akkord-Status, Spotify usw. stehen nur noch in der Song-Ansicht.
- **Sync:** Listen werden pro Liste nach dem neueren Stand abgeglichen, gelöschte Listen als Löschmarke. Datenformat SCHEMA 4 (abwärtskompatibel).

### v1.2.2 – Transponieren auch ohne Taktstriche, YouTube mit Premium
- **Akkorde:** Akkordfolgen ohne Taktstriche (z. B. «A – D/F# G – D/F# A (x2)», so bei vielen recherchierten Songs) werden jetzt als einzelne Akkorde erkannt, transponiert und als Kacheln angezeigt; vorher galten sie als Abschnittstitel und blieben unverändert. Hinweise wie «Über Verse-Folge» oder «(wiederholen)» bleiben normaler Text.
- **YouTube:** Einbettung über youtube.com statt youtube-nocookie.com, damit die Anmeldung im Browser (YouTube Premium, werbefrei) gilt. Zusätzlich Knopf «In YouTube öffnen» unter jedem Video – öffnet die YouTube-App, falls der Browser die Anmeldung in Einbettungen blockiert.

### v1.2.1 – Automatisch mit Drive verbunden, Suchfeld ohne Autofill, kompakter am Handy
- **Drive:** Ist auf demselben Gerät/Browser die Gesangs-App angemeldet, verbindet sich der Band-Trainer jetzt still und automatisch mit demselben Konto (gleicher Ursprung, gleicher OAuth-Client) – ohne Tippen. Das Google-Skript wird immer schon beim Start geladen, damit «Mit Google Drive verbinden» das Fenster direkt im ersten Tipp öffnet (vorher teils vom Popup-Blocker geschluckt → mehrfaches Tippen nötig). Konto-Hinweis aus der Gesangs-App wird mitbenutzt. Nach «Abmelden» im Band-Trainer wird nicht mehr automatisch verbunden.
- **Suchfeld:** Der Browser hat dort gespeicherte Zugangsdaten (Spotify-Client-ID) eingefüllt, auch nach dem Löschen wieder. Das Suchfeld ist jetzt für Autofill gesperrt (erst beim Antippen beschreibbar, Eingaben ohne Fokus werden ignoriert); das Spotify-Secret-Feld ist kein Passwortfeld mehr, damit der Browser es nicht als Login speichert.
- **Song-Ansicht:** Die Reiter (Noten, Blätter, Audio, Videos, Info) bleiben beim Scrollen oben sichtbar.
- **Handy:** Schrift, Knöpfe, Karten und Listeneinträge kompakter (unter 600 px Breite).
- **Guide-Videos:** Vorschläge getrennt in «Piano / Keyboard» und «Bass», kleinere Vorschaubilder, Titel max. zwei Zeilen, kompakte Knöpfe (Verwerfen als ✕); Spotify-Player in kompakter Höhe.

### v1.2.0 – Spotify pro Song, Akkorde vorbelegt, «+ Song» gut sichtbar
- **Spotify:** Jeder Song (auch neu angelegte oder umbenannte) wird automatisch mit dem passenden Spotify-Titel verknüpft – nur wenn Interpret und Titel passen (Abkürzungen wie «CCR», Zusätze wie «Remaster» werden erkannt), sonst bleibt der Song ohne Link. Automatische Treffer sind «Vorschlag» und lassen sich übernehmen, neu suchen oder entfernen. Spotify-Player im Tab «Videos», Badge «Spotify» in der Liste, Link auch von Hand einfügbar.
- **Zugangsdaten:** Client-Credentials wie in der Gesangs-App. Auf demselben Gerät/Browser werden die dort gespeicherten Spotify-Zugangsdaten mitbenutzt (gleicher Ursprung `krohnoshub.github.io`); sonst unter «Daten & Einstellungen → Spotify» eintragen (nur lokal gespeichert, nie im Code oder in Drive).
- **Akkorde vorbelegt:** Für 19 der 23 Songs sind recherchierte Akkordfolgen pro Abschnitt hinterlegt (keine Texte, auf klingende Tonart umgerechnet, Quelle verlinkt, Status «ungeprüft»). Bestehende Geräte erhalten sie einmalig für Songs mit leerem Akkordfeld; vorhandene eigene Akkorde bleiben unverändert.
- **«+ Song»** zusätzlich oben in der Kopfzeile der Songliste; der Knopf unten rechts heisst jetzt «+ Neuer Song».

### v1.1.0 – Notenblätter (PDF/Scan), Abschnitte in Akkorden, Quellen-Links, Akkord-Import (16.11.2026)
- Neu: Tab «Blätter» – mehrere PDFs oder Bilder (Scan/Foto) pro Song mit Bezeichnung und Typ; Anzeige über pdf.js (lokal in `vendor/`, offline), Blättern per Wischen/Tasten, Zoom, Seitenbreite/ganze Seite. Viewer und Zeichnen aus der Gesangs-App übernommen und reduziert.
- Neu: Freihand-Notizen auf den Blättern (Stift, Marker, Radierer, Rückgängig), pro Seite gespeichert.
- Neu: Drive-Abgleich der Blätter in den Unterordner «Notenblätter» (automatisch hoch und auf anderen Geräten herunter), Notizen als JSON neben der Datei; Merge pro Blatt nach Änderungszeit wie bei den Stems, Löschungen als Löschmarken.
- Neu: Auftrittsmodus zeigt wahlweise das Akkordraster oder ein Notenblatt; Tasten/Wischen blättern erst die Seiten, dann zum nächsten Song.
- Neu: Akkordfeld mit Abschnitten (`[Intro]`, `[Verse]`) und Wiederholungen (`(x4)`); Abschnitte hervorgehoben, im Auftrittsmodus gross. Transponieren unverändert.
- Neu: pro Song «Akkord-Quelle» (URL) und Status «ungeprüft / geprüft» als Badge.
- Neu: «Akkorde importieren (JSON)» mit unscharfer Zuordnung über Titel + Interpret und Vorschau; überschreibt nur Tonart, Akkorde, Quelle und Status.
- Neu: Suchlinks zu Hooktheory TheoryTab, Musicnotes und Sheet Music Direct (Google-Suche mit `site:`), Hinweis zum Urheberrecht.
- Technik: Datenformat `SCHEMA` 3 (neue Felder `sheets`, `stageSheet`, `chordSource`, `chordStatus`; abwärtskompatibel). CSP um `'wasm-unsafe-eval'` ergänzt (nur WebAssembly für die Bild-Decoder von pdf.js, kein JS-`eval`); Service Worker hält pdf.js vorab bereit (`vendor/` jetzt ca. 3,5 MB).

### v1.0.0 – Erste einsatzbereite Version (16.11.2026)
- Aus dem Prototyp 0.1.0: Songliste (23 Songs + Demo), Player mit bis zu drei Stems, Tempo/Loop/Metronom/Einzähler, Akkordraster, Bassline in ABC mit Notenbild und Wiedergabe, YouTube-Einbettung, Link-Liste, Suchlinks, Export/Import.
- Neu: PWA mit Service Worker (Offline-Start, abcjs lokal in `vendor/`), strenge CSP ohne Inline-Handler.
- Neu: Google-Drive-Sync (`drive.file`): Ordner «Band-Trainer» mit `library.json`, «Stems» und «Backups»; Merge pro Song nach Änderungszeit, Löschmarken, offline-first, stille Re-Anmeldung, tägliche Sicherung (14 Stück) mit Wiederherstellen.
- Neu: Stems pro Slot «In Drive sichern» / «Aus Drive laden».
- Neu: Guide-Video-Vorschläge über die YouTube Data API (übernehmen/verwerfen).
- Neu: Setlist-Reihenfolge (Ziehen oder ▲/▼) und Auftrittsmodus (Vollbild, Wischen/Tasten, Bildschirm wach).
- Neu: Transponieren der Akkordanzeige pro Song (inkl. Notenbild und Bass-Wiedergabe).
- «Waiting for the Thunder» (Blackberry Smoke) und «Have You Ever Seen the Rain» (CCR) sind bestätigt – Hinweis «Angabe prüfen» entfernt.
