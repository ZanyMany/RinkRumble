# Rink Rumble

A landscape 3D arcade hockey game for phone and PC. Play 1v1, 2v2 or 3v3 against bots, set up custom games, or practise in free play.

## Controls

| Move | Touch | Keyboard and mouse |
|---|---|---|
| Skate | Left stick | WASD |
| Shoot | Hold Shoot, let go in the green, drag to aim | Hold and release left click |
| Pass / call for it | Pass button, drag to aim | Space or right click |
| Deke / burst | Deke button | Shift |
| Poke check | Poke button | E, or left click on defence |

## Files

- `index.html`: the built game. Edit `src/` and run `bash build.sh` instead of editing it directly.
- `src/sim.js`: rules, physics, goalies and bots
- `src/view.js`: graphics, controls, menus and online rooms
- `src/head.html`: page layout and styles
- `test/balance.js`: plays bot matches and prints stats (`node test/balance.js src/sim.js`)

## Online play

The Friends mode uses Claude artifact rooms, so it only works in the Claude version of the game. Everything else works anywhere.

Uses [three.js](https://threejs.org) r128 (MIT).
