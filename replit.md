# MorganMuse

## Overview

MorganMuse is a privacy-first iOS macro and wellness tracking app built with React Native and Expo. It enables users to track food, fasting, workouts, progress photos, measurements, and optional cycle tracking — all without paywalls for core macro tracking features.

The app follows a local-first data model where personal health logs stay on the device using SQLite, while a lightweight Express backend handles food database API proxies and an optional community food library.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

- **Framework**: React Native with Expo SDK 54, TypeScript
- **Navigation**: React Navigation v7 with native stack and bottom tabs
- **State Management**: React Context for app state, TanStack React Query for server data
- **Local Storage**: AsyncStorage for settings/preferences, SQLite (expo-sqlite) for structured health logs
- **UI Components**: Custom component library following an 8pt spacing grid with Inter font
- **Animations**: React Native Reanimated for smooth micro-interactions
- **Theming**: Three color themes (Midnight, Rosé, Maison) with runtime switching

### Navigation Structure

Four-tab bottom navigation with centered floating action button (FAB):
1. Dashboard - Home screen with macro progress, quick actions, contextual cards
2. Diary - Date-based food log with calories summary (Goal - Food + Exercise = Remaining), meal sections (Breakfast, Lunch, Dinner, Snacks)
3. Move - Workout logging and history
4. More - Settings hub with all preferences, features, and data management

**Floating Action Button (FAB)**: Centered 56px button overlapping tab bar by 28px, triggers PlusMenuSheet
**PlusMenuSheet**: Bottom sheet with 2x2 grid (Log Food, Scan Label, Voice Log, Log Workout) and secondary rows (Log Meal, Copy Yesterday, Start Fast, Log Water when water tracking enabled)

Modal screens for: Terms acceptance, Onboarding flow, Food Search, Log Food, Add Workout (with exercise builder), Scan Label, Theme Picker, Edit Profile, Edit Macros

**Food Logging Flow**: All "Add Food" entry points (Plus menu, Dashboard quick action, Diary meal sections) navigate to FoodSearchScreen first. User searches or selects from recent/core foods, then proceeds to LogFoodScreen with the selected food. After saving, navigation resets to Diary tab.

**DateContext**: Global state for selected date across all main screens (Dashboard, Diary, Move). Provides selectedDate (Date object), selectedDateStr (YYYY-MM-DD string), navigation methods (goPrevDay, goNextDay, setSelectedDate), and utility methods (formatDateLabel, isToday, isFutureDate). Supports viewing and pre-logging data for any past or future date.

**DateNavigator**: Shared component with left/right arrow buttons and center date label. Shows "Today", "Yesterday", "Tomorrow", or formatted date (e.g., "Mon, Feb 2"). Tapping the date label opens a cross-platform date picker (iOS spinner, Android default, web input). Used on Dashboard, Diary, and Move screens.

**Meal Type Defaults**: Context-aware meal type selection - breakfast before 11am, lunch before 3pm, dinner before 8pm, snack after.

### Settings Sub-Screens

- **Edit Profile**: Change display name
- **Edit Macros**: Adjust daily macro targets (protein, carbs, fat) with real-time calorie calculation (4 cal/g for protein/carbs, 9 cal/g for fat). Supports two modes: Track Macros and Calorie Goal with auto-adjustment
- **Measurements**: Track 9 body measurements (weight, waist, hips, chest, neck, left/right arms, left/right thighs) with history and loss calculations per body part. Tap individual history entries to edit or delete them.
- **Progress Photos**: Camera/gallery integration with date tagging, side-by-side comparison mode, and long-press to delete
- **Cycle Overview**: Percentage-based cycle tracking with 7 character-themed phases (Cozy Hermit, Curious Fawn, Capable Main Character, Social Sunbeam, Productive Goblin, Hungry Little Gremlin, Sleepy Little Potato). Shows phase insights and optional "What helps today" tips. Tap period history entries to delete them.
- **Water Tracking**: Track daily water intake in ounces. Enabled by default. Dashboard shows Water card with daily total and optional progress bar when goal is set. Quick-add presets (8, 12, 16, 24 oz) plus custom amount input. Set optional daily goal (common goals: 64, 80, 96, 128 oz) in More > Features > Daily Water Goal.
- **Edit Water Goal**: Modal screen to set or remove daily water goal. Quick select buttons for common goals plus custom input.
- **Vitamin Tracker (VitaminTrackerScreen)**: Track daily vitamin/supplement intake with check-off functionality, color-coded cards, streak tracking, and daily completion stats. Supplements have customizable colors, dosage info, frequency settings, and optional scheduled reminders. Toggle-able via More > Features > Vitamin Tracking.
- **Add Vitamin (AddVitaminScreen)**: Modal to add/edit supplements with name, color picker, dosage, frequency (daily/specific days), and multiple reminder times with labels. Uses expo-notifications for scheduled daily reminders (native only, no-op on web via platform-specific files).

### 75 Challenge Screens

- **Challenge Onboarding (ChallengeOnboardingScreen)**: 3-step modal flow: welcome screen, mode selection (Hard/Soft), and start date picker with summary. Saves ChallengeConfig and enables Challenge tab.
- **Challenge Screen (ChallengeScreen)**: Main challenge tab replacing Move tab when active. Shows day counter (Day X of 75), progress bar, daily task checklist with checkboxes, Save Day button, and stats (streak, completed days, grace/rest days for Soft mode). Modals for grace day prompts, reset confirmations, and completion celebration.
- **Challenge Calendar (ChallengeCalendarScreen)**: Monthly calendar view with color-coded status dots (green=complete, yellow=partial, red=missed). Tap days to see task details. Month navigation with legend.
- **Challenge Settings (ChallengeSettingsScreen)**: Challenge info display, daily task rules, switch mode (resets progress), reset challenge, and end challenge options.
- **Challenge Data**: Stored in AsyncStorage keys @macromuse_challenge (config), @macromuse_challenge_days (day logs), @macromuse_challenge_photos (photos). ChallengeStorage in storage.ts provides all CRUD and helper methods.
- **Hard Mode**: 6 daily tasks (2 workouts including 1 outdoor, strict diet, 1 gallon water, 10 pages reading, progress photo). No grace days. Incomplete day triggers immediate reset.
- **Soft Mode**: 4 daily tasks (45 min movement, eat well + 64oz water, 10 min mindful activity, 7-8 hrs sleep). 3 total grace days, 1 rest day per week, weekly progress photos.
- **Navigation**: When challengeEnabled setting is true, Challenge tab replaces Move tab in bottom navigation.

### Nutrition Library Screens

- **My Foods (MyFoodsScreen)**: Browse and manage custom foods plus core foods database. Features search bar, source filter chips (All, Custom, Core, USDA, OFF), pull-to-refresh. Tap food to view details, create new custom foods.
- **Create Custom Food (CreateCustomFoodScreen)**: Form to add/edit custom foods with name, brand, serving info, and macros. Validates required fields.
- **Food Detail (FoodDetailScreen)**: View food nutrition details, toggle favorite status, log to diary with serving adjustment.
- **Meals (MealsScreen)**: Browse saved meal templates showing name, item count, and total macros per serving. Empty state prompts to create first meal.
- **Meal Detail (MealDetailScreen)**: View meal composition with servings selector, total nutrition, and item breakdown. Actions: log meal to diary, edit meal, delete meal, toggle favorite.
- **Edit Meal (EditMealScreen)**: Create or modify meal templates. Add/remove foods, adjust quantities, set default servings. Navigates to FoodSearch to add items.
- **Favorites (FavoritesScreen)**: Quick access to favorited foods and meals. Filter tabs (All, Foods, Meals). Tap item to view details.
- **Draft Parser (DraftParserScreen)**: Parse multi-line text input (comma/newline separated) into individual food entries. Match each to foods from database, log all resolved items at once.

### Data Edit/Delete Capabilities

All logged data can be edited or deleted by tapping on the item to open an action modal:

- **Food Logs (Home Screen)**: Tap recent food entries to delete them
- **Workouts (Move Screen)**: Tap workout cards to edit duration/calories, copy workout, or delete. Strength workouts support detailed exercise logging with name, reps, and weight per exercise. Exercises can be duplicated for set variations.
- **Fasting History (Fast Screen)**: Tap completed fast sessions to delete them
- **Measurements (Measurements Screen)**: Tap history entries to edit values or delete
- **Cycle/Period Entries (Cycle Overview)**: Tap period history to delete entries
- **Progress Photos**: Long-press on photos to delete them

### Backend Architecture

- **Runtime**: Node.js with Express
- **Purpose**: Lightweight API proxy layer only
- **Endpoints**: USDA FoodData Central proxy, Open Food Facts proxy, Community Food Library (food metadata only), OCR nutrition label scanning
- **Database**: PostgreSQL with Drizzle ORM for community food data
- **CORS**: Configured for Replit domains and localhost development

### Data Privacy Model

- Personal health logs (food logs, fasting, workouts, measurements, photos, cycle) stored locally only
- Community Food Library stores only anonymized food metadata, not user associations
- Community contribution is opt-in and disabled by default
- Users can export and delete all local data

### Design System

- 8pt spacing grid with base unit of 8
- Screen padding: 16px horizontal, section spacing: 16px vertical
- Card padding/radius: 16px, button/input height: 48px
- Typography: Inter font with weights 400-700, sizes from 11-28pt
- Tab bar height: 64px with safe area respect

## External Dependencies

### Mobile Platform

- **Expo SDK 54**: Core mobile framework with new architecture enabled
- **expo-sqlite**: Local SQLite database for health logs
- **expo-secure-store**: Secure credential storage
- **expo-camera**: Photo capture for progress photos and label scanning
- **expo-haptics**: Tactile feedback
- **expo-local-authentication**: Biometric app lock
- **expo-notifications**: Scheduled vitamin/supplement reminders (platform-specific: native only, web gets no-op stubs via notifications.web.ts)

### Backend Services

- **PostgreSQL**: Database for community food library (requires DATABASE_URL)
- **Drizzle ORM**: Type-safe database queries and migrations
- **USDA FoodData Central API**: Food nutrition data (proxied through backend)
- **Open Food Facts API**: Additional food database (proxied through backend)

### UI/UX Libraries

- **@expo-google-fonts/inter**: Typography
- **react-native-reanimated**: Animations
- **expo-blur/expo-glass-effect**: Visual effects
- **@react-navigation**: Navigation stack