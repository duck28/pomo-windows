import React, { useEffect } from "react";
import { X } from "lucide-react";
import { CompanionId } from "../types";
import { SettingsContent } from "./SettingsContent";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accentColor: string;
  currentCompanion: CompanionId | null;
  level: number;
  selectedFocusMinutes: number;
  nickname: string;
  presets: number[];
  hideInTray: boolean;
  onToggleHideInTray: (hide: boolean) => void;
  onSelectFocusMinutes: (minutes: number) => void;
  onChangeCompanion: (companion: CompanionId) => void;
  onRenameCompanion: (name: string) => void;
  onSavePresets: (presets: number[]) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  accentColor,
  currentCompanion,
  level,
  selectedFocusMinutes,
  nickname,
  presets,
  hideInTray,
  onToggleHideInTray,
  onSelectFocusMinutes,
  onChangeCompanion,
  onRenameCompanion,
  onSavePresets,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="animate-pomo-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-xs select-none"
      style={{ backgroundColor: "var(--pomo-backdrop)" }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(e) => e.stopPropagation()}
        className="pomo-scroll animate-pomo-modal w-full max-w-[500px] max-h-[88vh] overflow-y-auto rounded-3xl p-6 border flex flex-col"
        style={{
          backgroundColor: "var(--pomo-surface)",
          borderColor: `color-mix(in srgb, ${accentColor} 24%, var(--pomo-border))`,
          boxShadow: "var(--pomo-shadow-lg)",
        }}
      >
        <div className="flex items-start justify-between mb-4">
          <h2 className="text-[24px] font-semibold text-[var(--pomo-ink)] tracking-tight leading-tight">
            Make yourself at home
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="pomo-focusable p-1.5 rounded-xl text-[var(--pomo-ink-2)] hover:text-[var(--pomo-ink)] hover:bg-[var(--pomo-surface-hover)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <SettingsContent
          accentColor={accentColor}
          currentCompanion={currentCompanion}
          level={level}
          selectedFocusMinutes={selectedFocusMinutes}
          nickname={nickname}
          presets={presets}
          hideInTray={hideInTray}
          hideHeading
          onToggleHideInTray={onToggleHideInTray}
          onSelectFocusMinutes={onSelectFocusMinutes}
          onChangeCompanion={onChangeCompanion}
          onRenameCompanion={onRenameCompanion}
          onSavePresets={onSavePresets}
        />
      </div>
    </div>
  );
};
