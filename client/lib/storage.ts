import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEYS = {
  FOOD_LOGS: "@macromuse_food_logs",
  WORKOUTS: "@macromuse_workouts",
  FASTS: "@macromuse_fasts",
  MY_FOODS: "@macromuse_my_foods",
  MEALS: "@macromuse_meals",
  FAVORITES: "@macromuse_favorites",
  MEASUREMENTS: "@macromuse_measurements",
  CYCLE_DATA: "@macromuse_cycle",
  VOICE_DRAFTS: "@macromuse_voice_drafts",
  PROGRESS_PHOTOS: "@macromuse_progress_photos",
  WEIGHT_GOAL: "@macromuse_weight_goal",
  TRACKING_START_DATE: "@macromuse_start_date",
};

export interface FoodItem {
  id: string;
  name: string;
  brand?: string;
  servingLabel: string;
  gramsPerServing?: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: "label" | "community" | "api" | "common" | "manual";
  createdAt: string;
}

export interface FoodLog {
  id: string;
  foodId: string;
  foodName: string;
  quantity: number;
  unit: "serving" | "grams" | "ounces";
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
  time: string;
  createdAt: string;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: number;
  weight: number;
  weightUnit: "lb" | "kg";
}

export interface Workout {
  id: string;
  name?: string;
  type: "walking" | "running" | "strength" | "yoga" | "cycling" | "other";
  duration: number;
  intensity: "light" | "moderate" | "hard";
  caloriesBurned: number;
  date: string;
  exercises?: WorkoutExercise[];
  createdAt: string;
}

export interface FastSession {
  id: string;
  startTime: string;
  endTime?: string;
  targetDurationHours?: number;
  mode: "count_up" | "count_down";
  isActive: boolean;
  createdAt: string;
}

export interface Meal {
  id: string;
  name: string;
  foods: {
    foodId: string;
    foodName: string;
    quantity: number;
    unit: "serving" | "grams" | "ounces";
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  createdAt: string;
}

export interface Measurement {
  id: string;
  type: "weight" | "waist" | "hips" | "chest" | "leftArm" | "rightArm" | "leftThigh" | "rightThigh" | "custom";
  customType?: string;
  value: number;
  unit: string;
  date: string;
  createdAt: string;
}

export interface CycleEntry {
  id: string;
  startDate: string;
  endDate?: string;
  symptoms?: string[];
  createdAt: string;
}

export interface ProgressPhoto {
  id: string;
  uri: string;
  date: string;
  notes?: string;
  createdAt: string;
}

export interface WeightGoal {
  goalWeight: number;
  targetDate: string;
  startWeight?: number;
  startDate: string;
  unit: "lb" | "kg";
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

async function getArray<T>(key: string): Promise<T[]> {
  try {
    const data = await AsyncStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

async function setArray<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

export const FoodStorage = {
  async getFoodLogs(date?: string): Promise<FoodLog[]> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    if (date) {
      return logs.filter((log) => log.date === date);
    }
    return logs;
  },

  async addFoodLog(log: Omit<FoodLog, "id" | "createdAt">): Promise<FoodLog> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    const newLog: FoodLog = {
      ...log,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    logs.push(newLog);
    await setArray(STORAGE_KEYS.FOOD_LOGS, logs);
    return newLog;
  },

  async deleteFoodLog(id: string): Promise<void> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    const filtered = logs.filter((log) => log.id !== id);
    await setArray(STORAGE_KEYS.FOOD_LOGS, filtered);
  },

  async updateFoodLog(id: string, updates: Partial<Omit<FoodLog, "id" | "createdAt">>): Promise<FoodLog | null> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    const index = logs.findIndex((log) => log.id === id);
    if (index >= 0) {
      logs[index] = { ...logs[index], ...updates };
      await setArray(STORAGE_KEYS.FOOD_LOGS, logs);
      return logs[index];
    }
    return null;
  },

  async getTodayTotals(): Promise<{ calories: number; protein: number; carbs: number; fat: number }> {
    const today = getToday();
    const logs = await this.getFoodLogs(today);
    return logs.reduce(
      (acc, log) => ({
        calories: acc.calories + log.calories,
        protein: acc.protein + log.protein,
        carbs: acc.carbs + log.carbs,
        fat: acc.fat + log.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  },

  async getRecentFoods(limit: number = 15): Promise<FoodLog[]> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    return logs
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, limit);
  },

  async copyYesterday(): Promise<FoodLog[]> {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split("T")[0];
    const today = getToday();

    const yesterdayLogs = await this.getFoodLogs(yesterdayStr);
    const newLogs: FoodLog[] = [];

    for (const log of yesterdayLogs) {
      const newLog = await this.addFoodLog({
        ...log,
        date: today,
        time: log.time,
      });
      newLogs.push(newLog);
    }

    return newLogs;
  },
};

export const MyFoodsStorage = {
  async getAll(): Promise<FoodItem[]> {
    return getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
  },

  async add(food: Omit<FoodItem, "id" | "createdAt">): Promise<FoodItem> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    const newFood: FoodItem = {
      ...food,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    foods.push(newFood);
    await setArray(STORAGE_KEYS.MY_FOODS, foods);
    return newFood;
  },

  async delete(id: string): Promise<void> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    await setArray(
      STORAGE_KEYS.MY_FOODS,
      foods.filter((f) => f.id !== id)
    );
  },
};

export const MealsStorage = {
  async getAll(): Promise<Meal[]> {
    return getArray<Meal>(STORAGE_KEYS.MEALS);
  },

  async add(meal: Omit<Meal, "id" | "createdAt">): Promise<Meal> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    const newMeal: Meal = {
      ...meal,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    meals.push(newMeal);
    await setArray(STORAGE_KEYS.MEALS, meals);
    return newMeal;
  },

  async delete(id: string): Promise<void> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    await setArray(
      STORAGE_KEYS.MEALS,
      meals.filter((m) => m.id !== id)
    );
  },
};

export const FavoritesStorage = {
  async getAll(): Promise<string[]> {
    return getArray<string>(STORAGE_KEYS.FAVORITES);
  },

  async toggle(foodId: string): Promise<boolean> {
    const favorites = await getArray<string>(STORAGE_KEYS.FAVORITES);
    const index = favorites.indexOf(foodId);
    if (index >= 0) {
      favorites.splice(index, 1);
      await setArray(STORAGE_KEYS.FAVORITES, favorites);
      return false;
    } else {
      favorites.push(foodId);
      await setArray(STORAGE_KEYS.FAVORITES, favorites);
      return true;
    }
  },

  async isFavorite(foodId: string): Promise<boolean> {
    const favorites = await getArray<string>(STORAGE_KEYS.FAVORITES);
    return favorites.includes(foodId);
  },
};

export const WorkoutStorage = {
  async getAll(): Promise<Workout[]> {
    return getArray<Workout>(STORAGE_KEYS.WORKOUTS);
  },

  async add(workout: Omit<Workout, "id" | "createdAt">): Promise<Workout> {
    const workouts = await getArray<Workout>(STORAGE_KEYS.WORKOUTS);
    const newWorkout: Workout = {
      ...workout,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    workouts.push(newWorkout);
    await setArray(STORAGE_KEYS.WORKOUTS, workouts);
    return newWorkout;
  },

  async delete(id: string): Promise<void> {
    const workouts = await getArray<Workout>(STORAGE_KEYS.WORKOUTS);
    await setArray(
      STORAGE_KEYS.WORKOUTS,
      workouts.filter((w) => w.id !== id)
    );
  },

  async update(id: string, updates: Partial<Omit<Workout, "id" | "createdAt">>): Promise<Workout | null> {
    const workouts = await getArray<Workout>(STORAGE_KEYS.WORKOUTS);
    const index = workouts.findIndex((w) => w.id === id);
    if (index >= 0) {
      workouts[index] = { ...workouts[index], ...updates };
      await setArray(STORAGE_KEYS.WORKOUTS, workouts);
      return workouts[index];
    }
    return null;
  },

  async getByDate(date: string): Promise<Workout[]> {
    const workouts = await getArray<Workout>(STORAGE_KEYS.WORKOUTS);
    return workouts.filter((w) => w.date === date);
  },
};

export const FastStorage = {
  async getAll(): Promise<FastSession[]> {
    return getArray<FastSession>(STORAGE_KEYS.FASTS);
  },

  async getActive(): Promise<FastSession | null> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    return fasts.find((f) => f.isActive) || null;
  },

  async start(session: Omit<FastSession, "id" | "createdAt" | "isActive">): Promise<FastSession> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    const updatedFasts = fasts.map((f) => ({ ...f, isActive: false }));
    const newFast: FastSession = {
      ...session,
      id: generateId(),
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    updatedFasts.push(newFast);
    await setArray(STORAGE_KEYS.FASTS, updatedFasts);
    return newFast;
  },

  async stop(id: string): Promise<FastSession | null> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    const index = fasts.findIndex((f) => f.id === id);
    if (index >= 0) {
      fasts[index] = {
        ...fasts[index],
        isActive: false,
        endTime: new Date().toISOString(),
      };
      await setArray(STORAGE_KEYS.FASTS, fasts);
      return fasts[index];
    }
    return null;
  },

  async updateStartTime(id: string, newStartTime: string): Promise<void> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    const index = fasts.findIndex((f) => f.id === id);
    if (index >= 0) {
      fasts[index].startTime = newStartTime;
      await setArray(STORAGE_KEYS.FASTS, fasts);
    }
  },

  async delete(id: string): Promise<void> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    await setArray(
      STORAGE_KEYS.FASTS,
      fasts.filter((f) => f.id !== id)
    );
  },

  async update(id: string, updates: Partial<Omit<FastSession, "id" | "createdAt">>): Promise<FastSession | null> {
    const fasts = await getArray<FastSession>(STORAGE_KEYS.FASTS);
    const index = fasts.findIndex((f) => f.id === id);
    if (index >= 0) {
      fasts[index] = { ...fasts[index], ...updates };
      await setArray(STORAGE_KEYS.FASTS, fasts);
      return fasts[index];
    }
    return null;
  },
};

export const MeasurementStorage = {
  async getAll(): Promise<Measurement[]> {
    return getArray<Measurement>(STORAGE_KEYS.MEASUREMENTS);
  },

  async add(measurement: Omit<Measurement, "id" | "createdAt">): Promise<Measurement> {
    const measurements = await getArray<Measurement>(STORAGE_KEYS.MEASUREMENTS);
    const newMeasurement: Measurement = {
      ...measurement,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    measurements.push(newMeasurement);
    await setArray(STORAGE_KEYS.MEASUREMENTS, measurements);
    return newMeasurement;
  },

  async getByType(type: string): Promise<Measurement[]> {
    const measurements = await getArray<Measurement>(STORAGE_KEYS.MEASUREMENTS);
    return measurements.filter((m) => m.type === type || m.customType === type);
  },

  async delete(id: string): Promise<void> {
    const measurements = await getArray<Measurement>(STORAGE_KEYS.MEASUREMENTS);
    await setArray(
      STORAGE_KEYS.MEASUREMENTS,
      measurements.filter((m) => m.id !== id)
    );
  },

  async update(id: string, updates: Partial<Omit<Measurement, "id" | "createdAt">>): Promise<Measurement | null> {
    const measurements = await getArray<Measurement>(STORAGE_KEYS.MEASUREMENTS);
    const index = measurements.findIndex((m) => m.id === id);
    if (index >= 0) {
      measurements[index] = { ...measurements[index], ...updates };
      await setArray(STORAGE_KEYS.MEASUREMENTS, measurements);
      return measurements[index];
    }
    return null;
  },

  async getHistoryByType(type: string): Promise<{ date: string; value: number; unit: string }[]> {
    const measurements = await this.getByType(type);
    return measurements
      .map((m) => ({ date: m.date, value: m.value, unit: m.unit }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  },

  async calculateLoss(type: string): Promise<{ total: number; unit: string } | null> {
    const history = await this.getHistoryByType(type);
    if (history.length < 2) return null;
    const first = history[0];
    const last = history[history.length - 1];
    return { total: first.value - last.value, unit: first.unit };
  },
};

export const ProgressPhotoStorage = {
  async getAll(): Promise<ProgressPhoto[]> {
    return getArray<ProgressPhoto>(STORAGE_KEYS.PROGRESS_PHOTOS);
  },

  async add(photo: Omit<ProgressPhoto, "id" | "createdAt">): Promise<ProgressPhoto> {
    const photos = await getArray<ProgressPhoto>(STORAGE_KEYS.PROGRESS_PHOTOS);
    const newPhoto: ProgressPhoto = {
      ...photo,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    photos.push(newPhoto);
    await setArray(STORAGE_KEYS.PROGRESS_PHOTOS, photos);
    return newPhoto;
  },

  async delete(id: string): Promise<void> {
    const photos = await getArray<ProgressPhoto>(STORAGE_KEYS.PROGRESS_PHOTOS);
    await setArray(
      STORAGE_KEYS.PROGRESS_PHOTOS,
      photos.filter((p) => p.id !== id)
    );
  },

  async getByDateRange(startDate: string, endDate: string): Promise<ProgressPhoto[]> {
    const photos = await getArray<ProgressPhoto>(STORAGE_KEYS.PROGRESS_PHOTOS);
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return photos.filter((p) => {
      const photoDate = new Date(p.date).getTime();
      return photoDate >= start && photoDate <= end;
    });
  },
};

export const CycleStorage = {
  async getAll(): Promise<CycleEntry[]> {
    return getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
  },

  async add(entry: Omit<CycleEntry, "id" | "createdAt">): Promise<CycleEntry> {
    const entries = await getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
    const newEntry: CycleEntry = {
      ...entry,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    entries.push(newEntry);
    await setArray(STORAGE_KEYS.CYCLE_DATA, entries);
    return newEntry;
  },

  async delete(id: string): Promise<void> {
    const entries = await getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
    await setArray(
      STORAGE_KEYS.CYCLE_DATA,
      entries.filter((e) => e.id !== id)
    );
  },

  async update(id: string, updates: Partial<Omit<CycleEntry, "id" | "createdAt">>): Promise<CycleEntry | null> {
    const entries = await getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
    const index = entries.findIndex((e) => e.id === id);
    if (index >= 0) {
      entries[index] = { ...entries[index], ...updates };
      await setArray(STORAGE_KEYS.CYCLE_DATA, entries);
      return entries[index];
    }
    return null;
  },

  async getCurrentCycleDay(): Promise<{ day: number; phase: string; insight: string } | null> {
    const entries = await getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
    if (entries.length === 0) return null;

    const sortedEntries = entries.sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
    const lastPeriod = sortedEntries[0];
    const startDate = new Date(lastPeriod.startDate);
    const today = new Date();
    const diffTime = today.getTime() - startDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24)) + 1;

    let cycleLength = 28;
    if (sortedEntries.length >= 2) {
      const diffs: number[] = [];
      for (let i = 0; i < Math.min(sortedEntries.length - 1, 5); i++) {
        const d1 = new Date(sortedEntries[i].startDate);
        const d2 = new Date(sortedEntries[i + 1].startDate);
        diffs.push(Math.floor((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24)));
      }
      cycleLength = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
    }

    const periodLength = lastPeriod.endDate
      ? Math.floor(
          (new Date(lastPeriod.endDate).getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)
        ) + 1
      : 5;

    const ovulationDay = cycleLength - 14;

    let phase: string;
    let insight: string;

    if (diffDays <= periodLength) {
      phase = "Menstrual";
      insight = "Energy may be lower. Rest is important.";
    } else if (diffDays <= ovulationDay - 1) {
      phase = "Follicular";
      insight = "Energy typically increases during this phase.";
    } else if (diffDays <= ovulationDay + 1) {
      phase = "Ovulation";
      insight = "You may feel more energetic and social.";
    } else {
      phase = "Luteal";
      insight = "You might notice cravings or mood changes.";
    }

    return { day: diffDays, phase, insight };
  },
};

export const WeightGoalStorage = {
  async get(): Promise<WeightGoal | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.WEIGHT_GOAL);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async save(goal: WeightGoal): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.WEIGHT_GOAL, JSON.stringify(goal));
  },

  async delete(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.WEIGHT_GOAL);
  },
};

export const TrackingStartDateStorage = {
  async get(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(STORAGE_KEYS.TRACKING_START_DATE);
    } catch {
      return null;
    }
  },

  async save(date: string): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.TRACKING_START_DATE, date);
  },
};

export const clearAllData = async (): Promise<void> => {
  await Promise.all(Object.values(STORAGE_KEYS).map((key) => AsyncStorage.removeItem(key)));
};
