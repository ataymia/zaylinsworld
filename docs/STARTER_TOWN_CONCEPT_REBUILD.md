# Starter Town concept reconstruction

Design authority: user-provided Starter Town illustrated board ("Live • Work • Play • Belong", supplied December 1, 2026). Its district names, hierarchy and visual character are the target, not a claim that the board is a surveyed map. Preserve existing 2,000 m × 2,000 m playable bounds, functional location IDs, interior links and save anchors.

## Implemented reconstruction
- Dreamdrop: historic brick mixed-use buildings, storefront awnings, formal square and fountain.
- Scholar's Quarter: a dedicated athletics site adjacent to the existing school district.
- Parkside: separate tennis courts, pond, playground and planted paths; keep the existing Dreamdrop Park interaction.
- Civic Heights: taller offices with normal door/storey scale, formal gardens. Existing gameplay anchors stay flat pending a complete grade migration.
- Willowbend and Westside: additional street-facing house plots, varied porches/roofs, residential frontage planting, community courts.
- Northworks: organized service yard and industrial lots.
- Market Mile and Eastgate: street-facing retail infill, preserve existing functional access and parking.
- Green perimeter: terrain tessellation, sculpted hills away from the road gateways, grass color variation, individually extracted tree/rock models and authored leafy tree variants.
- Performance: repeated architectural mesh/material pairs instanced, public-space geometry instanced.
- Asset verification: existing trees and rocks are GLB v2 multi-object packs; tree nodes Arbol4, Arbol3, Arbol are accepted only after bounds-ratio checks; individual Rock1–Rock8 likewise. This is structural validation, not a visual certification.

## Release acceptance, still required
1. Browser playtest at walking and driving camera heights, inspect all nine districts against the supplied board.
2. Verify every gameplay door and interior, traffic lanes, parking access, return travel, character save continuity.
3. Tune terrain elevation across Civic Heights together with physics, NPC/vehicle vertical position, traffic control and collision geometry; do not raise visual roads alone.
4. Verify actual rendered building counts, frame time, draw calls, no disappearing roofs or vegetation artifacts, and real Cloudflare deployment.
5. Add functional sports/playground interactions if desired by the established gameplay blueprint; the new courts and playground are environmental geometry at present.

Fishing Harbor is not modified by this reconstruction pass. Do not mark Starter Town complete until the browser visual acceptance and gameplay checks are complete.
