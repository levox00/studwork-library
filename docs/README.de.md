![Studwork Library für Codex und Claude Code](banner.svg)

[Website](https://studwork-harness.vercel.app/) · [Windows-App](https://studwork-harness.vercel.app/#download) · [Bibliothek](https://studwork-harness.vercel.app/library/) · [English](../README.md)

Mit Studwork entwickelst du Roblox-Spiele gemeinsam mit KI-Agenten. Das Plugin verbindet Codex und Claude Code mit der öffentlichen Bibliothek. Du kannst es auch ohne die Windows-App nutzen.

## Installation

Du brauchst [Node.js ab Version 22](https://nodejs.org/de/download), Git und einen aktuellen Client.

**Codex**

```sh
codex plugin marketplace add levox00/studwork-library
codex plugin add studwork-library@studwork
```

**Claude Code**

```sh
claude plugin marketplace add levox00/studwork-library
claude plugin install studwork-library@studwork
```

Alternativ kannst du [das ZIP herunterladen](https://studwork-harness.vercel.app/api/library?action=plugin-zip). Entpacke auch die versteckten Ordner. Ersetze in der ersten Zeile den Repository-Namen durch `./` und führe beide Befehle im entpackten Ordner aus. Behalte den Ordner anschließend.

## Thumbnail Lab und Playtest Lab

Ab Version 1.1 einmal neu über OAuth anmelden und die zusätzlichen Lab-Rechte bestätigen. Eine bisherige Bibliotheksfreigabe gilt weiterhin nur für die Bibliothek.

- „Lade dieses Bild im [Thumbnail Lab](https://studwork-harness.vercel.app/lab/) als 16:9 hoch.“ Für lokale Bilder bis 15 MB den Bildausschnitt im Browser prüfen. Alternativ ein Bild per öffentlichem Roblox-Link auswählen.
- „Trage dieses Spiel im [Playtest Lab](https://studwork-harness.vercel.app/lab/?mode=playtest) ein.“ Ein öffentlicher Roblox-Link reicht. Die Place-Datei bleibt unverändert.
- „Vergleiche meine Thumbnails und zeig mir die Klickrate und die Anzahl der Einblendungen als Tabelle.“ Die Gesamtquote zählt alle Klicks und Einblendungen zusammen.
- „Fasse die Ergebnisse meiner Playtests zusammen.“ Der Lab-Timer erfasst Starts, Rückkehr nach mindestens fünf Minuten und Abbrüche. Er misst keine tatsächliche Spielzeit in Roblox. Alte Bewertungen zählen zum Durchschnitt, auch wenn ihre Verteilung unbekannt ist.

Der Agent darf neue Einträge vorbereiten. Du bestätigst die Veröffentlichung im Browser. Das Plugin darf eigene Statistiken lesen und keine Lab-Einträge bewerten, ersetzen oder löschen.

## Erster Chat

1. Öffne einen neuen Chat. Schreibe „Verbinde mich mit Studwork“.
2. Öffne den Link auf demselben Rechner und bestätige den Bibliothekszugriff. Beide Clients teilen die Anmeldung im selben Benutzerkonto.
3. Probiere „Suche Skills für Roblox-Updates“ oder „Zeige meine veröffentlichten Assets“.

Downloads landen als ZIP in jeweils einem neuen Ordner unter `~/Downloads/Studwork`. Prüfe den Inhalt vor der Verwendung.

**Beiträge sind öffentlich.** Du wählst die Dateien selbst im Browser aus und bestätigst die Veröffentlichung. Skills brauchen eine `SKILL.md`, Rollen eine `ROLE.md`. Für Vaults wählst du ein ZIP-, RAR- oder 7z-Archiv mit Markdown. Assets können beispielsweise PNG-, GLB- oder RBXM-Dateien sein.

Anmelde- und Upload-Links gelten fünf Minuten. Halte den Chat währenddessen offen. Die OAuth-Tokens liegen im Benutzerprofil im Klartext unter `~/.studwork-library/session.json`. Teile diese Datei niemals. Mit `library_logout` meldest du beide Clients ab. Der Zugriff lässt sich auch in der Geräteverwaltung von Studwork widerrufen.
