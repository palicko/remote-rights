# Art prompts

Generated 2026-12-01 with ChatGPT image generation (through Codex CLI). The full-size PNGs live in `art/originals/`, which is gitignored. The app uses the WebP versions in `static/art/`.

Every prompt ends with the shared style block below, so new art stays in the same style.

## Shared style

> Hand-painted digital illustration in a stylized painterly look that blends 3D forms with 2D painting: visible textured brushstrokes, crisp inked edges, painted grime and wear, dramatic rim lighting. Palette: deep ink blue-black, crimson lamp glow, cold teal hextech-crystal glow, aged brass and gold, small neon-pink spray-paint accents. Steampunk-industrial undercity mood. No text, no letters, no logos, no characters from existing shows or games.

## Assets

| File                        | Size            | Prompt                                                                                                                                                                                                                                                                                                                                                                       |
| --------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lounge-backdrop`           | 1024×1536       | Cozy, slightly run-down industrial loft living room at night, seen from a sitting position looking down at a low worn wooden coffee table (top clear in the middle). Red-shaded lamp with a crimson pool of light, teal TV glow from the left, brick wall with small neon-pink graffiti doodles, sagging couch with a knitted blanket, popcorn bowl, brass pipes. No people. |
| `hero-backdrop`             | 1536×1024       | View from inside a dark industrial loft through a huge arched window at night over a steampunk undercity: brass towers, pipes, bridges, teal neon and crimson lights, light rain, a distant glowing crystal spire. The left third is darker (room for text).                                                                                                                 |
| `joker-art`                 | 1024×1536       | A grinning cracked brass jester mask with glowing teal crystal eyes, crackling teal energy, neon-pink spray-paint scribbles, X marks and a crude crown doodled around it, sparks and smoke.                                                                                                                                                                                  |
| `graffiti-*`                | 1536×1024 sheet | Neon-pink spray-paint doodles (star, arrow, crown, X, scribbled circle, smiley, heart, sparkle) on solid black, cropped into separate files. Use them with `mix-blend-mode: screen`.                                                                                                                                                                                         |
| `texture-grime`             | 1024×1024       | Seamless dark painted-canvas texture: dry brushstrokes, scratches and grime.                                                                                                                                                                                                                                                                                                 |
| `avatar-alex`, `avatar-sam` | 1024×1024       | Head-and-shoulders portraits of original characters (goggles and undercut; braids and hoodie), lit crimson from one side and teal from the other.                                                                                                                                                                                                                            |

## Added 2026-12-03 (UI polish)

| File | Size | Prompt |
| --- | --- | --- |
| `remote` | 1024×1024 | An ornate hand-held TV remote control as a magical artifact, floating at a slight angle in the center on a pure black background: aged brass body with rivets and worn engravings, rounded crimson buttons, one large glowing teal hextech crystal as the power button, faint teal energy wisps and a few neon-pink spray-paint sparkles around it. Product-shot composition, whole object visible with generous margin. Also the app icon. |
| `avatar-*` (tinker, vix, rook, ember, moth, sprocket, sable, bard) | 1024×1024 | Head-and-shoulders portrait of an original character, looking at the viewer with a confident, playful expression, lit crimson from one side and teal from the other, dark undercity background with soft bokeh lamps, face centered. Plus one line describing the character. |
| `reveal-stage` | 1024×1536 | A small private cinema stage at night inside an industrial loft: crimson velvet curtains pulled open, a single warm brass spotlight cone onto an empty center, dust in the light, teal glow from the sides, neon-pink doodles on the brick walls. Center empty (a poster goes there). No people. |
| `empty-couch` | 1536×1024 | A cozy worn couch in an industrial loft at night with a knitted blanket and an empty popcorn bowl, a brass TV remote with a glowing teal crystal alone on the cushion, the TV off, a red lamp, neon-pink graffiti. Quiet, slightly lonely, inviting. No people. Top third darker. |

`card-back` and `hextech-burst` come from the card-battler prototype (2026-12-01) and are reused for the deal and the Joker.
