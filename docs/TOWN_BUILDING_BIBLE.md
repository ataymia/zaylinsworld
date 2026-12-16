# Zaylins World — Town Building Bible
Version 2.4 · Mandatory cross-town production contract · Theme is variable; quality and systems are not.

## 1. Start here
Read the current town blueprint, world map, canonical story pack, latest integration branch, asset inventory, existing controls, save schema and previous town acceptance reports before writing code. Resolve contradictions against the live runtime and document them. Preserve established naming and world coordinates. Never substitute a generic grid or empty grass for an authored town. Validate the continuous eight-town surface road foundation first, then integrate and populate one regular town at a time. Aqualume is a separate underwater bonus world exclusively unlocked by landing Golden Gillyfish at Fishing Harbor, never by surface roads or public fast travel.

## 2. The town identity sheet (the only variable layer)
Fill in: town ID/name, theme, references, silhouette, palette/materials, signature landmarks, terrain/weather/time-of-day mood, street hierarchy, district map, population density by district/time, local fashion/shoes, vehicles, jobs, school specialty, local games, signature story conflict, arrival reveal and connections. Theme affects expression, not whether core systems exist. Every district has a purpose and visual transition. No copied brands or mismatched assets.

## 3. Universal world requirements
- Drivable connected roads, lane markings, sidewalks, crosswalks, traffic signals/stop signs, parking, service lanes, safe spawn and return routes, map labels and discovery.
- Dense intentional frontage, varied silhouettes, convincing doors/windows/roofs, terrain and landscaping, named functional landmarks, useful interiors, props grounded and correctly scaled/rotated. No floating objects, road obstructions, clipping, empty blocks without purpose, or repeated anonymous boxes.
- Civic baseline: housing, food/grocery, school, police/security, health, rescue, fuel/charging, transit, sanitation, shops, jobs and public recreation. Each has an actual function; never count a sign as functionality.
- Day/night and readable lighting, ambient sound, district-appropriate pedestrian/vehicle behavior, service workers and visitors, NPC conversations/schedules, sensible traffic following and yielding. Use culling/LOD/instancing; test real performance.
- Use suitable repository models first. Create bespoke assets where they are missing or inadequate; inspect geometry, materials, scale, orientation and animations. Track actual loaded assets and failures.

## 4. Universal gameplay contract
- Shared movement, camera, combat, vehicles, inventory, wardrobe, Monster Mode, map, economy, HUD, interaction, accessibility, settings and save/load. Do not fork or reassign controls. N map, M Monster Mode, C wardrobe, I inventory, V camera, T transform; verify source before any new binding. Prefer existing shared UI for new actions.
- All towns have meaningful repeatable jobs, at least three genuinely distinct interactive minigame mechanics (not quizzes with reskins or one-button rewards), difficulty/skill progression, instructions, visible feedback, win/loss, cancellation, retry and bounded rewards. Quizzes may supplement learning.
- Canonical story pack is source of truth. Physically locate named leads and connect dialogue, objectives, prerequisites, choices, consequences, finale, rewards and unlocked repeatables. Do not mark planned chapters live without tested event hooks. Side missions and an optional non-crime route must exist. No fake completion or reward duplication.
- Each town has distinctive purchasable clothing, shoes, vehicle variants and local collectibles in the shared inventory/ownership system. Exact local exclusives must not leak into other storefronts; bought items remain usable across towns. Include prices, funds checks, equip/use, persistence and preview. Reuse shared base models with authored variants when appropriate; do not claim unique mesh when only paint differs.
- Property ownership, rest, services, school/career progression, travel and returning to previous town must work with the same save. No real-money wagering, paid currency purchases, cash-out, or convertible rewards. In the Strip only, designated chance games can use actual saved DreamBucks, with transparent odds, wallet-funded stakes and separate free practice.

## 4a. Shared DreamBucks economy and town specialties
- Every town must have a compelling specialty, not merely a different visual skin. Fishing Harbor is the fishing/marine destination; Casino Strip is the arcade and entertainment capital.
- Use one saved DreamBucks wallet for all towns, purchases, activity fees, payouts and asset sales. No toggleable money multipliers, test-credit faucets or alternate wallet.
- Distinguish career/training contracts, free practice, paid arcade games and chance games. Each arcade cabinet paid run costs 1 DB at start, awards nothing below its displayed score minimum, and pays progressively above that minimum. Full success earns a bonus. Practice has no payout or paid leaderboard record. Closing or reloading an unfinished paid run forfeits the coin. Only a valid outstanding run can settle once.
- Design original game rules, art, audio, names and level layouts; familiar genres are acceptable, copied protected assets are not. Each cabinet has persistent local high scores. Network-wide rankings require authenticated server authority.
- Chance games use the saved wallet, separate free practice, disclosed fixed odds, secure unbiased draws and transaction rollback. No real-world value, monetization, manipulated odds, auto-play or loss-chasing prompts.
- Prices and payouts must be calibrated against active play time, difficulty and opportunity cost. Standard towns share a comparable economic baseline; premium districts justify higher prices with scarcity and desirability. Test time-to-purchase, earnings across professions, fitness progression, upkeep and zero-balance recovery.
- Resale requires verified ownership and recorded purchase-price basis; weapons, vehicles and secondary homes depreciate, with condition affecting vehicle value. Remove ownership and equip/active references atomically and prevent duplicate payouts. Do not confiscate existing balances or retroactively inflate old purchase receipts; protect starter essentials.
- A local browser save is not tamper-proof. Do not claim competitive or monetary integrity until server-side validation exists.

## 4b. Banking and motor services
- One protected DreamBank balance per save; keep existing DreamBucks as wallet cash on migration. Deposit and withdraw at physical ATMs and bank desks. Ordinary goods and services offer explicit cash or DreamBank debit-card checkout; card spending deducts savings directly, not by temporarily moving funds into the wallet. Chance wagers remain wallet-only. Defeat and arrest forfeit carried cash, not bank savings or permanent property. Test both paths and reload/travel.
- Place visible, mapped, accessible ATMs at fuel stations, commercial centers, transit, hotels and other high-traffic entrances; distribute across every district and measure walking distance. Do not block doors, streets or sidewalks.
- Every town must have a drive-up fuel forecourt with actual pumps, prices, vehicle fuel consumption and repair services. Repair and fuel must update shared vehicle condition; usable cars summon free with their existing condition. A totaled or empty-tank car requires a confirmed paid roadside recovery; quote the necessary service before moving the car. Cash or card may pay, but insufficient funds deny emergency recovery. No automatic repair/refill exploit.
- Provide multiple Auto Haus outlets in each town, using shared ownership, showroom, buy/sell and service systems. Reserve customization stations and unlock customization only when that feature ships. Do not present a future menu as working customization.
- Arcade and chance games have no daily round/loss cap. Paid entry and payouts remain transactional; practice has no monetary reward. Chance wagers cannot exceed carried cash or use bank funds directly, overdrafts or loans. The sole future debt exception is verified damage to another player's property, never wagers or purchases. Multiplayer liability requires authoritative actor/owner attribution, a unique incident ID, actual repair cost, duplicate-claim prevention, and an auditable debt balance; it cannot be assessed from an untrusted client report. Do not advertise this as live until multiplayer authority and repayment are implemented.
 
## 5. Actual-art evidence and fidelity contract (mandatory)
- Reference images are for planning only. Never present stock, generated concept art, a palette swatch, a wireframe, a source file, or a successful syntax check as proof of finished game art.
- Capture actual screenshots from the exact tested commit in a running browser. Record branch, commit, URL, viewport, graphics preset, scene/location, camera, time of day, asset loading failures and FPS/frame time. Archive screenshots and logs as CI artifacts; record visual reviewer and findings separately from automated passes.
- Inspect every named landmark from street level, approach, doorway, interior, and overhead at daytime and nighttime. Check silhouette, scale, grounding, seams, normals, texture resolution, clipping, collision, readability, lighting, signage, props, accessibility and navigation. Repair each issue and capture after-fix evidence. All named establishments must have usable spaces, not just exterior shells or generic menus.
- Vehicles: use the same actual mesh/materials in showroom, driveable runtime and cross-town restore. Render front/rear/both sides/three-quarter angles; inspect wheels, arches, windows, lights, ground clearance, proportions, paint reflections and motion. Distinct model claims require distinct geometry. Check steering, collisions, ownership, purchase refusal, equip/summon, travel, reload, damage, fuel and performance. No reference car photos as delivery evidence.
- Wardrobe: show actual skinned avatar front/back/side views, shoe close-ups, walking/running/sitting and relevant animations, varied bodies and skin tones; inspect seams, clipping, proportions, textures, materials, color coordination and rig compatibility. Verify fitting before charging; reject/rollback failures. Preview must use the same garment as gameplay. Inspect persistence and cross-town wear.
- Minigames: unique authored graphics and mechanics, coherent sound/animation, responsive controls, clear objective, HUD, feedback, progression, tutorial, win/fail, retry/cancel, pause, and keyboard/touch support. Inspect real rendered boards at each stage, on desktop and mobile, including success and failure. Test mechanics beyond ideal paths: wrong inputs, edge cases, timing, all finite seeds where practical, rewards, re-entry, cancellation and save/reload. No generic symbol-grid placeholders or reskinned quizzes passed off as polished games.
- Characters: inspect actual loaded rigs, walking/idle animations, outfits, names and physical placement. Never count a fallback mesh as a finished source model. Population counts must distinguish logical actors from rendered actors.
- Visual acceptance is human review of actual captures or direct runtime, not simply a green screenshot-generation job. Do not assert every pixel is correct without reviewing the evidence. Any unresolved severe defect, inaccessible feature, absent render, or untested integration blocks release.
- Evidence bundle per town: screenshots (day/night, arrival, each district and interior, minigame states, all exclusive products), actual mesh/asset audit, functional playthrough logs, save migration/travel tests, device/performance measurements, defects and fixes, commit SHA and release decision. No 10/10 certification on unverified evidence.

## 6. Production order
1. Audit source and reference; write identity sheet and district layout.
2. Build traversable terrain and infrastructure; validate footprints, paths and collision.
3. Place landmarks, interiors, asset details and readable signs; tune camera and light.
4. Populate NPCs, traffic and schedules; tune density with real runtime performance.
5. Wire all shared systems, local retail, services, housing, minigames, missions and story.
6. Test clean and existing saves, success/failure/retry, economy limits, keyboard/mobile, travel both directions, and every named entrance.
7. Conduct street-level and overhead visual inspection at day/night; repair ugly or misplaced assets. Record screenshots, errors, asset misses and FPS on representative hardware.
8. Run regression and build; report actual verified counts, unresolved defects and branch/commit. Merge only after acceptance; never claim 10/10 if visual/runtime checks remain.

## 7. Release gates (all required)
- [ ] Geography, travel, roads, collisions, doors, props, landmarks and interior paths verified.
- [ ] Shared controls and systems intact; no duplicate bindings or town-specific save forks.
- [ ] Every named service works; all retail variants buy/equip/use/save correctly.
- [ ] Distinct minigames playable; skill rewards, failure, retries and exploits tested.
- [ ] Story chapters and decisions verified from start through finale and reload.
- [ ] Day/night signage, theme, assets, NPCs, traffic, audio and performance visually checked.
- [ ] Clean save, migrated save, travel, return and reload tested.
- [ ] Actual in-game art captures reviewed for every landmark, interior, exclusive vehicle, garment and minigame; defects repaired and re-captured.
- [ ] Full desktop/mobile playthroughs, real asset load checks and measured performance on representative hardware; no placeholders or silent fallback substitutions.
- [ ] Build and regression suite green on the final commit; artifacts available, blockers documented; user acceptance before declaring final.

A town is not complete when its map is complete. It is complete when a player could live there, play there, earn there, explore there, and return without breaking the rest of Zaylins World.

## Regional foundation and pursuit acceptance
- TechTown is the central hub with direct links to every other surface town. Preserve alternate routes and the authored world coordinates in WorldSurfacePlan.js; route graph, render geometry, map and position persistence must agree.
- Public fast travel is discovery-gated, permits wanted players, and leaves occupied vehicles behind. Wanted stars persist across travel. Aqualume is absent from the surface map and public travel nodes.
- Police dispatch from a valid off-camera road, use the regional graph, keep the last known suspect position, deploy consistently sized uniformed officers from cruisers and update one arrest-contact timer per frame. Escalation comes from reported events, not random stars. Test stationary arrest, moving vehicle pursuit, search cooldown, fast travel while wanted, and bank retention. A separate preview runtime is not proof of regional gameplay parity.
