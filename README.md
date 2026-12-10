# Mr Claudio's Assistant

A small always-on-top Electron window for macOS that shows the state of your Claude Code sessions, so you know when one needs you.

The window looks like a departure board: a warm black board, a dot-matrix glow behind Claudio in the header's status color, and mono lettering for labels. Each session row starts with a status tile showing a short code and how long it has been in that status, like `RUN 3m`:

| Tile | Color | Status | Meaning |
| --- | --- | --- | --- |
| `LATE` | Red | waiting | Claude has been waiting for you for more than 10 minutes (the code blinks) |
| `WAIT` | Orange | waiting | Claude asked a question or needs a permission |
| `DONE` | Yellow | finished | Claude finished a turn you haven't looked at yet (for up to 5 minutes) |
| `RUN` | Green | running | Claude is working (a light sweeps along the tile's bottom) |
| `STOP` | Grey | ended | You interrupted it |
| `IDLE` | Grey | ended | Nothing to do |

Hover a tile for the full status, like "Needs you · 3 min".

A waiting session shows how long it has waited and, for a permission prompt, what Claude needs, like "Claude needs your permission to use Bash". A permission prompt stays orange until you answer it, even if Claude writes other tool calls meanwhile, and turns green once a tool result lands in the transcript. Other sessions show Claude's latest message, updated while it works. Right after you send a prompt, it shows "You: …" with your prompt until Claude writes its first reply. A session stays green while background agents or commands it started are still working, for up to an hour each, so a dev server left running in the background, or a task that never reports back, doesn't keep it green forever. A task Claude stops with `TaskStop` stops counting right away. A session you interrupt turns grey with a `STOP` tile ("Stopped by you" on hover) until you send a new prompt. Compacting or reopening a session keeps its light as it was. A new session only shows up once you send its first prompt, so a draft you never send never appears.

The header shows one Claudio for each session behind the overall light, up to 5, so two sessions waiting on you show two orange Claudios. When everything is idle, one sleeping Claudio shows however many sessions there are. Thin dividers separate the header and each session, with no card borders. Scoreboard counters under the title count your sessions by status with the same codes as the tiles, like "2 WAIT" and "1 RUN", each number split across the middle like a flip-board, or say "All quiet". A finished session has a ✓ button left of the arrow (Open) that dismisses it, turning it grey without opening it. Sessions that need you (waiting or finished) get a solid, glowing tile, and the header's divider pulses orange while one waits. Cards fade in when a session appears, fade out when it's archived or goes away, and slide into place when a session moves to another status group. Archived sessions are hidden until you click "Show archived" at the bottom. A desktop session counts as archived if any of the desktop app's session files says so; archive those in the desktop app. Terminal sessions have no desktop archive, so hovering one shows an archive button left of Open (on an archived one it unarchives). The first click turns it into a red "Archive?" button, and a second click confirms; it goes back after 4 seconds or when the mouse leaves the row. This only hides the session in the assistant, saved in `sessions.json`, and sending that session a new prompt brings it back. `/btw` side questions are always hidden, because they show inside the session you asked them from.

Desktop and terminal sessions share one list, and each row says "Desktop" or "Terminal", from the app it was last used from. The arrow button on each row (Open) resumes any session, terminal ones included, in the Claude desktop app.

The window sits in a corner of the screen and pops up (without taking focus) when a session turns orange or yellow. It has no title bar: drag it by the header, and hover the top-left corner to show the close and minimize buttons. When you let go, it snaps to the nearest corner of that display, and it opens there next time (saved in `window.json`, next to `sessions.json`). The chevron button on the header collapses the window into a one-line bar, staying in its corner: one Claudio, a count per status chip (hover a chip for its label) and the two buttons, with the title hidden and the window only as wide as that line. The close and minimize buttons are hidden while collapsed, so the whole bar drags; expand to use them. Click the chevron again to expand. The arrow button under it opens the first session in the list in Claude, collapsed or not. The window remembers whether it was collapsed.

The sliders button left of the chevron opens the settings menu (hidden while collapsed). "Always on top" keeps the window above other windows and on every desktop, and is on by default. "Follow the cursor" moves the window, in the same corner, to the display your pointer is on each time you switch desktops, and is off by default. Both are saved in `window.json`. "Restart assistant" relaunches the window. Click outside the menu or press Escape to close it.

The settings menu also checks for a new version. The server runs `git fetch` at start and every 30 minutes and counts the commits on this folder's GitHub branch that are not here yet. While there are none, the menu shows "Check for updates", which runs the check right away and answers "Up to date ✓" (or "Couldn't reach GitHub"). When there are some, that button is replaced by a Claude-colored "Update · N new commits" button. Clicking it opens a new Claude Code session in this folder with an update prompt already typed in. The prompt names this folder and runs every command there, so it still updates the running copy when the new session starts in a worktree. It checks for local changes first, then `git pull --ff-only`, `pnpm install`, `pnpm test`, restart the assistant and summarize what changed. Nothing runs until you send that prompt.

## Reply from the window

Click a session's card to open a popover beside the window, on the side facing the middle of the screen. It shows Claude's full latest response (or your latest prompt, until Claude replies) on a cream printout with a torn top edge, and lets you answer without switching apps:

- **Reply:** type and press Enter (Shift+Enter for a new line). The text lands in the session as if you typed it there. While Claude is still working, it sends as soon as Claude finishes.
- **Question picker:** when Claude asks with its options picker, the options show as numbered buttons. Click one (or press its number), or type your own answer. Several questions get a "Send answers" button.
- **Permission prompts** only get an "Approve in Claude ↗" link: approvals stay inside Claude.

Esc, a click elsewhere, or sending closes the popover.

Replying needs the `mr-claudio-bridge` add-on in `addon/session-bridge/` loaded in each session (see [Load the reply add-on](#load-the-reply-add-on)). Every second it asks the assistant's server for a queued answer for its own session, then types it with `$.prompt.submit`, or, while a question picker is open, answers the picker itself. A session without the add-on still shows its latest response in the popover, but the reply box stays off.

Any program on this Mac that can reach `127.0.0.1:4317` can queue an answer for a session this way, the same trust the hook endpoint already has.

## Ticket board

A session started with `/zero-to-shipped` shows as a ticket: its key, five stage bars and its pull requests.

| Stage | Starts when the session |
| --- | --- |
| Design | runs `/zero-to-shipped` (setup, ticket, `grill-me`, brainstorming, writing plans or plan mode) |
| Build | runs `superpowers:executing-plans` or `superpowers:subagent-driven-development`, or edits code outside the design skills and plan mode |
| Review | runs `ship-it`, `simplify`, `look-for-bugs` or `code-review` |
| Ship | runs `open-nice-pr` |
| Feedback | runs `review-pr-comments`, gets its first Auto-fix event, or has a pull request |

- The skill names for each stage live in `stage-skills.mjs`. On a machine with other skills, add their names to the right stage there and change nothing else. Keep the five stage keys, since the window shows those five bars.
- Stages only move forward. Finished stages are dark green, and the current one takes the session's light color.
- The ticket key comes from the git branch (`dev/abc-123-search` becomes `ABC-123`), falling back to the `/zero-to-shipped` arguments, `initialize-worktree` or `getJiraIssue`.
- PR numbers and the Auto-fix tag come from the Claude desktop app's session file. Once a ticket has a pull request, Ship is done and Feedback is current, with or without Auto-fix. When every PR is merged, all bars fill and the ticket shows "Merged".

## How it works

- `hook.mjs` is a Claude Code hook. It receives each hook event on stdin and posts it to the local server.
- `server.mjs` runs on `http://127.0.0.1:4317`. It keeps session state, serves the UI from `public/index.html`, exposes `GET /api/state`, and pushes every change to the window over `GET /api/stream`.
- The server watches `~/.claude/projects` and updates a session's preview as soon as its transcript changes.
- State is saved to `~/Library/Application Support/Mr Claudio Session Assistant/sessions.json`. After a restart, a saved session is kept unless its transcript got a newer message while the app was down.
- On startup, `transcript-scan.mjs` reads the transcripts in `~/.claude/projects` so sessions show up before any hook fires. It reads every session the Claude desktop app still lists (not archived, not a scheduled run), plus any other transcript from the last 24 hours.
- `desktop-metadata.mjs` reads the Claude desktop app's session files for titles, archived state and pull requests. It caches each file's fields until the file changes.
- `transcript-scan.mjs` also works out ticket progress and pending background agents and commands from the transcript.
- `session-state.mjs` holds the status rules. `main.mjs` is the Electron entry point.
- `reply-bridge.mjs` holds queued answers and open question pickers for the popover and the add-on; `public/popover.html` is the popover, and `public/theme.css` the colors both pages share.

## Requirements

- macOS
- Node 20+
- pnpm (`corepack enable` if it's missing)

## Install

```bash
pnpm install
pnpm test
```

Electron downloads its binary the first time you run `pnpm start`.

## Add the hooks

Add these entries to `~/.claude/settings.json` under `hooks`, using the absolute path of this folder. Append them next to any hooks you already have.

```json
{
  "hooks": {
    "SessionStart": [{ "hooks": [{ "type": "command", "command": "node /path/to/mr-claudios-assistant/hook.mjs SessionStart" }] }],
    "UserPromptSubmit": [{ "hooks": [{ "type": "command", "command": "node /path/to/mr-claudios-assistant/hook.mjs UserPromptSubmit" }] }],
    "Stop": [{ "hooks": [{ "type": "command", "command": "node /path/to/mr-claudios-assistant/hook.mjs Stop" }] }],
    "Notification": [{ "hooks": [{ "type": "command", "command": "node /path/to/mr-claudios-assistant/hook.mjs Notification" }] }],
    "SessionEnd": [{ "hooks": [{ "type": "command", "command": "node /path/to/mr-claudios-assistant/hook.mjs SessionEnd" }] }]
  }
}
```

Restart your Claude Code sessions afterwards, because hooks load when a session starts.

## Load the reply add-on

To reply from the popover, load the add-on in `addon/session-bridge/` in every session by adding its absolute path to the `env` block of `~/.claude/settings.json` (create the block if it isn't there):

```json
{
  "env": {
    "CLAUDE_CODE_PLUGIN_DIRS": "/path/to/mr-claudios-assistant/addon/session-bridge"
  }
}
```

If `CLAUDE_CODE_PLUGIN_DIRS` already names other folders, add this one separated by a `:`. Sessions load it when they start, so restart the ones already open.

## Run

```bash
pnpm start
```

Check it's up:

```bash
curl http://127.0.0.1:4317/api/state
```

To stop it:

```bash
kill $(lsof -ti tcp:4317 -sTCP:LISTEN)
```

Keep `-sTCP:LISTEN`: sessions with the reply add-on keep a connection open to the port, and without it the command would kill them too.

## Launcher

`start-assistant.sh` stops any running copy and starts a fresh one in the background, logging to `/tmp/session-assistant-electron.log`. Edit the node path and folder path in it to match your machine.

To launch it from the Dock or Finder, create an Automator **Application** with one **Run Shell Script** action that calls the script, and save it wherever you like. You can paste `assets/app-icon.png` onto it in Finder's Get Info window to give it the app icon.

## Configuration

- `SESSION_ASSISTANT_PORT` changes the port that `hook.mjs` and `server.mjs` use. `main.mjs` always loads port 4317, so change it there too.
- `SESSION_ASSISTANT_DEBUG=1` makes `hook.mjs` append every hook payload to `hook-payloads.jsonl`. It's off by default because the payloads include your prompts. Set it in the `env` block of `~/.claude/settings.json` to turn it on.

## Files not in the repo

- `hook-payloads.jsonl`, the debug log, is ignored because it holds your prompts.
- The Automator `.app` is machine-specific, so it's ignored too.

## Previews

`preview/` has standalone HTML pages for the mascot's states and hat options.
