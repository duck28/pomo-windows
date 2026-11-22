import React, { useEffect, useState } from "react";
import { Leaf, Play, Pause, RotateCcw, Heart, Settings as SettingsIcon } from "lucide-react";
import { PHASE_TITLES } from "../types";
import { CompanionView } from "./CompanionView";
import { FocusTimeMenu } from "./FocusTimeMenu";
import { SettingsModal } from "./SettingsModal";
import { PomoButton } from "./PomoButton";
import { usePomo } from "../pomoStore";

interface DashboardViewProps {
  pomo: ReturnType<typeof usePomo>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ pomo }) => {
  const {
    state,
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
    changeCompanion,
    renameCompanion,
    selectFocusMinutes,
    setFocusPresets,
  } = pomo;

  const [confirmReset, setConfirmReset] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const companion = state.companion || "pomo";
  const isRunning = state.deadline != null;
  const isFocus = state.phase === "focus";
  const phaseTitle = PHASE_TITLES[state.phase] || "Focus time";

  useEffect(() => {
    if (!confirmReset) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setConfirmReset(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmReset]);

  return (
    <div
      className="animate-pomo-view w-full h-full flex flex-col justify-between p-6 max-w-[640px] mx-auto select-none"
      style={{ "--pomo-accent": accentColor } as React.CSSProperties}
    >
      {/* Top Header */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center space-x-1.5 font-semibold text-[19px] tracking-tight">
            <Leaf className="w-4 h-4 fill-current transition-colors duration-300" style={{ color: accentColor }} />
            <span className="text-[var(--pomo-ink)]">pomo</span>
          </div>
          <span className="text-[10px] font-medium tracking-[0.2em] text-[var(--pomo-ink-3)] uppercase">
            ONE SMALL STEP AT A TIME
          </span>
        </div>

        {/* 4 Sessions Progress Capsules */}
        <div className="flex items-center justify-center space-x-1.5 py-0.5">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < state.completedSessions % 4;
            return (
              <div
                key={idx}
                className="w-[25px] h-[5px] rounded-full transition-all duration-300"
                style={{
                  backgroundColor: filled
                    ? accentColor
                    : `color-mix(in srgb, ${accentColor} 18%, transparent)`,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Timer & Companion Area */}
      <div className="flex flex-col items-center justify-center space-y-2.5 my-auto">
        <div className="text-[11px] font-semibold tracking-[0.25em] text-[var(--pomo-ink-2)] uppercase">
          {phaseTitle}
        </div>

        <div
          className="text-[68px] font-light leading-none tracking-tight tabular-clock text-[var(--pomo-ink)]"
          aria-label={`${clock} remaining`}
        >
          {clock}
        </div>

        <FocusTimeMenu
          accentColor={accentColor}
          focusMinutes={state.focusMinutes}
          nextFocusMinutes={state.nextFocusMinutes}
          presets={state.customFocusPresets}
          onSelect={selectFocusMinutes}
          placement="bottom"
        />

        {/* Companion Interactive Canvas with soft ambient halo */}
        <div className="relative w-[184px] h-[152px] my-1 flex items-center justify-center">
          <div
            className={`absolute inset-1 rounded-full blur-2xl pointer-events-none transition-opacity duration-700 ${
              isRunning ? "animate-pomo-breathe opacity-75" : "opacity-45"
            }`}
            style={{
              background: `radial-gradient(circle, color-mix(in srgb, ${accentColor} 22%, transparent) 0%, transparent 70%)`,
            }}
          />
          <CompanionView
            companion={companion}
            level={level}
            resting={isRunning && isFocus}
            reaction={reaction}
            interactive
          />
        </div>

        {/* Name and Level */}
        <div className="text-center space-y-0.5">
          <h2 className="text-[23px] font-semibold text-[var(--pomo-ink)] leading-snug">
            {displayName}
          </h2>
          <p className="text-[13px] text-[var(--pomo-ink-2)]">
            Bond level {level} · {treatsToNextLevel} {treatsToNextLevel === 1 ? "treat" : "treats"} to grow
          </p>
        </div>

        <div className="min-h-[22px] flex items-center justify-center px-2">
          <p
            key={message}
            className="animate-pomo-message text-[13px] text-[var(--pomo-ink-2)] text-center max-w-[380px] leading-snug"
          >
            {message}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3 pt-1.5">
          <PomoButton
            accent={accentColor}
            emphasis="primary"
            onClick={toggle}
            className="w-[144px]"
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Start {isFocus ? "focus" : "break"}</span>
              </>
            )}
          </PomoButton>

          <PomoButton
            accent={accentColor}
            emphasis="quiet"
            onClick={() => setConfirmReset(true)}
            title="Restart timer"
            aria-label="Restart timer"
            className="w-10 px-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </PomoButton>

          <PomoButton
            accent={accentColor}
            emphasis="secondary"
            onClick={feed}
            disabled={state.treats === 0}
          >
            <Heart className="w-3.5 h-3.5 fill-current text-rose-500" />
            <span>Feed · {state.treats}</span>
          </PomoButton>
        </div>
      </div>

      {/* Footer Stats Card & Settings */}
      <div className="space-y-3 pt-2">
        <div className="p-4 sm:px-5 rounded-[18px] bg-[var(--pomo-surface-tint)] border border-[var(--pomo-border-subtle)] flex items-center justify-between">
          <div className="space-y-0.5 text-left">
            <div className="text-[21px] font-medium text-[var(--pomo-ink)] leading-none tabular-clock">
              {state.completedSessions}
            </div>
            <div className="text-[11px] text-[var(--pomo-ink-2)]">sessions finished</div>
          </div>
          <div className="h-7 w-px bg-[var(--pomo-border-subtle)]" />
          <div className="space-y-0.5 text-left">
            <div className="text-[21px] font-medium text-[var(--pomo-ink)] leading-none tabular-clock">
              {state.focusedMinutes}
            </div>
            <div className="text-[11px] text-[var(--pomo-ink-2)]">minutes of focus</div>
          </div>
          <div className="h-7 w-px bg-[var(--pomo-border-subtle)]" />
          <div className="space-y-0.5 text-left">
            <div className="text-[21px] font-medium text-[var(--pomo-ink)] leading-none tabular-clock">
              {state.fedTreats}
            </div>
            <div className="text-[11px] text-[var(--pomo-ink-2)]">little moments shared</div>
          </div>
        </div>

        <div className="flex justify-end">
          <PomoButton
            accent={accentColor}
            emphasis="quiet"
            onClick={() => setSettingsOpen(true)}
            className="min-h-[34px] px-3 text-xs text-[var(--pomo-ink-2)] hover:text-[var(--pomo-ink)]"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Settings</span>
          </PomoButton>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      {confirmReset && (
        <div
          className="animate-pomo-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
          style={{ backgroundColor: "var(--pomo-backdrop)" }}
          onClick={() => setConfirmReset(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Restart this timer?"
            onClick={(e) => e.stopPropagation()}
            className="animate-pomo-modal w-full max-w-sm rounded-2xl p-5 border space-y-4"
            style={{
              backgroundColor: "var(--pomo-surface)",
              borderColor: "var(--pomo-border)",
              boxShadow: "var(--pomo-shadow-lg)",
            }}
          >
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-[var(--pomo-ink)]">Restart this timer?</h3>
              <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
                Your unfinished session will not earn a treat.
              </p>
            </div>
            <div className="flex items-center justify-end space-x-2 pt-1">
              <PomoButton
                accent={accentColor}
                emphasis="quiet"
                onClick={() => setConfirmReset(false)}
                className="min-h-[34px] text-xs"
              >
                Cancel
              </PomoButton>
              <button
                type="button"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
                className="pomo-focusable px-3.5 min-h-[34px] text-xs font-semibold text-white bg-rose-500 hover:bg-rose-600 active:scale-[0.97] rounded-[10px] transition-all cursor-pointer"
              >
                Restart timer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        accentColor={accentColor}
        currentCompanion={state.companion ?? null}
        level={level}
        selectedFocusMinutes={state.nextFocusMinutes ?? state.focusMinutes}
        nickname={state.nickname}
        presets={state.customFocusPresets || [10, 15, 25, 30, 45, 60]}
        hideInTray={hideInTray}
        onToggleHideInTray={(hide) => void setHideInTray(hide)}
        onSelectFocusMinutes={selectFocusMinutes}
        onChangeCompanion={changeCompanion}
        onRenameCompanion={renameCompanion}
        onSavePresets={setFocusPresets}
      />
    </div>
  );
};
