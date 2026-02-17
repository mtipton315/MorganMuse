# MorganMuse Design Guidelines

## Brand Identity
MorganMuse is a privacy-first macro and wellness tracker with a calm, trustworthy aesthetic. The app feels sophisticated yet approachable—designed for users who want powerful tracking without complexity or paywalls. Memorable element: Three distinct visual themes (Midnight, Rosé, Maison) that transform the entire app experience.

## Navigation Architecture

**Root Navigation:** 5-tab bottom navigation
- **Home** - Dashboard with today's macros, contextual cards, quick actions
- **Food** - Food library, search, meals, favorites
- **Move** - Workout logging and history
- **Fast** - Fasting timer and history
- **Settings** - Profile, preferences, privacy controls

**Modal Screens:**
- Terms & Conditions (first launch gate)
- Onboarding flow (Welcome → Theme → Profile → Macros → Weight)
- Log Food, Add Workout, Voice Draft
- Cycle screens (when enabled via Settings)
- Progress Photos, Measurements, Export (accessed from Settings)

## Design System

### Spacing (8pt Grid)
- Base unit: 8
- Screen padding: 16 (horizontal)
- Section spacing: 16 (vertical)
- Card padding: 16
- Card radius: 16
- Button height: 48
- Input height: 48
- Tab bar height: 64

### Typography (Inter Font)
- Title Large: 28pt/Bold 700/34 line height
- Section Title: 18pt/Semibold 600/24 line height/0.2 letter spacing
- Body: 16pt/Regular 400/22 line height
- Body Medium: 16pt/Medium 500/22 line height
- Caption: 13pt/Regular 400/18 line height
- Micro: 11pt/Regular 400/14 line height
- Button text: 0.4 letter spacing

### Color Themes

**Midnight Mode (Default)**
- Primary: #0A2A66 | Secondary: #2F6FED
- Background: #F6F8FC | Card: #FFFFFF
- Text: #0B1220 primary, #556070 secondary
- Success: #1C7C54 | Warning: #B86B00
- Divider: #E3E8F2 | Shadow: rgba(10,42,102,0.10)
- Tab: #8A95A6 inactive, #0A2A66 active

**Rosé Mode**
- Primary: #E64B8A | Secondary: #FF8BB6
- Background: #FFF6FA | Card: #FFFFFF
- Text: #1B1220 primary, #6B5A66 secondary
- Success: #1C7C54 | Warning: #B86B00
- Divider: #F0DDE7 | Shadow: rgba(230,75,138,0.12)
- Tab: #B8A0AD inactive, #E64B8A active

**Maison Mode**
- Primary: #1A1A1A | Secondary: #C9B38A
- Background: #FBF7EF | Card: #FFFFFF
- Text: #151515 primary, #5C564F secondary
- Success: #2A6F56 | Warning: #9A6B2F
- Divider: #E8DFD1 | Shadow: rgba(26,26,26,0.10)
- Tab: #9B948B inactive, #1A1A1A active

### Visual Style
- Cards: Subtle shadow using theme shadow token
- Buttons: Primary filled, secondary outline with primary border
- Inputs: 1px divider border, focused state uses primary
- Badges: Soft backgrounds, never neon
- Progress bars: Height 8-10, radius 8-10
- No gradients, no emojis

## Screen Specifications

### Terms & Conditions (First Launch)
- Scrollable card with sections: Privacy, Local Storage, Community, Ads, Medical Disclaimer, Export, Age 13+
- Checkbox disabled until scrolled to bottom
- "I agree" label, Continue button (disabled until checked)

### Onboarding
1. **Welcome** - Title, tagline, Continue button
2. **Theme Selection** - 3 cards with color swatches and names
3. **Profile Setup** - Name input, sex selection (Woman/Man/Prefer not to say)
4. **Macro Targets** - Protein (required), Carbs/Fat (optional), Calories (optional)
5. **Weight Input** - Value + unit picker (lb/kg), Finish button

### Home Screen
- **Header:** "Hello {name}" (Title Large) + mic icon button (top right)
- **Macro Card:** Today's totals (Protein/Carbs/Fat/Calories), each showing consumed/target/remaining with progress bar below. Bar colors: Primary for protein, Secondary for carbs, Warning for fat, Primary for calories.
- **Contextual Card:** Show Fast card (if active) OR Cycle card (if enabled), never both
- **Quick Actions:** Horizontal scrollable pills (Add Food, Scan Label, Add Meal, Copy Yesterday, Add Workout) - height 40, radius 20
- **Sections:** Recents (last 15 foods), Favorites, Saved Meals
- **Ad Banner:** Bottom, height 60, non-intrusive

### Food Screen
- **Search bar:** Height 48, radius 12, left search icon, right clear button
- **Segmented Control:** My Foods | Meals | Favorites | Common | Community | Results
- **Search Results:** Grouped by source (My Foods, Common, Community, USDA, Open Food Facts) with group labels (Caption, weight 600, 0.6 letter spacing)
- **Food Rows:** Name (Body Medium), serving (Caption), calories (right), confidence badge

### Log Food Screen
- Selected food name (Title Large)
- Quantity stepper + unit chips (0.5, 1, 1.5, 2)
- Unit segmented control: Serving | Grams | Ounces
- Meal type: Breakfast | Lunch | Dinner | Snack
- Save button fixed bottom (height 48, radius 16)

### Move Screen
- Primary "Add Workout" button at top
- Workout entry: Type picker, Duration input, Intensity selector, optional calories override
- History list grouped by date (row height 56)

### Fast Screen
- **Active State:** Large timer (Title Large), countdown below if target set, progress bar (height 10, radius 10), Stop/Edit buttons
- **Inactive State:** Start button, preset chips (12h, 14h, 16h, 18h, 24h), custom input, mode toggle (Count Up/Count Down)

### Settings Screen
- List sections: Profile, Themes, Toggles (Cycle/Weight Goal/Community/App Lock/Fasting Reminders/Label Photo), Privacy, Export, Terms
- Row height 56, toggles right-aligned

### Cycle Screens (When Enabled)
- Calm aesthetic, neutral calendar markers
- Overview, Add Period, Backfill History, Predictions
- Home card shows: Cycle Day X, Phase name, gentle insight line

### Progress Photos & Measurements
- Protected by App Lock (Face ID or 4-digit passcode)
- Photos via iOS picker only, stored in app sandbox
- Measurements: line charts per type (Weight, Waist, Hips, etc.)

### Voice Draft Screen
- Record button (or text input fallback)
- Parsed item cards: Name, Quantity/Unit, "Log This" and "Edit" buttons
- Clear Draft button

## Required Assets

**App Icons:**
- icon.png - App icon for device home screen
- splash-icon.png - Launch screen logo

**Empty States:**
- empty-recents.png - Home Recents section (calm illustration of empty plate)
- empty-meals.png - Food Meals tab (illustration of meal planning concept)
- empty-workouts.png - Move history (illustration of person stretching)
- empty-fast-history.png - Fast history (illustration of clock/timer)

**Illustrations:**
- welcome-hero.png - Onboarding welcome screen (abstract macro tracking visual)
- theme-previews.png - Theme selection cards (color swatch previews for each theme)

**Badges:**
- badge-label-verified.png - Small badge for label-scanned foods
- badge-community.png - Small badge for community foods
- badge-api.png - Small badge for API-sourced foods

All illustrations should match the selected theme's color palette and maintain a sophisticated, minimal style. Use soft, rounded shapes and avoid overly detailed graphics.