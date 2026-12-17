# HeartWave — OpenArt ad prompt (9:16, 2D arcade, 6 s)

> **Superseded:** the finished ad is self-rendered by `marketing/ad/` → `marketing/ad/heartwave-ad-1080x1920.mp4`. This prompt is kept for reference only.

Target cut: 6 s of animation → fade → `marketing/poster/heartwave-endcard.png`
held ~2.5 s → soft voice: *"The beta test is live on GitHub."*

---

## 0. First: what 40 credits gets you on OpenArt

OpenArt's 40-credit balance is the **Free trial** (one-time, 7 days):

- **No video generation on trial.** The cheapest video in the app is Wan 3.0
  at 480p / 5 s for **100 credits** (about 20 credits/s); trying to generate it
  on trial opens an upgrade prompt. Video costs start at 100 credits.
- **Trial images are watermarked** across the middle and are
  **non-commercial only**, so they can't be used in the ad either.
- Video on the free/trial tier also carries an OpenArt watermark.

So 40 credits cannot produce a finished ad asset. Use the prompt below when
you have a paid plan (Starter $14/mo = 4,000 credits; Plus $34/mo = 12,000
credits adds commercial rights) or paste the same prompt into a free trial
elsewhere (Dreamina / Veo / Hailuo).

If you want to spend the 40 credits on something useful: generate
**storyboard/character reference images** only (trial watermark is fine for
reference), e.g. OpenArt SDXL 1 cr, GPT Image 2.5 Flare 5 cr, Seedream 5.0
Flash 6 cr, Z-Image 8–10 cr, Flux 2 Pro 10 cr. Do not use them in the final cut.

---

## 1. OpenArt setup

| Setting | Value |
|---|---|
| Tool | Video Generator → Text to Video (or Image to Video with a start frame) |
| Aspect ratio | **9:16** |
| Duration | **6 s** with Wan 3.0 (2–30 s supported); models limited to 5 s: use §3 |
| Resolution | 480p or 720p for drafts, 1080p for final |
| Audio | On (Wan 3.0, Kling 4.0, Seedance 2.0/2.5); edit the real chime in anyway |

**Model pick, cheapest first** (OpenArt rates change — the Generate button
shows the exact credit cost before you confirm):

| Model | Why | Rough credits |
|---|---|---|
| **Wan 3.0** | 2–30 s in one clip → true 6 s, native audio, good style lock; cheapest video | 480p ≈ 20 cr/s → **~100 for 5 s, ~120 for 6 s** |
| Seedance 2.0 Mini | Cheap 480p, good 2D cartoon adherence; 5 s clips | ≈ 100 credits / 5 s |
| Kling 4.0 Flash / Kling 4.0 | Best on-style 2D arcade look; usually 5 s or 10 s | from ~100–350 credits |
| Seedance 2.5 / Kling 4.0 (1080p) | Highest fidelity, 5–10× the cost — only after a draft works | 400+ credits |

OpenArt prompt-box rules that matter here:

- **No quotation marks** in the prompt (the model may draw them as on-screen
  text). The prompts below contain none.
- Always end with **no text, no subtitles, no captions, no watermarks** — the
  OpenArt help center says this is what prevents random foreign-language overlays.
- If the model has a separate **Negative Prompt** field, move the "No 3D…"
  terms there and keep the positive prompt clean.
- Keep dialogue lines out of the prompt; the only spoken line is added in the
  edit so it comes out exactly right.

---

## 2. Master prompt — 6 s, one take (copy-paste)

```
2D arcade-style animated short, vertical 9:16, 24fps, exactly 6 seconds, flat cel-shaded vector cartoon with thick dark-navy outlines, bold saturated cyan, rose-pink, cream and deep-navy palette, chunky shapes, simple expressive faces, 16-bit arcade game energy, pixel-art sparkles and star-shaped impact bursts. No 3D, no CGI, no photorealism, no live action.

[0:00-0:01.2] Wide side-view of a city zebra crossing drawn as a cheerful arcade level: flat cyan sky, simple block buildings, cartoon pedestrians bobbing in place. A boy with spiky dark hair, a cyan hoodie, an orange backpack and a dark-navy phone walks in from the LEFT edge toward the right, both thumbs tapping his screen, eyes glued to it. A girl with a dark bob, a rose-pink dress, a cream tote bag and the same dark-navy phone walks in from the RIGHT edge toward the left, staring at her phone. They walk toward each other across the white stripes, looking down.

[0:01.2-0:02.0] At the centre of the crossing they bonk shoulder-first into each other with a comic star-shaped impact burst and no lettering; both reel back and their two phones pop out of their hands and spin upward.

[0:02.0-0:02.8] Both phones land face-up on the white stripes with a small bounce. The boy and the girl bend down fast at the same time and reach for the phones, hands almost touching.

[0:02.8-0:05.8] Both screens light up at the same instant: each flashes a big rose-pink heart with a cyan glow, pulsing ring waves and tiny sparkles; both phones buzz and vibrate while the HeartWave chime rings from both for three seconds. Wide-eyed, they look from the glowing phones to each other and a surprised smile spreads across both faces.

[0:05.8-0:06.0] The whole scene fades to a flat solid deep-navy frame, clean and empty.

Sound: playful 8-bit arcade ambience, light chiptune footsteps, a bouncy comic bonk, two plastic clacks as the phones land, two soft vibration buzzes and a bright romantic chime ringing from both phones together for three seconds. No dialogue. No text, letters, numbers, subtitles, captions, logos, watermarks or readable phone interface; phone screens show only a heart icon and glow.
```

### Negative terms (if there is a separate field)

```
3D, CGI, photorealistic, live action, realistic humans, studio render, glossy render, text, letters, words, numbers, captions, subtitles, comic sound-effect lettering, watermark, logo, readable phone interface, extra fingers, deformed hands, extra limbs, third phone, duplicate characters, two boys, two girls, both characters entering from the same side, character entering from the wrong side, horror, gore, heavy motion blur, jump cuts, horizontal 16:9 framing
```

---

## 3. 5-second variant (for models that only do 5 s)

Every 5 s model keeps the full **3.0 s ring** by tightening the entry.

```
2D arcade-style animated short, vertical 9:16, exactly 5 seconds, flat cel-shaded vector cartoon with thick dark-navy outlines, bold cyan, rose-pink, cream and deep-navy palette, simple expressive faces, 16-bit arcade game energy, pixel sparkles and star burst shapes. No 3D, no photorealism, no live action.

[0:00-0:00.8] Side-view city zebra crossing as a cheerful arcade level with a flat cyan sky, block buildings and a bobbing cartoon crowd. A boy with spiky dark hair, cyan hoodie, orange backpack and dark-navy phone enters from the LEFT edge walking right, staring at his phone. A girl with a dark bob, rose-pink dress, cream tote bag and dark-navy phone enters from the RIGHT edge walking left, staring at her phone.

[0:00.8-0:01.4] In the centre of the crossing they bonk shoulders with a comic star impact burst, no lettering, reel back and drop both phones.

[0:01.4-0:02.0] The two phones land face-up on the white stripes; the boy and girl bend down fast and reach for them at the same moment.

[0:02.0-0:05.0] Both screens flash a big rose-pink heart with cyan glow, pulsing ring waves and sparkles; both phones buzz and vibrate while a warm chime rings from both together for three full seconds. Wide-eyed, they look from the glowing phones to each other and smile.

Audio: playful 8-bit arcade ambience, chiptune footsteps, comic bonk, two plastic clacks, soft vibration buzzes and a bright romantic chime ringing from both phones for three seconds. No dialogue. No text, subtitles, captions, logos, watermarks or readable phone screen.
```

Timing for the 5 s cut: ring sits at **2.0–5.0 s**. Editor crossfades the final frame into the poster; no in-clip fade needed.

---

## 4. Image-to-video route (optional, uses fewer credits on retries)

Text-to-video can drift on style or swap the characters' sides. A locked start
frame fixes both cheaply:

1. Image Generator → 9:16, 2D arcade style, the exact same character
   descriptions as above, showing the boy entering from the left and the girl
   from the right on the crossing, both on phones. Good models: Seedream 5.0
   Flash (6 cr), Flux 2 Pro (10 cr), Nano Banana 2 (20 cr). On a paid plan
   there is no watermark.
2. Video Generator → **Image to Video** with that frame, 5 or 6 s, Wan 3.0
   (or Kling 4.0), paste only the action part of the prompt from `[0:01.2...]`
   onward plus the sound line.
3. **Start & End Frames** (optional): start frame = the locked arcade scene;
   end frame = `marketing/poster/heartwave-endcard.png`. Add to the prompt:
   `The animation ends by smoothly resolving into the attached end frame.`
   Check the URL text stays sharp; if it warps, cut to the poster in the
   editor instead.

---

## 5. Poster + soft voice (always finish in the editor)

OpenArt video models will not reproduce the poster's URL and headline
reliably. Render the 6 s clip, then in CapCut:

1. Cut at the fade (5.8–6.0 s; or at 5.0 s for the 5 s clip).
2. Fade in `marketing/poster/heartwave-endcard.png` (1080 × 1920) over 4–6
   frames, hold **~2.5 s**. Bottom ~350 px is clear for Reels/TikTok UI.
3. Add the real ring: `assets/sounds/heartwave_alarm.mp3` from `assets/sounds/`
   placed at **2.8–5.8 s** (6 s clip) or **2.0–5.0 s** (5 s clip), layered
   twice — panned slightly left and right, second copy +120 ms — so it reads
   as both phones ringing for exactly 3 s. Duck the arcade music under it.
4. Soft voice over the poster, starting ~0.2 s after it appears:
   **"The beta test is live on GitHub."** — warm, close-mic, unhurried,
   slight smile, ~2.2 s. Your own recorded voice or CapCut TTS; not an
   announcer tone. (OpenArt's own voice-over/Dub tools can do it too, as long
   as the read stays soft.)

---

## 6. Delivery checklist

- [ ] 9:16, 1080 × 1920 final, 24–30 fps, H.264 MP4
- [ ] 2D arcade animation only — no 3D, no live action, no generated text
- [ ] Boy enters from the LEFT, girl from the RIGHT; they bonk at centre
- [ ] Phones fly, land, both bend to reach them at the same time
- [ ] Both screens flash heart + pulse rings; alarm rings **3.0 s**
- [ ] Clip ends on the fade/clean frame; poster appears after, held ~2.5 s
- [ ] Voice line: *"The beta test is live on GitHub."* — the only spoken line
- [ ] No OpenArt watermark (needs a paid plan); no commercial use of trial images
