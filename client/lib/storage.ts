import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEYS = {
  FOOD_LOGS: "@macromuse_food_logs",
  WORKOUTS: "@macromuse_workouts",
  FASTS: "@macromuse_fasts",
  MY_FOODS: "@macromuse_my_foods",
  MEALS: "@macromuse_meals",
  MEAL_ITEMS: "@macromuse_meal_items",
  FAVORITES: "@macromuse_favorites",
  RECENTS: "@macromuse_recents",
  MEASUREMENTS: "@macromuse_measurements",
  CYCLE_DATA: "@macromuse_cycle",
  VOICE_DRAFTS: "@macromuse_voice_drafts",
  PROGRESS_PHOTOS: "@macromuse_progress_photos",
  WEIGHT_GOAL: "@macromuse_weight_goal",
  TRACKING_START_DATE: "@macromuse_start_date",
  WATER_LOGS: "@macromuse_water_logs",
  VITAMINS: "@macromuse_vitamins",
  VITAMIN_LOGS: "@macromuse_vitamin_logs",
  CHALLENGE: "@macromuse_challenge",
  CHALLENGE_DAYS: "@macromuse_challenge_days",
  CHALLENGE_PHOTOS: "@macromuse_challenge_photos",
};

export type FoodSource = "custom" | "core" | "usda" | "off" | "community" | "openfoodfacts" | "recent";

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
  source: FoodSource;
  confidence?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MealItem {
  id: string;
  mealId: string;
  foodSource: FoodSource;
  foodId: string;
  foodNameSnapshot: string;
  brandSnapshot?: string;
  servingLabelSnapshot: string;
  gramsPerServingSnapshot?: number;
  caloriesSnapshot: number;
  proteinSnapshot: number;
  carbsSnapshot: number;
  fatSnapshot: number;
  quantity: number;
  unitLabel: string;
  sortIndex: number;
}

export interface Favorite {
  id: string;
  itemType: "food" | "meal";
  refId: string;
  pinnedAt: string;
}

export interface RecentItem {
  id: string;
  itemType: "food" | "meal";
  refId: string;
  foodData?: FoodItem;
  lastUsedAt: string;
  useCount: number;
}

export interface FoodLog {
  id: string;
  foodId: string;
  foodName: string;
  foodSource?: FoodSource;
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
  exerciseId?: string;
  exerciseName?: string;
  category?: string;
  duration: number;
  intensity: "light" | "moderate" | "hard";
  metUsed?: number;
  caloriesBurned: number;
  manualCalories?: boolean;
  date: string;
  exercises?: WorkoutExercise[];
  notes?: string;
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
  notes?: string;
  defaultServings: number;
  createdAt: string;
  updatedAt: string;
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
    return this.getTotalsByDate(today);
  },

  async getTotalsByDate(date: string): Promise<{ calories: number; protein: number; carbs: number; fat: number }> {
    const logs = await this.getLogsByDate(date);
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

  async getLogsByDate(date: string): Promise<FoodLog[]> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    return logs.filter((log) => log.date === date);
  },

  async deleteLog(id: string): Promise<void> {
    const logs = await getArray<FoodLog>(STORAGE_KEYS.FOOD_LOGS);
    const filtered = logs.filter((log) => log.id !== id);
    await setArray(STORAGE_KEYS.FOOD_LOGS, filtered);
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

  async getById(id: string): Promise<FoodItem | null> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    return foods.find((f) => f.id === id) || null;
  },

  async add(food: Omit<FoodItem, "id" | "createdAt" | "updatedAt">): Promise<FoodItem> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    const now = new Date().toISOString();
    const newFood: FoodItem = {
      ...food,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    foods.push(newFood);
    await setArray(STORAGE_KEYS.MY_FOODS, foods);
    return newFood;
  },

  async update(id: string, updates: Partial<Omit<FoodItem, "id" | "createdAt">>): Promise<FoodItem | null> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    const index = foods.findIndex((f) => f.id === id);
    if (index >= 0) {
      foods[index] = { ...foods[index], ...updates, updatedAt: new Date().toISOString() };
      await setArray(STORAGE_KEYS.MY_FOODS, foods);
      return foods[index];
    }
    return null;
  },

  async delete(id: string): Promise<void> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    await setArray(
      STORAGE_KEYS.MY_FOODS,
      foods.filter((f) => f.id !== id)
    );
  },

  async search(query: string, sourceFilter?: FoodSource | "all"): Promise<FoodItem[]> {
    const foods = await getArray<FoodItem>(STORAGE_KEYS.MY_FOODS);
    const lowerQuery = query.toLowerCase();
    return foods.filter((f) => {
      const matchesQuery = !query || 
        f.name.toLowerCase().includes(lowerQuery) || 
        (f.brand && f.brand.toLowerCase().includes(lowerQuery));
      const matchesSource = !sourceFilter || sourceFilter === "all" || f.source === sourceFilter;
      return matchesQuery && matchesSource;
    });
  },
};

export const MealsStorage = {
  async getAll(): Promise<Meal[]> {
    return getArray<Meal>(STORAGE_KEYS.MEALS);
  },

  async getById(id: string): Promise<Meal | null> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    return meals.find((m) => m.id === id) || null;
  },

  async add(meal: Omit<Meal, "id" | "createdAt" | "updatedAt">): Promise<Meal> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    const now = new Date().toISOString();
    const newMeal: Meal = {
      ...meal,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    };
    meals.push(newMeal);
    await setArray(STORAGE_KEYS.MEALS, meals);
    return newMeal;
  },

  async update(id: string, updates: Partial<Omit<Meal, "id" | "createdAt">>): Promise<Meal | null> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    const index = meals.findIndex((m) => m.id === id);
    if (index >= 0) {
      meals[index] = { ...meals[index], ...updates, updatedAt: new Date().toISOString() };
      await setArray(STORAGE_KEYS.MEALS, meals);
      return meals[index];
    }
    return null;
  },

  async delete(id: string): Promise<void> {
    const meals = await getArray<Meal>(STORAGE_KEYS.MEALS);
    await setArray(
      STORAGE_KEYS.MEALS,
      meals.filter((m) => m.id !== id)
    );
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    await setArray(STORAGE_KEYS.MEAL_ITEMS, items.filter((i) => i.mealId !== id));
  },
};

export const MealItemsStorage = {
  async getByMealId(mealId: string): Promise<MealItem[]> {
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    return items.filter((i) => i.mealId === mealId).sort((a, b) => a.sortIndex - b.sortIndex);
  },

  async add(item: Omit<MealItem, "id">): Promise<MealItem> {
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    const newItem: MealItem = { ...item, id: generateId() };
    items.push(newItem);
    await setArray(STORAGE_KEYS.MEAL_ITEMS, items);
    return newItem;
  },

  async update(id: string, updates: Partial<Omit<MealItem, "id" | "mealId">>): Promise<MealItem | null> {
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    const index = items.findIndex((i) => i.id === id);
    if (index >= 0) {
      items[index] = { ...items[index], ...updates };
      await setArray(STORAGE_KEYS.MEAL_ITEMS, items);
      return items[index];
    }
    return null;
  },

  async delete(id: string): Promise<void> {
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    await setArray(STORAGE_KEYS.MEAL_ITEMS, items.filter((i) => i.id !== id));
  },

  async reorder(mealId: string, itemIds: string[]): Promise<void> {
    const items = await getArray<MealItem>(STORAGE_KEYS.MEAL_ITEMS);
    itemIds.forEach((id, index) => {
      const item = items.find((i) => i.id === id);
      if (item) item.sortIndex = index;
    });
    await setArray(STORAGE_KEYS.MEAL_ITEMS, items);
  },
};

export const FavoritesStorage = {
  async getAll(): Promise<Favorite[]> {
    return getArray<Favorite>(STORAGE_KEYS.FAVORITES);
  },

  async add(itemType: "food" | "meal", refId: string): Promise<Favorite> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    const existing = favorites.find((f) => f.itemType === itemType && f.refId === refId);
    if (existing) return existing;
    const newFav: Favorite = {
      id: generateId(),
      itemType,
      refId,
      pinnedAt: new Date().toISOString(),
    };
    favorites.push(newFav);
    await setArray(STORAGE_KEYS.FAVORITES, favorites);
    return newFav;
  },

  async remove(itemType: "food" | "meal", refId: string): Promise<void> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    await setArray(STORAGE_KEYS.FAVORITES, favorites.filter((f) => !(f.itemType === itemType && f.refId === refId)));
  },

  async toggle(itemType: "food" | "meal", refId: string): Promise<boolean> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    const index = favorites.findIndex((f) => f.itemType === itemType && f.refId === refId);
    if (index >= 0) {
      favorites.splice(index, 1);
      await setArray(STORAGE_KEYS.FAVORITES, favorites);
      return false;
    } else {
      favorites.push({
        id: generateId(),
        itemType,
        refId,
        pinnedAt: new Date().toISOString(),
      });
      await setArray(STORAGE_KEYS.FAVORITES, favorites);
      return true;
    }
  },

  async isFavorite(itemType: "food" | "meal", refId: string): Promise<boolean> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    return favorites.some((f) => f.itemType === itemType && f.refId === refId);
  },

  async getFoods(): Promise<Favorite[]> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    return favorites.filter((f) => f.itemType === "food");
  },

  async getMeals(): Promise<Favorite[]> {
    const favorites = await getArray<Favorite>(STORAGE_KEYS.FAVORITES);
    return favorites.filter((f) => f.itemType === "meal");
  },
};

export const RecentsStorage = {
  async getAll(): Promise<RecentItem[]> {
    const recents = await getArray<RecentItem>(STORAGE_KEYS.RECENTS);
    return recents.sort((a, b) => new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime());
  },

  async addOrUpdate(itemType: "food" | "meal", refId: string, foodData?: FoodItem): Promise<RecentItem> {
    const recents = await getArray<RecentItem>(STORAGE_KEYS.RECENTS);
    const existingIndex = recents.findIndex((r) => r.itemType === itemType && r.refId === refId);
    
    if (existingIndex >= 0) {
      recents[existingIndex].lastUsedAt = new Date().toISOString();
      recents[existingIndex].useCount += 1;
      if (foodData) recents[existingIndex].foodData = foodData;
      await setArray(STORAGE_KEYS.RECENTS, recents);
      return recents[existingIndex];
    } else {
      const newRecent: RecentItem = {
        id: generateId(),
        itemType,
        refId,
        foodData,
        lastUsedAt: new Date().toISOString(),
        useCount: 1,
      };
      recents.push(newRecent);
      if (recents.length > 50) {
        recents.sort((a, b) => new Date(b.lastUsedAt).getTime() - new Date(a.lastUsedAt).getTime());
        recents.splice(50);
      }
      await setArray(STORAGE_KEYS.RECENTS, recents);
      return newRecent;
    }
  },

  async getFoods(limit: number = 20): Promise<RecentItem[]> {
    const recents = await this.getAll();
    return recents.filter((r) => r.itemType === "food").slice(0, limit);
  },

  async getMeals(limit: number = 20): Promise<RecentItem[]> {
    const recents = await this.getAll();
    return recents.filter((r) => r.itemType === "meal").slice(0, limit);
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

  async update(id: string, updates: Partial<Pick<ProgressPhoto, "date" | "notes">>): Promise<void> {
    const photos = await getArray<ProgressPhoto>(STORAGE_KEYS.PROGRESS_PHOTOS);
    const index = photos.findIndex((p) => p.id === id);
    if (index !== -1) {
      photos[index] = { ...photos[index], ...updates };
      await setArray(STORAGE_KEYS.PROGRESS_PHOTOS, photos);
    }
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

  async getCurrentCycleDay(): Promise<{ 
    day: number; 
    phase: string; 
    character: string;
    synopsis: string;
    helpLine: string;
    isEstimated: boolean;
  } | null> {
    const entries = await getArray<CycleEntry>(STORAGE_KEYS.CYCLE_DATA);
    if (entries.length === 0) return null;

    const sortedEntries = entries.sort(
      (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
    );
    const lastPeriod = sortedEntries[0];
    const startDate = new Date(lastPeriod.startDate);
    startDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const diffTime = today.getTime() - startDate.getTime();
    const daysSinceStart = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    const cycleDay = daysSinceStart + 1;

    let averageCycleLength = 28;
    let isEstimated = true;
    
    if (sortedEntries.length >= 2) {
      const diffs: number[] = [];
      const maxCycles = Math.min(sortedEntries.length - 1, 6);
      for (let i = 0; i < maxCycles; i++) {
        const d1 = new Date(sortedEntries[i].startDate);
        const d2 = new Date(sortedEntries[i + 1].startDate);
        const diff = Math.floor((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24));
        if (diff >= 21 && diff <= 40) {
          diffs.push(diff);
        }
      }
      if (diffs.length >= 1) {
        const recentDiffs = diffs.slice(0, Math.max(3, diffs.length));
        averageCycleLength = Math.round(recentDiffs.reduce((a, b) => a + b, 0) / recentDiffs.length);
        
        if (recentDiffs.length >= 2) {
          const maxLen = Math.max(...recentDiffs);
          const minLen = Math.min(...recentDiffs);
          isEstimated = (maxLen - minLen) > 8;
        }
      }
    }

    const cyclePercent = Math.max(0, Math.min(1, cycleDay / averageCycleLength));

    let phase: string;
    let character: string;
    let synopsis: string;
    let helpLine: string;

    if (cyclePercent < 0.15) {
      phase = "Menstrual";
      character = "Cozy Hermit";
      synopsis = "You may feel lower energy and more inward. This is a tender time for rest and repair.";
      helpLine = "Gentle movement, warmth, and easy protein can help.";
    } else if (cyclePercent < 0.30) {
      phase = "Follicular";
      character = "Curious Fawn";
      synopsis = "Energy often returns and your head may feel clearer. Motivation is warming up.";
      helpLine = "Light workouts and simple routines feel good now.";
    } else if (cyclePercent < 0.45) {
      phase = "Follicular";
      character = "Capable Main Character";
      synopsis = "Focus and motivation tend to rise. You may feel more confident and ready to plan.";
      helpLine = "Structured workouts and protein-forward meals can support you.";
    } else if (cyclePercent < 0.55) {
      phase = "Ovulatory";
      character = "Social Sunbeam";
      synopsis = "You may feel more outgoing and confident with strong physical and social energy.";
      helpLine = "Heavier workouts and social plans often feel good.";
    } else if (cyclePercent < 0.70) {
      phase = "Luteal";
      character = "Productive Goblin";
      synopsis = "Solid focus but sometimes lower patience. Often a great time for finishing tasks.";
      helpLine = "Balanced meals and steady routines can help.";
    } else if (cyclePercent < 0.85) {
      phase = "Luteal";
      character = "Hungry Little Gremlin";
      synopsis = "Hunger and cravings may be stronger. Sensitivity can increase.";
      helpLine = "Extra protein and fiber can help stabilize cravings.";
    } else {
      phase = "Luteal";
      character = "Sleepy Little Potato";
      synopsis = "Energy often slows and the brain may feel foggier. Rest is productive.";
      helpLine = "Gentle movement and earlier nights can help.";
    }

    return { day: cycleDay, phase, character, synopsis, helpLine, isEstimated };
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

export interface WaterLog {
  id: string;
  date: string;
  amountOz: number;
  createdAt: string;
}

export const WaterStorage = {
  async getAll(): Promise<WaterLog[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.WATER_LOGS);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  async getByDate(date: string): Promise<WaterLog[]> {
    const all = await this.getAll();
    return all.filter((log) => log.date === date);
  },

  async getTotalByDate(date: string): Promise<number> {
    const logs = await this.getByDate(date);
    return logs.reduce((sum, log) => sum + log.amountOz, 0);
  },

  async add(amountOz: number, date?: string): Promise<WaterLog> {
    const all = await this.getAll();
    const now = new Date();
    const log: WaterLog = {
      id: `water_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
      date: date || now.toISOString().split("T")[0],
      amountOz,
      createdAt: now.toISOString(),
    };
    all.push(log);
    await AsyncStorage.setItem(STORAGE_KEYS.WATER_LOGS, JSON.stringify(all));
    return log;
  },

  async delete(id: string): Promise<void> {
    const all = await this.getAll();
    const filtered = all.filter((log) => log.id !== id);
    await AsyncStorage.setItem(STORAGE_KEYS.WATER_LOGS, JSON.stringify(filtered));
  },

  async deleteByDate(date: string): Promise<void> {
    const all = await this.getAll();
    const filtered = all.filter((log) => log.date !== date);
    await AsyncStorage.setItem(STORAGE_KEYS.WATER_LOGS, JSON.stringify(filtered));
  },

  async setTotal(newTotal: number, date?: string): Promise<void> {
    const targetDate = date || new Date().toISOString().split("T")[0];
    const all = await this.getAll();
    const filtered = all.filter((log) => log.date !== targetDate);
    if (newTotal > 0) {
      const log: WaterLog = {
        id: `water_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
        date: targetDate,
        amountOz: newTotal,
        createdAt: new Date().toISOString(),
      };
      filtered.push(log);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.WATER_LOGS, JSON.stringify(filtered));
  },
};

export interface Vitamin {
  id: string;
  name: string;
  dosage?: string;
  icon?: string;
  color: string;
  scheduledDays?: number[];
  reminders: VitaminReminder[];
  createdAt: string;
}

export interface VitaminReminder {
  id: string;
  hour: number;
  minute: number;
  label: string;
  enabled: boolean;
  notificationId?: string;
}

export interface VitaminLog {
  id: string;
  vitaminId: string;
  date: string;
  reminderId?: string;
  takenAt: string;
}

export const VitaminStorage = {
  async getAll(): Promise<Vitamin[]> {
    return getArray<Vitamin>(STORAGE_KEYS.VITAMINS);
  },

  async save(vitamin: Omit<Vitamin, "id" | "createdAt">): Promise<Vitamin> {
    const vitamins = await getArray<Vitamin>(STORAGE_KEYS.VITAMINS);
    const newVitamin: Vitamin = {
      ...vitamin,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    vitamins.push(newVitamin);
    await setArray(STORAGE_KEYS.VITAMINS, vitamins);
    return newVitamin;
  },

  async update(id: string, updates: Partial<Vitamin>): Promise<void> {
    const vitamins = await getArray<Vitamin>(STORAGE_KEYS.VITAMINS);
    const updated = vitamins.map((v) =>
      v.id === id ? { ...v, ...updates } : v
    );
    await setArray(STORAGE_KEYS.VITAMINS, updated);
  },

  async delete(id: string): Promise<void> {
    const vitamins = await getArray<Vitamin>(STORAGE_KEYS.VITAMINS);
    await setArray(
      STORAGE_KEYS.VITAMINS,
      vitamins.filter((v) => v.id !== id)
    );
    const logs = await getArray<VitaminLog>(STORAGE_KEYS.VITAMIN_LOGS);
    await setArray(
      STORAGE_KEYS.VITAMIN_LOGS,
      logs.filter((l) => l.vitaminId !== id)
    );
  },

  async logTaken(vitaminId: string, date: string, reminderId?: string): Promise<VitaminLog> {
    const logs = await getArray<VitaminLog>(STORAGE_KEYS.VITAMIN_LOGS);
    const newLog: VitaminLog = {
      id: generateId(),
      vitaminId,
      date,
      reminderId,
      takenAt: new Date().toISOString(),
    };
    logs.push(newLog);
    await setArray(STORAGE_KEYS.VITAMIN_LOGS, logs);
    return newLog;
  },

  async unlogTaken(vitaminId: string, date: string, reminderId?: string): Promise<void> {
    const logs = await getArray<VitaminLog>(STORAGE_KEYS.VITAMIN_LOGS);
    const filtered = logs.filter((l) => {
      if (l.vitaminId !== vitaminId || l.date !== date) return true;
      if (reminderId && l.reminderId !== reminderId) return true;
      return false;
    });
    await setArray(STORAGE_KEYS.VITAMIN_LOGS, filtered);
  },

  async getLogsByDate(date: string): Promise<VitaminLog[]> {
    const logs = await getArray<VitaminLog>(STORAGE_KEYS.VITAMIN_LOGS);
    return logs.filter((l) => l.date === date);
  },

  async getStreak(vitaminId: string): Promise<number> {
    const logs = await getArray<VitaminLog>(STORAGE_KEYS.VITAMIN_LOGS);
    const vitaminLogs = logs.filter((l) => l.vitaminId === vitaminId);
    const dates = [...new Set(vitaminLogs.map((l) => l.date))].sort().reverse();
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < dates.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const expectedStr = expected.toISOString().split("T")[0];
      if (dates[i] === expectedStr) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  },
};

export type ChallengeMode = "hard" | "soft";

export interface ChallengeConfig {
  mode: ChallengeMode;
  startDate: string;
  userName?: string;
  isActive: boolean;
  completedAt?: string;
  graceDaysUsed: number;
  createdAt: string;
}

export interface ChallengeDayLog {
  id: string;
  date: string;
  dayNumber: number;
  tasks: ChallengeTask[];
  isComplete: boolean;
  isGraceDay: boolean;
  isRestDay: boolean;
  savedAt: string;
}

export interface ChallengeTask {
  key: string;
  label: string;
  checked: boolean;
}

export interface ChallengePhoto {
  id: string;
  uri: string;
  date: string;
  dayNumber: number;
  createdAt: string;
}

export const HARD_TASKS: Omit<ChallengeTask, "checked">[] = [
  { key: "diet", label: "Follow diet (no alcohol/cheat meals)" },
  { key: "workout1", label: "Workout #1 (45 min)" },
  { key: "workout2", label: "Workout #2 (45 min, outdoors)" },
  { key: "water", label: "Drink 1 gallon of water" },
  { key: "read", label: "Read 10 pages (non-fiction)" },
  { key: "photo", label: "Progress photo" },
];

export const SOFT_TASKS: Omit<ChallengeTask, "checked">[] = [
  { key: "move", label: "Move for 45 minutes" },
  { key: "eat_well", label: "Eat mostly well + drink water (64oz)" },
  { key: "mindful", label: "Mindful activity (10 min)" },
  { key: "sleep", label: "Get 7-8 hours sleep" },
];

export const ChallengeStorage = {
  async getConfig(): Promise<ChallengeConfig | null> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.CHALLENGE);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async saveConfig(config: ChallengeConfig): Promise<void> {
    await AsyncStorage.setItem(STORAGE_KEYS.CHALLENGE, JSON.stringify(config));
  },

  async clearConfig(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEYS.CHALLENGE);
    await AsyncStorage.removeItem(STORAGE_KEYS.CHALLENGE_DAYS);
    await AsyncStorage.removeItem(STORAGE_KEYS.CHALLENGE_PHOTOS);
  },

  async getDayLogs(): Promise<ChallengeDayLog[]> {
    return getArray<ChallengeDayLog>(STORAGE_KEYS.CHALLENGE_DAYS);
  },

  async getDayLog(date: string): Promise<ChallengeDayLog | null> {
    const logs = await this.getDayLogs();
    return logs.find((l) => l.date === date) || null;
  },

  async saveDayLog(log: ChallengeDayLog): Promise<void> {
    const logs = await this.getDayLogs();
    const idx = logs.findIndex((l) => l.date === log.date);
    if (idx >= 0) {
      logs[idx] = log;
    } else {
      logs.push(log);
    }
    await setArray(STORAGE_KEYS.CHALLENGE_DAYS, logs);
  },

  async getPhotos(): Promise<ChallengePhoto[]> {
    return getArray<ChallengePhoto>(STORAGE_KEYS.CHALLENGE_PHOTOS);
  },

  async addPhoto(photo: Omit<ChallengePhoto, "id" | "createdAt">): Promise<ChallengePhoto> {
    const photos = await this.getPhotos();
    const newPhoto: ChallengePhoto = {
      ...photo,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    photos.push(newPhoto);
    await setArray(STORAGE_KEYS.CHALLENGE_PHOTOS, photos);
    return newPhoto;
  },

  async deletePhoto(id: string): Promise<void> {
    const photos = await this.getPhotos();
    await setArray(STORAGE_KEYS.CHALLENGE_PHOTOS, photos.filter((p) => p.id !== id));
  },

  getDayNumber(startDate: string, currentDate: string): number {
    const start = new Date(startDate + "T00:00:00");
    const current = new Date(currentDate + "T00:00:00");
    const diff = Math.floor((current.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff + 1;
  },

  getCompletedDays(logs: ChallengeDayLog[]): number {
    return logs.filter((l) => l.isComplete).length;
  },

  getCurrentStreak(logs: ChallengeDayLog[]): number {
    const sorted = [...logs].filter((l) => l.isComplete).sort((a, b) => b.date.localeCompare(a.date));
    if (sorted.length === 0) return 0;
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < sorted.length; i++) {
      const expected = new Date(today);
      expected.setDate(expected.getDate() - i);
      const expectedStr = expected.toISOString().split("T")[0];
      if (sorted[i]?.date === expectedStr) {
        streak++;
      } else {
        break;
      }
    }
    return streak;
  },

  getRestDaysThisWeek(logs: ChallengeDayLog[], startDate: string, currentDate: string): number {
    const current = new Date(currentDate + "T00:00:00");
    const dayOfWeek = current.getDay();
    const weekStart = new Date(current);
    weekStart.setDate(weekStart.getDate() - dayOfWeek);
    const weekStartStr = weekStart.toISOString().split("T")[0];
    const weekEndDate = new Date(weekStart);
    weekEndDate.setDate(weekEndDate.getDate() + 6);
    const weekEndStr = weekEndDate.toISOString().split("T")[0];
    return logs.filter((l) => l.isRestDay && l.date >= weekStartStr && l.date <= weekEndStr).length;
  },

  isWeeklyPhotoDue(startDate: string, currentDate: string): boolean {
    const start = new Date(startDate + "T00:00:00");
    const current = new Date(currentDate + "T00:00:00");
    const diff = Math.floor((current.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff % 7 === 0;
  },
};

export const clearAllData = async (): Promise<void> => {
  await Promise.all(Object.values(STORAGE_KEYS).map((key) => AsyncStorage.removeItem(key)));
};
