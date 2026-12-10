# Showdown Suite + NCP Calc Auto-Import + VGC Multi Calc Auto-Import

Setup instructions come first, then documentation for every feature. The documentation is also in a separate file, DOCUMENTATION.md.

# Setup

This covers getting all three userscripts installed and configured.

## Prerequisites

You need a userscript manager. **[Violentmonkey](https://violentmonkey.github.io/)** is recommended and is what all three scripts were built and tested against. They may work on Tampermonkey or other managers too, but that hasn't been verified.

There are three scripts. The suite is the main one, and the other two are companions that let its Calc+Copy button bring your Pokémon into a damage calc:

- **`showdown-suite.user.js`** runs on Pokemon Showdown itself (music player, QoL shortcuts, teambuilder folders, battle/replay tools, rainbow menu buttons).
- **`ncp-calc-auto-import.user.js`** runs on the NCP VGC Damage Calculator site. It imports a set when you click the "NCP Calc+Copy" button that the suite adds inside Teambuilder.
- **`multicalc-auto-import.user.js`** runs on VGC Multi Calc. It imports your team when you click "Multi Calc+Copy", the button you get in place of NCP Calc+Copy after picking VGC Multi Calc under Options → Teambuilder → **Damage calc**.

You only need the companion for the calc you use, though having both installed is fine. Without it, Calc+Copy still opens the calc, but your Pokémon don't come over.

## Installing a script

**Easiest:** click on the `.user.js` file in this repo, then open it in "raw" form. Violentmonkey will detect it and show an install prompt.

**Manual fallback:** open the Violentmonkey dashboard → **"+" (Create a new script)** → delete the placeholder template → paste in the full contents of the `.user.js` file → save (Ctrl+S).

Do this once for each script you're installing.

## Configuring Showdown Suite

Everything you'd want to hand-edit is gathered in one `CONFIG` section near the top of the file. Open the script in Violentmonkey's editor to change any of it:

| Setting | What it does |
|---|---|
| `CUSTOM_AVATAR_URL` | Your trainer sprite, shown on the home screen, userbar, and in battle. Point it at any filename from [Showdown's sprite set](https://play.pokemonshowdown.com/sprites/trainers/), or at an image you host yourself. |
| `ALLOWED_ROOMS` | Which rooms show in the room list before you click "Show more rooms". |
| `MUSIC_TRACKS` | A list of direct mp3 URLs for the music player and the Ctrl+Alt+M (Cmd+M on Mac) picker. It starts empty, so only Showdown's default battle music plays until you add tracks. |

**Adding your own music:** `MUSIC_TRACKS` is meant for tracks you host yourself. The **Showdown Music Uploader** tool (in its own folder in this repo, with setup instructions there) converts and cleans up your audio files, uploads them to GitHub and gives you entries to paste straight into the array.

Everything else (Open Team Sheets behavior, auto-copy/close replay, Battle Mode, Teambuilder Mode, quick-links toggle, which damage calc to use, whether OTS Pokepaste exports include Nature) is set in Showdown's **Options** popup once the script is running, and saves automatically.

## Configuring the calc companions

Neither one has settings. Each waits until the suite's Calc+Copy button sends something over, then imports it.

You pick which calc the button goes to in Showdown, under Options → Teambuilder → **Damage calc**. Nerd of Now is the default.

## Verifying it's working

Open your browser console (F12) on Pokemon Showdown. You should see:

```
[Showdown Suite] v1.5.19 (build: newclient-qol28) loaded - Music, QoL, Move to Folder, Battle Update, OTS Pokepaste Modifier, Text Size, Rainbow Buttons.
```

On the NCP calculator's page, you should see:

```
[NCP Auto-Import] v1.2 loaded.
```

On VGC Multi Calc, you should see:

```
[Multi Calc Auto-Import] v1.0 loaded.
```

If one of these messages is missing, the script isn't running on that page. Check that it's enabled in Violentmonkey and that you're on a matching URL (`play.pokemonshowdown.com` or `psim.us` for the suite; `nerd-of-now.github.io` for the NCP script; `vgcmulticalc.com` for the Multi Calc one).

## What everything does

---

## Showdown Suite (Merged)

### Custom Music

- Plays background music once a battle starts, shuffled with no repeats until the whole pool has played. The pool is your `MUSIC_TRACKS` list plus Showdown's battle music.
- Options → Music has a toggle for Showdown's default battle music. You can't turn it off while `MUSIC_TRACKS` is empty, because then there'd be no music at all.
- **Ctrl+Alt+M** (**Cmd+M** on Mac) opens a picker window where you can search tracks by name. **Play** switches to a track, **Loop** keeps replaying it until you pick something else, and **Resume Shuffle** goes back to random.
- Play/Loop change the music right away during a battle. Anywhere else (home screen, teambuilder, between battles), they queue the track for your next battle.
- During a battle, a small "Now Playing" widget below your team-switch buttons shows the track's name.
- With more than one battle open, only one song plays at a time, and Play/Loop and Now Playing go with that song.
- Showdown's special themes (a Koffing nicknamed Dogars, a team with two Ludicolo, official tournament battles) don't replace the song that's playing.
- **Arrow Up / Arrow Down** change the music volume, as long as nothing else has keyboard focus and you're not hovering over a scrollable panel (see Quality of Life below).
- Live percentage labels appear next to the Effects, Music, and Notifications volume sliders in Options.

### Quality of Life

- The news announcement popup closes itself shortly after it appears.
- The popup about IP/proxy locks closes itself too.
- Your last-used format and team come back after a page reload.
- **Backtick (`)** toggles a small cheatsheet listing all the keyboard shortcuts below.
- **Ctrl+Alt+H / B / T / L** (**Cmd+H / B / L** on Mac) jump to Home, Battles, Teambuilder, and Ladder. On Mac, Teambuilder is **Cmd+Option+T**, because Cmd+T opens a new browser tab.
- **Ctrl+Alt+F** (**Cmd+F** on Mac) starts a battle search with your selected format, same as clicking the Battle! button.
- **Left / Right arrow keys** cycle between your open room tabs, as long as you're not typing in a text field or have the volume panel open.
- **Up / Down arrow keys** scroll the panel your cursor is over (room list, chat log, etc.).
- Your custom avatar is applied everywhere: the home screen, the top-right userbar, your name popup, your side of the battle screen, and the Best-of-3 tracker room's side-by-side player display.
- The room list shows only the rooms in `ALLOWED_ROOMS`. "Show more rooms" reveals the full list, and toggling it back hides the extras again.

### Move to Folder

- Adds a **Folder** button in the Teambuilder editor, next to Validate.
- Move any team into a folder (or subfolder, using `/` to nest, e.g. `VGC/2026`) from a picker with per-folder buttons to open, create a subfolder inside, move/reorganize it elsewhere in the hierarchy, or pin it.
- **Pin** moves a folder to the top of the sidebar, above the alphabetical list.
- Folder headers show a breadcrumb trail for nested folders (e.g. "VGC › 2026"). Click any part to jump back up to it.
- The all-teams view puts pinned folders first, then the other folders alphabetically, then a "No Folder" separator with the teams that aren't in a folder.
- Subfolders show indented under their parent in the sidebar.
- The battle team-selector popup (where you choose a team for a match) indents subfolders under their parent instead of showing the full "Parent/Child" path.
- A **LabMaus Team** button next to Folder opens a LabMaus search pre-filled with your team's Pokémon and held items. It finds similar top tournament teams for your format.

### Advanced Teambuilder Search

Adds boolean logic and stat filters to the Pokémon search box in Teambuilder and the Pokédex browser.

- Combine terms with `&&` (and), `||` (or) and `!` (not), and group them with parentheses: `water && !flying`, `(steel || rock) && spe>100`.
- Stat comparisons for any of the six base stats: `spe>100`, `atk>=125`, `def<80`, `spa=90`, etc.
- Mix abilities, types and moves in one expression. `water && fake out` finds Water-types that can learn Fake Out.
- Multi-word ability and move names work as single terms (`clear body`, `fake out`) without needing quotes.
- Type "Mega" or "Gmax" as a separate term to show only those forms: `mega` by itself, or `fire && mega` for Mega Fire-types.
- Clicking one of Showdown's suggestions (a type, ability or move) adds it to your query without searching yet, so you can keep adding terms. Autocomplete works on every term you type, including the ones after the first. Clicking a Pokémon name works as usual.
- Press Enter to commit the whole expression as a filter chip, same as a native Showdown filter.
- A plain search with no special syntax, like a single name, is left to Showdown's regular search.
- Toggle in Options → Teambuilder → **"Use advanced Teambuilder search"** (on by default). Turning it off brings back Showdown's default search.
- **"Hide Pokémon illegal in the current format from advanced search results"** (Options → Teambuilder, off by default): removes anything that's illegal in the format you have selected. Searching `drizzle` in a format where Kyogre is banned won't show Kyogre. It works on plain searches too, and updates when you switch formats.

### Battle Update

- Click any section header in the Options popup to collapse that section, Showdown's built-in sections included. Each one remembers whether you left it open or closed.
- **Open Team Sheets**: Ask each time / Always accept / Always reject.
- **Auto-copy replay link**: copies the replay URL to your clipboard when a battle ends.
- **Auto-close battle after replay is copied**: closes the room a few seconds after the battle ends (long enough to see the result).
- **Close battle after forfeiting**: closes the room when you forfeit (on by default).
- **Teambuilder quick-links**: adds Serebii / MunchStats / LabMaus / Calc+Copy buttons at the left edge of the per-Pokémon editor panel. While it's on, Showdown's Copy/Import-Export/Move/Delete buttons are hidden there to make room. Calc+Copy opens the damage calc you've picked (see **Damage calc** below) with your Pokémon as they are when you click, recent edits included.
- **Damage calc** (in Options → Teambuilder): which calc Calc+Copy and Teambuilder Mode use. Only one can be picked at a time.
  - **Nerd of Now** (default): the button is **NCP Calc+Copy** and sends only the Pokémon you clicked. Needs NCP Calc Auto-Import.
  - **VGC Multi Calc**: the button is **Multi Calc+Copy**, with a Slowking icon. It sends your whole team to Multi Calc's Team vs Many page, with the Pokémon you clicked selected. Needs VGC Multi Calc Auto-Import.
  - Without the matching companion script, the button still opens the calc, but your Pokémon don't come over.
  - Switching calcs while Teambuilder Mode is on closes the old calc tab and opens the new one.
- **Modes** (turning one on turns the others off):
  - **Default Mode**: normal behavior, nothing automated beyond the toggles above.
  - **Battle Mode**: keeps searching for battles in your current format, with a floating widget that tracks your battle/series count and saved replays. A Best-of-3 match counts as one series. It has Pause/Resume/End controls and an Export Replays button that downloads a `.txt` of all saved links.
  - **Teambuilder Mode**: opens Teambuilder, MunchStats and the damage calc you've picked (see **Damage calc** above) in background tabs. MunchStats refreshes when you switch which format you're editing, and an option sets your status to Away when the mode starts.
- Auto-joins the VGC room the first time you log in, if it isn't already open.
- Your room tab order is remembered after you drag tabs around, and restored on reload.
- While you're searching for a battle, a countdown timer appears near the Battle! button. The search cancels when the timer runs out.
- Away/Back buttons in your name popup toggle your online status.
- **F key** (when not typing anywhere) shows a small popup with your Elo, GXE, Glicko rating, and win/loss record for the format you have selected.

### OTS Pokepaste Modifier

Changes what the "Upload to PokePaste (Open Team Sheet)" button in the Teambuilder uploads:

- Mega Pokémon are exported in their base forme, still holding the mega stone.
- If the base forme can't have the mega's ability, you're asked to pick one of the base forme's abilities (or leave it blank for its primary ability).
- Shiny status is left out of OTS exports.
- Nature is included by default. Turn this off in Options → Teambuilder → **"Include Nature in OTS Pokepaste export"** if your tournament uses the older teamsheet convention that doesn't reveal it.
- None of this applies to the regular (non-OTS) "Upload to PokePaste" button.

### Text Size

- **Ctrl+Alt+=** / **Ctrl+Alt+-** (**Cmd+=** / **Cmd+-** on Mac) scale chat and battle-log text up or down in 10% steps (80%–200%).
- **Ctrl+Alt+0** (**Cmd+0** on Mac) resets to 100%.
- A brief on-screen indicator shows the current percentage each time you adjust it.
- Your chosen size is remembered across reloads.
- Buttons and other UI stay their normal size.

### Rainbow Button Colors

- Home screen buttons are recolored in rainbow order: Battle! (red) → Teambuilder (orange) → Ladder (yellow) → Tournaments (green) → Watch a battle (light blue) → Find a user (blue) → Friends (violet) → Info & Resources (magenta).
- Buttons that are disabled before you log in stay grayed out.

---

## NCP Calc Auto-Import

Works together with the "NCP Calc+Copy" button that Showdown Suite adds in Teambuilder (part of the quick-links feature above, shown when Nerd of Now is your damage calc).

- When you click that button, this script receives the set on the calculator's page and imports it as a custom set.
- If a set with the same species and team name already exists, it loads that one without saving a duplicate.
- Either way, the set ends up in the calculator's left panel.

---

## VGC Multi Calc Auto-Import

Works together with the "Multi Calc+Copy" button, which the quick-links show in place of NCP Calc+Copy when VGC Multi Calc is your damage calc.

- Clicking it opens Multi Calc's Team vs Many page, where this script imports your team through Multi Calc's team importer.
- The team is saved in Multi Calc under your Showdown team's name, with the Pokémon you clicked selected. Every click saves a new copy, even if the team is already there.
- Champions teams use Multi Calc's stat point mode. Teams from other formats use EVs.
- A message in the top-right corner of the page tells you whether the import worked. Multi Calc skips the whole team if any Pokémon, move, item or ability isn't in its data, or if a Pokémon's stat points go over 32 in a stat or 66 in total.
