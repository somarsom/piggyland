# PiggyLand

A 3D open-world browser game where you play a very fat pig in a very big forest. Eat everything, dig up truffles, roll in mud, talk to other pigs, finish seven missions and do not get eaten.

## Play

Play it at https://somarsom.github.io/piggyland/. To run it on your own computer, serve this folder and open it in a browser:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000. An internet connection is needed, because three.js loads from a CDN.

## Controls

| Key | Action |
|---|---|
| W A S D, mouse | Walk, look |
| Shift | Run |
| E | Eat, dig, talk |
| F or click | Ram |
| Q | Sniff |
| C | Sneak |
| Space | Jump |
| M | Map |
| P | Pause and settings |

## Code

There is no build step. `js/main.js` is the game loop, `js/world.js` the forest, `js/animals.js` and `js/sculpt.js` the creatures, `js/missions.js` the story, `js/predators.js` the enemies, `js/voice.js` and `js/audio.js` the sound.
