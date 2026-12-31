# Third-party notices

This site uses or derives from the following third-party projects:

- [Eleventy](https://www.11ty.dev/) — MIT License.
- [Nunjucks](https://mozilla.github.io/nunjucks/) — BSD 2-Clause License.
- [esbuild](https://esbuild.github.io/) — MIT License.
- [Three.js](https://threejs.org/) — MIT License. A pinned local build is used
  by the two browser demos; the rendering API is intentionally not upgraded by
  this migration.
- [Lato](https://fonts.google.com/specimen/Lato) — SIL Open Font License,
  loaded from Google Fonts.
- The SiteGlass displacement technique was adapted from
  [`@taehalim/liquid-glass`](https://github.com/taehalim/liquid-glass) under
  the MIT License.
- [GitHub Octicons](https://github.com/primer/octicons) — MIT License. The
  `git-pull-request-16` and `git-merge-16` icons are inlined in the open-source
  contributions template. Copyright (c) 2026 GitHub Inc.
- The 404 postcard adapts the WebGL card and artwork from
  [RL-Align/rl-align-website#14](https://github.com/RL-Align/rl-align-website/pull/14).
  The images in `public/assets/postcard/` keep the liquid metal shapes and
  robotic hand of the RL-Align community postcard, with new lettering and QR
  codes. The lettering is set in DM Sans, Montserrat, and Spline Sans Mono (SIL
  Open Font License); the fonts are rasterized and not shipped. The artwork
  stays outside this repository's MIT License.

Logos, research figures, paper materials, videos, and other media remain under
the terms of their original owners. See `NOTICE.md`.

## GitHub Octicons license

MIT License

Copyright (c) 2026 GitHub Inc.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Open-source contribution logos

The repository logos in `public/assets/open-source/` identify the upstream
projects associated with the listed contributions. They remain the property
of their respective owners and do not imply affiliation or endorsement.
`manifest.json` records each local image's source, dimensions, and any format
conversion or preparation.

- [SGLang](https://raw.githubusercontent.com/sgl-project/sglang/main/assets/logo.svg)
  — official SVG wordmark with a matching responsive viewBox added.
- [Diffusers](https://raw.githubusercontent.com/huggingface/diffusers/main/docs/source/en/imgs/diffusers_library.jpg)
  — official library artwork with its white background removed and transparent
  margins trimmed; resized proportionally and encoded as lossless WebP.
- [FlashAttention](https://www.linkedin.com/in/wenbo-ji-6950b9187/overlay/1791422238727/single-media-viewer/)
  and [DiffSynth-Studio](https://www.linkedin.com/in/wenbo-ji-6950b9187/overlay/1791422201138/single-media-viewer/)
  — wordmarks prepared from the author's approved LinkedIn project previews,
  with backgrounds removed and transparent margins trimmed.
- [vLLM-Omni](https://raw.githubusercontent.com/vllm-project/vllm-omni/refs/heads/main/docs/source/logos/vllm-omni-logo.png),
  [FastVideo](https://raw.githubusercontent.com/hao-ai-lab/FastVideo/main/assets/logos/logo.svg),
  and [xDiT](https://raw.githubusercontent.com/xdit-project/xdit_assets/main/XDiTlogo.png)
  — approved project artwork prepared with transparent backgrounds, trimmed
  margins, and proportional WebP sizing.
- [Nerfstudio](https://github.com/nerfstudio-project)
  — organization avatar retained as the configured gsplat reference image.
- [RL-Kernel](https://raw.githubusercontent.com/RL-Align/RL-Kernel/main/docs/assets/logo.png)
  — a site-specific horizontal composition of the official flame-and-circuit
  icon with an RL-Kernel text label; this composite is not an official upstream
  wordmark.

Transparent-background preparation and the RL-Kernel composition used built-in
image generation. Cropping of empty margins, proportional resizing, and encoding
were performed locally. Per-file source URLs, dimensions, and transformations
are recorded in `public/assets/open-source/manifest.json`. These prepared images
retain the branding exclusions described in `NOTICE.md`.
