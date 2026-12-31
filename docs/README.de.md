![StudAgent Library für Codex und Claude Code](banner.svg)

[Website](https://studagents.app/) · [Windows-App](https://studagents.app/#download) · [Bibliothek](https://studagents.app/library/) · [English](../README.md)

Mit StudAgent entwickelst du Roblox-Spiele gemeinsam mit KI-Agenten. Das Plugin verbindet Codex und Claude Code mit der öffentlichen Bibliothek. Du kannst es auch ohne die Windows-App nutzen.

## Updates

Ab 1.5.3 genügt **„Update StudAgent“** in Codex oder Claude Code. Mit **„Gibt es ein Update für das StudAgent-Plugin?“** prüfst du nur die Version. In Claude Code funktioniert auch `/studagent-library:update`. Die KI aktualisiert das Plugin im aktuellen Client und prüft die installierte Version. Starte den Client anschließend neu.

Bei einer GitHub-Installation von 1.5.2 brauchst du einmalig die beiden Befehle für deinen Client.

```sh
codex plugin marketplace upgrade studagent
codex plugin add studagent-library@studagent
```

```sh
claude plugin marketplace update studagent
claude plugin update studagent-library@studagent
```

Bei einer ZIP-Installation lade das aktuelle Archiv herunter und entpacke es in einen neuen Ordner. Ein lokaler Ordner wird beim Aktualisieren des Git-Marketplace nicht ersetzt.

## Installation

Beim Wechsel von Studwork Library zuerst das alte Plugin deaktivieren, dann den neuen Marketplace installieren und einen neuen Chat starten. Verbinde **studagent-account** in Codex und nutze **library_login** für lokale Übertragungen. Melde dich ausschließlich auf [studagents.app](https://studagents.app/) an.

Du brauchst [Node.js ab Version 22](https://nodejs.org/de/download), Git und einen aktuellen Client.

**Codex**

```sh
codex plugin marketplace add levox00/studagent-library
codex plugin add studagent-library@studagent
```

**Claude Code**

```sh
claude plugin marketplace add levox00/studagent-library
claude plugin install studagent-library@studagent
```

Alternativ kannst du [das ZIP herunterladen](https://github.com/levox00/studagent-library/releases/latest/download/studagent-library.zip). Entpacke auch die versteckten Ordner. Ersetze in der ersten Zeile den Repository-Namen durch `./` und führe beide Befehle im entpackten Ordner aus. Behalte den Ordner anschließend.

## Eigene Beiträge verwalten

Unter [Meine Beiträge](https://studagents.app/library/?sort=mine) kannst du eigene Skills, Rollen, Vaults und Assets bearbeiten oder endgültig löschen. Im Plugin verbindest du dein Konto dafür einmal neu über „Verbinde StudAgent lokal“. Vorhandene Anmeldungen behalten ihre bisherigen Berechtigungen.

Mit `library_edit` kannst du Titel, Beschreibung und Dateien sowie unterstützte Vorschaubilder ändern. Ohne neue Dateiauswahl bleibt das Paket erhalten. Neue Dateien ersetzen das ganze Paket. Änderungen sind sofort öffentlich und werden erneut zur Prüfung vorgelegt. Das bisherige Prüfsiegel entfällt. Mit `library_delete` löschst du einen ausdrücklich ausgewählten Beitrag.

## Thumbnail Lab und Playtest Lab

In Version 1.5.3 akzeptierst du beim Anmelden einmalig die [Nutzungsbedingungen](https://studagents.app/terms/). Die Codex-Kontoverbindung ist schreibgeschützt. Für Dateiübertragungen und Lab-Veröffentlichungen verbindest du das Plugin lokal.

- „Lade dieses Bild im [Thumbnail Lab](https://studagents.app/lab/) als 16:9 hoch.“ Das Plugin schneidet lokale Bilder bis 15 MB und 24 Megapixel mittig zu. Alternativ ein Bild per öffentlichem Roblox-Link auswählen.
- „Trage dieses Spiel im [Playtest Lab](https://studagents.app/lab/?mode=playtest) ein.“ Ein öffentlicher Roblox-Link reicht. Die Place-Datei bleibt unverändert.
- „Vergleiche meine Thumbnails und zeig mir die Klickrate und die Anzahl der Einblendungen als Tabelle.“ Die Gesamtquote zählt alle Klicks und Einblendungen zusammen.
- „Fasse die Ergebnisse meiner Playtests zusammen.“ Der Lab-Timer erfasst Starts, Rückkehr nach mindestens fünf Minuten und Abbrüche. Er misst keine tatsächliche Spielzeit in Roblox. Alte Bewertungen zählen zum Durchschnitt, auch wenn ihre Verteilung unbekannt ist.

Verbinde StudAgent einmal neu lokal, damit das Plugin deine Lab-Einträge verwalten darf. Mit `library_lab_status` siehst du Einträge, freie Plätze, Guthaben und Fristen. Über `library_lab_edit` kannst du Spiele oder Bilder ersetzen und lokale Bilder umbenennen. Nur beim Umbenennen bleibt die Statistik erhalten. `library_lab_delete` entfernt Eintrag und Statistik. Bewertungen sind im Plugin gesperrt.

Free erlaubt zwei reguläre Bilder je Format mit 30 Sekunden Wartezeit, Premium zehn ohne Wartezeit. Für Playtests hat Free einen Platz, Premium zehn. Die 24 Stunden Wartezeit je Spielplatz gelten in beiden Tarifen, auch nach dem Löschen. Das Plugin nutzt Guthaben nur auf ausdrücklichen Wunsch.

## Erster Chat

1. Öffne einen neuen Chat. Schreibe „Verbinde mich mit StudAgent“.
2. Öffne den Link auf demselben Rechner und bestätige den Bibliothekszugriff. Beide Clients teilen die Anmeldung im selben Benutzerkonto.
3. Probiere „Suche Skills für Roblox-Updates“ oder „Zeige meine veröffentlichten Assets“.

Downloads landen als ZIP in jeweils einem neuen Ordner unter `~/Downloads/StudAgent`. Prüfe den Inhalt vor der Verwendung.

**Beiträge sind öffentlich.** Bestätige bei Aufforderung Dateiauswahl, Rechte und Lizenzen im lokalen Browserfenster. Lade keine privaten Daten oder Zugangsdaten hoch. Skills brauchen eine `SKILL.md`, Rollen eine `ROLE.md`. Für Vaults wählst du ein ZIP-, RAR- oder 7z-Archiv mit Markdown. Assets können beispielsweise PNG-, GLB- oder RBXM-Dateien sein.

Links zur Anmeldung und Dateiauswahl gelten fünf Minuten. Halte den Chat währenddessen offen. Die OAuth-Tokens liegen im Benutzerprofil im Klartext unter `~/.studwork-library/session.json`. Teile diese Datei niemals. Mit `library_logout` meldest du beide Clients ab. Der Zugriff lässt sich auch in der Geräteverwaltung von StudAgent widerrufen.
