# Intentional asset-to-placement production standard

Effective 2026-12-01. Complete the current town before expanding to another. Finish the Fishing Harbor release pass first; Revamp Starter Town's visual architecture alongside Fishing Harbor while preserving its playable systems. Do not begin the next town until these release-critical passes are complete.

For every required location or object:
1. Consult its town blueprint, gameplay purpose, access path and surrounding scene.
2. Inspect existing GLB content, not only the filename or catalog description. Salvage genuinely recognizable assets; reject generic geometry disguised by different filenames. Compare geometry, not merely whole-file hashes.
3. Author the missing model with functional silhouette, coherent materials, believable construction, scale and grounding. Put hand-curated assets under public/assets/models/curated/<town>/ so the legacy bulk generator cannot overwrite them.
4. Immediately integrate the model at a meaningful site: coordinate space, rotation, physical footprint, terrain/water level, road and pedestrian clearance, door approach, collision and interaction requirements. Do not count unplaced files as progress.
5. Test the exact runtime asset path and placement, record model/load/road/collision checks and visually review the real scene. Keep visual review pending if unavailable. No town is release-ready solely because automated checks pass.
6. Commit the integrated change and advance to the next location. Reuse verified repeatable assets (benches, hydrants, street trees) where context makes sense; don't clone unrelated landmark types. Prioritize complete playable locations, including interior furniture, NPCs, fish/wildlife, relevant services and minigames. Do not spend an entire run only writing reports or producing unused batches.

## Confirmed inherited problems
At commit 80d38951552ad408e8de84ec3a7541ad21b99037, the generated Harbor Master Hall, waterfront house and lighthouse shared identical binary geometry and geometry metadata; the life ring and rental boat also shared identical binary geometry. Keep the originals for audit/history, not release certification. Curated replacements for all five now exist and Harbor routes to them; the more detailed breakwater-lighthouse.glb is the active lighthouse. Visual review and other asset families remain pending. Existing model counts do not represent distinct production-ready assets.

## First placement
Breakwater lighthouse: curated GLB; existing authored site (-1060,-5430), translated by the Harbor parent +2600 Z to world (-1060,-2830). 34m maximum footprint, 64m maximum height; rock plinth intersects the water plane with a -0.6m base offset. Preserve existing gameplay/site IDs. Procedural generator source included for reproducibility. Structural check added; visual playtest and full CI remain required.

## Starter Town landmark replacements
Police Station, Zaylins Prep, Iron City Gym and Chicken Spot have separate curated GLBs and an explicit runtime placement path. Existing authored parcel centers, frontage, interaction IDs and collider dimensions are preserved; the curated fronts face the actual frontage. The regression tests inspect named functional parts, binary uniqueness, and placement bounds. Live visual and entrance playtests remain mandatory. Next: retail, automotive, homes, worktower, trees, furniture and other required environment details, then the remaining towns one at a time.
