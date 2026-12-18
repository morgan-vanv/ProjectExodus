# Decisions

What was settled or cut, and why, newest first. One line each. Before proposing something, look here: it may have been tried. The rules as they stand are in `design.md`; this is the record of how they got there.

## December 2026

- **18 Dec** Notices, step 2 (#119): News is three notices of about ten seconds, not four of thirty (Charles's from PR 102), since the chronicle, and soon the journal, keeps everything; Morgan left the length to us. The guidance line is the opening's tutorial only, and the flash under it is gone. A cluster is news only the first time each kind forms at each size (Morgan: a new cluster must still be noticed and feel rewarding; the island's mark does that after the first).
- **18 Dec** Notices and journal (Morgan, after an audit): each kind of message gets one home. Moments in the centre, News top right, Status bottom left, and a Journal in place of the chronicle; one event, one message. Built in four small steps on morgan-cooking: layout bugs, quieting, the journal, then the words. The ship's seats show only once the pad stands (Morgan).
- **18 Dec** Playtests (Morgan): testers play the tray on the build first; tray B is an experiment, tried at the end only if there is time. Testing is one on one for now; group sessions later.
- **18 Dec** Tray, after comparing both trays and mockups (Morgan): seven tabs, open all the time to start (folding can be tried later), opened by a click or a letter and never by pointing, since pointing switched tabs on the way up to a building in 3 of 5 scripted moves. The whole tab shows at once, with no group chips, because chips hid part of a tab. Here and search come from Charles's tray. A ground-up alternative, building from the tile with a slim bar of recent tools and a Build sheet, goes on its own preview branch for playtests.
- **18 Dec** From charles-cooking (PR 102), taken on their own (Morgan): notes that stay 30 seconds with a ×, the research complete card (made opaque, since the warming and sea panels showed through it) and the dev button for the research note. The nine-tab tray with group chips was not taken; seven tabs stay. Its ship panel at the bottom right waits on the tray rework.
- **18 Dec** Glossary (#51): one word table for the world's words and the game's own; underlined on event cards, the site card and the research pane; a click opens a Words tab in How to play. Not on the build row, which is being reworked. Morgan's go-ahead, on trial: it comes out if it doesn't earn its place.
- **18 Dec** Five or more sites without a crew fold into one alert that opens Colony, instead of a red badge on each (#106, Morgan's go-ahead). A colony that built ahead of its people was covered in identical badges.
- **18 Dec** Playtest kit (#103): a build stamp in the menu, save to and load from a file for everyone, and *Send feedback*, which copies a report for the Discord #playtest-feedback forum and saves the run to attach. No server and no tracking: nothing leaves the browser unless the player sends it. Old saves are not kept working in the prototype (Morgan); a file from other rules says it will not load.
- **17 Dec** Music starts on the title screen, and dips under the big moments (thresholds, meltdown, launch, the end) so they land (#80, Morgan's go-ahead).
- **17 Dec** Piano reworked (#80): phrases over two chords that ask and answer, a rolling left hand, the pedal down, rubato and dynamics. Morgan found the first one flat and repetitive.
- **17 Dec** The Discord server gets two feeds (#78): #changelog posts one line per commit when a push to `main` has deployed, from an Actions job in `deploy.yml` (a repo webhook can't be narrowed to one branch); #github-feed, for the team only, gets every push, pull request, issue and review through a repo webhook. Both webhook addresses are pasted in by Morgan; no session handles them. Without the secret the job posts nothing.
- **17 Dec** The living island (#80): what is near the middle of the view is heard, louder zoomed in, and the living sounds (birds, crickets, frogs) thin out as the world warms. Morgan's pick of the follow-ups.
- **17 Dec** The interface's sounds are struck bars in whatever key the music is in, so they belong to it (#80, step 5). New sounds for removing a site, a blocked spot, and pause and resume.
- **17 Dec** Every event has its own sound, and the weather is heard in the ambience and the music (#80, step 4). A strike event (a falling star, a herd) now names itself on its log line so the page can sound it.
- **17 Dec** Pictures from the checks and from `npm run shot` go in `shots/`, not the repo root. Kept capture scenes live in `tools/scenes.mjs`; a one-off `tools/zz-*.mjs` is for a picture nobody will want again.
- **17 Dec** The interface's notes live beside the rules' state, not in it (#71): notices already shown and whether the score was recorded are the view's `notes`, saved with the game; dev mode's switches and clearing the event queue are named rules. Old saves keep the notices they had shown. A port keeps the same split: the rules' state is only what the rules read.
- **17 Dec** Fuzz fingerprints for a fixed answer set are committed, and `npm test` checks them (#70). Every refactor gets a same-game check for about 14 seconds, and a rule change shows up as a changed file in its pull request. The live deploy gates on the rules test alone, so two rule changes merged in turn cannot stop the live game deploying.
- **17 Dec** The music follows the world (#80, Morgan's call after the first clips): Garden while the island is well, Drift as the weather turns and the tipping point nears, a harder arpeggiated Storm with drums past No return. Every vibe darkens with the warming. Piano stays as a pinned choice, to be reworked: it was too flat and repetitive.
- **17 Dec** Audio overhaul (#80): the demo's sound stays synthesized in code, with no sound files, so the builds stay light; the Godot port gets recorded stems and samples. Music will be generative ambient (Plantasia, Aphex Twin, C418) that grows more unsettling past the thresholds, with a vibe switch for playtests. Players set each kind of sound's volume.
- **17 Dec** A landmark's level adds a quarter of its first cost in stone or steel, not half (#56). Half of a reactor's whole price, all in steel, made its third level 2,700 steel. Building a second landmark rather than raising one is fine. Material figures stay out of the round-numbers rule.
- **17 Dec** Browser checks run one headless Chrome per lane, not one for all (#60). Software drawing goes through one graphics process per browser, so a single browser made four lanes take turns: on four cores the suite went from 262 s to 198 s on that alone. Checks wait for the thing they expect (`tools/wait.mjs`), not a length of time: 198 s to 175 s. CI runs the quick tier on a push to a cooking branch and every check on a pull request.
- **17 Dec** Touch form for hover cards (#73): a finger's first tap shows the card, the second on the same thing acts; a tap elsewhere moves or cancels it. Press and hold was turned down: it is hidden, slow when building over and over, and has no gamepad form. Taking a tool from the tray stays one tap, since it spends nothing and brings its card. It is decided per finger, not per device, so touch laptops and the Steam Deck's screen get it. Gamepad input is not built; it will use the same model (#90).
- **16 Dec** Homes show one number in the build preview, their rooms (#54). What their people add still counts in the ranking and moves to the hover card: two numbers on a tile were hard to read, and dropping work from the ranking would lose the pull toward homes near work.
- **16 Dec** Cooking branches are for trying things, with no review; `main` is what Morgan and Charles both agree on, reached by a pull request one opens and the other reviews. This repo is the demo, so process stays light everywhere else. Admin merges only to set the repo up (#64).
- **16 Dec** Small pull requests from here on, each tied to an issue. PR #50 grew to cover two weeks of work and could not be reviewed.
- **16 Dec** Open work lives in GitHub issues, not in chat or a backlog file, so Charles can see and answer it.
- **16 Dec** Browser checks play a fixed island with no events of the game's own choosing. Checks that failed by luck taught us nothing.
- **16 Dec** The page is written to only when something changed, and a counted check holds it. Choppiness came from the HUD, not the rules.
- **16 Dec** Warehouses and hubs side by side are one store without track. Morgan is not worried by rows of storehouses standing in for rail.
- **16 Dec** A booster short of power or fuel works one tier down instead of stopping (a tavern as a pub). Doing nothing read as a bug.
- **16 Dec** Tray: seven tabs, opens on hover, folds when the mouse leaves. One pointer at a time; off screen it is an arrow at the edge that can be clicked.
- **16 Dec** Upgrades: level 2 behind Masonry and paid in stone, level 3 behind Construction and paid in steel, each half the first cost. Research costs left alone: the tree had just been rebalanced.
- **16 Dec** Build preview says "most", not "best", shows net change with what neighbours lose, and shows the pollution plume while placing. Homes keep two numbers for now.
- **16 Dec** Research tree: one decision a project; costs derived from the era; five lanes. Commuter drones need Propulsion and Logistics; the Digital simulacrum is the last project and needs Logistics and Life support.
- **16 Dec** Rendering pass merged from `morgan-cooking-slop` at `b4dbb71`, without its preview page, preview tool and workflow. Nothing more from that branch until its tile rework is done.
- **15 Dec** Events are things on the map, on one clock, one at a time, and the camera makes sure each can be seen. They must tie to the map, look like something, offer a real choice or test a real mechanic.
- **15 Dec** Storm surge raises the sea by 0.5, always. Cyclones wreck sites, which can be rebuilt; a wrecked reactor melts down. Dead calm only once the world has tipped.
- **15 Dec** No dock, no trade. Three docks make a visit more likely than not.
- **15 Dec** Free research from events stops at era 2 and never gives a horizon project. Renown is a quarter more and stacks without limit.
- **15 Dec** Eclipse is a rare spectacle that tests food stores: farms stop, labs double.
- **15 Dec** Cut: fish run, king tide, squall, good year, prospectors (became the meteor), water in the mine, the storm card, smugglers, strike, restless herd. They were cards with a number, not things on the map.
- **14 Dec** Homes are Cottage, Block, Tower, judged by what is around them. Poor comfort halves the pace people arrive (not quarters). The carpentry bonus is gone.
- **14 Dec** Research is one project at a time, paid into. Chains became "made next door".
- **14 Dec** Top-left is three buttons; How to play is one window with search.
- **13 Dec** Mines only on deposits. Pollution changes what a tile is. Each map is its own larder.

## Standing

- Bots and the fuzzer find breakage. They are not a guide to balance.
- A word a new player would have to ask about does not go on a card.
