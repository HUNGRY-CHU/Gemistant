# Gemistant (Gemini Vault Assistant)

Obsidian side-view AI assistant powered by the Google Gemini API. Supports **Desktop and Android** (`isDesktopOnly: false`), **Orchestrator + Execution subagent separation**, **token-efficient progressive note reading**, and **pre-edit Diff confirmation**.

## Features

- **Side View Chat (`ItemView`)**: Ask questions about your vault or attach specific notes and folders using `@` autocomplete or the active note shortcut.
- **Conversation History**: Save and resume chats as Markdown files in a configurable vault folder (syncs across Desktop and Mobile).
- **Korean / English UI**: Switch interface language cleanly between English and Korean in plugin settings.
- **Orchestrator & Execution Model Separation (Dual-Model Mode)**:
  - **Orchestrator Model**: Plans tasks, searches metadata, and synthesizes final answers.
  - **Execution Model**: Runs isolated Research and Editor subagents on a faster/lower-cost Gemini model to read bulky note sections and draft surgical edits.
- **Token-Efficient Vault Access**:
  - `list_files` & `search_notes`: Returns paths, tags, and matching line snippets only.
  - `get_note_outline`: Reads headings with line numbers and frontmatter keys from Obsidian's local `MetadataCache`.
  - `read_note`: Reads targeted line ranges (`start_line`–`end_line`).
  - Automatic pruning of older bulky `read_note` / `search_notes` tool outputs across multi-turn conversations.
- **Safe Pre-Edit Diff Preview**:
  - Edits are never written silently. `propose_edit` and `propose_create_note` render an LCS Diff card with **Apply** / **Reject** buttons in both the side view and a dedicated **Main Tab Diff Review** view.
  - Atomic updates via `app.vault.process()` with `baseHash` conflict detection.

## Privacy & External API Notice

This plugin sends your chat prompts, tool outputs (matched snippets, outlines, or note line ranges read during your request), and your Gemini API key directly to the **Google Gemini API** (`https://generativelanguage.googleapis.com`). No third-party intermediary server is used. Your API key is stored locally in the plugin's `data.json`.

## Installation

### Via obisidian community plugin
1. Check community plugin in obisidian app.

### Via BRAT (Recommended for Mobile/Beta Testing)
1. Install the **BRAT** community plugin in Obsidian (Desktop or Android).
2. Add `https://github.com/HUNGRY-CHU/Gemistant` in BRAT settings and enable **Gemistant**.

### Manual Installation
1. Download `main.js`, `manifest.json`, and `styles.css` from the latest GitHub Release.
2. Copy them to `<YourVault>/.obsidian/plugins/gemini-vault-assistant/`.
3. Enable the plugin in **Settings → Community plugins**.

## Development

```bash
npm install
npm run build
```
