# THE EYE

[Watch or explore](https://jasonmichalas.github.io/agent-demos/prompts/the-eye/?v=2) · [Read the 8,092-word prompt](prompt.md) · [Browse the source](src/) · [Download the film](https://github.com/JasonMichalas/agent-demos/releases/download/the-eye-v2/THE_EYE_4K.mp4) · [Download ultrawide](https://github.com/JasonMichalas/agent-demos/releases/download/the-eye-v2/THE_EYE_Wide_1080p.mp4)

[![An ivory moth with three vermilion marks above a wet jade iris](cover.jpg)](https://jasonmichalas.github.io/agent-demos/prompts/the-eye/?v=2)

A white moth approaches the eye of an animal we never see. Watch its reflection.

**90 seconds · 2,700 frames · 3840 × 2160 · 30 fps · Stereo**

Built with Codex and Three.js. Press play for sound. The player opens in 4K. Choose **Wide · 1080p** for a lighter 2560 × 1080 stream with more of the image on each side. Both versions have an uninterrupted picture with no titles or overlays. Space pauses, the arrow keys seek, M toggles sound and F opens fullscreen.

### Explore the eye

Choose **Explore** before or during the film. The camera opens on the corresponding scene. Tap the eye to send a ripple across it, orbit the moth, look inside the liquid crown or travel between the drops. Follow the scales along the wing until you find the ruby eye. In the last scene, drag sideways to separate the two seas.

- Drag to look around. Scroll or pinch to zoom. Shift-drag or use two fingers to pan.
- Jump between the seven scenes with the menu, the arrows beside it, a double tap or keys 1–7.
- Use W and S for distance, A and D to move sideways, Q and E for height and the arrow keys to turn. Press R to reset.
- Pause the motion with K to inspect the scene while the music continues. Choose **Film** to return to the same point in the movie.

Explore uses WebGL 2 and loads only when opened. The film can play independently.

### Inside the film

The moth has four wings that flex from the hinge. A second animation clock controls the creature in the wet surface. Each eye uses a shared 8,192 × 1,536 relief map, with a different pupil shape, pigment and response to light. The splash is a deformed sheet of geometry. The droplets draw on sixteen different poses of the original rig.

The main renderer uses four spatial samples per output pixel. The samples share the same instant to keep the wing tips and the edges of the water distinct. A luminance pass raises detail in the shadows and limits sharpening along high-contrast boundaries. The 4K stream uses H.264 High Profile with BT.709 color and a target of 50 Mbps. It comes from the center of the 5120 × 2160 render at native resolution.

The original score, *Six Tenths*, passes a three-note phrase between piano, harp, strings, horn, flute and synthesized glass. [The score and sound design](src/score.py) run against the same 90-second timeline as the film.

### Recreate it

See the [build notes](src/README.md) for the frame renderer, instrument recordings, encoding and local compression checks. The [browser player](index.html) plays the finished video independently of the Three.js renderer.

