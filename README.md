# Rink Rumble

A landscape 3D arcade hockey game for phone and PC. Play at https://zanymany.github.io/RinkRumble/

**Modes:** 1v1, 2v2 and 3v3 against four levels of bots, the Rumble Cup, shootouts, two skills drills, custom games, free play, and online rooms.

## Controls

| Move | Touch | Keyboard and mouse |
|---|---|---|
| Skate | Left stick | WASD |
| Shoot | Hold the right side, let go in the green | Hold left click (or J), let go in the green |
| Aim a shot | Drag up or down for that side of the net, toward the net to go high | Point at the spot on the net, high or low |
| Curve a shot | While winding up, push the left stick up or down | While winding up, press W or S |
| Pass / call for it | Pass button, drag to aim | Space or right click |
| Deke / sprint | Deke button: tap / hold | Shift: tap / hold |
| Poke check | Shoot button turns red: tap it | E, or left click on defence |

A short controls card appears on your first match and any time from the pause menu.

## Files

- `index.html`: the built game. Edit `src/` and run `bash build.sh` instead of editing it directly.
- `src/sim.js`: rules, physics, match flow, shootout and drills (no graphics)
- `src/ai.js`: goalies and bots
- `src/audio.js`: saved settings and all sound
- `src/art.js`: the 3D arena, skaters and effects
- `src/play.js`: drawing a match, camera, input and HUD
- `src/ui.js`: menus, modes, unlocks and results
- `src/net.js`: online rooms
- `src/main.js`: the main loop
- `src/head.html`: page layout and styles

## Tests

- `node test/balance.js [games]`: bot matches, difficulty ladder, skater balance and shot success
- `node test/drills.js`: drills, shootouts and custom rules
- `node test/skills.js`: skill moves, and how much they help
- `node test/landing.js`: checks shots land inside the circle players are shown
- `node test/controls.js`: skating, turning, curves, spins, jukes, aim and poke checks work the same in every direction

## Online play

The Friends mode uses Claude artifact rooms, so it only works in the Claude version of the game. Everything else works anywhere.

Uses [three.js](https://threejs.org) r128 (MIT).
