import React, { useState } from "react";
import { ALL_COMPANIONS, COMPANIONS, CompanionId } from "../types";
import { CompanionView } from "./CompanionView";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";
import { CheckCircle2, Timer, ChevronDown } from "lucide-react";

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdopt(selected, nickname, minutes);
  };

  return (
    <div className="w-full h-full overflow-y-auto p-8 flex flex-col items-center justify-center max-w-[680px] mx-auto select-none">
      <div className="w-full text-center space-y-2 mb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-neutral-800">
          A little focus. A little friend.
        </h1>
        <p className="text-sm text-neutral-500">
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
              onClick={() => setSelected(compId)}
              className="p-3 rounded-2xl flex flex-col items-center text-center transition-all border cursor-pointer group"
              style={{
                backgroundColor: isSelected ? `${comp.color}22` : `${comp.color}0D`,
                borderColor: isSelected ? comp.color : "transparent",
                boxShadow: isSelected ? `0 0 0 1px ${comp.color}` : "none",
              }}
            >
              <div className="w-full h-[115px] flex items-center justify-center mb-1">
                <CompanionView companion={compId} level={1} />
              </div>
              <div className="flex items-center space-x-1.5 mb-1 font-semibold text-base text-neutral-800">
                <span>{comp.title}</span>
                {isSelected && (
                  <CheckCircle2 className="w-4 h-4" style={{ color: comp.color }} />
                )}
              </div>
              <p className="text-[11px] text-neutral-500 leading-tight h-[32px] line-clamp-2">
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
            <label className="text-xs font-medium text-neutral-700">Give them a name</label>
            <input
              type="text"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={activeComp.title}
              maxLength={24}
              className="w-full h-11 px-3.5 rounded-xl bg-black/[0.035] border border-black/10 focus:outline-none focus:ring-2 text-sm text-neutral-800"
            />
          </div>

          {/* Rhythm Dropdown */}
          <div className="space-y-1.5 text-left relative">
            <label className="text-xs font-medium text-neutral-700">Your focus rhythm</label>
            <button
              type="button"
              onClick={() => setDurationOpen(!durationOpen)}
              className="w-full h-11 px-3.5 rounded-xl border flex items-center justify-between text-sm font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: `${accent}14`,
                borderColor: `${accent}40`,
                color: "#3B3B36",
              }}
            >
              <div className="flex items-center space-x-2">
                <Timer className="w-4 h-4" style={{ color: accent }} />
                <span>{minutes} minutes</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5" style={{ color: accent }} />
            </button>

            {durationOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setDurationOpen(false)} />
                <div className="absolute right-0 bottom-full mb-2 w-48 bg-[#FDFCFB] rounded-xl shadow-lg border border-black/10 p-1.5 z-40">
                  {DEFAULT_FOCUS_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setMinutes(m);
                        setDurationOpen(false);
                      }}
                      className="w-full px-3 py-2 text-left text-xs font-medium rounded-lg hover:bg-black/5 flex items-center justify-between cursor-pointer"
                    >
                      <span>{m} minutes</span>
                      {minutes === m && <span style={{ color: accent }}>✓</span>}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Start Journey Button */}
        <button
          type="submit"
          className="w-full h-11 rounded-xl font-semibold text-sm transition-all cursor-pointer text-white shadow-sm hover:opacity-95 active:scale-[0.99]"
          style={{ backgroundColor: accent }}
        >
          Start our journey
        </button>

        <p className="text-center text-xs text-neutral-400">
          Every 5 completed focus minutes earns a treat. Leftover minutes carry over.
        </p>
      </form>
    </div>
  );
};
