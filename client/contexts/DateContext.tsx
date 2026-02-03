import React, { createContext, useContext, useState, ReactNode, useCallback } from "react";
import { Platform } from "react-native";
import * as Haptics from "expo-haptics";

interface DateContextType {
  selectedDate: Date;
  selectedDateStr: string;
  setSelectedDate: (date: Date) => void;
  goPrevDay: () => void;
  goNextDay: () => void;
  setToToday: () => void;
  isToday: boolean;
  isFutureDate: boolean;
  formatDateLabel: () => string;
}

const DateContext = createContext<DateContextType | undefined>(undefined);

function getDateString(date: Date): string {
  return date.toISOString().split("T")[0];
}

function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

export function DateProvider({ children }: { children: ReactNode }) {
  const [selectedDate, setSelectedDateState] = useState(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today;
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isToday = isSameDay(selectedDate, today);
  const isFutureDate = selectedDate.getTime() > today.getTime();
  const selectedDateStr = getDateString(selectedDate);

  const setSelectedDate = useCallback((date: Date) => {
    const newDate = new Date(date);
    newDate.setHours(0, 0, 0, 0);
    setSelectedDateState(newDate);
  }, []);

  const goPrevDay = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedDateState((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      return newDate;
    });
  }, []);

  const goNextDay = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setSelectedDateState((prev) => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  }, []);

  const setToToday = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    setSelectedDateState(now);
  }, []);

  const formatDateLabel = useCallback(() => {
    if (isToday) return "Today";
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (isSameDay(selectedDate, tomorrow)) return "Tomorrow";
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (isSameDay(selectedDate, yesterday)) return "Yesterday";
    return selectedDate.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }, [selectedDate, isToday, today]);

  return (
    <DateContext.Provider
      value={{
        selectedDate,
        selectedDateStr,
        setSelectedDate,
        goPrevDay,
        goNextDay,
        setToToday,
        isToday,
        isFutureDate,
        formatDateLabel,
      }}
    >
      {children}
    </DateContext.Provider>
  );
}

export function useDate() {
  const context = useContext(DateContext);
  if (!context) {
    throw new Error("useDate must be used within a DateProvider");
  }
  return context;
}

export function getDefaultMealType(): "breakfast" | "lunch" | "dinner" | "snack" {
  const hour = new Date().getHours();
  if (hour < 11) return "breakfast";
  if (hour < 15) return "lunch";
  if (hour < 20) return "dinner";
  return "snack";
}
