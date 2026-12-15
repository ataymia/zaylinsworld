# Zaylins World — Town Building Bible
Version 1.0 · Mandatory cross-town production contract · Theme is variable; quality and systems are not.

## 1. Start here
Read the current town blueprint, world map, canonical story pack, latest integration branch, asset inventory, existing controls, save schema and previous town acceptance reports before writing code. Resolve contradictions against the live runtime and document them. Preserve established naming and world coordinates. Never substitute a generic grid or empty grass for an authored town. Build one connectable regular town at a time; special postgame towns last.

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
- Property ownership, rest, services, school/career progression, travel and returning to previous town must work with the same save. No real-money gambling, wagering loops or monetization in the kid-focused world.

## 5. Production order
1. Audit source and reference; write identity sheet and district layout.
2. Build traversable terrain and infrastructure; validate footprints, paths and collision.
3. Place landmarks, interiors, asset details and readable signs; tune camera and light.
4. Populate NPCs, traffic and schedules; tune density with real runtime performance.
5. Wire all shared systems, local retail, services, housing, minigames, missions and story.
6. Test clean and existing saves, success/failure/retry, economy limits, keyboard/mobile, travel both directions, and every named entrance.
7. Conduct street-level and overhead visual inspection at day/night; repair ugly or misplaced assets. Record screenshots, errors, asset misses and FPS on representative hardware.
8. Run regression and build; report actual verified counts, unresolved defects and branch/commit. Merge only after acceptance; never claim 10/10 if visual/runtime checks remain.

## 6. Release gates (all required)
- [ ] Geography, travel, roads, collisions, doors, props, landmarks and interior paths verified.
- [ ] Shared controls and systems intact; no duplicate bindings or town-specific save forks.
- [ ] Every named service works; all retail variants buy/equip/use/save correctly.
- [ ] Distinct minigames playable; skill rewards, failure, retries and exploits tested.
- [ ] Story chapters and decisions verified from start through finale and reload.
- [ ] Day/night signage, theme, assets, NPCs, traffic, audio and performance visually checked.
- [ ] Clean save, migrated save, travel, return and reload tested.
- [ ] Build and regression suite green; blockers documented; user acceptance before declaring final.

A town is not complete when its map is complete. It is complete when a player could live there, play there, earn there, explore there, and return without breaking the rest of Zaylins World.
