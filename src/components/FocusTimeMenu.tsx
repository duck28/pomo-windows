import React, { useEffect, useState } from "react";
import { Timer, ChevronDown, Check, X } from "lucide-react";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";
import { PomoButton } from "./PomoButton";

interface FocusTimeMenuProps {
  accentColor: string;
  focusMinutes: number;
  nextFocusMinutes?: number | null;
  presets?: number[];
  onSelect: (minutes: number) => void;
  placement?: "bottom" | "top";
  compact?: boolean;
}

export const FocusTimeMenu: React.FC<FocusTimeMenuProps> = ({
  accentColor,
  focusMinutes,
  nextFocusMinutes,
  presets = DEFAULT_FOCUS_PRESETS,
  onSelect,
  placement = "bottom",
  compact = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customInput, setCustomInput] = useState(String(nextFocusMinutes ?? focusMinutes));

  const selectedMinutes = nextFocusMinutes ?? focusMinutes;
  const trimmed = customInput.trim();
  const parsedCustom = /^\d+$/.test(trimmed) ? parseInt(trimmed, 10) : NaN;
  const isValidCustom = !isNaN(parsedCustom) && parsedCustom >= 1 && parsedCustom <= 180;

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const handleApplyCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isValidCustom) {
      onSelect(parsedCustom);
      setIsOpen(false);
    }
  };

  const posClass = placement === "top" ? "bottom-full mb-2.5" : "top-full mt-2.5";

  return (
    <div
      className="relative inline-block text-left"
      style={{ "--pomo-accent": accentColor } as React.CSSProperties}
    >
      <PomoButton
        accent={accentColor}
        emphasis="primary"
        onClick={() => {
          setCustomInput(String(selectedMinutes));
          setIsOpen((prev) => !prev);
        }}
        className={`${compact ? "w-[248px]" : "w-[264px]"} justify-between`}
        title="Change focus duration"
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        aria-label={`Change focus duration, ${selectedMinutes} minutes`}
      >
        <div className="flex items-center space-x-2.5">
          <Timer className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
          <span className="tabular-clock">
            {nextFocusMinutes != null ? "Next: " : ""}
            {selectedMinutes} min
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs font-normal text-[var(--pomo-ink-2)]">Change</span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
            style={{ color: accentColor }}
          />
        </div>
      </PomoButton>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div
            role="dialog"
            aria-label="Choose focus time"
            className={`pomo-scroll animate-pomo-popover absolute left-1/2 -translate-x-1/2 ${posClass} ${
              compact ? "w-[304px] p-4 max-h-[296px] overflow-y-auto" : "w-[350px] p-5"
            } rounded-xl z-50 border`}
            style={
              {
                "--pomo-pop-y": placement === "top" ? "6px" : "-6px",
                backgroundColor: "var(--pomo-surface)",
                backgroundImage: `linear-gradient(135deg, color-mix(in srgb, ${accentColor} 12%, transparent), color-mix(in srgb, ${accentColor} 2.5%, transparent))`,
                borderColor: `color-mix(in srgb, ${accentColor} 24%, var(--pomo-border))`,
                boxShadow: "var(--pomo-shadow-lg)",
              } as React.CSSProperties
            }
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center space-x-2">
                <Timer className="w-4 h-4 shrink-0" style={{ color: accentColor }} />
                <span className="font-semibold text-[15px] text-[var(--pomo-ink)]">Choose focus time</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close focus time menu"
                className="pomo-focusable p-1 rounded-lg text-[var(--pomo-ink-2)] hover:text-[var(--pomo-ink)] hover:bg-[var(--pomo-surface-hover)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-3 gap-2 mb-3">
              {presets.map((mins) => {
                const isSelected = mins === selectedMinutes;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      onSelect(mins);
                      setIsOpen(false);
                    }}
                    className="pomo-focusable py-2 px-1 rounded-xl flex flex-col items-center justify-center transition-all border cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                    style={{
                      backgroundColor: isSelected
                        ? `color-mix(in srgb, ${accentColor} 22%, transparent)`
                        : `color-mix(in srgb, ${accentColor} 6%, transparent)`,
                      borderColor: isSelected
                        ? accentColor
                        : `color-mix(in srgb, ${accentColor} 20%, transparent)`,
                      color: "var(--pomo-ink)",
                    }}
                  >
                    <div className="flex items-center space-x-1 font-semibold text-[17px] leading-tight tabular-clock">
                      <span>{mins}</span>
                      {isSelected && <Check className="w-3.5 h-3.5 shrink-0" style={{ color: accentColor }} />}
                    </div>
                    <span className="text-[11px] text-[var(--pomo-ink-2)]">minutes</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-[var(--pomo-ink-2)] mb-3 leading-snug">
              Earn 1 treat per 5 completed focus minutes. Leftover minutes carry over.
            </p>

            <div className="h-px bg-[var(--pomo-border-subtle)] mb-3" />

            {/* Custom Focus Editor */}
            <form onSubmit={handleApplyCustom} className="space-y-2">
              <div className="text-xs font-semibold text-[var(--pomo-ink)]">Focus duration</div>
              <div className="flex items-center space-x-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  aria-label="Custom focus minutes"
                  className="pomo-focusable w-full h-9 px-3 text-sm rounded-[10px] bg-[var(--pomo-surface-tint)] border border-[var(--pomo-border)] text-[var(--pomo-ink)] tabular-clock focus:outline-none"
                  placeholder="Minutes"
                />
                <span className="text-xs text-[var(--pomo-ink-2)] shrink-0">min</span>
                <PomoButton
                  type="submit"
                  accent={accentColor}
                  emphasis="primary"
                  disabled={!isValidCustom}
                  className="min-h-[36px] shrink-0"
                >
                  Apply
                </PomoButton>
              </div>
              <p className="text-[11px] text-[var(--pomo-ink-2)] leading-snug">
                Choose 1–180 whole minutes. Changes apply to your next session if a focus timer is running or paused.
              </p>
            </form>

            {nextFocusMinutes != null && (
              <p className="mt-3 text-[11px] text-[var(--pomo-ink-2)] bg-[var(--pomo-surface-tint)] p-2.5 rounded-lg leading-snug">
                Next focus: {selectedMinutes} minutes. Your current timer is unchanged.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
