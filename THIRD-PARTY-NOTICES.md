# Third-party notices — Zen v1.1.1

Only factual, directly verifiable information. No legal conclusions are made
here; the project owner is responsible for license compliance review.

Note on origin: Bubble-Breathing and Hydrocicle were separate
repositories consumed as git submodules. Since Dec 2026 their code is
**vendored in-tree** in this repository (Zen is the single living
repo; the standalone repos remain as legacy). The vendored trees
correspond exactly to the last upstream mains at vendoring time —
Bubble-Breathing `76c909e` and Hydrocicle `c5f41f1`, both 10 Dec 2026 —
which is the code the hub's integrated verification ran against.

## Bubble-Breathing (breathing module source)

- Location: `Bubble-Breathing/`, vendored in-tree since Dec 2026
  (formerly the `marodriguezd/Bubble-Breathing` repository, at
  commit `76c909e`, upstream main, Block 4 safety/a11y merge).
- License file present in the vendored tree: `Bubble-Breathing/LICENSE`,
  containing the full text of the **Apache License, Version 2.0
  (January 2004)** (verified in this checkout).
- Its README (`Bubble-Breathing/README.md`) states the project is licensed
  under the Apache 2.0 License.
- Its `package.json` declares no `license` field.
- Upstream repository metadata (`marodriguezd/Bubble-Breathing`) declares
  license `apache-2.0` (SPDX `Apache-2.0`), consistent with the file above.

## Hydrocicle (cold-exposure module source)

- Location: `Hydrocicle/`, vendored in-tree since Dec 2026
  (formerly the `marodriguezd/Hydrocicle` repository, at
  commit `c5f41f1`, upstream main, Block 4 safety/license merge).
- License file present in the vendored tree: `Hydrocicle/LICENSE`,
  containing the full text of the **Apache License, Version 2.0
  (January 2004)**. It was added upstream in Block 4 of the Zen audit
  (10 Dec 2026), closing the gap recorded in earlier revisions of this
  file, where the README already claimed Apache-2.0 but no `LICENSE`
  file existed.
- Its README (`Hydrocicle/README.md`) states the project is licensed
  under the Apache 2.0 License.
- Its `package.json` declares `"license": "Apache-2.0"`.

## Outfit typeface (bundled font files)

- Files: `src/assets/fonts/outfit-latin.woff2`,
  `src/assets/fonts/outfit-latin-ext.woff2` (self-hosted, bundled into the
  app; no network fetch at runtime).
- Per the in-repo comment in `src/styles/fonts.css`: source is Google Fonts,
  Outfit v15, under the **SIL Open Font License 1.1**.
- The full OFL 1.1 license text is bundled next to the font files in
  `src/assets/fonts/OFL.txt` and reproduced in the appendix below.

## lucide-react (icon glyphs compiled into the app bundle)

- Delivered via npm (`lucide-react`, `^1.89.0` as pinned by the hub;
  Bubble-Breathing's own manifest pins `^1.24.0`); icon SVG paths are
  compiled into the production bundle.
- Its published `package.json` declares `"license": "ISC"`.

## Runtime frameworks (not redistributed as source)

React, Vite, and Capacitor are build/runtime dependencies resolved
from npm. Their respective license terms apply as published upstream; no
vendored copies are carried in this repository. (The desktop shell is
Tauri v2 since the Dec 2026 migration; Electron is no longer used.)

## Bundled soundscapes (audio files)

- Files: `public/assets/ocean.mp3`, `public/assets/rain.mp3`,
  `public/assets/whitenoise.mp3` (identical copies are also carried in
  `Bubble-Breathing/public/assets/` and `Hydrocicle/public/assets/`).
- `ocean.mp3` carries embedded ID3 metadata: title "08Ocean", artist
  "Andrew Skeoch & Sarah Koschak", album "Listening Earth website
  samples", comment "© Listening Earth 2007. All rights reserved". Its
  redistribution terms are therefore **not** a free license; this is
  recorded here factually and flagged in `fdroid/AUDIT.md` as the
  blocker for F-Droid distribution.
- `rain.mp3` and `whitenoise.mp3` carry no attribution metadata (only an
  encoder tag); their provenance is not documented in this repository.

## Appendix — SIL Open Font License 1.1 (Outfit typeface)

```
Copyright 2021 The Outfit Project Authors (https://github.com/Outfitio/Outfit)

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
