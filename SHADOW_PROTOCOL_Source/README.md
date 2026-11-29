# SHADOW PROTOCOL — playable top-down stealth prototype

## Play in a browser
Open `index.html` (the standalone one-file build in the main download is even easier). No engine, dependencies, installation, or server is required.

## Controls
- **WASD / arrow keys** — move
- **Mouse** — aim, **left click** — shoot
- **Space** — fire with automatic nearest-guard targeting (accessible keyboard option)
- **E** — silent takedown when close to a guard *from a shadow*
- **P / Escape** — pause or resume; **R** — restart
- **Shift** — Ghost Dash, unlocked after winning once
- **Touch** — left-hand drag to move, right-hand drag to aim and continuously fire; Dash button after unlock. Landscape recommended.

## Rules actually implemented
1. Each stationary pole has a circular rim with an orbiting lamp. The pole casts a mathematically computed rotating black shadow wedge away from the light.
2. **Enemies cannot visually detect the hero inside pole shadows.** The hero always remains *clearly visible to the human player* with a cyan/white outline and a `YOU` label, even while hidden.
3. When the hero is on exposed floor, guards can detect them only if in vision range, vision cone, and line of sight (not behind a solid obstacle).
4. Guards in attack mode shoot at the visible hero. When hero enters shadow or breaks sight, guards freeze the hero's **last seen position** and fire multiple rounds there. They then move to investigate that point before returning to patrol. A marker shows the memorized position to explain why the player must move.
5. Kill all guards (shooting or silent shadow takedowns) and move to the extraction zone. Player has 4 hit points.
6. Win unlocks persistent **Ghost Dash** for a subsequent run, and **Daily Patrol** variant with modified lamp rhythms and an extra guard. Progress and best completion time are stored locally (`localStorage`).

## Prototype intent
This is a focused vertical slice for checking readability of pole shadows, moving-light anticipation, fairness of detection, and behavior of last-seen enemy firing. It is not a production game or a validated retention design. Contains no external art assets, fonts, libraries, or APIs.

## Fast user testing
- Can players distinguish safe black shadows from yellow/neutral exposed floor within 30 seconds?
- Can they tell why they have been spotted?
- Do they realize that hiding stops *vision*, but not bullets already aimed at their last position?
- Do they voluntarily retry and attempt a silent takedown?
- Do they notice the Ghost Dash unlock after completing the mission?

## Host for a LILA submission
To publish via itch.io, zip the three source files (`index.html`, `style.css`, `game.js`), create a new HTML game, upload the ZIP, set it to play in browser, and test the URL in a private window. Put the same code in a GitHub repository and document all gameplay references and actual AI assistance used. The submission requires a browser URL and a GitHub code URL; local files alone are not sufficient for the final application.
