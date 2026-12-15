# LoveAlarm UI Tour

Based on code examination of all source files in `src/`.

## Screen Hierarchy (Expo Router)

```
src/app/
├── _layout.tsx           → Root layout with BleLifecycle, fonts, alarm alerts
├── index.tsx             → Loading screen (shows while AsyncStorage hydrates)
├── onboarding.tsx        → First-time: name + photo setup
├── (tabs)_layout.tsx     → Bottom tab navigator (Nearby | Likes | Profile | Settings)
│   ├── nearby.tsx        → Main Bluetooth discovery screen
│   ├── likes.tsx         → Secret likes screen (before mutual reveal)
│   ├── profile.tsx       → Your profile card & stats
│   └── settings.tsx      → Bluetooth, alerts, demo mode, privacy
└── manage-likes.tsx      → Full list of incoming likes with unmatch/match
```

## Tab Navigator (Bottom Tabs)

From `src/app/(tabs)_layout.tsx`:
- **Nearby** — `heart-circle-outline` / `heart` icon; badge shows live incoming count
- **Likes** — `heart-outline` / `heart` icon; shows secret likes + mutual matches
- **Profile** — `person-outline` / `person`; your card, stats, edit profile
- **Settings** — `options-outline` / `options`; Bluetooth status, alerts, demo mode, erase data

## Screen-by-Screen UI

### 1. Onboarding Screen (`src/app/onboarding.tsx`)

First-time setup. User enters a name (max 30 chars) and optionally picks a profile photo.

- **Header**: Rose gradient background, "LoveAlarm" wordmark, "NO ACCOUNT · NO CLOUD · JUST NEARBY" tagline
- **Body**:
  - Photo picker (camera icon + preview or rose fallback gradient)
  - Name input with counter "X/30"
  - Privacy pills: "Nearby only · Works offline · Mutual reveal"
  - CTA button: "Enter LoveAlarm"
- **Footer**: Shield icon + "The app keeps one-sided likes masked until you both choose each other."

### 2. Nearby Screen (`src/app/(tabs)/nearby.tsx`)

Main screen when Bluetooth is active.

- **Top bar**: Status chip (label + dot color: success/warning/danger), Refresh/Restart button
- **Center**: Large fingerprint heart animation (pulsing animated heart-icons)
- **Bottom section** (3 columns):
  - **Count**: Large white number + "heart/hearts near you"
  - **Seal**: HeartSeal component + "X person/people nearby · tap to see"
  - **Linear gradient haze** effects over gradient hero background (#00D2E3 → #43CAD7 → #8FCBD3 → #E8C8CF)
- **Bottom sheet** (Modal): NearbySheet with:
  - Summary row: persons nearby / nearby likes / mutual matches
  - List of peer cards with avatar, name, meta (proximity + time ago), like button
  - "See who likes you" link → Likes screen
  - Privacy note about one-sided likes

**Status dot colors**:
- Green (`success`): Bluetooth active/ Discovering
- Yellow/Orange (`warning`): Starting / Demo mode
- Red (`danger`): Bluetooth off / unsupported / error

### 3. Likes Screen (`src/app/(tabs)/likes.tsx`)

Shows incoming likes divided into mutual and secret.

- **Header**: "HEARTS BEFORE NAMES" / "Likes" + heart seal icon
- **Note**: "Someone nearby is thinking of you. You get to decide when you find out who."
- **Count row**: Large rose number + label ("No secret hearts yet" / "person is keeping a secret" / "people are keeping a secret")
- **Preview row**: First 5 avatar previews (ringed for mutual, plain for secret)
- **Rule divider**
- **Open button**: "See who is close" → opens ManageLikes
- **Footnote**: "X hearts are still a secret" or "Every nearby heart is already a match"
- **Mutual matches section**: If any mutual likes, shows cards with both names + "You both said yes · nearby now"
- **Outgoing likes section**: People you liked, with status dots (match / nearby / away)
- **Privacy note**: "A one-sided like is masked on the other phone. Names and photos appear in the app only after a mutual like."

### 4. Manage Likes Screen (`src/app/manage-likes.tsx`)

Full list of incoming likes with actions.

- **Header**: "ONE-SIDED LIKES" / "Who likes you" + close button
- **Sheet** modal:
  - Count: "X people have liked you. Y is a match."
  - Legend: lock icon + "Secret until you both like each other"
  - **Mutual matches**: If any, labeled "Identity revealed" with cards showing name + match tag + unmatch button
  - **Secret admirers**: Masked hearts with "Likes you · nearby now" + "Like back" button
  - Empty state: "No likes yet. Keep your phone close and Bluetooth on."
  - **Footer**: "This list is stored only on your phone. It is not uploaded anywhere."
  - **ConfirmDialog**: Unmatch confirmation when user taps "Unmatch" on a mutual match

### 5. Profile Screen (`src/app/(tabs)/profile.tsx`)

Your profile card that nearby phones see.

- **Header**: "THE CARD IN YOUR POCKET" / "You" + pencil "Edit" button
- **Card section** (not editing):
  - Avatar with name + photo (LinearGradient fallback) + rose heart sticker
  - Display name + "This is what nearby phones see while you are in range"
  - "In Bluetooth range only" pill
  - **Stats strip**: Likes count | Mutual count | You liked count
  - "Who likes you" link → Likes screen
  - Privacy note: "Nearby LoveAlarm phones can receive your name, your resized photo, and whether you liked them. Nothing goes to a server."
- **Editing section** (pencil button pressed):
  - Photo change button + preview + remove
  - Name field with "YOUR NAME" label + "Nearby phones receive this name over Bluetooth" hint
  - "Save my card" button + "Your card refreshes the next time someone nearby connects" hint
  - Error state if name is empty

### 6. Settings Screen (`src/app/(tabs)/settings.tsx`)

Configuration and privacy.

- **Header**: "YOUR PHONE, YOUR RULES" / "Settings"
- **Status panel**:
  - Icon (bluetooth / flask for demo) + status label + state dot (color: success/warning/danger/neutral)
  - Text: "Sharing and listening" / "Simulating nearby hearts" / "Nearby discovery is not active"
  - Runtime stats: Scanner / Your card / In range
  - "Foreground note": "Locking the phone or closing the app stops scanning, advertising, and alarms. Turn on Ring in your pocket to stay discoverable." When pocket mode is on (the default), the note confirms that other phones can still find and ring this one with the screen off or the app closed.
- **Alerts section**:
  - "Alarm sound" + "Vibration" setting rows (switches)
  - "Preview" button that plays a test ring (`simulateRing`)
  - "Try it alone" section with Demo mode toggle
  - When demo mode: shows peer count + incoming count + "Test ring" button
- **Privacy & local data section**:
  - "No servers, no accounts"
  - "Mutual reveal"
  - "Proximity, not location" (Bluetooth signal, no GPS)
  - "Start fresh" button → erases profile, likes, matches, nearby history
  - ConfirmDialog: "Erase this phone?"
- **About section**: "LoveAlarm · Fully offline nearby likes · build 1.1.2"

### 7. Index/Loading Screen (`src/app/index.tsx`)

Splash screen while AsyncStorage hydrates.

- Background: Hero gradient (#00D2E3 → #43CAD7 → #8FCBD3 → #E8C8CF)
- Center: "LoveAlarm" logo (white heart on rounded rect) + wordmark + spinner
- Shown only while `!hydrated` (first launch or after store reset)

### 8. Alarm alerts (`src/alarm/useAlarmAlerts.ts`)

Root hook, not a screen. A like rings once and vibrates once; on Android the
sound and vibration come from the native background module, so they work with
the app closed. The visual alert is the big heart on the Nearby screen: it
bursts in place, and the count below it shows how many people like you. Likes
that arrive while the app is not visible also post a notification that opens the
Likes screen.

### 9. ConfirmDialog (`src/ui/ConfirmDialog.tsx`)

Modal confirmation card used throughout:
- Backdrop with semi-transparent color
- Card with icon, title, message, and two action buttons (cancel / confirm)
- Used for: unmatch confirmation, erase phone confirmation

### 10. UI Components (from `src/ui/components.tsx`)

- **Avatar**: Rounded image/initials with optional ring (mutual match) + masking for secret likes
- **Button**: Primary (rose gradient), soft (rose tint), outline, ghost, danger (red)
- **IconButton**: Small circular button with Ionicons
- **StatusPill**: Colored pill with dot and label (neutral/active/warning/danger)
- **SectionLabel**: Row with label + optional action
- **Card**: Rounded card with shadow, optional tone (rose/dark)
- **SettingRow**: Icon + title + description + switch
- **Divider**: Thin horizontal rule
- **EmptyState**: Icon + title + message + optional action button
- **Sheet**: Off-white modal sheet with negative horizontal margins
- **Background**: Full-screen hero gradient with glow effects

### 11. Theme (`src/ui/theme.ts`)

Color palette:
- `background: #FFF7F9`, `backgroundDeep: #F4FBFC`
- `surface: #FFFFFF`, `surfaceRaised: #F7EDF0`
- `rose: #FF5C8A`, `roseBright: #FF7C9F`, `roseDeep: #D92E63`
- `text: #122F38`, `textMuted: #526B73`, `textDim: #879AA0`
- `success: #2F9D6C`, `warning: #B98428`, `danger: #D3455C`
- Gradients: hero, rose, teal, card, screen

Font: DM Sans weights (Regular 400, Medium 500, SemiBold 600, Bold 700)

Spacing, radius (pill: 999 for pills), shadows.

## Key Visual Motifs

- **Rose accent**: #FF5C8A everywhere — pill borders, heart icons, accent strips
- **Cyan-teal hero gradient**: #00D2E3 → #43CAD7 → #8FCBD3 → #E8C8CF (full-screen background)
- **White line-art hearts**: Used in FingerprintHeart (ridge fractal), HeartSeal (16 ticks), Avatar initials
- **Soft shadows**: iOS/elevation-style shadows on cards, modals, seals
- **Rounded corners**: Everything — pills (999 = pill), avatars, cards, sheets

## Navigation Flow

1. **Onboarding** → sets profile → redirects to `/nearby`
2. **Nearby** → bottom tabs: Likes, Profile, Settings
3. **Likes** → "See who likes you" → ManageLikes sheet; mutual → reveal names
4. **Profile** → "Edit" → inline edit name/photo → save → refreshes nearby peers
5. **Settings** → Demo mode toggle → adds 5 simulated peers → "Test ring" → haptic/chime
6. **ManageLikes** → "Unmatch" → ConfirmDialog → removes like, may break mutual match

## Photo Workflow

1. User taps "Choose a profile photo" in onboarding/profile
2. `pickAndPreparePhoto()` → requests library permission → selects image → `expo-image-manipulator` resizes to 320px JPEG → returns base64 + preview URI
3. Photo displayed in Avatar component via `photoDataUri()` → `data:image/jpeg;base64,....`
4. If no photo: rose gradient fallback with camera icon

## Bluetooth Status Indicators

From the status chip in Nearby and the status panel in Settings:

| Phase | Label | Dot Color | Meaning |
|-------|-------|-----------|---------|
| `active` | "Discovering" | Green | Scanning + advertising |
| `starting` | "Starting" | Yellow | Initializing BLE |
| `needs-permission` | "Allow Bluetooth" | Yellow | Permission dialog needed |
| `bluetooth-off` | "Bluetooth off" | Red | Radio powered off |
| `unsupported` | "Not supported" | Red | Device doesn't support BLE LE |
| `error` | "Paused" | Red | Some error occurred |
| `idle` | "Paused" | Neutral | No profile, demo mode, or BLE stopped |
| (demo) | "Simulating nearby hearts" | Yellow | Demo mode active, BLE paused |

## Test Ring / Haptic Preview

- Settings → "Preview" button calls `simulateRing(settings.demoMode ? 'demo-mina' : undefined)`
- Triggers `useAppStore` action `simulateRing` → sets `lastAlarmAt` on a received like → bumps `ringSignal` with reason 'demo'
- Haptics via `expo-haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)` in the foreground fallback
- Sound: plays the LoveAlarm chime once (native module on Android; configurable on/off in settings)
<tool_call>