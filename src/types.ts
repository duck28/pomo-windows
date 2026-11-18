export type CompanionId = "pomo" | "mori" | "pip" | "sprout" | "nook" | "ember";

export interface CompanionInfo {
  id: CompanionId;
  title: string;
  detail: string;
  color: string;
  rgb: [number, number, number];
}

export const COMPANIONS: Record<CompanionId, CompanionInfo> = {
  pomo: {
    id: "pomo",
    title: "Pomo",
    detail: "A little focus friend with a big heart.",
    color: "#E06352",
    rgb: [0.88, 0.39, 0.32],
  },
  mori: {
    id: "mori",
    title: "Mori",
    detail: "A quiet woodland soul.",
    color: "#78966E",
    rgb: [0.47, 0.59, 0.43],
  },
  pip: {
    id: "pip",
    title: "Pip",
    detail: "Small wings. So much potential.",
    color: "#F0B34D",
    rgb: [0.94, 0.70, 0.30],
  },
  sprout: {
    id: "sprout",
    title: "Sprout",
    detail: "Good things grow a little at a time.",
    color: "#5EA670",
    rgb: [0.37, 0.65, 0.44],
  },
  nook: {
    id: "nook",
    title: "Nook",
    detail: "Every day, a little more at home.",
    color: "#9C80B8",
    rgb: [0.61, 0.50, 0.72],
  },
  ember: {
    id: "ember",
    title: "Ember",
    detail: "Keep your little spark glowing.",
    color: "#F27D40",
    rgb: [0.95, 0.49, 0.25],
  },
};

export const ALL_COMPANIONS: CompanionId[] = ["pomo", "mori", "pip", "sprout", "nook", "ember"];

export type SessionPhase = "focus" | "shortBreak" | "longBreak";

export const PHASE_TITLES: Record<SessionPhase, string> = {
  focus: "Focus time",
  shortBreak: "Take a breath",
  longBreak: "A well-earned rest",
};

export interface FocusState {
  version: number;
  companion?: CompanionId | null;
  nickname: string;
  focusMinutes: number;
  breakMinutes: number;
  phase: SessionPhase;
  remaining: number; // in seconds
  deadline?: number | null; // Swift ReferenceDate seconds (seconds since 2001-01-01 UTC)
  completedSessions: number;
  focusedMinutes: number;
  treats: number;
  fedTreats: number;
  nextFocusMinutes?: number | null;
  customFocusPresets?: number[];
  rewardMinutesRemainder?: number;
}

export interface CompanionReaction {
  startedAt: number; // Date.now() timestamp
  grew: boolean;
}

export type ReactionPhase = "idle" | "eating" | "happy" | "growing";
