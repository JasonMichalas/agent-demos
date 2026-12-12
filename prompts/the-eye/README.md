# THE EYE

[Watch in 4K](https://jasonmichalas.github.io/agent-demos/prompts/the-eye/) · [Read the 8,092-word prompt](prompt.md) · [Browse the source](src/) · [Download the film](https://github.com/JasonMichalas/agent-demos/releases/download/the-eye-v1/THE_EYE_4K.mp4)

[![An ivory moth with three vermilion marks above a wet jade iris](cover.jpg)](https://jasonmichalas.github.io/agent-demos/prompts/the-eye/)

A white moth approaches the eye of an animal we never see. Watch its reflection.

**90 seconds · 2,700 frames · 3840 × 2160 · 30 fps · Stereo**

Built with Codex and Three.js. Press play for sound. The player starts in 4K. Switch to 1080p for a lighter stream. Space pauses, the arrow keys seek, M toggles sound and F opens fullscreen.

### Inside the film

The moth has four wings that flex from the hinge. A second animation clock controls the creature in the wet surface. Each eye uses a shared 8,192 × 1,536 relief map, with a different pupil shape, pigment and response to light. The splash is a deformed sheet of geometry. The droplets draw on sixteen different poses of the original rig.

The main renderer uses four spatial samples per output pixel. The samples share one instant, preserving the tips of the wings and the edges of the water. A luminance pass raises detail in the shadows and limits sharpening along high-contrast boundaries. The master uses H.264 High Profile with BT.709 color and a target of 50 Mbps.

The original score, *Six Tenths*, passes a three-note phrase between piano, harp, strings, horn, flute and synthesized glass. [The score and sound design](src/score.py) run against the same 90-second timeline as the film.

### Recreate it

See the [build notes](src/README.md) for the frame renderer, instrument recordings, encoding and local compression checks. The [browser player](index.html) plays the finished video independently of the Three.js renderer.

