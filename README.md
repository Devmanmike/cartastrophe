# Cartastrophe! (browser prototype)

A goofy downhill shopping-cart race. Steer a runaway cart down Junk Hill against 3 AI carts,
scoop up weird junk for points, bonk rivals, launch off ramps, and don't fly off the edge.

**Play:** https://devmanmike.github.io/cartastrophe/

## Controls
- **Keyboard:** steer ← → / A D · boost ↑ / W / Space · brake ↓ / S · Enter = start/restart · Esc = menu
- **2 players (same keyboard):** P1 = WASD, P2 = arrow keys
- **Phone:** hold ◀ ▶ to steer, pink BOOST button, STOP to brake

## Scoring
Junk (sock 25, duck 50, toaster 60, pizza 75, gnome 100, gold trophy 250) · smash light junk +5 ·
BONK a rival +15 · KNOCKOUT (rival wipes out within 2s of your bonk) +100 · BIG AIR off a ramp +30 ·
finish bonus 500 / 300 / 150 / 50.

## Tech
Single self-contained `index.html` (HTML5 canvas + vanilla JS, Web Audio bleeps, no assets, no libraries).
Fixed-timestep physics at 120 Hz. `window.CART` exposes game state for automated tests.

Tests: `node tests/play.js <url>` (desktop 1280x800 + phone 412x915 via Playwright) and `node tests/twoplayer.js <url>`.

Prototype for a planned Godot 4 version (Steam + free web demo).
