# Embedded fonts

The source repository contains all three WOFF2 files listed below. During the build,
`scripts/build.mjs` embeds each one in `client.js` as a base64 `@font-face` rule.

In the npm package and the GitHub release tarball, both Inter weights are embedded only
in `client.js`. Montserrat also ships as `fonts/Montserrat-RL-subset.woff2` because
`index.js` reads it for the boot screen before the client loads. Both license files
ship in `fonts/`. No separate font installation or download is required.

| Family in CSS   | Source file                   | Use                                   | License |
|-----------------|-------------------------------|---------------------------------------|---------|
| `RL Inter`      | `Inter-400-latin.woff2`       | Latin UI and body text, weight 400    | SIL OFL 1.1, `OFL.txt` |
| `RL Inter`      | `Inter-600-latin.woff2`       | Latin UI and body text, weights 500–900 | SIL OFL 1.1, `OFL.txt` |
| `RL Montserrat` | `Montserrat-RL-subset.woff2`  | Wordmark, labels, headings (wght 300–900) | SIL OFL 1.1, `Montserrat-OFL.txt` |

- Inter: Rasmus Andersson, latin subset of the Google Fonts variable build.
- Montserrat: Julieta Ulanovsky et al., Google Fonts variable build subset to Basic Latin
  plus `· — – × ° № ∞`. Montserrat is the closest open match to the geometric grotesque in
  the Rhine Lab film ("RHINE LAB / SYNTHESIZE INFORMATION / ANALYSIS OS").
- Chinese text falls back to the system's Noto Sans SC / Source Han Sans SC, then Microsoft YaHei.
