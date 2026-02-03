export interface ExerciseData {
  id: string;
  name: string;
  category: "cardio" | "strength" | "studio" | "outdoor" | "sport" | "recovery";
  metLight: number;
  metMedium: number;
  metHard: number;
}

export const EXERCISE_MET_DATA: ExerciseData[] = [
  { id: "walking_easy", name: "Walking (easy)", category: "cardio", metLight: 2.5, metMedium: 3.0, metHard: 3.5 },
  { id: "walking_moderate", name: "Walking (moderate)", category: "cardio", metLight: 3.0, metMedium: 3.5, metHard: 4.0 },
  { id: "walking_brisk", name: "Walking (brisk)", category: "cardio", metLight: 3.5, metMedium: 4.3, metHard: 5.0 },
  { id: "treadmill_incline", name: "Treadmill Incline Walk", category: "cardio", metLight: 4.0, metMedium: 6.0, metHard: 8.0 },
  { id: "jogging", name: "Jogging", category: "cardio", metLight: 6.0, metMedium: 7.0, metHard: 8.0 },
  { id: "running", name: "Running", category: "cardio", metLight: 8.0, metMedium: 9.8, metHard: 11.5 },
  { id: "cycling_leisure", name: "Cycling (leisure)", category: "cardio", metLight: 4.0, metMedium: 6.0, metHard: 8.0 },
  { id: "cycling_vigorous", name: "Cycling (vigorous)", category: "cardio", metLight: 6.0, metMedium: 8.0, metHard: 10.0 },
  { id: "stationary_bike", name: "Stationary Bike", category: "cardio", metLight: 4.8, metMedium: 6.8, metHard: 8.8 },
  { id: "elliptical", name: "Elliptical", category: "cardio", metLight: 4.8, metMedium: 5.5, metHard: 6.5 },
  { id: "stair_stepper", name: "Stair Stepper", category: "cardio", metLight: 5.0, metMedium: 8.8, metHard: 9.5 },
  { id: "rowing_machine", name: "Rowing Machine", category: "cardio", metLight: 4.8, metMedium: 7.0, metHard: 8.5 },
  { id: "rowing_water", name: "Rowing (on water)", category: "outdoor", metLight: 5.0, metMedium: 7.0, metHard: 8.5 },
  { id: "jump_rope", name: "Jump Rope", category: "cardio", metLight: 8.0, metMedium: 10.0, metHard: 12.3 },
  { id: "swimming_laps", name: "Swimming Laps", category: "cardio", metLight: 5.8, metMedium: 7.0, metHard: 9.8 },
  { id: "aqua_aerobics", name: "Aqua Aerobics", category: "studio", metLight: 4.0, metMedium: 5.5, metHard: 7.0 },
  { id: "yoga_gentle", name: "Yoga (gentle)", category: "studio", metLight: 2.0, metMedium: 2.5, metHard: 3.0 },
  { id: "yoga_power", name: "Yoga (power)", category: "studio", metLight: 3.0, metMedium: 4.0, metHard: 5.5 },
  { id: "pilates", name: "Pilates", category: "studio", metLight: 2.8, metMedium: 3.5, metHard: 4.5 },
  { id: "barre", name: "Barre", category: "studio", metLight: 3.0, metMedium: 3.8, metHard: 5.0 },
  { id: "stretching", name: "Stretching", category: "recovery", metLight: 2.0, metMedium: 2.3, metHard: 3.0 },
  { id: "mobility", name: "Mobility Session", category: "recovery", metLight: 2.0, metMedium: 2.5, metHard: 3.5 },
  { id: "strength_general", name: "Strength Training", category: "strength", metLight: 3.0, metMedium: 4.0, metHard: 6.0 },
  { id: "weight_lifting", name: "Weight Lifting (vigorous)", category: "strength", metLight: 5.0, metMedium: 6.0, metHard: 6.5 },
  { id: "bodyweight_circuit", name: "Bodyweight Circuit", category: "strength", metLight: 4.0, metMedium: 6.0, metHard: 8.0 },
  { id: "kettlebell", name: "Kettlebell Workout", category: "strength", metLight: 5.0, metMedium: 7.0, metHard: 9.0 },
  { id: "hiit", name: "HIIT", category: "cardio", metLight: 7.0, metMedium: 9.0, metHard: 11.0 },
  { id: "crossfit", name: "CrossFit", category: "cardio", metLight: 8.0, metMedium: 10.0, metHard: 12.0 },
  { id: "bootcamp", name: "Bootcamp Class", category: "studio", metLight: 6.0, metMedium: 8.0, metHard: 10.0 },
  { id: "aerobics_low", name: "Aerobics (low impact)", category: "studio", metLight: 4.5, metMedium: 5.0, metHard: 6.0 },
  { id: "aerobics_high", name: "Aerobics (high impact)", category: "studio", metLight: 6.0, metMedium: 7.3, metHard: 8.5 },
  { id: "zumba", name: "Zumba", category: "studio", metLight: 5.0, metMedium: 6.5, metHard: 8.0 },
  { id: "dance", name: "Dance Workout", category: "studio", metLight: 4.0, metMedium: 6.0, metHard: 7.5 },
  { id: "hiking", name: "Hiking", category: "outdoor", metLight: 5.0, metMedium: 6.0, metHard: 7.5 },
  { id: "hiking_uphill", name: "Hiking (uphill)", category: "outdoor", metLight: 6.0, metMedium: 7.5, metHard: 9.0 },
  { id: "rucking", name: "Rucking", category: "outdoor", metLight: 6.0, metMedium: 7.0, metHard: 8.5 },
  { id: "basketball", name: "Basketball", category: "sport", metLight: 6.0, metMedium: 8.0, metHard: 9.5 },
  { id: "soccer", name: "Soccer", category: "sport", metLight: 7.0, metMedium: 8.5, metHard: 10.0 },
  { id: "tennis", name: "Tennis", category: "sport", metLight: 5.0, metMedium: 7.3, metHard: 8.5 },
  { id: "pickleball", name: "Pickleball", category: "sport", metLight: 4.0, metMedium: 5.5, metHard: 7.0 },
  { id: "volleyball", name: "Volleyball", category: "sport", metLight: 3.0, metMedium: 4.0, metHard: 6.0 },
  { id: "boxing", name: "Boxing (bag/drills)", category: "sport", metLight: 6.0, metMedium: 7.8, metHard: 10.0 },
  { id: "kickboxing", name: "Kickboxing", category: "sport", metLight: 7.0, metMedium: 9.0, metHard: 10.5 },
  { id: "martial_arts", name: "Martial Arts", category: "sport", metLight: 6.0, metMedium: 8.0, metHard: 10.3 },
  { id: "skating", name: "Skating", category: "sport", metLight: 4.0, metMedium: 6.0, metHard: 8.0 },
  { id: "skiing", name: "Skiing (downhill)", category: "sport", metLight: 5.0, metMedium: 6.8, metHard: 8.0 },
  { id: "snowboarding", name: "Snowboarding", category: "sport", metLight: 4.5, metMedium: 5.5, metHard: 7.0 },
  { id: "kayaking", name: "Kayaking", category: "outdoor", metLight: 3.5, metMedium: 5.0, metHard: 6.5 },
  { id: "paddleboarding", name: "Paddleboarding", category: "outdoor", metLight: 3.0, metMedium: 4.0, metHard: 6.0 },
  { id: "rock_climbing", name: "Indoor Rock Climbing", category: "sport", metLight: 5.0, metMedium: 7.5, metHard: 9.0 },
];

export const POPULAR_EXERCISE_IDS = [
  "walking_brisk",
  "running",
  "strength_general",
  "hiit",
  "yoga_gentle",
  "cycling_leisure",
  "swimming_laps",
  "hiking",
];

export const CATEGORY_LABELS: Record<ExerciseData["category"], string> = {
  cardio: "Cardio",
  strength: "Strength",
  studio: "Studio",
  outdoor: "Outdoor",
  sport: "Sports",
  recovery: "Recovery",
};

export type Intensity = "light" | "medium" | "hard";

export function getMetValue(exercise: ExerciseData, intensity: Intensity): number {
  switch (intensity) {
    case "light":
      return exercise.metLight;
    case "medium":
      return exercise.metMedium;
    case "hard":
      return exercise.metHard;
  }
}

export function calculateCalories(
  metValue: number,
  weightKg: number,
  durationMinutes: number
): number {
  const caloriesPerMinute = (metValue * 3.5 * weightKg) / 200;
  return Math.round(caloriesPerMinute * durationMinutes);
}

export function lbsToKg(lbs: number): number {
  return lbs / 2.20462;
}

export const DEFAULT_WEIGHT_LB = 160;
