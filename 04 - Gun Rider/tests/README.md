# Gun Rider Solo maintenance

From the repository root, run `node "./04 - Gun Rider/tests/browser.mjs"`.
Use Node 22+ and Chrome. Set CHROME_PATH to override the Windows executable path.
The test starts a localhost server with a temporary Chrome profile. Its HTML response
omits Firebase and web fonts. It uses the game scripts, map layers and canvas.
Tests inject frame timestamps, keyboard events and a repeatable random sequence.
They cover timeouts, movement, charging, weapons, bot turns, terrain, water,
Killing Time and ten accelerated matches. They do not measure display performance,
audio quality or online behavior.

## Manual check before release

- Serve the repository over HTTP. Open Gun Rider, select Solo, and listen for the
  map scan and match music. Confirm there is no music overlap on rematch.
- Hold Space, switch tabs, then return. Charging should cancel. The hidden time
  should not advance the match. Check smooth aiming and projectile motion.
- Check W on the underside of an island and E on the ground. Compare visible
  craters with landing positions. Verify the setup preview and both result buttons.

## Runtime files

Scripts share the browser global scope. Keep their order in gunrider.html.
The simulation clock advances Solo at 60 ticks per second. Use gameplayNow()
for gameplay deadlines and performance.now() for presentation.
The renderer caches ground pixels until smoothTerrain() invalidates them.
The original alpha samples must stay immutable between matches.

- content.js holds vehicle limits, weapon values and measured Banhkeo offsets.
  Update those offsets and the cloud surface height when replacing map layers.
- controls.js handles keyboard and focus events. projectiles.js handles firing,
  travel, impact and sticky mines. bot.js and killing-time.js own their updates.
- sound.js loads the generated music bundle on entering setup. Rebuild both
  audio bundles with tools/build-audio.mjs after changing audio sources.
- gunrider.js still owns match state, the main loop, terrain, rendering and online.
- archive/ contains unused sound alternatives and the historical HTML snapshot.
  The snapshot is stored as text for reference and is not a playable entry point.
