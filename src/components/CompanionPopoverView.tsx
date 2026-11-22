import React, { useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  Leaf,
  Play,
  Pause,
  Heart,
  Settings,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { PHASE_TITLES } from "../types";
import { CompanionView } from "./CompanionView";
import { FocusTimeMenu } from "./FocusTimeMenu";
import { SettingsContent } from "./SettingsContent";
import { PomoButton } from "./PomoButton";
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
    hideInTray,
    setHideInTray,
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

  const [showingSettings, setShowingSettings] = useState(false);
  const didMountRef = useRef(false);

  const companion = state.companion || "pomo";
  const isRunning = state.deadline != null;
  const isFocus = state.phase === "focus";
  const phaseTitle = PHASE_TITLES[state.phase] || "Focus time";

  // Reset back to the companion panel whenever the tray popover is opened cleanly
  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    listen("pomo://popover-opened", () => {
      if (active) setShowingSettings(false);
    })
      .then((fn) => {
        unlisten = fn;
      })
      .catch(() => {});

    return () => {
      active = false;
      unlisten?.();
    };
  }, []);

  // Resize the native popover window smoothly when toggling between companion view and settings
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const target = showingSettings ? { width: 356, height: 616 } : { width: 328, height: 556 };
    void invoke("resize_popover", target).catch(() => {});
  }, [showingSettings]);

  // Allow Escape to return from Settings or hide the popover
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector('[role="dialog"]')) return;
      if (showingSettings) {
        setShowingSettings(false);
      } else {
        void invoke("hide_popover").catch(() => {});
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showingSettings]);

  if (showingSettings) {
    return (
      <div
        className="w-screen h-screen flex flex-col select-none text-[var(--pomo-ink)] bg-[var(--pomo-surface)] border border-[var(--pomo-border)] overflow-hidden"
        style={{ "--pomo-accent": accentColor } as React.CSSProperties}
      >
        <div className="px-4 pt-3 pb-2.5 flex items-center justify-between border-b border-[var(--pomo-border-subtle)] shrink-0">
          <PomoButton
            accent={accentColor}
            emphasis="quiet"
            onClick={() => setShowingSettings(false)}
            className="min-h-[32px] px-2.5 text-xs"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </PomoButton>
          <span className="text-[13px] font-semibold text-[var(--pomo-ink)] pr-2">Settings</span>
        </div>

        <div className="pomo-scroll animate-pomo-view flex-1 overflow-y-auto p-5">
          <SettingsContent
            accentColor={accentColor}
            currentCompanion={state.companion ?? null}
            level={level}
            selectedFocusMinutes={state.nextFocusMinutes ?? state.focusMinutes}
            nickname={state.nickname}
            presets={state.customFocusPresets || [10, 15, 25, 30, 45, 60]}
            hideInTray={hideInTray}
            compact
            onToggleHideInTray={(hide) => void setHideInTray(hide)}
            onSelectFocusMinutes={selectFocusMinutes}
            onChangeCompanion={changeCompanion}
            onRenameCompanion={renameCompanion}
            onSavePresets={setFocusPresets}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="animate-pomo-view w-screen h-screen p-5 flex flex-col justify-between select-none text-[var(--pomo-ink)] border border-[var(--pomo-border)] overflow-hidden"
      style={
        {
          "--pomo-accent": accentColor,
          backgroundColor: "var(--pomo-surface)",
          backgroundImage: `linear-gradient(180deg, color-mix(in srgb, ${accentColor} 11%, transparent) 0%, transparent 100%)`,
        } as React.CSSProperties
      }
    >
      {/* Top Header */}
      <div className="flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-1.5 font-semibold text-[15px]">
          <Leaf className="w-3.5 h-3.5 fill-current" style={{ color: accentColor }} />
          <span>pomo</span>
        </div>
        {state.companion && (
          <span
            className="text-[11px] font-medium px-2.5 py-1 rounded-full"
            style={{
              backgroundColor: `color-mix(in srgb, ${accentColor} 16%, transparent)`,
              color: "var(--pomo-ink)",
            }}
          >
            Bond {level}
          </span>
        )}
      </div>

      {/* Center Companion & Timer Section */}
      <div className="flex flex-col items-center justify-center space-y-2.5 my-auto">
        <div className="relative w-[150px] h-[136px] flex items-center justify-center">
          <div
            className={`absolute inset-1 rounded-full blur-xl pointer-events-none transition-opacity duration-700 ${
              isRunning ? "animate-pomo-breathe opacity-75" : "opacity-40"
            }`}
            style={{
              background: `radial-gradient(circle, color-mix(in srgb, ${accentColor} 20%, transparent) 0%, transparent 70%)`,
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

        {state.companion ? (
          <>
            <div className="text-center font-semibold text-[18px] leading-tight text-[var(--pomo-ink)]">
              {displayName}
            </div>

            <div className="text-center space-y-0.5">
              <div className="text-[10px] font-semibold tracking-[0.2em] text-[var(--pomo-ink-2)] uppercase">
                {phaseTitle}
              </div>
              <div
                className="text-[42px] font-light leading-none tabular-clock text-[var(--pomo-ink)]"
                aria-label={`${clock} remaining`}
              >
                {clock}
              </div>
            </div>

            <FocusTimeMenu
              accentColor={accentColor}
              focusMinutes={state.focusMinutes}
              nextFocusMinutes={state.nextFocusMinutes}
              presets={state.customFocusPresets}
              onSelect={selectFocusMinutes}
              placement="top"
              compact
            />

            <div className="w-full grid grid-cols-2 gap-2.5 pt-0.5">
              <PomoButton
                accent={accentColor}
                emphasis="primary"
                onClick={toggle}
                className="min-h-[38px]"
              >
                {isRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start</span>
                  </>
                )}
              </PomoButton>

              <PomoButton
                accent={accentColor}
                emphasis="secondary"
                onClick={feed}
                disabled={state.treats === 0}
                className="min-h-[38px]"
              >
                <Heart className="w-3.5 h-3.5 fill-current text-rose-500" />
                <span>Feed · {state.treats}</span>
              </PomoButton>
            </div>

            <div className="min-h-[30px] flex items-center justify-center px-1">
              <p
                key={message}
                className="animate-pomo-message text-[11px] text-[var(--pomo-ink-2)] text-center leading-tight line-clamp-2"
              >
                {message}
              </p>
            </div>
          </>
        ) : (
          <div className="text-center space-y-1.5 py-4 px-2">
            <div className="text-[17px] font-medium text-[var(--pomo-ink)]">
              Your little friend is waiting.
            </div>
            <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
              Choose a companion to begin your first focus session.
            </p>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      <div className="space-y-1.5 pt-2 border-t border-[var(--pomo-border-subtle)] shrink-0">
        <PomoButton
          accent={accentColor}
          emphasis="secondary"
          onClick={() => setShowingSettings(true)}
          className="w-full justify-between min-h-[36px] text-xs"
        >
          <div className="flex items-center space-x-2">
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-[var(--pomo-ink-2)]" />
        </PomoButton>

        <div className="flex items-center justify-between pt-0.5">
          <PomoButton
            accent={accentColor}
            emphasis="quiet"
            onClick={onOpenMainWindow}
            className="min-h-[32px] px-2 text-xs text-[var(--pomo-ink-2)] hover:text-[var(--pomo-ink)]"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>{state.companion ? "Open Pomo" : "Get started"}</span>
          </PomoButton>

          <PomoButton
            accent={accentColor}
            emphasis="quiet"
            onClick={onQuit}
            className="min-h-[32px] px-2.5 text-xs text-[var(--pomo-ink-3)] hover:text-[var(--pomo-ink)]"
          >
            Quit
          </PomoButton>
        </div>
      </div>
    </div>
  );
};
