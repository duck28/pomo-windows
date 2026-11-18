import React, { useState } from "react";
import { Timer, ChevronDown, Check, X } from "lucide-react";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";

interface FocusTimeMenuProps {
  accentColor: string;
  focusMinutes: number;
  nextFocusMinutes?: number | null;
  presets?: number[];
  onSelect: (minutes: number) => void;
}

export const FocusTimeMenu: React.FC<FocusTimeMenuProps> = ({
  accentColor,
  focusMinutes,
  nextFocusMinutes,
  presets = DEFAULT_FOCUS_PRESETS,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [customInput, setCustomInput] = useState(String(nextFocusMinutes ?? focusMinutes));

  const selectedMinutes = nextFocusMinutes ?? focusMinutes;
  const parsedCustom = parseInt(customInput.trim(), 10);
  const isValidCustom = !isNaN(parsedCustom) && parsedCustom >= 1 && parsedCustom <= 180;

  const handleApplyCustom = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isValidCustom) {
      onSelect(parsedCustom);
      setIsOpen(false);
    }
  };

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => {
          setCustomInput(String(selectedMinutes));
          setIsOpen(!isOpen);
        }}
        className="w-[264px] h-[40px] px-3.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-all border cursor-pointer select-none"
        style={{
          backgroundColor: `${accentColor}26`,
          borderColor: `${accentColor}4D`,
          color: "#3B3B36",
        }}
        title="Change focus duration"
      >
        <div className="flex items-center space-x-2.5">
          <Timer className="w-4 h-4" style={{ color: accentColor }} />
          <span className="font-mono">
            {nextFocusMinutes != null ? "Next: " : ""}
            {selectedMinutes} min
          </span>
        </div>
        <div className="flex items-center space-x-2">
          <span className="text-xs text-neutral-500 font-normal">Change</span>
          <ChevronDown className="w-3.5 h-3.5" style={{ color: accentColor }} />
        </div>
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div
            className="absolute left-1/2 -translate-x-1/2 bottom-full mb-3 w-[350px] p-5 rounded-2xl shadow-xl z-50 border bg-[#FDFCFB]"
            style={{
              borderColor: `${accentColor}38`,
              boxShadow: "0 12px 36px -4px rgba(0,0,0,0.12)",
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Timer className="w-4 h-4" style={{ color: accentColor }} />
                <span className="font-semibold text-base text-neutral-800">Choose focus time</span>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg hover:bg-neutral-200/60 transition-colors text-neutral-500 hover:text-neutral-800"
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
                    className="py-2 px-1 rounded-xl flex flex-col items-center justify-center transition-all border cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? `${accentColor}33` : `${accentColor}0D`,
                      borderColor: isSelected ? accentColor : `${accentColor}30`,
                      color: "#3B3B36",
                    }}
                  >
                    <div className="flex items-center space-x-1 font-semibold text-lg leading-tight font-mono">
                      <span>{mins}</span>
                      {isSelected && <Check className="w-3.5 h-3.5" style={{ color: accentColor }} />}
                    </div>
                    <span className="text-[11px] text-neutral-500">minutes</span>
                  </button>
                );
              })}
            </div>

            <p className="text-[11px] text-neutral-500 mb-3 leading-tight">
              Earn 1 treat per 5 completed focus minutes. Leftover minutes carry over.
            </p>

            <div className="h-px bg-neutral-200 mb-3" />

            {/* Custom Focus Editor */}
            <form onSubmit={handleApplyCustom} className="space-y-2">
              <div className="text-xs font-semibold text-neutral-700">Custom duration</div>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm rounded-lg bg-black/5 border border-black/10 focus:outline-none focus:ring-1 font-mono"
                  style={{ outlineColor: accentColor }}
                  placeholder="Minutes"
                />
                <span className="text-xs text-neutral-500">min</span>
                <button
                  type="submit"
                  disabled={!isValidCustom}
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all disabled:opacity-40 cursor-pointer text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  Apply
                </button>
              </div>
              <p className="text-[10px] text-neutral-500 leading-tight">
                Choose 1–180 whole minutes. Changes apply to your next session if a timer is running.
              </p>
            </form>

            {nextFocusMinutes != null && (
              <p className="mt-3 text-[11px] text-neutral-500 bg-black/5 p-2 rounded-lg">
                Next focus: {selectedMinutes} minutes. Your current timer is unchanged.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
