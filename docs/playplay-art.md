# Playplay artwork

Use the homepage card as the character reference. Keep features readable at gameplay size, not just at poster size.

- Shared illustrations live in img/. Keep the original mascot sheet cards.png intact. Store new standalone art as img/<game>-<subject>.png or SVG. Keep lettering in HTML.
- img/playplay-art.js is a classic script. Load it before a game renderer. Call PlayplayArt(context) once per canvas to get the palette, shapes, text, eye and burst helpers. These draw in local units. Use save/translate/scale/restore when posing parts.
- Each game owns its characters, skill definitions and timing. See createArena in 01 - So many of them/arena.js. Reuse one icon for pickups and HUD. Use silhouettes as well as colors.
- Paint stationary artwork once on a separate canvas. Draw only moving parts and timed effects per frame. Keep collisions in simulation coordinates.
- For a new mascot, sketch one strong pose, then test the silhouette at 32, 48 and 96 pixels. Separate eyes, limbs and props only where they actually move. Use SVG for authored shapes and transparent PNG for detailed stills. Make an atlas only after profiling.
- Check light and dark backgrounds, screen edges, crowded scenes and small viewports. Keep new shared assets free of game state and third-party logos.
