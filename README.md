# Chromaracing
Low-poly 3D arcade racer: 10 cars, 10 tracks, 9 AI opponents. Three.js + vanilla JS.

## Run, build, deploy
Needs Node 20. `npm install`, then `npm run dev` (local) or `npm run build` (output in `dist/`).
To publish: push these files to the `main` branch of a GitHub repo, then set Settings > Pages > Source to **GitHub Actions**.

## Controls
W/Up accelerate, S/Down brake/reverse, A D/Left Right steer, Space handbrake, Shift nitro, R reset, C camera, Esc pause.

## Graphics
Performance (default, 720p cap), Balanced (900p), Quality (1080p). Higher presets add scenery, draw distance and blob shadows.

## Browsers
Current Chrome with WebGL.

## Not included
Ghost car, elevation changes, real-time shadows, extra particles, render interpolation.
