![StudAgent Library for Codex and Claude Code](docs/banner.svg)

<p align="center">
  <a href="https://studagents.app/">StudAgent for Windows</a> ·
  <a href="https://studagents.app/library/">Community library</a> ·
  <a href="https://studagents.app/library/#plugins">Install plugin</a> ·
  <a href="https://github.com/levox00/studagent-library/releases/latest">Latest release</a> ·
  <a href="docs/README.de.md">Deutsch</a>
</p>

**Find, download and publish Roblox project resources from your coding agent.** StudAgent Library connects Codex and Claude Code to the same community collection of skills, roles, vaults and assets.

[StudAgent](https://studagents.app/) is a Windows workspace for building Roblox experiences with AI agents. [Take a tour](https://studagents.app/demo/) or [get the desktop app](https://studagents.app/#download). This plugin also works on its own with a StudAgent account.

## Updates

From 1.5.3, ask **“Update StudAgent”** in Codex or Claude Code. To check without installing, ask **“Is there a StudAgent plugin update?”** Claude Code also supports `/studagent-library:update`. The assistant checks the official GitHub release, updates this plugin in the current client and verifies the installed version. Restart the client to load the new version.

For GitHub installations of 1.5.2, run the matching pair once to get the update command.

```sh
codex plugin marketplace upgrade studagent
codex plugin add studagent-library@studagent
```

```sh
claude plugin marketplace update studagent
claude plugin update studagent-library@studagent
```

For ZIP installations, download the latest ZIP and extract it to a new folder. Git marketplace refreshes do not update a local folder.

## Quick start

Upgrading from Studwork Library? Disable the old plugin first, install the renamed marketplace below and start a new chat. Reconnect **studagent-account** in Codex and use **library_login** for local transfers. Sign in only at [studagents.app](https://studagents.app/).

Install [Node.js 22 or later](https://nodejs.org/en/download), Git and a current version of your preferred client. Run **one** of the following command pairs in a terminal.

### Codex

```sh
codex plugin marketplace add levox00/studagent-library
codex plugin add studagent-library@studagent
```

### Claude Code

```sh
claude plugin marketplace add levox00/studagent-library
claude plugin install studagent-library@studagent
```

Start a new chat and ask **“Connect me to StudAgent Library.”** Open the sign-in link on the same computer and approve access in your browser. Both clients share the session under your local user account.

<details>
<summary>Install from ZIP instead</summary>

[Download the plugin ZIP](https://github.com/levox00/studagent-library/releases/latest/download/studagent-library.zip). Extract it with hidden folders intact. From the directory containing `.agents` and `.claude-plugin`, replace `levox00/studagent-library` in the first command with `./`. Run the second command unchanged. Keep the extracted directory in place.

</details>

## Thumbnail Lab and Playtest Lab

Replacement resets statistics. A title-only edit on a local thumbnail preserves them. Free has two regular images per format with a 30-second cooldown per format. Premium has ten per format without a wait. Playtest slots (Free 1, Premium 10) have a 24-hour wait per slot on both plans. Deletion does not shorten it. The plugin spends a credit only on explicit request.

Version **1.5.3** uses [account terms](https://studagents.app/terms/) for public uploads. Accept them once when signing in. The Codex account connection is read-only. Connect locally for file transfers and Lab publishing. Reconnect locally once to manage your own Lab posts. Library changes go public immediately and return to the moderation queue. The verification badge is cleared until a moderator approves the change.

- [Thumbnail Lab](https://studagents.app/lab/) accepts a selected local PNG, JPEG, WebP or AVIF up to 15 MB, or artwork from a public Roblox game link. Choose 16:9 or 1:1. The plugin center-crops selected files automatically (up to 24 megapixels).
- [Playtest Lab](https://studagents.app/lab/?mode=playtest) lists a public Roblox game URL. It does not publish a place file or modify your game.
- Ask for **your own** individual results, a selection of IDs or all entries. The plugin returns structured data for a comparison table and a short summary. Combined CTR uses total clicks divided by total impressions. Lab starts and returns measure the test timer, not verified Roblox playtime. Historical scores still count toward the average even when a distribution is unavailable.

## Try it in chat

| Goal | Example prompt |
| --- | --- |
| Thumbnail | “Add this image to Thumbnail Lab as a 16:9 thumbnail.” |
| Playtest | “List this public Roblox game in Playtest Lab.” |
| Compare thumbnails | “Compare my three latest thumbnails by CTR, sample size and recent performance.” |
| Review tests | “Summarize my playtest starts, five-minute returns, completion and ratings.” |
| Discover | “Search StudAgent for skills that help me plan a Roblox game update.” |
| Compare | “Show me the authors, versions and warnings for those results.” |
| Download | “Download that version as a ZIP and tell me where you saved it.” |
| Publish | “Help me share my NPC design notes as a new vault.” |
| Manage | “List my published assets on StudAgent.” |

Downloads go into a new folder under `~/Downloads/StudAgent`. Review the contents before installing or running anything. The plugin never executes downloaded packages.

**Uploads are public.** Your agent prepares a title, description and category. When prompted, choose your files and confirm rights and licenses in the local picker. Never include private data or credentials. Use edit for updates to existing entries. Existing account limits apply.

| Category | What to select |
| --- | --- |
| Skill | A folder containing `SKILL.md` |
| Role | A folder containing `ROLE.md` |
| Vault | One ZIP, 7z or RAR archive with Markdown notes |
| Asset | Supported project files such as PNG, GLB or RBXM |

## How it works

The plugin bundles a local [Model Context Protocol](https://modelcontextprotocol.io/) server and a [skill](plugins/studagent-library/skills/studagent-library/SKILL.md). The server uses Node.js built-ins. There is no separate npm install.

| Tools | Purpose |
| --- | --- |
| `library_login`, `library_status`, `library_logout` | Connect, check or revoke the shared session |
| `library_search` | Search by phrase, category, item ID or ownership |
| `library_download` | Save a confirmed version and return its path and SHA-256 digest |
| `library_thumbnail_upload` | Publish a local image or Roblox artwork and submit it to Thumbnail Lab |
| `library_playtest_upload` | Publish a public game listing for Playtest Lab |
| `library_lab_status` | Check your posts, slots, credits and wait times |
| `library_lab_edit` | Replace a game or image, or rename a local thumbnail |
| `library_lab_delete` | Remove the selected entry and its statistics |
| `library_analytics` | Return weighted totals and per-entry metrics for one or more of your uploads |
| `library_edit` | Change the title, description, files or supported preview of your own library post. Omit files to keep them. A selection replaces the entire package. |
| `library_delete` | Permanently delete a specific library post you own |
| `library_upload`, `library_upload_status` | Publish selected files and get its final link |

### Privacy and troubleshooting

- OAuth uses PKCE and a loopback callback. Access covers the library, new Lab posts and your own Lab metrics. With Lab management enabled, you can replace or remove your own Lab entries. Voting and rating remain unavailable. Your private StudAgent chats, teams and projects are outside the plugin's scope.
- Tokens are stored in plaintext in `~/.studwork-library/session.json` in your user profile. Keep this file private. Never share it in chat, logs or a repository.
- Sign-in and file picker links expire after five minutes. Keep the chat running and open the link on the same machine as the plugin. Request a new link if needed.
- Ask the agent to sign out of StudAgent to disconnect both clients. You can also revoke access in StudAgent's device settings.
- If tools are missing, check that Node.js is on your PATH, then start a new chat. See the [Codex plugin guide](https://developers.openai.com/plugins/build/plugins) and [Claude Code plugin guide](https://code.claude.com/docs/en/discover-plugins).

[Report a bug](https://github.com/levox00/studagent-library/issues) with your client, operating system and plugin version. Remove account data, private files and sign-in links first.
