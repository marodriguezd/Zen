# Third-party notices — Zen

Only factual, directly verifiable information. No legal conclusions are made
here; the project owner is responsible for license compliance review.

Note on origin: Bubble-Breathing and Hydrocicle were separate
repositories consumed as git submodules, and from Dec 2026 their code
was **vendored in-tree** in this repository (Zen is the single living
repo; the standalone repos remain as legacy). The vendored trees
corresponded exactly to the last upstream mains at vendoring time —
Bubble-Breathing `76c909e` and Hydrocicle `c5f41f1`, both 10 Dec 2026.
For 1.2.0 both modules were rewritten natively inside Zen
(`src/components/breathing/` and `src/components/hydro/`) and the
vendored trees were removed: Zen's breathing and cold-exposure modules
are **based on** those two upstream projects, credited below.

## Project license (Zen's own code)

- Zen's own code (Copyright (c) 2026 Miguel Ángel Rodríguez Dalí) is
  licensed under the **GNU General Public License v3.0 only**
  (GPL-3.0-only; full text in the root `LICENSE`). It was relicensed
  from MIT in December 2026.
- The breathing and cold-exposure modules are Zen's own native code,
  **based on** the Apache-2.0 works Bubble-Breathing and Hydrocicle
  (credited in the sections below). Apache-2.0 is compatible with
  GPL-3.0.
- Everything else redistributed with Zen is GPL-3.0 compatible: the
  npm dependencies (MIT, ISC, 0BSD, Apache-2.0/MIT dual), the Android
  native dependencies (Apache-2.0), the Tauri shell crates
  (MIT OR Apache-2.0), the Syne and Inter typefaces (OFL 1.1, bundled content)
  and the soundscapes (CC0 recordings and project-generated audio).
  The per-layer dependency map is in `fdroid/AUDIT.md`.

## Bubble-Breathing (breathing module — based on)

- Zen's breathing module (`src/components/breathing/`) is based on the
  `marodriguezd/Bubble-Breathing` project, at commit `76c909e`
  (upstream main, 10 Dec 2026, Block 4 safety/a11y merge) — the version
  vendored in Dec 2026 and rewritten natively for 1.2.0.
- License file in the upstream repository: `Bubble-Breathing/LICENSE`,
  containing the full text of the **Apache License, Version 2.0
  (January 2004)** (verified at that commit).
- Its README states the project is licensed under the Apache 2.0
  License.
- Its `package.json` declares no `license` field.
- Upstream repository metadata (`marodriguezd/Bubble-Breathing`) declares
  license `apache-2.0` (SPDX `Apache-2.0`), consistent with the file above.

## Hydrocicle (cold-exposure module — based on)

- Zen's cold-exposure module (`src/components/hydro/`) is based on the
  `marodriguezd/Hydrocicle` project, at commit `c5f41f1` (upstream
  main, 10 Dec 2026, Block 4 safety/license merge) — the version
  vendored in Dec 2026 and rewritten natively for 1.2.0.
- License file in the upstream repository: `Hydrocicle/LICENSE`,
  containing the full text of the **Apache License, Version 2.0
  (January 2004)**. It was added upstream in Block 4 of the Zen audit
  (10 Dec 2026), closing the gap recorded in earlier revisions of this
  file, where the README already claimed Apache-2.0 but no `LICENSE`
  file existed.
- Its README states the project is licensed under the Apache 2.0
  License.
- Its `package.json` declares `"license": "Apache-2.0"`.

## Syne and Inter typefaces (bundled font files)

- Files: `src/assets/fonts/syne-latin.woff2`,
  `src/assets/fonts/syne-latin-ext.woff2`,
  `src/assets/fonts/inter-latin.woff2`,
  `src/assets/fonts/inter-latin-ext.woff2` (self-hosted variable fonts,
  bundled into the app; no network fetch at runtime). Syne is the house
  display face (headlines and hero figures); Inter is the body face.
  They replaced the Outfit typeface in the Neon pass (29 Dec 2026).
- Per the in-repo comment in `src/styles/fonts.css`: source is Google
  Fonts, under the **SIL Open Font License 1.1**.
- The full OFL 1.1 license texts are bundled next to the font files in
  `src/assets/fonts/OFL-Syne.txt` and `src/assets/fonts/OFL-Inter.txt`
  and reproduced in the appendix below.

## lucide-react (icon glyphs compiled into the app bundle)

- Delivered via npm (`lucide-react`, `^1.93.0` as pinned by the hub);
  icon SVG paths are compiled into the production bundle.
- Its published `package.json` declares `"license": "ISC"`.

## Runtime frameworks (not redistributed as source)

React, Vite, and Capacitor are build/runtime dependencies resolved
from npm. Their respective license terms apply as published upstream; no
vendored copies are carried in this repository. (The desktop shell is
Tauri v2 since the Dec 2026 migration; Electron is no longer used.)

## Bundled soundscapes (audio files)

- Files: `public/assets/ocean.mp3`, `public/assets/rain.mp3`,
  `public/assets/whitenoise.mp3`.
  All three are free content; provenance per file:
- `ocean.mp3` — "Ocean-waves-binaural" by **L.Finck**, Freesound sound
  #636552, **CC0 1.0**
  (https://freesound.org/people/L.Finck/sounds/636552/). Derived from
  the HQ preview Freesound distributes under the same CC0 license (the
  original WAV requires a Freesound account). Processing with FFmpeg:
  seamless loop (8 s crossfade of the tail into the head) and loudness
  normalization (`loudnorm=I=-16:TP=-2`), encoded MP3 160 kbps.
- `rain.mp3` — "Gentle Rain from Window" by **YostPeter**, Freesound
  sound #523405, **CC0 1.0**
  (https://freesound.org/people/YostPeter/sounds/523405/). Same source
  and processing as above (6 s crossfade, `loudnorm=I=-16:TP=-2`,
  MP3 160 kbps).
- `whitenoise.mp3` — generated by this project with FFmpeg, no
  third-party material: white noise from the `anoisesrc` lavfi source
  (amplitude 0.13), 600 s seamless loop (3 s crossfade), MP3 64 kbps
  mono.
- History: until Dec 2026 `ocean.mp3` was a commercial sample
  ("Listening Earth", © 2007, all rights reserved) and `rain.mp3` /
  `whitenoise.mp3` had undocumented provenance. All three were
  replaced; see `fdroid/AUDIT.md` §5.

## Appendix — SIL Open Font License 1.1 (Syne and Inter typefaces)

```
Copyright 2017 The Syne Project Authors (https://gitlab.com/bonjour-monde/fonderie/syne-typeface)
Copyright 2020 The Inter Project Authors (https://github.com/rsms/inter)

This Font Software is licensed under the SIL Open Font License, Version 1.1.
This license is copied below, and is also available with a FAQ at:
http://scripts.sil.org/OFL


-----------------------------------------------------------
SIL OPEN FONT LICENSE Version 1.1 - 26 February 2007
-----------------------------------------------------------

PREAMBLE
The goals of the Open Font License (OFL) are to stimulate worldwide
development of collaborative font projects, to support the font creation
efforts of academic and linguistic communities, and to provide a free and
open framework in which fonts may be shared and improved in partnership
with others.

The OFL allows the licensed fonts to be used, studied, modified and
redistributed freely as long as they are not sold by themselves. The
fonts, including any derivative works, can be bundled, embedded,
redistributed and/or sold with any software provided that any reserved
names are not used by derivative works. The fonts and derivatives,
however, cannot be released under any other type of license. The
requirement for fonts to remain under this license does not apply
to any document created using the fonts or their derivatives.

DEFINITIONS
"Font Software" refers to the set of files released by the Copyright
Holder(s) under this license and clearly marked as such. This may
include source files, build scripts and documentation.

"Reserved Font Name" refers to any names specified as such after the
copyright statement(s).

"Original Version" refers to the collection of Font Software components as
distributed by the Copyright Holder(s).

"Modified Version" refers to any derivative made by adding to, deleting,
or substituting -- in part or in whole -- any of the components of the
Original Version, by changing formats or by porting the Font Software to a
new environment.

"Author" refers to any designer, engineer, programmer, technical
writer or other person who contributed to the Font Software.

PERMISSION & CONDITIONS
Permission is hereby granted, free of charge, to any person obtaining
a copy of the Font Software, to use, study, copy, merge, embed, modify,
redistribute, and sell modified and unmodified copies of the Font
Software, subject to the following conditions:

1) Neither the Font Software nor any of its individual components,
in Original or Modified Versions, may be sold by itself.

2) Original or Modified Versions of the Font Software may be bundled,
redistributed and/or sold with any software, provided that each copy
contains the above copyright notice and this license. These can be
included either as stand-alone text files, human-readable headers or
in the appropriate machine-readable metadata fields within text or
binary files as long as those fields can be easily viewed by the user.

3) No Modified Version of the Font Software may use the Reserved Font
Name(s) unless explicit written permission is granted by the corresponding
Copyright Holder. This restriction only applies to the primary font name as
presented to the users.

4) The name(s) of the Copyright Holder(s) or the Author(s) of the Font
Software shall not be used to promote, endorse or advertise any
Modified Version, except to acknowledge the contribution(s) of the
Copyright Holder(s) and the Author(s) or with their explicit written
permission.

5) The Font Software, modified or unmodified, in part or in whole,
must be distributed entirely under this license, and must not be
distributed under any other license. The requirement for fonts to
remain under this license does not apply to any document created
using the Font Software.

TERMINATION
This license becomes null and void if any of the above conditions are
not met.

DISCLAIMER
THE FONT SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO ANY WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT
OF COPYRIGHT, PATENT, TRADEMARK, OR OTHER RIGHT. IN NO EVENT SHALL THE
COPYRIGHT HOLDER BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY,
INCLUDING ANY GENERAL, SPECIAL, INDIRECT, INCIDENTAL, OR CONSEQUENTIAL
DAMAGES, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF THE USE OR INABILITY TO USE THE FONT SOFTWARE OR FROM
OTHER DEALINGS IN THE FONT SOFTWARE.
```
