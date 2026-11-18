import { useState, useEffect, useCallback, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { CompanionId, COMPANIONS, CompanionReaction, FocusState } from "./types";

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

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    // Crisp Apple-like Glass bell chime (harmonic overtones)
    osc.frequency.setValueAtTime(1046.5, ctx.currentTime); // C6
    gain.gain.setValueAtTime(0.35, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 1.1);
  } catch (_) {
    // Audio context may require initial interaction
  }
}

export function usePomo() {
  const [state, setState] = useState<FocusState>(INITIAL_STATE);
  const [message, setMessage] = useState<string>("A little focus. A little growth.");
  const [reaction, setReaction] = useState<CompanionReaction | null>(null);
  const [loaded, setLoaded] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Persist state to Tauri backend (or localStorage in browser)
  const saveState = useCallback(async (newState: FocusState) => {
    try {
      await invoke("save_progress", { progressJson: JSON.stringify(newState, null, 2) });
    } catch (_) {
      try {
        localStorage.setItem("pomo_progress", JSON.stringify(newState));
      } catch (err) {
        console.error("Storage error:", err);
      }
    }
  }, []);

  // Load state on mount
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const raw = await invoke<string>("load_progress");
        if (active && raw) {
          const parsed = JSON.parse(raw);
          setState(parsed);
          setLoaded(true);
          return;
        }
      } catch (_) {
        try {
          const local = localStorage.getItem("pomo_progress");
          if (active && local) {
            setState(JSON.parse(local));
            setLoaded(true);
            return;
          }
        } catch (_) {}
      }
      if (active) setLoaded(true);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  // Duration calculation
  const getDuration = useCallback((s: FocusState): number => {
    const mins = s.phase === "focus" ? s.focusMinutes : s.phase === "shortBreak" ? s.breakMinutes : 15;
    return mins * 60;
  }, []);

  // Tick / Timer advance logic
  const tick = useCallback(() => {
    const s = stateRef.current;
    const now = nowInSwiftSecs();

    if (reaction && Date.now() - reaction.startedAt >= (reaction.grew ? 4600 : 2600)) {
      setReaction(null);
    }

    if (s.deadline == null) {
      return;
    }

    const remaining = Math.max(0, s.deadline - now);

    if (remaining > 0) {
      setState((prev) => ({ ...prev, remaining }));
      return;
    }

    // Phase completed!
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
    saveState(nextState);
  }, [reaction, getDuration, saveState]);

  // Main 250ms tick loop
  useEffect(() => {
    const interval = setInterval(tick, 250);
    return () => clearInterval(interval);
  }, [tick]);

  const toggle = useCallback(() => {
    const s = stateRef.current;
    const now = nowInSwiftSecs();
    const nextState: FocusState = { ...s };

    if (s.deadline == null) {
      // Start
      nextState.deadline = now + s.remaining;
    } else {
      // Pause
      nextState.remaining = Math.max(0, s.deadline - now);
      nextState.deadline = null;
    }

    setState(nextState);
    saveState(nextState);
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
    saveState(nextState);
  }, [getDuration, saveState]);

  const feed = useCallback(() => {
    const s = stateRef.current;
    if (s.treats <= 0) return;

    const previousLevel = 1 + Math.floor(s.fedTreats / 4);
    const nextFed = s.fedTreats + 1;
    const newLevel = 1 + Math.floor(nextFed / 4);
    const grew = newLevel > previousLevel;

    const compName = s.nickname || (s.companion ? COMPANIONS[s.companion].title : "Your companion");
    setReaction({ startedAt: Date.now(), grew });
    setMessage(grew ? `${compName} grew to bond level ${newLevel}!` : `${compName} loved that. Your bond is growing.`);

    const nextState: FocusState = {
      ...s,
      treats: s.treats - 1,
      fedTreats: nextFed,
    };

    setState(nextState);
    saveState(nextState);
  }, [saveState]);

  const adopt = useCallback((companion: CompanionId, name: string, minutes: number) => {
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
    saveState(nextState);
  }, [saveState]);

  const changeCompanion = useCallback((companion: CompanionId) => {
    const nextState: FocusState = {
      ...stateRef.current,
      companion,
    };
    const compName = nextState.nickname || COMPANIONS[companion].title;
    setMessage(`Your journey continues with ${compName}.`);
    setState(nextState);
    saveState(nextState);
  }, [saveState]);

  const renameCompanion = useCallback((name: string) => {
    const cleanName = name.trim().slice(0, 24);
    const nextState: FocusState = {
      ...stateRef.current,
      nickname: cleanName,
    };
    setState(nextState);
    saveState(nextState);
  }, [saveState]);

  const selectFocusMinutes = useCallback((minutes: number) => {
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
    saveState(nextState);
  }, [saveState]);

  const setFocusPresets = useCallback((presets: number[]) => {
    if (presets.length === 0 || presets.length > 8) return;
    const sorted = [...presets].sort((a, b) => a - b);
    const nextState: FocusState = {
      ...stateRef.current,
      customFocusPresets: sorted,
    };
    setState(nextState);
    saveState(nextState);
  }, [saveState]);

  const clock = (() => {
    const secs = Math.max(0, Math.ceil(state.remaining));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  })();

  const level = 1 + Math.floor(state.fedTreats / 4);
  const treatsToNextLevel = 4 - (state.fedTreats % 4);
  const displayName = state.nickname || (state.companion ? COMPANIONS[state.companion].title : "Your companion");
  const accentColor = state.companion ? COMPANIONS[state.companion].color : COMPANIONS.pomo.color;

  return {
    state,
    loaded,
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
