# HeartWave — Gemini / Veo ad prompt (2D arcade reel, 9:16)

> **Superseded:** the finished ad is self-rendered by `marketing/ad/` → `marketing/ad/heartwave-ad-1080x1920.mp4`. This prompt is kept for reference only.

**Goal:** a ~10 s vertical reel in **2D arcade cartoon style**. The boy enters
from the **left**, the girl from the **right**, both glued to their phones on a
zebra crossing, they bump, drop their phones, bend to grab them — both phones
ring with HeartWave for 3 seconds — the scene fades out, **the attached end card
appears**, and a soft voice says **“Beta test is live on GitHub.”**

- End card to attach: `marketing/poster/heartwave-endcard.png` (1080 × 1920)
- Settings: **9:16 · 1080p · audio on** (Gemini/Veo makes 8 s clips by default —
  either use the 8 s prompt below and add the poster + line in Flow/editor, or
  attach the end card as the last frame and use the extended prompt)
- Free draft first, then 1080p with the same prompt and seed/reference.

> Keep the poster out of the *drawn* scene. Let the animation fade to black and
> attach the real poster as the end frame (or cut it in an editor). Generated
> text in an AI scene always wobbles; the supplied PNG is crisp and has the
> URL.

---

## 1. Style block (2D arcade animation)

Use this wording in every prompt so both clips look like the same show:

```
2D arcade-style cartoon animation, flat vector cel shading with bold dark
outlines, bright saturated palette of cyan, hot pink, cream and deep ink,
clean geometric shapes, expressive rubber-hose limbs and squash-and-stretch,
arcade game energy: floating pixel hearts, comic speed lines, small sparkles
and score-style pops, simple flat-shaded city background with a zebra crossing,
hand-drawn 2D animation feel (not 3D, not CGI, not pixelated, not anime).
```

**Characters (must stay identical in every clip):**

| | Boy | Girl |
|---|---|---|
| Look | early 20s, short messy dark hair, big expressive eyes | early 20s, shoulder-length dark hair, big expressive eyes |
| Outfit | olive-green overshirt, white tee, small canvas backpack | cream knit cardigan over a pale-blue dress, canvas tote bag |
| Prop | matte black phone | matte black phone |

No brand logos, no earphones, no readable text in the scene.

---

## 2. Main prompt — 8 s scene + fade + attached poster + voice

Copy-paste into Gemini. Attach `marketing/poster/heartwave-endcard.png` as the
**end frame / last frame** (in Flow: Frames to video → add last frame).

```
[STYLE]
2D arcade-style cartoon animation, vertical 9:16, 1080p. Flat vector cel
shading with bold dark outlines, bright saturated palette of cyan, hot pink,
cream and deep ink, clean geometric shapes, expressive squash-and-stretch,
arcade game energy with floating pixel hearts, comic speed lines and tiny
sparkles, simple flat-shaded city street with a bold zebra crossing. Hand-drawn
2D animation look — not 3D, not CGI, not pixelated, not anime.

[CHARACTERS]
Boy: early 20s, short messy dark hair, olive-green overshirt over a white tee,
small canvas backpack, holding a matte black phone.
Girl: early 20s, shoulder-length dark hair, cream knit cardigan over a pale
blue dress, canvas tote bag, holding a matte black phone.

[0:00–0:02.5] Side-on wide shot of the zebra crossing, crowd of simple 2D
pedestrians bobbing behind. The boy enters from the LEFT edge walking right;
the girl enters from the RIGHT edge walking left. Both walk straight toward
the centre, heads down, thumbs scrolling on their phones, completely unaware of
each other. Their footsteps land in rhythm like an arcade game.

[0:02.5–0:03.4] At the centre of the crossing their shoulders bump with a
cartoon squash-and-stretch bounce. Both phones pop out of their hands and spin
up into the air. A comic "bump" starburst flashes between them.

[0:03.4–0:04.6] The two phones fall in slow motion and land face-up on the
white zebra stripes a short distance apart. The boy and girl both bend down at
the same moment, hands reaching for the phones, fingers almost touching.

[0:04.6–0:07.4] Close-up on the two phones lying on the stripe: both screens
light up at the exact same instant with a glowing pink heart and cyan pulse
rings, little pixel hearts popping upward. The phones buzz and vibrate. Both
hands stop, then lift the phones. The boy and girl straighten up, look at
their screens, then at each other; big bright surprised smiles, a tiny heart
pops between their heads.

[0:07.4–0:08.0] The scene quickly fades to solid black.

[END CARD] The provided end-card image appears full-frame and stays perfectly
still, sharp and unchanged: the HeartWave fingerprint heart on the cyan-to-
blush gradient, the headline "Beta test now available on GitHub", the pink
"Free beta APK" button and the GitHub URL. Do not redraw, crop, move or warp
the poster.

[AUDIO] Playful light arcade ambience, soft rhythmic footsteps, a comedic
springy bump at 0:02.6, two light plastic clacks when the phones land, and at
0:04.7 both phones ring together with a bright, warm three-second chime plus a
soft vibration buzz. After the fade, a soft, warm, close voice says clearly:
"Beta test is live on GitHub." No other dialogue, no narration, no text on
screen except the provided end card.
```

### If Gemini/Veo only gives you 8 seconds

Generate **only the scene** with the prompt above, ending “The scene quickly
fades to solid black.” Then either:

- **In Flow / editor (recommended):** place `heartwave-endcard.png` on screen
  for 2.5 s after the fade, add a soft voice line (or record it yourself), and
  the ring chime at 4.7 s.
- **Extend in Flow:** use the extension prompt below with the poster attached
  as the start frame of the extension.

**Extension prompt (for the poster beat):**

```
Cut to the provided HeartWave poster image full-frame, perfectly still, sharp
and unchanged, held for 2.5 seconds on the cyan-to-blush gradient with the
fingerprint heart, headline "Beta test now available on GitHub" and pink "Free
beta APK" button. Soft, warm, calm voice says: "Beta test is live on GitHub."
Quiet room tone underneath, no music sting, no other speech, no added text.
```

---

## 3. Shot-by-shot prompts (if you prefer separate clips)

Use the same [STYLE] and [CHARACTERS] blocks in each.

**Clip A — opposite sides, collision (5 s):**
```
2D arcade-style cartoon, 9:16, 1080p. Side-on view of a flat-shaded city zebra
crossing with simple 2D pedestrians bobbing in the background. The boy (short
messy dark hair, olive overshirt, white tee, backpack) enters from the LEFT
edge walking right; the girl (shoulder-length dark hair, cream cardigan, pale
blue dress, tote bag) enters from the RIGHT edge walking left. Both stare down
at black phones, thumbs scrolling, walking toward the centre. They bump
shoulders with a springy cartoon bounce; both phones pop up into the air. Bold
dark outlines, flat cyan/pink/cream palette, pixel-heart particles, comic speed
lines, squash-and-stretch. Playful light arcade ambience, rhythmic footsteps, a
springy bump. No text.
```

**Clip B — phones drop, both bend (2.5 s):**
```
2D arcade-style cartoon, 9:16, 1080p, stylised slow motion. Two black phones
spin and land face-up on white zebra stripes a short distance apart. The boy
and the girl bend into frame from opposite sides, reaching for the phones, hands
almost touching. Flat cel shading, bold outlines, cyan/pink/cream palette,
comic impact stars on the landing. Two light plastic clacks, soft arcade
shimmer. No text.
```

**Clip C — ring for 3 s, look up (4.5 s):**
```
2D arcade-style cartoon, 9:16, 1080p. Close-up on two black phones on the
crosswalk: both screens ignite at the same instant with a glowing pink heart
and cyan pulse rings, pixel hearts floating up, phones vibrating. The boy and
girl lift the phones, look at the screens, then at each other, and beam with
big surprised smiles; a tiny heart pops between them. Warm bright chime ringing
from both phones for three seconds plus soft vibration buzz. Flat colours, bold
outlines, arcade sparkles. No text.
```

---

## 4. Voice line

> **“Beta test is live on GitHub.”**

- Delivery: soft, warm, close, unhurried — a small smile in the voice, not an
  announcer; ~2 seconds.
- Speak it **over the poster**, starting just after the poster lands.
- If the Gemini voice sounds too synthetic, record it on a phone or use a free
  TTS and lower the pitch slightly.

---

## 5. Finishing checklist

- [ ] End frame is the real `marketing/poster/heartwave-endcard.png` — crisp,
      unredrawn, held ~2.5 s
- [ ] Boy enters from the left, girl from the right, both on phones
- [ ] Phones drop, both bend, both phones ring together for ~3 s
- [ ] Scene fades to black before the poster appears
- [ ] Voice says only: “Beta test is live on GitHub.”
- [ ] 1080 × 1920, 9:16, audio normalised, no generated text elsewhere
- [ ] 2D arcade style stays flat/cartoon — no 3D or photoreal frames slip in
