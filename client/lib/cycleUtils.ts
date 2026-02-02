export type PhaseName = "Menstrual" | "Follicular" | "Ovulation" | "Luteal";
export type SubStateName = 
  | "Menstrual"
  | "Early Follicular"
  | "Late Follicular"
  | "Ovulatory"
  | "Early Luteal"
  | "Mid Luteal"
  | "Late Luteal";

export interface CyclePhase {
  name: PhaseName;
  description: string;
  icon: string;
  color: string;
  tips: string[];
}

export interface CycleSubState {
  phase: PhaseName;
  subState: SubStateName;
  character: string;
  synopsis: string;
  helpLine: string;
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
  currentSubState: CycleSubState;
  fertileWindowStart: Date;
  fertileWindowEnd: Date;
  isInFertileWindow: boolean;
  isEstimated: boolean;
}

export const CYCLE_PHASES: Record<PhaseName, CyclePhase> = {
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

export const CYCLE_SUB_STATES: Record<SubStateName, CycleSubState> = {
  Menstrual: {
    phase: "Menstrual",
    subState: "Menstrual",
    character: "Cozy Hermit",
    synopsis: "You may feel lower energy and more inward. This is a tender time for rest and repair, often with comfort-seeking vibes.",
    helpLine: "Gentle movement, warmth, and easy protein can help.",
  },
  "Early Follicular": {
    phase: "Follicular",
    subState: "Early Follicular",
    character: "Curious Fawn",
    synopsis: "Energy often returns and your head may feel clearer. Motivation is warming up.",
    helpLine: "Light workouts and simple routines feel good now.",
  },
  "Late Follicular": {
    phase: "Follicular",
    subState: "Late Follicular",
    character: "Capable Main Character",
    synopsis: "Focus and motivation tend to rise. You may feel more confident and ready to plan.",
    helpLine: "Structured workouts and protein-forward meals can support you.",
  },
  Ovulatory: {
    phase: "Ovulation",
    subState: "Ovulatory",
    character: "Social Sunbeam",
    synopsis: "You may feel more outgoing and confident with strong physical and social energy.",
    helpLine: "Heavier workouts and social plans often feel good.",
  },
  "Early Luteal": {
    phase: "Luteal",
    subState: "Early Luteal",
    character: "Productive Goblin",
    synopsis: "Solid focus but sometimes lower patience. This is often a great time for finishing tasks.",
    helpLine: "Balanced meals and steady routines can help.",
  },
  "Mid Luteal": {
    phase: "Luteal",
    subState: "Mid Luteal",
    character: "Hungry Little Gremlin",
    synopsis: "Hunger and cravings may be stronger. Sensitivity can increase and frustration tolerance may dip.",
    helpLine: "Extra protein and fiber can help stabilize cravings.",
  },
  "Late Luteal": {
    phase: "Luteal",
    subState: "Late Luteal",
    character: "Sleepy Little Potato",
    synopsis: "Energy often slows and the brain may feel foggier. Rest is productive during this time.",
    helpLine: "Gentle movement and earlier nights can help.",
  },
};

const DEFAULT_CYCLE_LENGTH = 28;
const DEFAULT_PERIOD_LENGTH = 5;

export function calculateAverageCycleLength(periodStartDates: Date[]): { 
  averageLength: number; 
  isEstimated: boolean;
} {
  if (periodStartDates.length < 2) {
    return { averageLength: DEFAULT_CYCLE_LENGTH, isEstimated: true };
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
    return { averageLength: DEFAULT_CYCLE_LENGTH, isEstimated: true };
  }

  const recentCycles = cycleLengths.slice(-6).slice(-Math.max(3, cycleLengths.length));
  const average = Math.round(recentCycles.reduce((a, b) => a + b, 0) / recentCycles.length);

  const maxLength = Math.max(...recentCycles);
  const minLength = Math.min(...recentCycles);
  const variation = maxLength - minLength;
  const isEstimated = variation > 8;

  return { averageLength: average, isEstimated };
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

export function getSubStateFromPercent(cyclePercent: number): CycleSubState {
  const clampedPercent = Math.max(0, Math.min(1, cyclePercent));

  if (clampedPercent < 0.15) {
    return CYCLE_SUB_STATES.Menstrual;
  } else if (clampedPercent < 0.30) {
    return CYCLE_SUB_STATES["Early Follicular"];
  } else if (clampedPercent < 0.45) {
    return CYCLE_SUB_STATES["Late Follicular"];
  } else if (clampedPercent < 0.55) {
    return CYCLE_SUB_STATES.Ovulatory;
  } else if (clampedPercent < 0.70) {
    return CYCLE_SUB_STATES["Early Luteal"];
  } else if (clampedPercent < 0.85) {
    return CYCLE_SUB_STATES["Mid Luteal"];
  } else {
    return CYCLE_SUB_STATES["Late Luteal"];
  }
}

export function getPhaseFromPercent(cyclePercent: number): CyclePhase {
  const subState = getSubStateFromPercent(cyclePercent);
  return CYCLE_PHASES[subState.phase];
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
  const { averageLength: averageCycleLength, isEstimated } = calculateAverageCycleLength(periodStartDates);
  const averagePeriodLength = calculateAveragePeriodLength(sortedPeriods);

  const lastPeriodStart = new Date(lastPeriod.startDate);
  lastPeriodStart.setHours(0, 0, 0, 0);

  const daysSinceLastPeriodStart = Math.floor(
    (today.getTime() - lastPeriodStart.getTime()) / (1000 * 60 * 60 * 24)
  );
  const cycleDay = daysSinceLastPeriodStart + 1;

  const cyclePercent = Math.max(0, Math.min(1, cycleDay / averageCycleLength));

  const currentSubState = getSubStateFromPercent(cyclePercent);
  const currentPhase = CYCLE_PHASES[currentSubState.phase];

  const ovulationDay = Math.round(averageCycleLength * 0.5);
  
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

  return {
    nextPeriodDate,
    nextOvulationDate,
    daysUntilNextPeriod,
    daysUntilOvulation,
    averageCycleLength,
    averagePeriodLength,
    cycleDay,
    currentPhase,
    currentSubState,
    fertileWindowStart,
    fertileWindowEnd,
    isInFertileWindow,
    isEstimated,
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
