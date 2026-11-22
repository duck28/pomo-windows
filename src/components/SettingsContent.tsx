import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { ALL_COMPANIONS, COMPANIONS, CompanionId } from "../types";
import { CompanionView } from "./CompanionView";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";
import { PomoButton } from "./PomoButton";

export interface SettingsContentProps {
  accentColor: string;
  currentCompanion: CompanionId | null;
  level: number;
  selectedFocusMinutes: number;
  nickname: string;
  presets: number[];
  hideInTray: boolean;
  compact?: boolean;
  hideHeading?: boolean;
  onToggleHideInTray: (hide: boolean) => void;
  onSelectFocusMinutes: (minutes: number) => void;
  onChangeCompanion: (companion: CompanionId) => void;
  onRenameCompanion: (name: string) => void;
  onSavePresets: (presets: number[]) => void;
}

export const SettingsContent: React.FC<SettingsContentProps> = ({
  accentColor,
  currentCompanion,
  level,
  selectedFocusMinutes,
  nickname,
  presets,
  hideInTray,
  compact = false,
  hideHeading = false,
  onToggleHideInTray,
  onSelectFocusMinutes,
  onChangeCompanion,
  onRenameCompanion,
  onSavePresets,
}) => {
  const [focusInput, setFocusInput] = useState(String(selectedFocusMinutes));
  const [focusApplied, setFocusApplied] = useState(false);

  const [presetsInput, setPresetsInput] = useState(presets.join(", "));
  const [presetsSaved, setPresetsSaved] = useState(false);

  const [nameInput, setNameInput] = useState(nickname);
  const [nameSaved, setNameSaved] = useState(false);

  useEffect(() => {
    setFocusInput(String(selectedFocusMinutes));
  }, [selectedFocusMinutes]);

  useEffect(() => {
    setPresetsInput(presets.join(", "));
  }, [presets]);

  useEffect(() => {
    setNameInput(nickname);
  }, [nickname]);

  const trimmedFocus = focusInput.trim();
  const parsedFocus = /^\d+$/.test(trimmedFocus) ? parseInt(trimmedFocus, 10) : NaN;
  const validFocus = !isNaN(parsedFocus) && parsedFocus >= 1 && parsedFocus <= 180;

  const parsePresets = (text: string): number[] | null => {
    const rawParts = text.split(",");
    if (rawParts.length === 0 || rawParts.length > 8) return null;
    const nums: number[] = [];
    for (const part of rawParts) {
      const t = part.trim();
      if (!/^\d+$/.test(t)) return null;
      const n = parseInt(t, 10);
      if (n < 1 || n > 180 || nums.includes(n)) return null;
      nums.push(n);
    }
    return nums.sort((a, b) => a - b);
  };

  const validPresets = parsePresets(presetsInput);

  const handleApplyFocus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validFocus) return;
    onSelectFocusMinutes(parsedFocus);
    setFocusApplied(true);
    window.setTimeout(() => setFocusApplied(false), 1600);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    onRenameCompanion(nameInput);
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 1600);
  };

  return (
    <div
      className={`flex flex-col ${compact ? "space-y-5" : "space-y-6"}`}
      style={{ "--pomo-accent": accentColor } as React.CSSProperties}
    >
      {!hideHeading && (
        <h2
          className={`${compact ? "text-[21px]" : "text-[24px]"} font-semibold text-[var(--pomo-ink)] tracking-tight leading-tight`}
        >
          Make yourself at home
        </h2>
      )}

      {/* Tray Mode Switch */}
      <div
        className="p-4 rounded-[14px] flex items-start justify-between space-x-4 border"
        style={{
          backgroundColor: `color-mix(in srgb, ${accentColor} 8%, transparent)`,
          borderColor: `color-mix(in srgb, ${accentColor} 18%, transparent)`,
        }}
      >
        <div className="space-y-1">
          <div className="text-[13px] font-semibold text-[var(--pomo-ink)]">
            Keep Pomo in system tray only
          </div>
          <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
            Hide the taskbar button. Your timer keeps running, and you can reopen Pomo or Settings from the tray icon.
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={hideInTray}
          aria-label="Keep Pomo in system tray only"
          onClick={() => onToggleHideInTray(!hideInTray)}
          className="pomo-focusable w-11 h-6 rounded-full transition-colors duration-150 relative cursor-pointer shrink-0 mt-0.5"
          style={{
            backgroundColor: hideInTray ? accentColor : "var(--pomo-border)",
          }}
        >
          <div
            className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 left-0 transition-transform duration-150 ${
              hideInTray ? "translate-x-[22px]" : "translate-x-0.5"
            }`}
          />
        </button>
      </div>

      {/* Custom Focus Duration (CustomFocusEditor) */}
      <form onSubmit={handleApplyFocus} className="space-y-2.5">
        <div className="text-sm font-semibold text-[var(--pomo-ink)]">Focus duration</div>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            inputMode="numeric"
            value={focusInput}
            onChange={(e) => {
              setFocusInput(e.target.value);
              setFocusApplied(false);
            }}
            aria-label="Custom focus minutes"
            placeholder="Minutes"
            className="pomo-focusable w-full h-10 px-3 rounded-[10px] bg-[var(--pomo-surface-tint)] border border-[var(--pomo-border)] text-sm text-[var(--pomo-ink)] tabular-clock focus:outline-none"
          />
          <span className="text-xs text-[var(--pomo-ink-2)] shrink-0">min</span>
          <PomoButton
            type="submit"
            accent={accentColor}
            emphasis="primary"
            disabled={!validFocus}
            className="shrink-0"
          >
            {focusApplied ? "Applied" : "Apply"}
          </PomoButton>
        </div>
        <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
          Choose 1–180 whole minutes. Changes apply to your next session if a focus timer is running or paused.
        </p>
      </form>

      <div className="h-px bg-[var(--pomo-border-subtle)]" />

      {/* Quick Durations */}
      <div className="space-y-3">
        <div className="text-sm font-semibold text-[var(--pomo-ink)]">Quick durations</div>
        <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
          Edit the shortcuts shown in the timer menu. Enter up to eight different durations, separated by commas.
        </p>
        <input
          type="text"
          value={presetsInput}
          onChange={(e) => {
            setPresetsInput(e.target.value);
            setPresetsSaved(false);
          }}
          aria-label="Quick durations in minutes"
          placeholder="10, 15, 25, 30, 45, 60"
          className="pomo-focusable w-full h-10 px-3 rounded-[10px] bg-[var(--pomo-surface-tint)] border border-[var(--pomo-border)] text-sm text-[var(--pomo-ink)] tabular-clock focus:outline-none"
        />
        {validPresets === null && (
          <p className="text-xs text-[var(--pomo-ink-2)] leading-snug">
            Use 1–8 unique whole numbers between 1 and 180.
          </p>
        )}
        <div className="flex items-center space-x-2">
          <PomoButton
            accent={accentColor}
            emphasis="secondary"
            disabled={validPresets === null}
            onClick={() => {
              if (validPresets) {
                onSavePresets(validPresets);
                setPresetsSaved(true);
              }
            }}
          >
            {presetsSaved ? "Saved" : "Save shortcuts"}
          </PomoButton>
          <PomoButton
            accent={accentColor}
            emphasis="secondary"
            onClick={() => {
              onSavePresets(DEFAULT_FOCUS_PRESETS);
              setPresetsInput(DEFAULT_FOCUS_PRESETS.join(", "));
              setPresetsSaved(false);
            }}
          >
            Defaults
          </PomoButton>
        </div>
        <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
          Default rhythm: 25 minutes of focus, a 5-minute break, and a 15-minute break after four sessions.
        </p>
      </div>

      {/* Companion Switcher & Rename */}
      {currentCompanion ? (
        <div className="space-y-4 pt-3 border-t border-[var(--pomo-border-subtle)]">
          <div className="space-y-1">
            <div className="text-sm font-semibold text-[var(--pomo-ink)]">Your companion</div>
            <p className="text-xs text-[var(--pomo-ink-2)] leading-relaxed">
              Switch whenever you like. Your bond level, treats, focus history, name, and current timer stay with you.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {ALL_COMPANIONS.map((compId) => {
              const comp = COMPANIONS[compId];
              const isSelected = compId === currentCompanion;
              return (
                <button
                  key={compId}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={comp.title}
                  onClick={() => onChangeCompanion(compId)}
                  className="pomo-focusable p-2.5 rounded-[14px] flex flex-col items-center text-center transition-all border cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    backgroundColor: isSelected
                      ? `color-mix(in srgb, ${comp.color} 16%, transparent)`
                      : `color-mix(in srgb, ${comp.color} 6%, transparent)`,
                    borderColor: isSelected ? comp.color : "transparent",
                  }}
                >
                  <div className="w-full h-[84px] flex items-center justify-center">
                    <CompanionView companion={compId} level={level} />
                  </div>
                  <div className="flex items-center space-x-1 mt-1 text-[13px] font-medium text-[var(--pomo-ink)]">
                    <span>{comp.title}</span>
                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: comp.color }} />}
                  </div>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSaveName} className="flex items-center space-x-2 pt-1">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                setNameSaved(false);
              }}
              placeholder="Companion name"
              aria-label="Companion name"
              maxLength={24}
              className="pomo-focusable w-full h-10 px-3 rounded-xl bg-[var(--pomo-surface-tint)] text-sm text-[var(--pomo-ink)] focus:outline-none border"
              style={{ borderColor: `color-mix(in srgb, ${accentColor} 28%, var(--pomo-border))` }}
            />
            <PomoButton
              type="submit"
              accent={accentColor}
              emphasis="primary"
              aria-label="Save companion name"
              className="shrink-0"
            >
              {nameSaved ? "Saved" : "Save"}
            </PomoButton>
          </form>
        </div>
      ) : (
        <p className="text-xs text-[var(--pomo-ink-2)] pt-2 border-t border-[var(--pomo-border-subtle)]">
          Choose your first companion in the main window. You can switch companions here afterward.
        </p>
      )}
    </div>
  );
};
