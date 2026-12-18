# T7+ · Island events

This extends the first-play readability gate through T13. Baseline Morgan 7195122. These are intended cues, not completion claims. Run `node tools/check-event-coverage.js` after each sync. Compare the actual rules diff too, including placement, timing, option effects, save migration and targeting. Update this table and the renderer together. The numbers count choices. A dash means no choice.

| ID | Kind | Choices | At default zoom |
| --- | --- | --- | --- |
| wildfire | decision | 2 | A drifting column of smoke first. Flames only on a burning tile. |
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
| wreck | decision | 3 | A listing offshore hulk with a snapped mast. |
| whales | decision | 3 | Curved backs, flukes, breathing spray and surface rings. Keep a back visible between breaths. |
| traders | decision | 1 | Retain the existing brig, anchoring and wake. Avoid duplicate boats. |
| rains | weather | - | Rain streaks and ripples without obscuring placement. |
| drought | weather | - | Dry ground and thinning cover, distinct from fire and ash. |
| redtide | weather | - | Broken red bands at sea, distinct from a river spill. |
| storm | weather | - | Existing standing surge water and white crests. Protected ground stays dry. |
| cyclone | weather | - | Trace the affected corridor and preserve the forecast. |
| eclipse | weather | - | Cool light with legible terrain silhouettes. |
| calm | weather | - | Stilled water and wind-driven structures where rules agree. |
| meteor | strike | - | A short arrival trail and a readable impact site. |
| herdcome | strike | - | A visible group arriving at the actual pasture. |

## Delivery and exit checks

- E1. Resolve the active decision from current simulation state, including restore. Start with smoke, river and wall. Reuse the existing decision beacon and its lifetime, including retirement on resolution. No new pin or notice. Never invent a location for an absent target. Show effects while deciding without implying a choice has already been made.
- E2. Complete the farm, industry, mine and housing group, then coastal arrivals, wreck and whales. Check each option, expiry, invalid target and reload. Inspect overlap with docks, trains, cliffs and shore. Recheck all nine non-decision events against their affected area or global state.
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
- The targeted gallery passed 18 stages and 60 variants, including the new forest and ash studies. Nine affected browser checks passed. Repeat broad acceptance on the complete renderer. Remaining work includes E2, clean transfer and hardware measurement. E4 awaits #128.
