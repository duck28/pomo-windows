import React, { useState } from "react";
import { Leaf, Play, Pause, Heart, Settings, ChevronRight, ExternalLink } from "lucide-react";
import { PHASE_TITLES } from "../types";
import { CompanionView } from "./CompanionView";
import { FocusTimeMenu } from "./FocusTimeMenu";
import { SettingsModal } from "./SettingsModal";
import { usePomo } from "../pomoStore";

interface CompanionPopoverViewProps {
  pomo: ReturnType<typeof usePomo>;
  onOpenMainWindow?: () => void;
  onQuit?: () => void;
}

export const CompanionPopoverView: React.FC<CompanionPopoverViewProps> = ({
  pomo,
  onOpenMainWindow,
  onQuit,
}) => {
  const {
    state,
    clock,
    level,
    displayName,
    accentColor,
    message,
    reaction,
    toggle,
    feed,
    changeCompanion,
    renameCompanion,
    selectFocusMinutes,
    setFocusPresets,
  } = pomo;

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [hideInTray, setHideInTray] = useState(true);

  const companion = state.companion || "pomo";
  const isRunning = state.deadline != null;
  const isFocus = state.phase === "focus";
  const phaseTitle = PHASE_TITLES[state.phase] || "Focus time";

  return (
    <div
      className="w-[310px] p-5 rounded-2xl shadow-xl flex flex-col space-y-3.5 border select-none text-neutral-800"
      style={{
        background: `linear-gradient(180deg, ${accentColor}1A 0%, #FAF9F6 100%)`,
        borderColor: `${accentColor}33`,
      }}
    >
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-1.5 font-semibold text-[15px]">
          <Leaf className="w-3.5 h-3.5 fill-current" style={{ color: accentColor }} />
          <span>pomo</span>
        </div>
        {state.companion && (
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full"
            style={{ backgroundColor: `${accentColor}24`, color: "#3B3B36" }}
          >
            Bond {level}
          </span>
        )}
      </div>

      {/* Companion View */}
      <div className="w-[150px] h-[135px] mx-auto">
        <CompanionView
          companion={companion}
          level={level}
          resting={isRunning && isFocus}
          reaction={reaction}
        />
      </div>

      {state.companion ? (
        <>
          <div className="text-center font-semibold text-[17px] leading-tight">
            {displayName}
          </div>

          <div className="text-center space-y-0.5">
            <div className="text-[10px] font-semibold tracking-[0.2em] text-neutral-400 uppercase">
              {phaseTitle}
            </div>
            <div className="text-[40px] font-light leading-none font-mono text-neutral-800">
              {clock}
            </div>
          </div>

          <div className="flex justify-center">
            <FocusTimeMenu
              accentColor={accentColor}
              focusMinutes={state.focusMinutes}
              nextFocusMinutes={state.nextFocusMinutes}
              presets={state.customFocusPresets}
              onSelect={selectFocusMinutes}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={toggle}
              className="h-9 px-3 rounded-xl flex items-center justify-center space-x-1.5 text-xs font-semibold text-white transition-all cursor-pointer shadow-xs active:scale-95"
              style={{ backgroundColor: accentColor }}
            >
              {isRunning ? (
                <>
                  <Pause className="w-3 h-3 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  <span>Start</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={feed}
              disabled={state.treats === 0}
              className="h-9 px-3 rounded-xl flex items-center justify-center space-x-1.5 text-xs font-semibold border transition-all cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: `${accentColor}1A`,
                borderColor: `${accentColor}4D`,
                color: "#3B3B36",
              }}
            >
              <Heart className="w-3 h-3 fill-current text-rose-500" />
              <span>Feed · {state.treats}</span>
            </button>
          </div>

          <p className="text-[11px] text-neutral-500 text-center leading-tight line-clamp-2 min-h-[28px]">
            {message}
          </p>
        </>
      ) : (
        <div className="text-center space-y-1 py-3">
          <div className="text-sm font-medium">Your little friend is waiting.</div>
          <p className="text-xs text-neutral-500">
            Choose a companion in the main window to begin your first focus session.
          </p>
        </div>
      )}

      <div className="h-px bg-neutral-200/80 my-1" />

      {/* Footer Actions */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="w-full h-8 px-2.5 rounded-lg flex items-center justify-between text-xs font-medium hover:bg-black/5 transition-colors cursor-pointer"
        >
          <div className="flex items-center space-x-2">
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </div>
          <ChevronRight className="w-3 h-3 text-neutral-400" />
        </button>

        <div className="flex items-center justify-between pt-0.5">
          <button
            type="button"
            onClick={onOpenMainWindow}
            className="flex items-center space-x-1 text-xs font-medium text-neutral-600 hover:text-neutral-900 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3 h-3" />
            <span>{state.companion ? "Open Pomo" : "Get started"}</span>
          </button>

          <button
            type="button"
            onClick={onQuit}
            className="text-xs text-neutral-400 hover:text-neutral-700 transition-colors cursor-pointer"
          >
            Quit
          </button>
        </div>
      </div>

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
