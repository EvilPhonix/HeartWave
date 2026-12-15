# Images for the repository

All assets are rendered from the app itself (same React Native UI, compiled to web) with the
project's own DM Sans font, colours and icons. Every file is 2× scale, so it stays sharp on retina
and in GitHub's zoomed image view.

| File | Size (px) | Use |
|---|---|---|
| `hero.png` | 3200 × 1400 | README banner at the top |
| `social-preview.png` | 2560 × 1280 | Repository → Settings → Social preview |
| `screens.png` | 3200 × 1920 | README "Screens" section |
| `protocol.png` | 3200 × 1960 | README "How the phones talk" section |
| `alarm-policy.png` | 3200 × 1280 | README alarm-policy section |
| `poster.png` | 1600 × 2844 | Printable 9:16 comic poster, also `marketing/poster/lovealarm-poster.png` |
| `screenshots/01…08-*.png` | 1170 × 2532 | Individual screens for issues, PRs, release notes |

All of these are Android-first: the poster, hero and social preview carry the
"Android 8.0+" label, and `07-pocket.png` shows the **Ring in your pocket** row.

> The people shown (Mina Park, Jae Lee, Sora Kim, Alex Rivera, Yuna Choi, "Ava") are the demo
> personas the app ships with, not real users. No real profile data appears in any image.

## Snippets to paste into README.md

Put this directly under the `<h1>` and the badges, before the privacy notice:

```html
<p align="center">
  <img src="./docs/hero.png" alt="LoveAlarm home screen — an offline Bluetooth dating alarm" width="100%" />
</p>
```

Screens section (after "What it does"):

```html
## Screens

<p align="center">
  <img src="./docs/screens.png" alt="Nearby, Likes, Alarm and Settings screens" width="100%" />
</p>
```

Protocol and alarm policy (in "How it works"):

```html
### How the phones talk

<p align="center">
  <img src="./docs/protocol.png" alt="LoveAlarm BLE service and the seven-step sync loop" width="100%" />
</p>

### Alarm policy

<p align="center">
  <img src="./docs/alarm-policy.png" alt="When the alarm rings: first sighting, silence while nearby, 75 second re-entry gap, rings again on return" width="100%" />
</p>
```

Poster link, e.g. at the end of the README:

```html
<p align="center">
  <a href="./docs/poster.png"><img src="./docs/poster.png" alt="LoveAlarm poster" width="45%" /></a>
</p>
```

## Setting the social preview

1. Push `docs/social-preview.png` to the default branch.
2. Repository → **Settings** → **Social preview** → **Edit** → upload the file.
3. GitHub recommends 1280 × 640 and a file under 1 MB for the uploader; if it complains about size,
   upload a JPEG-compressed copy at the same ratio.
4. Verify by pasting the repository URL into any chat app that renders Open Graph cards.

## Keeping the images honest

If the app changes, regenerate the screenshots rather than editing text in the images. The eight
screenshots currently show: the Nearby hero with 3 incoming likes and 5 people in range, the
Nearby hearts sheet, Likes with 1 mutual match and 2 one-sided admirers, Manage Likes, the Profile
card, Settings with alerts on, Settings scrolled to **Ring in your pocket**, and the full-screen
alarm for a one-sided admirer. The web-only "not supported" banner is hidden in the shots because
it does not exist in the Android build.
