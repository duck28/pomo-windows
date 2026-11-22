import { useState, useEffect, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { CompanionId, COMPANIONS, CompanionReaction, FocusState, PHASE_TITLES } from "./types";

const SWIFT_EPOCH_DIFF_SECS = 978307200; // Seconds between 1970-01-01 and 2001-01-01

export function nowInSwiftSecs(): number {
  return Date.now() / 1000 - SWIFT_EPOCH_DIFF_SECS;
}

export const DEFAULT_FOCUS_PRESETS = [10, 15, 25, 30, 45, 60];

const INITIAL_STATE: FocusState = {
  version: 1,
  companion: null,
  nickname: "",
  focusMinutes: 25,
  breakMinutes: 5,
  phase: "focus",
  remaining: 25 * 60,
  deadline: null,
  completedSessions: 0,
  focusedMinutes: 0,
  treats: 0,
  fedTreats: 0,
  nextFocusMinutes: null,
  customFocusPresets: DEFAULT_FOCUS_PRESETS,
  rewardMinutesRemainder: 0,
};

function normalizeFocusState(raw: Partial<FocusState>): FocusState {
  return {
    ...INITIAL_STATE,
    ...raw,
    nickname: typeof raw.nickname === "string" ? raw.nickname : "",
    focusMinutes: typeof raw.focusMinutes === "number" && raw.focusMinutes >= 1 ? raw.focusMinutes : 25,
    breakMinutes: typeof raw.breakMinutes === "number" && raw.breakMinutes >= 1 ? raw.breakMinutes : 5,
    remaining: typeof raw.remaining === "number" && Number.isFinite(raw.remaining) ? Math.max(0, raw.remaining) : 25 * 60,
    completedSessions: typeof raw.completedSessions === "number" ? raw.completedSessions : 0,
    focusedMinutes: typeof raw.focusedMinutes === "number" ? raw.focusedMinutes : 0,
    treats: typeof raw.treats === "number" ? raw.treats : 0,
    fedTreats: typeof raw.fedTreats === "number" ? raw.fedTreats : 0,
    rewardMinutesRemainder: typeof raw.rewardMinutesRemainder === "number" ? raw.rewardMinutesRemainder : 0,
    customFocusPresets:
      Array.isArray(raw.customFocusPresets) && raw.customFocusPresets.length > 0
        ? raw.customFocusPresets
        : DEFAULT_FOCUS_PRESETS,
  };
}

function playChime() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const partials: Array<{ freq: number; gain: number; decay: number }> = [
      { freq: 1046.5, gain: 0.14, decay: 1.25 }, // C6 fundamental
      { freq: 1567.98, gain: 0.06, decay: 0.95 }, // G6 warm overtone
      { freq: 2637.02, gain: 0.025, decay: 0.6 }, // E7 shimmer
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.gain, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Audio context may be unavailable before user interaction
  }
}

export interface UsePomoOptions {
  isPopover?: boolean;
}

export function usePomo(options: UsePomoOptions = {}) {
  const { isPopover = false } = options;

  const [state, setState] = useState<FocusState>(INITIAL_STATE);
  const [message, setMessage] = useState<string>("A little focus. A little growth.");
  const [reaction, setReaction] = useState<CompanionReaction | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [hideInTray, setHideInTrayState] = useState(true);

  const stateRef = useRef(state);
  stateRef.current = state;
  const reactionRef = useRef(reaction);
  reactionRef.current = reaction;
  const storageErrorRef = useRef(storageError);
  storageErrorRef.current = storageError;
  const lastSavedJsonRef = useRef<string>("");

  const saveState = useCallback(async (newState: FocusState) => {
    if (storageErrorRef.current) return;
    const json = JSON.stringify(newState, null, 2);
    lastSavedJsonRef.current = json;
    try {
      await invoke("save_progress", { progressJson: json });
    } catch {
      try {
        localStorage.setItem("pomo_progress", json);
      } catch (err) {
        console.error("Storage error:", err);
      }
    }
  }, []);

  // Load persisted state & tray preference on mount, plus listen for cross-window sync
  useEffect(() => {
    let active = true;
    const unlisteners: Array<() => void> = [];

    async function init() {
      try {
        const raw = await invoke<string>("load_progress");
        if (active && raw && raw.trim().length > 0) {
          try {
            const parsed = normalizeFocusState(JSON.parse(raw) as Partial<FocusState>);
            lastSavedJsonRef.current = raw;
            setState(parsed);
          } catch (parseErr) {
            const msg = parseErr instanceof Error ? parseErr.message : String(parseErr);
            setStorageError(`Your saved progress could not be read. The original file has been kept. (${msg})`);
          }
        }
      } catch {
        try {
          const local = localStorage.getItem("pomo_progress");
          if (active && local) {
            const parsed = normalizeFocusState(JSON.parse(local) as Partial<FocusState>);
            setState(parsed);
          }
        } catch {
          // ignore localStorage fallback error
        }
      }

      try {
        const trayMode = await invoke<boolean>("get_tray_only_mode");
        if (active) setHideInTrayState(trayMode);
      } catch {
        // running outside Tauri
      }

      if (active) setLoaded(true);

      try {
        const unState = await listen<string>("pomo://state-updated", (event) => {
          if (!active || !event.payload) return;
          if (event.payload === lastSavedJsonRef.current) return;
          try {
            const parsed = normalizeFocusState(JSON.parse(event.payload) as Partial<FocusState>);
            lastSavedJsonRef.current = event.payload;
            setState(parsed);
          } catch {
            // ignore malformed broadcast
          }
        });
        unlisteners.push(unState);

        const unReaction = await listen<CompanionReaction>("pomo://reaction", (event) => {
          if (!active || !event.payload) return;
          setReaction(event.payload);
        });
        unlisteners.push(unReaction);

        const unTray = await listen<boolean>("pomo://tray-mode", (event) => {
          if (!active) return;
          setHideInTrayState(Boolean(event.payload));
        });
        unlisteners.push(unTray);
      } catch {
        // running in pure browser dev mode
      }
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key === "pomo_progress" && e.newValue && e.newValue !== lastSavedJsonRef.current) {
        try {
          lastSavedJsonRef.current = e.newValue;
          setState(normalizeFocusState(JSON.parse(e.newValue) as Partial<FocusState>));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);

    void init();

    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      unlisteners.forEach((fn) => fn());
    };
  }, []);

  const getDuration = useCallback((s: FocusState): number => {
    const mins = s.phase === "focus" ? s.focusMinutes : s.phase === "shortBreak" ? s.breakMinutes : 15;
    return mins * 60;
  }, []);

  const tick = useCallback(() => {
    const s = stateRef.current;
    const now = nowInSwiftSecs();
    const activeReaction = reactionRef.current;

    if (activeReaction && Date.now() - activeReaction.startedAt >= (activeReaction.grew ? 4600 : 2600)) {
      setReaction(null);
    }

    if (s.deadline == null) {
      return;
    }

    const rawRemaining = s.deadline - now;
    const remaining = Math.max(0, rawRemaining);

    if (remaining > 0) {
      setState((prev) => ({ ...prev, remaining }));
      return;
    }

    // Main window triggers completion first; popover only steps in as safety net if main is delayed >1.5s
    if (isPopover && rawRemaining > -1.5) {
      setState((prev) => (prev.remaining === 0 ? prev : { ...prev, remaining: 0 }));
      return;
    }

    const wasFocus = s.phase === "focus";
    const nextState: FocusState = { ...s, deadline: null };

    if (wasFocus) {
      nextState.completedSessions += 1;
      nextState.focusedMinutes += s.focusMinutes;
      const remainder = s.rewardMinutesRemainder || 0;
      const rewardMinutes = remainder + s.focusMinutes;
      const earned = Math.floor(rewardMinutes / 5);
      nextState.treats += earned;
      nextState.rewardMinutesRemainder = rewardMinutes % 5;
      if (nextState.nextFocusMinutes != null) {
        nextState.focusMinutes = nextState.nextFocusMinutes;
        nextState.nextFocusMinutes = null;
      }
      nextState.phase = nextState.completedSessions % 4 === 0 ? "longBreak" : "shortBreak";

      const compName = s.nickname || (s.companion ? COMPANIONS[s.companion].title : "Your companion");
      if (earned > 0) {
        setMessage(`You did it. ${earned} ${earned === 1 ? "treat" : "treats"} for ${compName}!`);
      } else {
        setMessage(`Focus saved. ${5 - (nextState.rewardMinutesRemainder || 0)} more minutes to your next treat.`);
      }
    } else {
      nextState.phase = "focus";
      setMessage("Ready for another small step?");
    }

    nextState.remaining = getDuration(nextState);
    playChime();
    setState(nextState);
    void saveState(nextState);
  }, [getDuration, isPopover, saveState]);

  useEffect(() => {
    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [tick]);

  const clock = (() => {
    const secs = Math.max(0, Math.ceil(state.remaining));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  })();

  // Keep tray icon tooltip synced with live countdown
  useEffect(() => {
    if (isPopover || !loaded) return;
    const tooltip = !state.companion
      ? "Pomo"
      : state.deadline != null
        ? `Pomo — ${PHASE_TITLES[state.phase]} · ${clock}`
        : `Pomo — ${clock} (Paused)`;
    void invoke("update_tray_tooltip", { tooltip }).catch(() => {});
  }, [isPopover, loaded, state.companion, state.deadline, state.phase, clock]);

  const setHideInTray = useCallback(async (enabled: boolean) => {
    setHideInTrayState(enabled);
    try {
      await invoke("set_tray_only_mode", { enabled });
    } catch {
      // ignore outside Tauri
    }
  }, []);

  const toggle = useCallback(() => {
    const s = stateRef.current;
    if (!s.companion) return;
    const now = nowInSwiftSecs();
    const nextState: FocusState = { ...s };

    if (s.deadline == null) {
      nextState.deadline = now + s.remaining;
    } else {
      nextState.remaining = Math.max(0, s.deadline - now);
      nextState.deadline = null;
    }

    setState(nextState);
    void saveState(nextState);
  }, [saveState]);

  const reset = useCallback(() => {
    const s = stateRef.current;
    const nextState: FocusState = { ...s };
    if (nextState.nextFocusMinutes != null) {
      nextState.focusMinutes = nextState.nextFocusMinutes;
      nextState.nextFocusMinutes = null;
    }
    nextState.deadline = null;
    nextState.remaining = getDuration(nextState);

    setState(nextState);
    void saveState(nextState);
  }, [getDuration, saveState]);

  const feed = useCallback(() => {
    const s = stateRef.current;
    if (s.treats <= 0) return;

    const previousLevel = 1 + Math.floor(s.fedTreats / 4);
    const nextFed = s.fedTreats + 1;
    const newLevel = 1 + Math.floor(nextFed / 4);
    const grew = newLevel > previousLevel;

    const compName = s.nickname || (s.companion ? COMPANIONS[s.companion].title : "Your companion");
    const nextReaction: CompanionReaction = {
      startedAt: Date.now(),
      grew: grew || (reactionRef.current?.grew ?? false),
    };
    setReaction(nextReaction);
    void invoke("broadcast_reaction", {
      startedAt: nextReaction.startedAt,
      grew: nextReaction.grew,
    }).catch(() => {});

    setMessage(grew ? `${compName} grew to bond level ${newLevel}!` : `${compName} loved that. Your bond is growing.`);

    const nextState: FocusState = {
      ...s,
      treats: s.treats - 1,
      fedTreats: nextFed,
    };

    setState(nextState);
    void saveState(nextState);
  }, [saveState]);

  const adopt = useCallback(
    (companion: CompanionId, name: string, minutes: number) => {
      const cleanName = name.trim().slice(0, 24);
      const nextState: FocusState = {
        ...stateRef.current,
        companion,
        nickname: cleanName,
        focusMinutes: minutes,
        phase: "focus",
        deadline: null,
        nextFocusMinutes: null,
        remaining: minutes * 60,
      };
      const compName = cleanName || COMPANIONS[companion].title;
      setMessage(`You and ${compName}. One session at a time.`);
      setState(nextState);
      void saveState(nextState);
    },
    [saveState]
  );

  const changeCompanion = useCallback(
    (companion: CompanionId) => {
      const nextState: FocusState = {
        ...stateRef.current,
        companion,
      };
      const compName = nextState.nickname || COMPANIONS[companion].title;
      setMessage(`Your journey continues with ${compName}.`);
      setState(nextState);
      void saveState(nextState);
    },
    [saveState]
  );

  const renameCompanion = useCallback(
    (name: string) => {
      const cleanName = name.trim().slice(0, 24);
      const nextState: FocusState = {
        ...stateRef.current,
        nickname: cleanName,
      };
      setState(nextState);
      void saveState(nextState);
    },
    [saveState]
  );

  const selectFocusMinutes = useCallback(
    (minutes: number) => {
      if (minutes < 1 || minutes > 180) return;
      const s = stateRef.current;
      const nextState: FocusState = { ...s };

      if (s.phase !== "focus" || (s.deadline == null && s.remaining === s.focusMinutes * 60)) {
        nextState.focusMinutes = minutes;
        nextState.nextFocusMinutes = null;
        if (s.phase === "focus") {
          nextState.remaining = minutes * 60;
        }
      } else {
        nextState.nextFocusMinutes = minutes === s.focusMinutes ? null : minutes;
      }

      setState(nextState);
      void saveState(nextState);
    },
    [saveState]
  );

  const setFocusPresets = useCallback(
    (presets: number[]) => {
      if (presets.length === 0 || presets.length > 8) return;
      const sorted = [...presets].sort((a, b) => a - b);
      const nextState: FocusState = {
        ...stateRef.current,
        customFocusPresets: sorted,
      };
      setState(nextState);
      void saveState(nextState);
    },
    [saveState]
  );

  const level = 1 + Math.floor(state.fedTreats / 4);
  const treatsToNextLevel = 4 - (state.fedTreats % 4);
  const displayName = state.nickname || (state.companion ? COMPANIONS[state.companion].title : "Your companion");
  const accentColor = state.companion ? COMPANIONS[state.companion].color : COMPANIONS.pomo.color;

  return {
    state,
    loaded,
    storageError,
    hideInTray,
    setHideInTray,
    clock,
    level,
    treatsToNextLevel,
    displayName,
    accentColor,
    message,
    reaction,
    toggle,
    reset,
    feed,
    adopt,
    changeCompanion,
    renameCompanion,
    selectFocusMinutes,
    setFocusPresets,
  };
}
