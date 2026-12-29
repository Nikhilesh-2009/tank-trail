# Tank Trail

A modular HTML5 Canvas 2D tank game with a 6-level campaign, responsive 900x600 scaling, and Windows 11 integrated graphics optimizations.

## Running Locally

Start the zero-dependency Node.js static server:

`powershell
$env:PORT=8091; npm start
`

Then open http://127.0.0.1:8091 in your browser.

## Controls

- **W / S** or **Arrow Up / Down**: Drive forward / reverse
- **A / D** or **Arrow Left / Right**: Turn hull
- **Q / E** or **Mouse**: Rotate turret
- **Space**: Fire cannon
- **R**: Restart current level
- **Enter / N**: Advance to next level after victory

## Campaign Levels

1. **Training Ground** — Hazard-free tutorial level with 2 checkpoints
2. **Desert Outpost** — Full desert battlefield with 10 obstacles and 10 hazards
3. **Rocky Outpost** — First shooting enemy tank (Scout) and moving hazards
4. **Desert Combat Zone** — Two shooting enemies, LOS cover, and 4 objectives
5. **Industrial Base** — Three aggressive enemies and dense flanking cover
6. **Fortified Stronghold** — Final 4-enemy challenge with campaign victory sequence

## Enemy AI States

- **Green (Patrol)**: Follows waypoints calmly
- **Yellow (Suspicious / Investigation)**: Player spotted in FOV cone with clear LOS
- **Red (Pursuit)**: Actively chases and fires when in range with clear LOS

Enemies never detect or shoot through solid walls.

## Enemy Difficulty Tiers

- **Scout**: 2 HP, faster patrol, 2.3s fire cooldown
- **Trooper**: 3 HP, balanced speed, 1.9s fire cooldown
- **Heavy**: 4 HP, armored, 1.7s fire cooldown, longer range
