# HeartWave UI Tour

Based on the current source in `src/`, the blush/rose redesign, and the screenshot set in
`docs/screenshots/`.

## Screen Hierarchy (Expo Router)

```text
src/app/
  _layout.tsx           Root layout: Manrope + Playfair fonts, BLE lifecycle, alarm alerts
  index.tsx             Loading gate while AsyncStorage hydrates
  onboarding.tsx        Five-step first-run flow (promise, age, mode, permissions, profile)
  (tabs)/
    _layout.tsx         Bottom tab navigator (Nearby | Admirers | Profile | Settings)
    nearby.tsx          Main Bluetooth discovery screen
    admirers.tsx        Incoming likes, masked admirers, mutual matches
    profile.tsx         Your profile card, four stat tiles and HeartWave code
    settings.tsx        Discovery, alerts, quiet hours, pocket mode, demo mode, privacy
  manage-likes.tsx      Full incoming-likes list and unmatch/block actions (modal)
  add-crush.tsx         Add a crush by HeartWave code (modal)
```

## Tab Navigator (Bottom Tabs)

From `src/app/(tabs)/_layout.tsx`:

- **Nearby** — `radio-outline` / `radio` icon; home radar and inline like arrivals.
- **Admirers** — `heart-outline` / `heart` icon; a small rose dot marks unseen incoming
  likes. Live incoming unlocks are masked until a mutual like.
- **Profile** — `person-outline` / `person`; your card, counts, HeartWave code and editing.
- **Settings** — `settings-outline` / `settings`; discovery, alerts, pocket mode, demo
  mode and privacy controls.

The focused tab sits in a soft blush pill (`tabIconFocused`); the bar itself is white
with a thin rose-tinted top border and a light warm shadow.

## Screen-by-Screen UI

### 1. Onboarding (`src/app/onboarding.tsx`)

Five-step flow with a top wordmark, back button and segmented progress bar:

1. **The HeartWave promise** — `HeartSeal` hero, Playfair headline
   "Close hearts. No cloud. No noise.", four promise rows (Nearby only, Private by
   default, Stays on this phone, Adults 18+ only), and **I understand**.
2. **Age check** — "Are you 18 or older?" with **Yes, I'm 18 or older** or
   **No, I'm under 18** (which stops onboarding with an adult-only notice).
3. **Discovery mode** — "How should nearby hearts find you?" with `DiscoveryModePicker`
   for **Crush mode** (names and photos only after a mutual like) and **Open mode**
   (shares a first-name-and-photo discovery card before a match).
4. **Permissions** — "Let HeartWave hear nearby hearts." with Nearby discovery
   (Bluetooth) and optional Pocket alerts cards, status pills, and **Continue**.
5. **Your card** — "Make your HeartWave card.", optional photo picker, 30-character name
   input with counter, and **Enter HeartWave**.

On web, a note explains that Bluetooth discovery needs the HeartWave Android app while
Demo mode still works.

### 2. Nearby (`src/app/(tabs)/nearby.tsx`)

Main discovery screen.

- **Top bar**: status pill (demo mode, discovering, paused, or attention needed) plus
  round buttons for **Add a crush by code** and refresh/test-ring. In Demo mode the
  action is **Test a nearby ring**.
- **Header**: Playfair **HeartWave** wordmark with a small rose heart and a short
  sentence-case tagline ("Hearts close by", "Simulated hearts nearby" or
  "Discovery is paused").
- **Center**: borderless soft rose radar wash (no outline, rings or crosshairs) with
  heart-shaped blips that gently pulse and a rotating sweep; mutual blips get a rose
  halo. The layered rose `FingerprintHeart` sits in the middle, beating gently. Hold
  the radar (long-press) to pause or resume discovery without erasing anything.
- **Under the heart**: one pill line — "No one nearby has liked you yet",
  "1 person nearby likes you" or "X people nearby like you". It pulses when counts change.
- **Inline like arrival**: the heart bursts in place with small side-hearts, the likes
  line pulses, and a compact banner slides in at the top of the radar for a few seconds:
  "Someone nearby likes you" or "It's mutual with <name>" with a short explanation.
  Mutual arrivals use the rose gradient banner. Tapping it clears the note and opens
  Admirers. There is no full-screen alarm page.
- **Bottom**: gesture hint pill ("Hold the radar to pause" / "Hold the radar to resume")
  and a discovery status line.
- **Hearts sheet** (`src/ui/NearbySheet.tsx`): modal peer list with mutual/secret
  sections, like toggles, block buttons and a **Test ring** action in demo mode.

### 3. Admirers (`src/app/(tabs)/admirers.tsx`)

Incoming likes split into mutual matches and one-sided admirers.

- **Header**: Playfair **Admirers** wordmark and the line "Someone nearby is thinking
  of you. You decide when to find out who."
- **Hero card**: oversized heart watermark, "Hearts for you" kicker, a live count pill,
  large rose number + "people are keeping a secret", mutual hint, masked avatar stack
  (first five), nearby count row, and the gradient **See who likes you** CTA.
- **Secret admirers**: rose-tinted cards with masked hearts, the alias, "Likes you ·
  nearby now" or "Liked you recently", simulated tag, block button, and **Like back**.
- **Mutual matches**: revealed avatar, name, **Match** tag, and a path to Manage likes
  for unmatching.

### 4. Manage Likes (`src/app/manage-likes.tsx`)

Modal list of incoming likes.

- **Header**: "Quiet likes" / Playfair **Who likes you**.
- **Summary**: total and match count, plus the legend "Secret until you both like each
  other".
- **Mutual matches** ("Identity revealed"): rose-toned cards with name + **Match** tag
  + **Unmatch**.
- **Secret admirers**: masked top row (avatar, alias, timing, block button) with a
  full-width **Like back** button beneath.
- Empty state: "No hearts yet" with guidance to keep Bluetooth on or try Demo mode.
- **Footer**: "This list is stored only on your phone. It is not uploaded anywhere."
- **ConfirmDialog**: shown before unmatching a mutual match or blocking a peer.

### 4.1 Share a Heart (`src/app/add-crush.tsx`)

Add-a-crush sheet for people who are not nearby yet.

- **Header**: "Add a crush" kicker, Playfair **Share a heart** title and close button.
- **Your HeartWave code** card: heart seal, the 35-character code (for example
  `HW-FJF6-CYBM-4N0D-X52B-W1ZW-3Y8A-WW`), privacy note, **Copy my code** and
  **Show QR** / **Hide QR** buttons. Showing QR expands a scannable code drawn
  from the same HeartWave ID, with a short caption explaining that a phone camera
  can scan it and the sender enters the code under **Enter their code**.
- **Enter their code** card: HeartWave code input with validation, inline success
  and error banners, **Add to my crushes** button, and **Back to nearby** link.
- **Footer**: explains that adding a code stores one outgoing like on this phone.

### 5. Profile (`src/app/(tabs)/profile.tsx`)

Your card that nearby phones receive.

- **Header**: "Your card" kicker, Playfair **Profile** title, subtitle "A small
  introduction for the people close enough to find you.", and **Edit** / **Cancel**.
- **Card**:
  - Rose-gradient avatar fallback or photo with a small heart seal and status-coloured
    ring; name in Playfair; "This is what nearby phones see while you are in range."
  - **In Bluetooth range only** pill.
  - **Four stat tiles**: likes, matches, liked, nearby.
  - Gradient **Add a crush** button.
  - **Who likes you** link, **Your HeartWave code** card (copyable code with a short
    explanation that the code holds only your random HeartWave ID, never profile fields),
    and **What leaves this phone** privacy note.
- **Editing**: photo picker and fallback, **Make it feel like you.** copy, **Remove
  photo**, name field with **Your name** label, hint "Nearby HeartWave phones receive this
  name over Bluetooth", validation error, and **Save my card**.

### 6. Settings (`src/app/(tabs)/settings.tsx`)

Configuration and privacy.

- **Header**: "Your phone, your rules" / Playfair **Settings**, subtitle "Choose how
  love interrupts you. Everything else stays on this phone."
- **Status panel**: icon and heading (Simulating nearby hearts / Discovery is paused /
  Sharing and listening / Nearby discovery is not active) with status pill and
  explanatory text. Three runtime stats: Scanner, Your card, In range. Shows **Retry
  Bluetooth setup** or **Resume discovery** when relevant, plus a foreground/pocket note.
- **Discovery**: **Quick pause** switch and **Discovery mode** picker (Crush/Open).
- **Alerts**: **Alarm sound**, **Vibration**, **Quiet hours** (default 11:00 PM–7:00 AM
  with Starts/Ends steppers), and **Hear it first** with the **Preview** button.
- **Keep in your pocket**: **Ring in your pocket** toggle (Android, on by default) with
  ongoing-notification explanation and inline status note.
- **Try it alone**: **Demo mode** toggle; when on, shows simulated heart/like counts and
  a **Test ring** button.
- **Privacy & data**: info rows "No servers, no accounts", "Names stay on your phone",
  "Proximity, not location", "Erase data", and the danger **Erase this phone's data**
  button. Confirmation opens `ConfirmDialog` ("Erase this phone's data?") before wiping
  the store and returning to onboarding.
- **Blocked people**: empty note or blocked alias rows with **Unblock**.
- **About**: HeartWave, build 1.0.0, best-effort disclaimer, the **Inspired by LoveAlarm** credit, and a notice that HeartWave is an independent project not affiliated with LoveAlarm or any webtoon, drama, or other app.

### 7. Loading (`src/app/index.tsx`)

Hydration gate while AsyncStorage loads. Blush background with centered HeartWave mark,
wordmark and activity spinner; redirects to onboarding or Nearby.

### 8. Alarm alerts (`src/alarm/useAlarmAlerts.ts`)

Root hook, not a screen. One chime and one vibration per like, never a loop. On Android
the native background module plays `heartwave_alarm` (the official soft 3-second chime
encoded to `assets/sounds/heartwave_alarm.mp3` and the raw Android resource) and vibrates, so it
works with the app closed or the phone in a pocket. The visual alert is inline on Nearby:
the heart bursts, the likes line updates, and a short arrival banner appears. With the
app not visible, a notification is also posted; tapping it opens Likes/Admirers.

### 9. ConfirmDialog (`src/ui/ConfirmDialog.tsx`)

Modal confirmation card used for unmatching, blocking and erasing data. Warm dim
overlay, rounded card, icon, title, message, cancel and confirm buttons (danger tone
for destructive actions).

### 10. Shared UI Components (`src/ui/components.tsx`, `src/ui/`)

- **Background**: peach/blush gradient (`gradients.screen`) with oversized rose heart
  watermarks.
- **Screen**: safe-area scroll container with optional bottom padding and the HeartWave
  wordmark.
- **Button**: rose-gradient primary, soft rose tint, outline, ghost and danger variants.
- **IconButton**: minimum 38–48 px round button with Ionicons and accessibility label.
- **Card**: rounded white/rose-tinted card with soft rose shadow; optional `rose` tone.
- **Avatar**: photo or gradient initials, optional mutual ring, masked lock treatment.
- **StatusPill**: neutral / active / warning / danger pill with a dot.
- **SectionLabel**: Playfair section label prefixed by a small rose heart, optional action.
- **SettingRow**, **InfoRow**, **Divider**, **EmptyState**, **Sheet**.
- **FingerprintHeart**: layered rose heart with heartbeat pulse, arrival burst, small
  side-hearts and ring; respects reduced-motion settings.
- **RadarDisc**: borderless soft rose wash that fades to transparent at the rim
  (no outline, rings or crosshairs), rotating sweep, pulsing heart blips and mutual
  halos.
- **HeartWaveQr**: scannable QR rendered with plain Views from the HeartWave code,
  used by Share a heart.
- **HeartSeal**: decorative heart mark / avatar fallback.
- **NearbySheet**, **DiscoveryModePicker**, **ConfirmDialog**.

### 11. Theme (`src/ui/theme.ts`)

Blush-and-rose palette:

- `background: #FFF6F2`, `backgroundDeep: #FBE4E0`
- `surface: #FFFFFF`, `surfaceRaised: #FBE9E4`, `surfaceSoft: #FFF9F7`
- `primary: #C2255C`, `primaryBright: #9C1B49`,
  `primarySoft: rgba(194, 37, 92, 0.10)`, `primaryFaint: rgba(194, 37, 92, 0.05)`
- `glowGold: #8A5E12` (amber accents), `glowGoldSoft: rgba(138, 94, 18, 0.14)`
- `text: #3B1F2B`, `textMuted: #6B5260`, `onAccent: #FFF9F7`
- `border: rgba(120, 45, 70, 0.12)`, `borderStrong: rgba(194, 37, 92, 0.38)`
- `success: #2E6B4F`, `warning: #7A5200`, `danger: #A83232`
- Gradients: `screen` (`#FFF9F5 → #FFEEE9 → #FADDE2`), `hero`, `coral`
  (`#C2255C → #9C1B49`), `coralSoft`, `gold`, `card`, `blush`, `radar`
  (`#FFFFFF → #FFF4F4 → #FADCE3`).

Typography:

- **Playfair Display** — `display` (700 Bold), `displayItalic` (700 Bold Italic) and
  `displaySemi` (600 SemiBold) for wordmarks, screen titles, section labels and
  poster/promo headlines.
- **Manrope** — Regular 400, Medium 500, SemiBold 600 and Bold 700 for body, labels,
  buttons and captions.

Kickers are sentence case with no uppercase transform. Radius: cards 24, sheets 32,
pills 999. Soft rose-tinted shadows (`glow.card`, `glow.coral`, `glow.gold`,
`glow.sheet`) replace dark elevation. Motion tokens: pulse 4 s, ripple 2.6 s, heartbeat
600 ms, fade 700 ms, press 120 ms.

## Key Visual Motifs

- **Deep rose accent** `#C2255C` on icons, pills, links, heart blips and the gradient CTA.
- **Blush-to-cream screens** with faint oversized heart watermarks.
- **Layered rose fingerprint heart** with heartbeat pulse, arrival burst and side-hearts.
- **Soft, borderless radar glow** with rotating sweep and heart-shaped blips; halo for mutual.
- **Gradient mutual banner** and warm light surfaces throughout.
- **Playfair headlines + Manrope UI** for a romantic, editorial feel.
- **Soft rose shadows** and generously rounded cards, sheets and pills.

## Navigation Flow

1. **Onboarding** completes five steps → creates the profile → redirects to `/nearby`.
2. **Nearby** — bottom tabs: Admirers, Profile, Settings; top actions: add a crush by
   code (Share a heart), refresh/test ring; tap radar opens the hearts sheet, hold
   radar pauses/resumes.
3. **Share a heart** — copy your code, show its QR for someone to scan, or enter their
   code to add an outgoing like.
3. **Admirers** → **See who likes you** → Manage likes; mutual cards can unmatch, secret
   cards can like back or block.
4. **Profile** → **Edit** → inline name/photo edit → save → refreshes peer card.
5. **Settings** → Demo mode adds simulated peers/likes → **Test ring** triggers the
   inline burst, count pulse, arrival banner and the soft 3-second chime.
6. **ManageLikes** → **Unmatch** / **Block** → ConfirmDialog → updates local store.

## Photo Workflow

1. User taps the photo picker in onboarding or Profile edit.
2. `pickAndPreparePhoto()` requests library permission, picks an image, resizes and
   compresses it to a 320 px JPEG, and returns base64 + preview URI.
3. `Avatar` renders it through `photoDataUri()` (`data:image/jpeg;base64,...`); without
   a photo it shows the rose gradient fallback and initials / camera icon.
4. Photos follow the discovery mode: in Crush mode they are sent only after a mutual
   like; in Open mode they may be included in the first-name discovery card.

## Bluetooth Status Indicators

From the status chip on Nearby and the status panel in Settings:

| Phase | Label | Dot color | Meaning |
|---|---|---|---|
| `active` | "Discovering" | Green | Scanning + advertising |
| `starting` | "Starting" | Yellow | Initializing BLE |
| `needs-permission` | "Allow nearby" | Yellow | Permission dialog needed |
| `bluetooth-off` | "Bluetooth off" | Red | Radio powered off |
| `unsupported` | "Not supported" | Red | Device doesn't support BLE LE |
| `error` | "Needs attention" | Red | Some error occurred |
| `idle` | "Paused" | Neutral | No profile, demo mode, pause, or BLE stopped |
| demo | "Demo mode" | Yellow | Simulated hearts nearby; real BLE paused |

## Test Ring / Haptic Preview

- Settings → **Preview**, or Nearby's **Test a nearby ring** / **Test ring** button,
  calls `simulateRing(settings.demoMode ? 'demo-mina' : undefined)`.
- `simulateRing` sets `lastAlarmAt` on a received like and bumps `ringSignal` with reason
  `'demo'`, triggering the inline heart burst, count pulse and arrival banner.
- Haptics via `expo-haptics` (`notificationAsync(Success)`) in the foreground fallback.
- Sound plays the official soft 3-second chime `heartwave_alarm.mp3` once (native background module on
  Android; `expo-audio` fallback elsewhere), respecting sound and quiet-hours settings.
