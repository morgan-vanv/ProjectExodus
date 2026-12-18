# T7+ · Island events

See the [demo handoff](demo.md) for Morgan `0395bdd`, including the replacement of the wreck decision, the star clock and the new uranium visibility checks. This table reflects current rules. E1–E3 below record historical checks against earlier revisions. E4 awaits the volcano rules in #128.

Run `node tools/check-event-coverage.js` after each sync. Compare the actual rules diff too, including placement, timing, option effects, save migration and targeting. Update this table and the renderer together. The numbers count choices. A dash means no choice.

| ID | Kind | Choices | At default zoom |
| --- | --- | --- | --- |
| wildfire | decision | 2 | Each wild or escaped burn starts with smoke. Flames appear at six seconds remaining and stop at burnout. |
| spill | decision | 3 | Broken iridescent sheen following the river through the marked reach. |
| levee | decision | 3 | A wet fissure with a trickle down the actual wall face, distinct from overtopping. |
| blight | decision | 3 | A wedge of grey, drooping rows on the affected plot. |
| blowout | decision | 3 | A dark gusher breaking into droplets above the rig. |
| core | decision | 2 | Steam and a hot red seam at the reactor housing. |
| landslide | decision | 3 | A broken face and angular fall of rubble at a mine, pit or quarry. |
| richvein | decision | 2 | A bright mineral band catching light in an intact mine. |
| fever | decision | 4 | A sheltered amber lamp with a readable pool of light at the home. |
| castaways | decision | 3 | A pulled-up skiff with a loose sail at the landing or tied beside the dock. |
| scholars | decision | 4 | A landing boat with covered bundles and a distinct pennant. |
| wreck | strike | - | A storm leaves a persistent shallow-water hull. Salvage or reef succession replaces the old decision. |
| whales | decision | 3 | Curved backs, flukes, breathing spray and surface rings. Keep a back visible between breaths. |
| traders | decision | 1 | Retain the existing brig, anchoring and wake. Avoid duplicate boats. |
| rains | weather | - | Rain streaks and ripples without obscuring placement. |
| drought | weather | - | Dry ground and thinning cover, distinct from fire and ash. |
| redtide | weather | - | Broken red bands at sea, distinct from a river spill. |
| storm | weather | - | Existing standing surge water and white crests. Protected ground stays dry. |
| cyclone | weather | - | Trace the affected corridor and preserve the forecast. |
| eclipse | weather | - | Cool light with legible terrain silhouettes. |
| calm | weather | - | Stilled water and wind-driven structures where rules agree. |
| meteor | strike | - | Survey reveals the incoming light. A streak ends in a persistent bowl on land or spray and foam on water. Only Fission reveals the green stones. |
| herdcome | strike | - | A visible group arriving at the actual pasture. |

## Delivery and exit checks

- E1. Resolve the active decision from current simulation state, including restore. Start with smoke, river and wall. Reuse the existing decision beacon and its lifetime, including retirement on resolution. No new pin or notice. Never invent a location for an absent target. Show effects while deciding without implying a choice has already been made.
- E2. Exercise the thirteen current decisions, their options, expiry, invalid targets and reload. Inspect overlap with docks, trains, cliffs and shore. Verify wrecks as persistent finds and check the ten non-decision definitions separately.
- E3. Follow Morgan's actual tending rule. Neater forest floors and fewer dead branches near eligible camps, denser dry litter elsewhere. Rebuild neighbours when tending changes. Controlled burns use low ground flames and little smoke. While t.ash > 0 show charcoal grey, pale flecks and black stumps, with faint smoke only at the start and shoots near expiry. Show saplings only on confirmed reseeding. Do not substitute pollution scars or infer controlled burning from duration. Check the saved fields below across replay and reload.
- E4. Await authoritative volcano location, phase, flow path and clocks. One crater and wisp per designated island peak from the start. Thicker steam and ground rings on waking. Follow the downhill course in order, cooling from glow to black crust with steam on water contact. Green over the black rock after ten simulation minutes and restore the warmer, dimmer sky after five. Check weather overlap, interrupted flows, reload and expiry. Never pick the peak or path in the renderer.
- Acceptance. Apply roadmap gates on both maps and all tiers. A reviewer should locate the affected tile at the default camera without reading a notice. Check a still frame with reduced motion and without the beacon in a diagnostic capture only. Restore the real beacon for play checks. Confirm exact target picks, status and placement clarity, expiry, replacement, repeated reloads and no accumulating geometry or idle uploads. Keep images local. Record tested revisions and unimplemented states. Repeat clean transfer and affected final checks before T13 sign-off.

## PR #129 · rules received at 7195122

- One decision at a time. Read st.dilemma.id and ti, skip absent or negative targets. The inspector, journal and beacon countdown belong to Morgan. Preserve early closure via EVENTS[id].open and pin retirement on resolved. Do not recreate the marker or force the card open.
- Wildfire now has two choices. The origin is already burning when the decision opens. Read every burning tile independently, including spread. Lead with smoke above six simulation seconds remaining, then emphasize flames. Only ctl without escaped is controlled. Treat escaped burns as wild. Never hold flames open for the decision or remove them just because the decision ends.
- Read ash directly from unflooded meadow tiles. Use 1 − t.ash / S.ASH.secs for recovery. Smoke only just after burnout. No fresh smoke on mid-cycle reload. Check occupied ash, expiry with and without adjacent forest, and actual reseeding at S.ASH.seed. Use S.tended(st, t) even for unstaffed camps. Preserve burnOff and tape playback.
- Check pasture beside river, pond and dry ground, including drought and restored water. Check ash under crops. Follow actual production and stock without duplicating modifier calculations.
- Volcano #128 remains outside demo scope. The E4 sketches are provisional.

## E1 and the fire cycle · 18 December

Preview and local coverage tip `a4c4263` already included `b0bde80`, the updated contract and Morgan `7195122`. Both public games served a4c4263. The release fetch added Morgan `11df3a2` (#130, part of #119). The warming thresholds now have a two-degree return margin. This changes the timing of existing early answers. There is no new tile, model, placement rule, forecast or event ID. Keep Morgan's checks, tape, inspector, messages, held countdown and retirement on resolution.

- The renderer follows the current target after terrain rebuilds and on restore. A slick uses the marked river mesh and its flow coordinates. The split crosses one actual seaward wall panel, including the inside face. No panel, no leak. At distance 56 the leak is a small cyan streak. An orbit helps if a cliff hides the face. Neither effect adds a pick target.
- Fire is independent of the decision. The original and each spreading tile smoke above six seconds, then burn visibly through zero. Escaped burns follow the same rule. Controlled burns stay low. The forest floor and lower branches change with `S.tended`, including camp removal. The E3 recovery work ships with ignition so a single burn shows its full cycle. Fresh, unoccupied ash smoulders for the first 5% of the countdown. Stumps give way to shoots, and a new stand requires the simulation's reseed. Crops clear the stumps and retain a grey rim. The vegetation test now distinguishes ash from pollution loss.
- Native Chromium, Lone Island 3645 and Spine 505, Low, Balanced and High. `tools/verify-fire-cycle.mjs` passed 108 views and picks including reduced motion on Low, tape playback, saved fields, escaped spread, early closure, both reseed outcomes, a farm on ash and expiry. The same full herd's dry / river / pond food values were 0.40 / 0.56 / 0.48 on 3645 and 0.32 / 0.48 / 0.40 on 505. Drought removed the river bonus only. Restoring water restored output. Fixtures vary the adjacent source, leaving production to the rules. Local frames in `dist/fire-cycle/` include smoke, flames, spread, cold ash, shoots, farm and pasture studies.
- Independent `tools/verify-decisions.mjs` review covered 32 canvas views, four play captures, 72 picks, all six answers on both maps, 16 expiries and 76 loads across those tiers and reduced motion. Reviewed the polished film and leak again with reduced motion. Five repeated loads held steady per subject. Captures in the review worktree's `dist/decisions/` include river 51 and wall 87 on 3645, river 37 and wall 140 on 505. The effect upload check returned from 1,820 bytes to zero. Five tier cycles held at 104 geometries and ten textures on 3645 and 108 and eight on 505.
- The targeted gallery passed 18 stages and 60 variants, including the new forest and ash studies. Nine affected browser checks passed. The subsequent sections cover E2 and the combined checks.

## E2 · Decisions on buildings and water

Started from `b14b7a9`, verified on Pages with Morgan `11df3a2`. Carry the two additional renderer modules `src/site-events.js` and `src/arrivals.js` and their build.js insertions with view.js. The gallery exposes the named decision conditions on the relevant models. The target comes only from the simulation. The original merchant keeps its existing route, wake, furling and departure.

- Damaged rows follow the actual crop spacing. The healthy wedge returns when the decision ends. The rig and reactor use instanced spray and steam. The mine shows a bright seam or a broken face with fallen rock. Quarries and pits also have a rockfall. A hooded lamp spills amber light onto the home path. The cues follow the site transform including the verge of a shared track. They do not change status, lamps, working assemblies or repair costs.
- Pulled-up or moored skiffs carry a loose sail or covered chests and a pennant. The hulk lists under a broken mast. A pair of whales surface out of phase. The existing pin stays above the original tile when the model is tied to a pier. Occupied channels and offshore platforms constrain the available space. At some bearings a cliff, trees or deck can still hide a boat. At the two cliff-bound wrecks the terrain ray from inland hits the foreground bank even on the starting build. The seaward pick hits the marked cell.
- Native independent review on 3645 and 505, Low, Balanced, High and reduced motion, in the review worktree's `dist/e2a/` and `dist/e2b/`. The ten additional decisions passed 196 canvas views, 20 HUD frames, 376 picks, all 30 options on each map, expiry, direct replacement, demolition, five repeated reloads per map and subject on Balanced and 380 total loads. Extra cases include the pit, quarry, a shore without a dock and the original trader. Tested the rig on 143 and compared the core seam to the separate exhaust on reactor 71. Review moved the lantern support clear of the glass at 219 and found the wreck at 34 difficult to see through trees. The hulk now sits farther from that cliff within its original hex and has torn canvas on the mast. The focused gallery passed 32 stages and 111 variants.
- Recheck at yaw 0.55 on Spine 34 showed 225–233 changed pixels at play distance, up from 37–44. The upper hull, mast and sail clear the trees. On both maps the seaward view reveals the full hull. Six targeted browser checks passed, including trade, events and level markers.

## E2 · Weather and strikes

Starting with `3c6e907`, Morgan `11df3a2`. Portable game `preview-942f02ca6424`. Use `tools/verify-weather.mjs` on the development or clean portable game. This is a development probe only.

- Rains bring lighter streaks and expanding rings on ponds and the sea. Drought flattens and yellows meadow cover with a local vertex weight, dries river falls and leaves ponds available. Calm stills waves, leaf sway and wind turbines. The eclipse cools the key light and keeps shaded faces readable. Storm water, exposed and protected ground, and the cyclone path still use the original forecasts and affected cells.
- Bands of algae cross water joins within four hexes of the actual red tide source. The original rings identify the source area. The global case has bands and no invented center. The radius is private in the rules, so the browser probe compares the entire membership to Morgan's own function. It checks idle uploads and tide expiry.
- Historical appearance before #137, replaced by [stars and uranium](demo.md#state-and-ownership). A short tapered meteor trail leads to the new ore hill. The broken rim uses the same fading ground marks as recent earthworks. New herds walk inward on the actual meadow in staggered pairs. Reduced motion shows the result immediately. A save records the vein, terrain and herd stock. Reload clears transient motion and does not infer a recent impact from a vein.
- The first native run passed 112 views and picks plus 30 loads across Low, Balanced and High on both maps. The clean transfer repeated 38 views, 38 picks and ten loads on Balanced after the rim and red tide refinements. The meteor holds in pause. A second impact interrupted by restore leaves no trail. The two wrecks also passed direct default-angle picks at the exposed seaward edge. Independent review found storm shading strong inland and a peak partially obscuring the Spine herd at play zoom. A closer view shows the animals on the correct plot.
- Local captures in `dist/weather/` and `dist/episodes/11df3a2/weather/` show forecasts, storm, cyclone, drought, restored water, localized and global bloom, eclipse, trail, impact, herd arrival and grazing. Earlier captures include the brighter draft tide and plain ore at impact. No review media ships.
- The preview passed 56 browser checks in 116 s. The complete gallery passed 174 stages and 611 variants with five steady returns to 33 geometries and eleven textures. The separate production rehearsal passed rules, twelve fingerprints and both directions of the stock save round trip with a live wildfire decision, a controlled burn, partial withering, ash, wreck, repair and journal entries.
