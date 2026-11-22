import React, { useEffect, useState } from "react";
import { ALL_COMPANIONS, COMPANIONS, CompanionId } from "../types";
import { CompanionView } from "./CompanionView";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";
import { PomoButton } from "./PomoButton";
import { Check, CheckCircle2, Timer, ChevronDown } from "lucide-react";

interface OnboardingViewProps {
  onAdopt: (companion: CompanionId, name: string, minutes: number) => void;
}

export const OnboardingView: React.FC<OnboardingViewProps> = ({ onAdopt }) => {
  const [selected, setSelected] = useState<CompanionId>("pomo");
  const [nickname, setNickname] = useState("");
  const [minutes, setMinutes] = useState(25);
  const [durationOpen, setDurationOpen] = useState(false);

  const activeComp = COMPANIONS[selected];
  const accent = activeComp.color;

  useEffect(() => {
    if (!durationOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setDurationOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [durationOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdopt(selected, nickname, minutes);
  };

  return (
    <div
      className="pomo-scroll w-full h-full overflow-y-auto select-none"
      style={{ "--pomo-accent": accent } as React.CSSProperties}
    >
      <div className="animate-pomo-view min-h-full w-full p-8 flex flex-col items-center justify-center max-w-[660px] mx-auto">
        <div className="w-full text-center space-y-2 mb-6">
          <h1 className="text-[30px] font-semibold tracking-tight text-[var(--pomo-ink)]">
            A little focus. A little friend.
          </h1>
          <p className="text-sm text-[var(--pomo-ink-2)]">
            Choose your companion. Grow together, one session at a time.
          </p>
        </div>

        {/* 3x2 Companion Grid */}
        <div className="w-full grid grid-cols-3 gap-3 mb-6">
          {ALL_COMPANIONS.map((compId) => {
            const comp = COMPANIONS[compId];
            const isSelected = selected === compId;
            return (
              <button
                key={compId}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${comp.title}. ${comp.detail}`}
                onClick={() => setSelected(compId)}
                className="pomo-focusable p-3 rounded-[18px] flex flex-col items-center text-center transition-all border cursor-pointer hover:scale-[1.015] active:scale-[0.985]"
                style={{
                  backgroundColor: isSelected
                    ? `color-mix(in srgb, ${comp.color} 15%, transparent)`
                    : `color-mix(in srgb, ${comp.color} 5%, transparent)`,
                  borderColor: isSelected ? comp.color : "transparent",
                  boxShadow: isSelected ? `0 0 0 1px ${comp.color}` : "none",
                }}
              >
                <div className="w-full h-[115px] flex items-center justify-center mb-1">
                  <CompanionView companion={compId} level={1} />
                </div>
                <div className="flex items-center space-x-1.5 mb-1 font-semibold text-[16px] text-[var(--pomo-ink)]">
                  <span>{comp.title}</span>
                  {isSelected && <CheckCircle2 className="w-4 h-4 shrink-0" style={{ color: comp.color }} />}
                </div>
                <p className="text-[11px] text-[var(--pomo-ink-2)] leading-tight h-[32px] line-clamp-2">
                  {comp.detail}
                </p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Name Field */}
            <div className="space-y-1.5 text-left">
              <label className="text-xs font-medium text-[var(--pomo-ink)]">Give them a name</label>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={activeComp.title}
                aria-label="Companion name"
                maxLength={24}
                className="pomo-focusable w-full h-11 px-3.5 rounded-xl bg-[var(--pomo-surface-tint)] border border-[var(--pomo-border)] text-sm text-[var(--pomo-ink)] placeholder:text-[var(--pomo-ink-3)] focus:outline-none"
              />
            </div>

            {/* Rhythm Dropdown */}
            <div className="space-y-1.5 text-left relative">
              <label className="text-xs font-medium text-[var(--pomo-ink)]">Your focus rhythm</label>
              <button
                type="button"
                onClick={() => setDurationOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={durationOpen}
                aria-label={`Focus duration: ${minutes} minutes`}
                className="pomo-focusable w-full h-11 px-3.5 rounded-xl border flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: `color-mix(in srgb, ${accent} 10%, transparent)`,
                  borderColor: `color-mix(in srgb, ${accent} 32%, transparent)`,
                  color: "var(--pomo-ink)",
                }}
              >
                <div className="flex items-center space-x-2">
                  <Timer className="w-4 h-4 shrink-0" style={{ color: accent }} />
                  <span className="tabular-clock">{minutes} minutes</span>
                </div>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${durationOpen ? "rotate-180" : ""}`}
                  style={{ color: accent }}
                />
              </button>

              {durationOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setDurationOpen(false)} />
                  <div
                    role="listbox"
                    aria-label="Focus durations"
                    className="animate-pomo-popover absolute right-0 bottom-full mb-2 w-48 rounded-xl border p-1.5 z-40"
                    style={
                      {
                        "--pomo-pop-y": "6px",
                        backgroundColor: "var(--pomo-surface)",
                        borderColor: `color-mix(in srgb, ${accent} 25%, var(--pomo-border))`,
                        boxShadow: "var(--pomo-shadow-md)",
                      } as React.CSSProperties
                    }
                  >
                    {DEFAULT_FOCUS_PRESETS.map((m) => {
                      const active = minutes === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          role="option"
                          aria-selected={active}
                          onClick={() => {
                            setMinutes(m);
                            setDurationOpen(false);
                          }}
                          className="pomo-focusable w-full px-3 py-2 text-left text-xs font-medium rounded-lg hover:bg-[var(--pomo-surface-hover)] flex items-center justify-between cursor-pointer text-[var(--pomo-ink)] transition-colors"
                        >
                          <span className="tabular-clock">{m} minutes</span>
                          {active && <Check className="w-3.5 h-3.5" style={{ color: accent }} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          <PomoButton
            type="submit"
            accent={accent}
            emphasis="primary"
            className="w-full min-h-[44px] text-sm"
          >
            Start our journey
          </PomoButton>

          <p className="text-center text-xs text-[var(--pomo-ink-2)]">
            Every 5 completed focus minutes earns a treat. Leftover minutes carry over.
          </p>
        </form>
      </div>
    </div>
  );
};
