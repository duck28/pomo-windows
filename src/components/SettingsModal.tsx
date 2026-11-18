import React, { useState } from "react";
import { ALL_COMPANIONS, COMPANIONS, CompanionId } from "../types";
import { CompanionView } from "./CompanionView";
import { DEFAULT_FOCUS_PRESETS } from "../pomoStore";
import { CheckCircle2, X } from "lucide-react";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accentColor: string;
  currentCompanion: CompanionId | null;
  nickname: string;
  presets: number[];
  hideInTray: boolean;
  onToggleHideInTray: (hide: boolean) => void;
  onChangeCompanion: (companion: CompanionId) => void;
  onRenameCompanion: (name: string) => void;
  onSavePresets: (presets: number[]) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  accentColor,
  currentCompanion,
  nickname,
  presets,
  hideInTray,
  onToggleHideInTray,
  onChangeCompanion,
  onRenameCompanion,
  onSavePresets,
}) => {
  const [nameInput, setNameInput] = useState(nickname);
  const [presetsInput, setPresetsInput] = useState(presets.join(", "));
  const [presetsSaved, setPresetsSaved] = useState(false);

  if (!isOpen) return null;

  const parsePresets = (text: string): number[] | null => {
    const parts = text.split(",").map((s) => s.trim());
    if (parts.length === 0 || parts.length > 8) return null;
    const nums: number[] = [];
    for (const p of parts) {
      const n = parseInt(p, 10);
      if (isNaN(n) || n < 1 || n > 180 || nums.includes(n)) return null;
      nums.push(n);
    }
    return nums.sort((a, b) => a - b);
  };

  const validPresets = parsePresets(presetsInput);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-xs select-none">
      <div
        className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-[#FDFCFB] rounded-3xl p-6 shadow-2xl border flex flex-col space-y-6"
        style={{ borderColor: `${accentColor}30` }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-neutral-800">Make yourself at home</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-black/5 text-neutral-500 hover:text-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tray Toggle */}
        <div
          className="p-4 rounded-2xl flex items-start justify-between space-x-4 border"
          style={{ backgroundColor: `${accentColor}10`, borderColor: `${accentColor}25` }}
        >
          <div className="space-y-1">
            <span className="text-sm font-semibold text-neutral-800">Keep Pomo in system tray only</span>
            <p className="text-xs text-neutral-500 leading-relaxed">
              When minimized or closed, Pomo hides into the taskbar tray. Your focus timer keeps running quietly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onToggleHideInTray(!hideInTray)}
            className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 mt-0.5 ${
              hideInTray ? "bg-emerald-500" : "bg-neutral-300"
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow-sm absolute top-0.5 transition-transform ${
                hideInTray ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        {/* Quick Durations */}
        <div className="space-y-3">
          <div className="text-sm font-semibold text-neutral-800">Quick durations</div>
          <p className="text-xs text-neutral-500 leading-relaxed">
            Edit the shortcuts shown in the timer menu. Enter up to 8 unique numbers between 1 and 180, separated by commas.
          </p>
          <input
            type="text"
            value={presetsInput}
            onChange={(e) => {
              setPresetsInput(e.target.value);
              setPresetsSaved(false);
            }}
            placeholder="10, 15, 25, 30, 45, 60"
            className="w-full h-10 px-3 rounded-xl bg-black/[0.035] border border-black/10 text-sm font-mono focus:outline-none"
          />
          <div className="flex items-center space-x-2">
            <button
              type="button"
              disabled={validPresets === null}
              onClick={() => {
                if (validPresets) {
                  onSavePresets(validPresets);
                  setPresetsSaved(true);
                }
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer disabled:opacity-40"
              style={{
                backgroundColor: `${accentColor}20`,
                borderColor: `${accentColor}40`,
                color: "#3B3B36",
              }}
            >
              {presetsSaved ? "Saved" : "Save shortcuts"}
            </button>
            <button
              type="button"
              onClick={() => {
                onSavePresets(DEFAULT_FOCUS_PRESETS);
                setPresetsInput(DEFAULT_FOCUS_PRESETS.join(", "));
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-black/10 hover:bg-black/5 transition-all cursor-pointer text-neutral-600"
            >
              Defaults
            </button>
          </div>
        </div>

        {/* Companion Switcher & Rename */}
        {currentCompanion && (
          <div className="space-y-4 pt-2 border-t border-black/5">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-neutral-800">Your companion</div>
              <p className="text-xs text-neutral-500 leading-relaxed">
                Switch whenever you like. Your bond level, treats, focus history, and active timer stay with you.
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
                    onClick={() => onChangeCompanion(compId)}
                    className="p-2.5 rounded-2xl flex flex-col items-center text-center transition-all border cursor-pointer"
                    style={{
                      backgroundColor: isSelected ? `${comp.color}24` : `${comp.color}0D`,
                      borderColor: isSelected ? comp.color : "transparent",
                    }}
                  >
                    <div className="w-full h-[80px] flex items-center justify-center">
                      <CompanionView companion={compId} level={1} />
                    </div>
                    <div className="flex items-center space-x-1 mt-1 text-xs font-semibold text-neutral-800">
                      <span>{comp.title}</span>
                      {isSelected && <CheckCircle2 className="w-3.5 h-3.5" style={{ color: comp.color }} />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Companion name"
                maxLength={24}
                className="w-full h-10 px-3 rounded-xl bg-black/[0.035] border border-black/10 text-sm focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onRenameCompanion(nameInput)}
                className="px-4 h-10 rounded-xl text-xs font-semibold text-white transition-all cursor-pointer shrink-0"
                style={{ backgroundColor: accentColor }}
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
