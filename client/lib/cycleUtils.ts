export interface CyclePhase {
  name: "Menstrual" | "Follicular" | "Ovulation" | "Luteal";
  description: string;
  icon: string;
  color: string;
  tips: string[];
}

export interface CyclePrediction {
  nextPeriodDate: Date;
  nextOvulationDate: Date;
  daysUntilNextPeriod: number;
  daysUntilOvulation: number;
  averageCycleLength: number;
  averagePeriodLength: number;
  cycleDay: number;
  currentPhase: CyclePhase;
  fertileWindowStart: Date;
  fertileWindowEnd: Date;
  isInFertileWindow: boolean;
}

export const CYCLE_PHASES: Record<CyclePhase["name"], CyclePhase> = {
  Menstrual: {
    name: "Menstrual",
    description: "Your period phase. Your body is shedding the uterine lining.",
    icon: "droplet",
    color: "#E64B8A",
    tips: [
      "Energy levels may be lower - rest is important",
      "Iron-rich foods can help replenish what you lose",
      "Light exercise like walking or yoga can ease cramps",
      "Stay hydrated and warm",
    ],
  },
  Follicular: {
    name: "Follicular",
    description: "Your body is preparing for ovulation. Estrogen levels are rising.",
    icon: "sunrise",
    color: "#2F6FED",
    tips: [
      "Energy typically increases during this phase",
      "Great time for strength training and high-intensity workouts",
      "Focus on protein to support muscle building",
      "You may feel more creative and motivated",
    ],
  },
  Ovulation: {
    name: "Ovulation",
    description: "An egg is released. You may feel your most energetic.",
    icon: "sun",
    color: "#F5A623",
    tips: [
      "Peak energy and confidence levels",
      "Ideal for social activities and challenging workouts",
      "You may notice increased appetite",
      "This is your most fertile window",
    ],
  },
  Luteal: {
    name: "Luteal",
    description: "Progesterone rises. Your body prepares for potential pregnancy or your next period.",
    icon: "moon",
    color: "#8B5CF6",
    tips: [
      "You might notice cravings - especially for carbs",
      "PMS symptoms may appear in late luteal phase",
      "Moderate exercise can help with mood",
      "Prioritize sleep and stress management",
    ],
  },
};

const DEFAULT_CYCLE_LENGTH = 28;
const DEFAULT_PERIOD_LENGTH = 5;
const DEFAULT_LUTEAL_PHASE_LENGTH = 14;

export function calculateAverageCycleLength(periodStartDates: Date[]): number {
  if (periodStartDates.length < 2) {
    return DEFAULT_CYCLE_LENGTH;
  }

  const sortedDates = [...periodStartDates].sort((a, b) => a.getTime() - b.getTime());
  const cycleLengths: number[] = [];

  for (let i = 1; i < sortedDates.length; i++) {
    const diff = Math.round(
      (sortedDates[i].getTime() - sortedDates[i - 1].getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diff >= 21 && diff <= 40) {
      cycleLengths.push(diff);
    }
  }

  if (cycleLengths.length === 0) {
    return DEFAULT_CYCLE_LENGTH;
  }

  const recentCycles = cycleLengths.slice(-6);
  return Math.round(recentCycles.reduce((a, b) => a + b, 0) / recentCycles.length);
}

export function calculateAveragePeriodLength(
  periods: { startDate: Date; endDate?: Date }[]
): number {
  const completePeriods = periods.filter((p) => p.endDate);
  
  if (completePeriods.length === 0) {
    return DEFAULT_PERIOD_LENGTH;
  }

  const periodLengths = completePeriods.map((p) =>
    Math.round(
      (p.endDate!.getTime() - p.startDate.getTime()) / (1000 * 60 * 60 * 24)
    ) + 1
  );

  const validLengths = periodLengths.filter((l) => l >= 2 && l <= 10);
  
  if (validLengths.length === 0) {
    return DEFAULT_PERIOD_LENGTH;
  }

  const recentLengths = validLengths.slice(-6);
  return Math.round(recentLengths.reduce((a, b) => a + b, 0) / recentLengths.length);
}

export function getCurrentPhase(
  cycleDay: number,
  periodLength: number,
  cycleLength: number
): CyclePhase {
  const ovulationDay = cycleLength - DEFAULT_LUTEAL_PHASE_LENGTH;

  if (cycleDay <= periodLength) {
    return CYCLE_PHASES.Menstrual;
  } else if (cycleDay < ovulationDay - 3) {
    return CYCLE_PHASES.Follicular;
  } else if (cycleDay <= ovulationDay + 1) {
    return CYCLE_PHASES.Ovulation;
  } else {
    return CYCLE_PHASES.Luteal;
  }
}

export function calculateCyclePrediction(
  periods: { startDate: Date; endDate?: Date }[]
): CyclePrediction | null {
  if (periods.length === 0) {
    return null;
  }

  const sortedPeriods = [...periods].sort(
    (a, b) => b.startDate.getTime() - a.startDate.getTime()
  );

  const lastPeriod = sortedPeriods[0];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const periodStartDates = sortedPeriods.map((p) => p.startDate);
  const averageCycleLength = calculateAverageCycleLength(periodStartDates);
  const averagePeriodLength = calculateAveragePeriodLength(sortedPeriods);

  const lastPeriodStart = new Date(lastPeriod.startDate);
  lastPeriodStart.setHours(0, 0, 0, 0);

  const cycleDay = Math.floor(
    (today.getTime() - lastPeriodStart.getTime()) / (1000 * 60 * 60 * 24)
  ) + 1;

  const ovulationDay = averageCycleLength - DEFAULT_LUTEAL_PHASE_LENGTH;
  
  const nextPeriodDate = new Date(lastPeriodStart);
  nextPeriodDate.setDate(nextPeriodDate.getDate() + averageCycleLength);

  const nextOvulationDate = new Date(lastPeriodStart);
  nextOvulationDate.setDate(nextOvulationDate.getDate() + ovulationDay);

  if (nextOvulationDate < today) {
    nextOvulationDate.setDate(nextOvulationDate.getDate() + averageCycleLength);
  }

  const fertileWindowStart = new Date(nextOvulationDate);
  fertileWindowStart.setDate(fertileWindowStart.getDate() - 5);
  
  const fertileWindowEnd = new Date(nextOvulationDate);
  fertileWindowEnd.setDate(fertileWindowEnd.getDate() + 1);

  const isInFertileWindow =
    today >= fertileWindowStart && today <= fertileWindowEnd;

  const daysUntilNextPeriod = Math.max(
    0,
    Math.ceil(
      (nextPeriodDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    )
  );

  const daysUntilOvulation = Math.max(
    0,
    Math.ceil(
      (nextOvulationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    )
  );

  const adjustedCycleDay = cycleDay > averageCycleLength ? cycleDay % averageCycleLength || averageCycleLength : cycleDay;
  const currentPhase = getCurrentPhase(adjustedCycleDay, averagePeriodLength, averageCycleLength);

  return {
    nextPeriodDate,
    nextOvulationDate,
    daysUntilNextPeriod,
    daysUntilOvulation,
    averageCycleLength,
    averagePeriodLength,
    cycleDay: adjustedCycleDay,
    currentPhase,
    fertileWindowStart,
    fertileWindowEnd,
    isInFertileWindow,
  };
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatDateLong(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}
