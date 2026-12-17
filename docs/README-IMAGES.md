# Images for the repository

The eight phone screenshots are rendered from the current app's React Native UI (compiled to web,
390 × 844 at 3× = 1170 × 2532) with demo data injected. The README composites are drawn from those
screenshots in code by `scripts/build-docs-images.py` using the app's own **Playfair Display** and
**Manrope** fonts and the blush/rose palette. The poster and end card are drawn in code by
`marketing/poster/build_poster.py` and `build_endcard.py`.

| File | Size (px) | Use |
|---|---|---|
| `hero.png` | 3200 × 1400 | README banner at the top |
| `social-preview.png` | 2560 × 1280 | Repository → Settings → Social preview |
| `screens.png` | 3200 × 1920 | README "Screens" section |
| `protocol.png` | 3200 × 1960 | README "How the phones talk" section |
| `alarm-policy.png` | 3200 × 1280 | README alarm-policy section |
| `poster.png` | 1600 × 2844 | Printable 9:16 typographic poster (fingerprint heart), also `marketing/poster/heartwave-poster.png` |
| `screenshots/01…08-*.png` | 1170 × 2532 | Individual screens for issues, PRs, release notes |
| `marketing/poster/heartwave-endcard.png` | 1080 × 1920 | Closing card used by the animated ad |

All of these are Android-first: the poster, hero and social preview carry the
"Android 8.0+" label, and every screenshot depicts the current blush/rose HeartWave UI.

> The people shown (Mina Park, Jae Lee, Sora Kim, Alex Rivera, Yuna Choi, "Ava") are the demo
> personas the app ships with, not real users. No real profile data appears in any image.

## Snippets to paste into README.md

Put this directly under the `<h1>` and the badges, before the privacy notice:

```html
<p align="center">
  <img src="./docs/hero.png" alt="HeartWave hero - blush and rose gradient with a Playfair Display wordmark and two tilted phones showing Admirers and the Nearby fingerprint-heart radar" width="100%" />
</p>
```

Screens section (after "What it does"):

```html
## Screens

<p align="center">
  <img src="./docs/screens.png" alt="HeartWave UI on a blush and rose background: Nearby with a borderless soft rose radar wash and fingerprint heart, Admirers with masked admirers and mutual matches, Profile with four stat tiles and HeartWave code, Settings with discovery and alert controls" width="100%" />
</p>
```

Protocol and alarm policy (in "How it works"):

```html
### How the phones talk

<p align="center">
  <img src="./docs/protocol.png" alt="HeartWave BLE service UUID f0e1d2c3-b4a5-4678-9abc-def012340001 with identity (0002, read), inbox (0003, write) and profile (0004, notify) characteristics; sync steps connect, write hello, read identity, record peer, subscribe and request profile, write directed like, disconnect; rotating HMAC-SHA256 tokens per 15 min; PROTOCOL_VERSION = 2; v1 messages rejected; identity gating requires prior hello; block list guards; per-central sliding window rate limits (inbox 30/10s, profile 3/30s, identity 20/10s)" width="100%" />
</p>

### Alarm policy

<p align="center">
  <img src="./docs/alarm-policy.png" alt="Alarm policy: first sighting rings, silence while nearby, 75 seconds out of range before a returning admirer can ring again, minimum 20 seconds between rings for the same person; on Android the native module plays the bundled soft 3-second HeartWave chime once on the alarm audio stream, with an inline heart burst and arrival note on Nearby" width="100%" />
</p>
```

Poster link, e.g. at the end of the README:

```html
<p align="center">
  <a href="./docs/poster.png"><img src="./docs/poster.png" alt="HeartWave official release poster in blush and rose: a white heart filled with rose fingerprint ridges, Playfair Display headline 'Your phone rings when someone nearby likes you', an Official release label, a Download free APK button linking to github.com/EvilPhonix/HeartWave, and v1.0.0 chip" width="45%" /></a>
</p>
```

## Setting the social preview

1. Push `docs/social-preview.png` to the default branch.
2. Repository **Settings → Social preview → Edit** and upload the file.
3. GitHub recommends 1280 × 640 and a file under 1 MB for the uploader; `docs/social-preview.png`
   is already under 1 MB, or upload a JPEG copy at the same ratio if the uploader objects.
4. Verify by pasting the repository URL into any chat app that renders Open Graph cards.

## Keeping the images honest

If the app changes, regenerate the screenshots rather than editing text in the images. The eight
screenshots currently show:

1. **Nearby** in demo mode with three nearby incoming likes and five simulated peers, the rose
   fingerprint heart and heart-shaped radar blips.
2. **Nearby hearts sheet** opened from the status/radar area.
3. **Admirers** with one mutual match and two masked admirers.
4. **Manage likes** ("Quiet likes / Who likes you").
5. **Profile** with the four stat tiles and HeartWave code.
6. **Settings** at the top with discovery, alerts and quiet-hours controls.
7. **Settings** scrolled to **Ring in your pocket**.
8. **Nearby** with the inline like-arrival banner triggered by **Test a nearby ring**.

The hero, social preview, screens, protocol and alarm-policy composites are rebuilt from the
screenshots and app colours with:

```bash
python scripts/build-docs-images.py
```

The poster and end card are rebuilt with their own scripts:

```bash
python marketing/poster/build_poster.py
python marketing/poster/build_endcard.py
```

They draw the heart and fingerprint in code (Pillow), use Playfair Display and Manrope from
`node_modules/@expo-google-fonts/`, and write the docs/marketing copies in one run. No characters,
photos or video frames are involved.

> The people shown (Mina Park, Jae Lee, Sora Kim, Alex Rivera, Yuna Choi, "Ava") are the demo
> personas the app ships with, not real users. No real profile data appears in any image.
