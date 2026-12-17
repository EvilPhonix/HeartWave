# HeartWave — Kling 4.0 ad prompt (9:16, 6 seconds, 2D arcade)

> **Superseded:** the finished ad is self-rendered by `marketing/ad/` → `marketing/ad/heartwave-ad-1080x1920.mp4`. This prompt is kept for reference only.

**Goal:** one 6-second vertical reel. A boy enters from the **left** and a girl
from the **right** across a zebra crossing, both glued to their phones. They
bump into each other, drop their phones, bend to grab them — both phones ring
the HeartWave alarm for **3 seconds** — then the scene fades and the poster
appears with a soft voice: *“The beta test is live on GitHub.”*

Kling 4.0 settings: **9:16 · 6 s (maximum) · sound on · 1080p if your plan
allows**. Generate a draft first, then re-render with the same prompt and seed.

End card to attach after the fade: `marketing/poster/heartwave-endcard.png`
(1080 × 1920, “The beta test is live on GitHub.”).

> Why the poster is not generated inside Kling: AI video warps small type and
> URLs. Let Kling produce the 6 s animation ending on a clean fade, then attach
> the poster in your editor (or as Kling’s last frame — see “Poster and voice”).

---

## 1. Characters (2D arcade designs — keep them consistent)

| | Boy (enters from LEFT edge, walks right) | Girl (enters from RIGHT edge, walks left) |
|---|---|---|
| Look | spiky dark-navy hair, cyan hoodie, orange backpack, sneakers | dark bob, rose-pink dress, cream tote bag, sneakers |
| Phone | chunky dark-navy phone, glowing cyan screen | same |
| Style | flat 2D cel-shaded, thick navy outlines, simple expressive faces | same |

Brand palette: cyan `#00D2E3`, rose `#FF5C8A`, cream, deep navy `#122F38`.
No 3D, no realism, no shading gradients beyond flat arcade glow.

---

## 2. Master prompt — one take, 6.0 seconds

```
2D arcade-style animated short, vertical 9:16, 1080p, 24fps, exactly 6 seconds,
with retro arcade sound. Flat cel-shaded vector cartoon art with thick dark
navy outlines, bold saturated colours (cyan, rose pink, cream, deep navy),
chunky shapes, simple expressive faces, 16-bit arcade game energy, pixel-art
sparkles and star-shaped impact bursts. No 3D, no photorealism, no live action.

[0:00–0:01.2] Wide side-view shot of a city zebra crossing drawn like a
cheerful arcade level: flat cyan sky, simple blocks of buildings, a crowd of
cartoon pedestrians bobbing in place. A boy with spiky dark hair, a cyan hoodie,
an orange backpack and a dark-navy phone walks in from the LEFT edge toward the
right, both thumbs tapping his screen, eyes glued to it. A girl with a dark bob,
a rose-pink dress, a cream tote bag and the same dark-navy phone walks in from
the RIGHT edge toward the left, also staring at her phone. They walk toward
each other across the white stripes, looking down.

[0:01.2–0:02.0] At the centre of the crossing they bonk shoulder-first into
each other: a brief cartoon impact star (no lettering), both reel back, and
their two phones pop out of their hands and spin upward.

[0:02.0–0:02.8] The two phones land face-up on the white stripes with a little
bounce. The boy and the girl both bend down fast and reach for the phones at
the same time, their hands almost touching.

[0:02.8–0:05.8] Both phones light up at the same instant: each screen flashes a
big rose-pink heart with a cyan glow, pulsing ring waves and tiny arcade
sparkles, and both phones buzz and vibrate on the stripes for a full three
seconds. The boy and the girl freeze with wide eyes, look from the glowing
phones to each other, and a surprised smile spreads across both faces.

[0:05.8–0:06.0] The whole scene quickly fades to a flat solid deep-navy frame,
clean and empty, ready for the end card.

Audio: playful 8-bit arcade ambience, light chiptune footsteps, a bouncy comic
bonk at the collision, two light plastic clacks as the phones land, then two
soft vibration buzzes and a bright romantic chime ringing from both phones
together for about three seconds, with a tiny sparkle on each pulse. No
dialogue, no background music, no on-screen text, captions or subtitles, no
logos or watermarks; phone screens show only a heart icon and glow, never
readable interface text.
```

### Negative prompt: there is no box in Kling 4.0

Kling 4.0 removed the separate negative-prompt field, and Kling’s own
[4.0 user guide](https://kling.ai/quickstart/kling-4-model-user-guide) warns
that negative instructions can *increase* the likelihood of errors. Do not
paste a long “avoid” list — there is nowhere to put it, and it tends to summon
the very things it names.

Instead:

- **The master prompt above already contains every lock.** The style is stated
  positively (“flat cel-shaded vector cartoon, thick dark navy outlines …”),
  and the only explicit negatives are the ones Kling’s guide says the model
  adds by default: **no subtitles, no background music** — plus **no dialogue**,
  **no on-screen text, logos or watermarks** because of the phone screens.
- **Describe the opposite of what you don’t want.** “The boy walks in from the
  LEFT edge … the girl walks in from the RIGHT edge … their two phones pop out
  of their hands” does the work that “no wrong side, no extra phones” would
  have done in a negative field.
- **If your interface still shows a “Negative prompt” box** (some older or
  partner UIs do), paste only this short line, nothing longer:

  ```
  subtitles, captions, background music, on-screen text, watermark, logo
  ```

  A long tag list (“deformed hands, extra fingers, third phone, two boys …”)
  is what makes 4.0 generate those things.

---

## 3. Timing and audio map

| Time | Picture | Sound |
|---|---|---|
| 0.0–1.2 s | Boy enters from left, girl from right, crowd, both on phones | 8-bit ambience, chiptune footsteps |
| 1.2–2.0 s | Shoulder bonk at centre, impact star, phones fly up | Comic bonk |
| 2.0–2.8 s | Phones land face-up, both bend and reach | Two plastic clacks |
| 2.8–5.8 s | Both phones light up with heart + pulse rings; **alarm rings 3.0 s**; they look up and smile | Vibration buzzes + HeartWave chime for 3 s |
| 5.8–6.0 s | Scene fades to flat deep navy | Chime tails off |
| Poster (attached, 2.5 s) | `marketing/poster/heartwave-endcard.png` fades in over the navy frame | Soft voice: *“The beta test is live on GitHub.”* |

The HeartWave alarm is exactly **3 seconds** (2.8 → 5.8 s). If Kling’s generated
chime is weak, mute that layer and place the real `assets/sounds/heartwave_alarm.mp3`
twice (slightly left and right, second copy +120 ms) from 2.80 s to 5.80 s.

**Voiceover line (exact):**

> “The beta test is live on GitHub.”

Delivery: soft, warm, close-mic, unhurried, slight smile, about 2.2 s. Start it
about 0.2 s after the poster appears. CapCut TTS or your own voice recording
works well; no announcer tone.

---

## 4. Poster and voice (after the fade)

1. Cut from the 6.0 s clip at the fade (5.8–6.0 s).
2. Fade in `marketing/poster/heartwave-endcard.png` (1080 × 1920) over 4–6
   frames and hold it for about 2.5 s. Its bottom ~350 px is clear for
   Reels/TikTok UI.
3. Play the soft voice line while the poster is on screen.
4. Rebuild the poster after any copy change with
   `python marketing/poster/build_endcard.py`.

Kling 4.0 also accepts a **last frame** — you can attach the poster there so the
clip’s fade resolves into it. The editor route is safer for the URL and
headline, because the frame is used at full resolution without interpolation.

---

## 5. If 6 seconds feels too tight (optional two-clip split)

Each clip is ≤ 6 s, same style and character descriptions as above.

**Clip 1 — crossing and collision (3 s):**

```
2D arcade-style animated short, vertical 9:16, 24fps, 3 seconds, flat
cel-shaded vector cartoon with thick navy outlines and cyan, rose, cream, navy
palette. Wide side view of a zebra crossing with a bobbing cartoon crowd. A boy
in a cyan hoodie with an orange backpack enters from the LEFT edge walking
right, staring at his dark-navy phone. A girl with a dark bob, rose-pink dress
and cream tote enters from the RIGHT edge walking left, staring at her phone.
They meet at the centre, bonk shoulders with a star-shaped impact burst (no
lettering), and both phones fly out of their hands. Playful 8-bit ambience,
chiptune footsteps, comic bonk. No background music, no subtitles, no text, no
logos.
```

**Clip 2 — phones ring and look up (3 s):**

```
2D arcade-style animated short, vertical 9:16, 24fps, 3 seconds, same flat
cel-shaded arcade style and palette. Low close-up of two dark-navy phones lying
face-up on white zebra stripes; a cartoon boy with spiky dark hair, cyan hoodie
and orange backpack and a cartoon girl with a dark bob, rose-pink dress and
cream tote bend down and reach toward them. Both screens flash a rose-pink
heart with cyan glow and pulsing ring waves for the full three seconds while
the phones buzz. The two look up at each other and smile. Bright romantic chime
ringing from both phones, soft vibration buzzes. No dialogue, no background
music, no subtitles, no text.
```

Then cut Clip 1 → Clip 2 → fade → poster + voice.

---

## 6. Delivery checklist

- [ ] 1080 × 1920, 9:16, 24–30 fps, H.264 MP4
- [ ] 2D arcade animation throughout — no 3D, no live action, no generated text
- [ ] Boy enters from the left, girl from the right; they collide at centre
- [ ] Phones are dropped, both characters bend to grab them
- [ ] Alarm rings for 3 seconds on both phones (2.8–5.8 s in the 6 s clip)
- [ ] Scene fades to a clean frame; poster appears after the fade, held ~2.5 s
- [ ] Soft voice line: “The beta test is live on GitHub.”
