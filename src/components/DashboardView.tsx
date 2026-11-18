import React, { useState } from "react";
import { Leaf, Play, Pause, RotateCcw, Heart, Settings as SettingsIcon } from "lucide-react";
import { PHASE_TITLES } from "../types";
import { CompanionView } from "./CompanionView";
import { FocusTimeMenu } from "./FocusTimeMenu";
import { SettingsModal } from "./SettingsModal";
import { usePomo } from "../pomoStore";

interface DashboardViewProps {
  pomo: ReturnType<typeof usePomo>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({ pomo }) => {
  const {
    state,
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
  const [hideInTray, setHideInTray] = useState(true);

  const companion = state.companion || "pomo";
  const isRunning = state.deadline != null;
  const isFocus = state.phase === "focus";
  const phaseTitle = PHASE_TITLES[state.phase] || "Focus time";

  return (
    <div className="w-full h-full flex flex-col justify-between p-6 max-w-[620px] mx-auto select-none">
      {/* Top Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between pb-1">
          <div className="flex items-center space-x-1.5 font-semibold text-[19px] tracking-tight">
            <Leaf className="w-4 h-4 fill-current" style={{ color: accentColor }} />
            <span className="text-neutral-800">pomo</span>
          </div>
          <span className="text-[10px] font-medium tracking-[0.2em] text-neutral-400 uppercase">
            ONE SMALL STEP AT A TIME
          </span>
        </div>

        {/* 4 Sessions Progress Capsules */}
        <div className="flex items-center justify-center space-x-1.5 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < state.completedSessions % 4;
            return (
              <div
                key={idx}
                className="w-[25px] h-[5px] rounded-full transition-all"
                style={{
                  backgroundColor: filled ? accentColor : `${accentColor}29`,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* Timer & Companion Area */}
      <div className="flex flex-col items-center justify-center space-y-2 my-auto">
        <div className="text-[11px] font-semibold tracking-[0.25em] text-neutral-400 uppercase">
          {phaseTitle}
        </div>

        <div className="text-[68px] font-light leading-none tracking-tight font-mono text-neutral-800">
          {clock}
        </div>

        <FocusTimeMenu
          accentColor={accentColor}
          focusMinutes={state.focusMinutes}
          nextFocusMinutes={state.nextFocusMinutes}
          presets={state.customFocusPresets}
          onSelect={selectFocusMinutes}
        />

        {/* Companion Interactive Canvas */}
        <div className="w-[180px] h-[150px] my-1">
          <CompanionView
            companion={companion}
            level={level}
            resting={isRunning && isFocus}
            reaction={reaction}
          />
        </div>

        {/* Name and Level */}
        <div className="text-center space-y-0.5">
          <h2 className="text-[23px] font-semibold text-neutral-800 leading-snug">
            {displayName}
          </h2>
          <p className="text-xs text-neutral-500">
            Bond level {level} · {treatsToNextLevel} {treatsToNextLevel === 1 ? "treat" : "treats"} to grow
          </p>
        </div>

        <p className="text-xs text-neutral-500 text-center max-w-[340px] h-4">
          {message}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center space-x-3 pt-2">
          {/* Start / Pause */}
          <button
            type="button"
            onClick={toggle}
            className="w-[130px] h-10 rounded-xl flex items-center justify-center space-x-2 text-xs font-semibold text-white shadow-xs transition-all cursor-pointer active:scale-95"
            style={{ backgroundColor: accentColor }}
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
          </button>

          {/* Reset */}
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-10 h-10 rounded-xl flex items-center justify-center border border-black/10 hover:bg-black/5 text-neutral-600 transition-all cursor-pointer"
            title="Restart timer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Feed */}
          <button
            type="button"
            onClick={feed}
            disabled={state.treats === 0}
            className="h-10 px-4 rounded-xl flex items-center space-x-2 text-xs font-semibold border transition-all cursor-pointer disabled:opacity-40"
            style={{
              backgroundColor: `${accentColor}1A`,
              borderColor: `${accentColor}4D`,
              color: "#3B3B36",
            }}
          >
            <Heart className="w-3.5 h-3.5 fill-current text-rose-500" />
            <span>Feed · {state.treats}</span>
          </button>
        </div>
      </div>

      {/* Footer Stats Card & Settings */}
      <div className="space-y-3 pt-2">
        <div className="p-4 rounded-2xl bg-black/[0.035] flex items-center justify-between">
          <div className="space-y-0.5 text-left">
            <div className="text-[20px] font-semibold text-neutral-800 leading-none font-mono">
              {state.completedSessions}
            </div>
            <div className="text-[11px] text-neutral-500">sessions finished</div>
          </div>
          <div className="h-7 w-px bg-neutral-200" />
          <div className="space-y-0.5 text-left">
            <div className="text-[20px] font-semibold text-neutral-800 leading-none font-mono">
              {state.focusedMinutes}
            </div>
            <div className="text-[11px] text-neutral-500">minutes of focus</div>
          </div>
          <div className="h-7 w-px bg-neutral-200" />
          <div className="space-y-0.5 text-left">
            <div className="text-[20px] font-semibold text-neutral-800 leading-none font-mono">
              {state.fedTreats}
            </div>
            <div className="text-[11px] text-neutral-500">little moments shared</div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-500 hover:text-neutral-800 hover:bg-black/5 transition-colors cursor-pointer"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-[#FDFCFB] rounded-2xl p-5 shadow-xl border border-black/10 space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold text-neutral-800">Restart this timer?</h3>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Your unfinished session will not earn a treat.
              </p>
            </div>
            <div className="flex items-center justify-end space-x-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  reset();
                  setConfirmReset(false);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-rose-500 hover:bg-rose-600 rounded-lg cursor-pointer"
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
        nickname={state.nickname}
        presets={state.customFocusPresets || [10, 15, 25, 30, 45, 60]}
        hideInTray={hideInTray}
        onToggleHideInTray={setHideInTray}
        onChangeCompanion={changeCompanion}
        onRenameCompanion={renameCompanion}
        onSavePresets={setFocusPresets}
      />
    </div>
  );
};
