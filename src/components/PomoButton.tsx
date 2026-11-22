import React from "react";

export type PomoButtonEmphasis = "primary" | "secondary" | "quiet";

interface PomoButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  accent?: string;
  emphasis?: PomoButtonEmphasis;
}

export const PomoButton: React.FC<PomoButtonProps> = ({
  accent,
  emphasis = "secondary",
  className = "",
  style,
  children,
  type = "button",
  ...rest
}) => {
  const emphasisClass =
    emphasis === "primary"
      ? "pomo-btn-primary"
      : emphasis === "quiet"
        ? "pomo-btn-quiet"
        : "pomo-btn-secondary";

  const mergedStyle = accent
    ? ({ "--pomo-accent": accent, ...style } as React.CSSProperties)
    : style;

  return (
    <button
      type={type}
      className={`pomo-btn ${emphasisClass} ${className}`.trim()}
      style={mergedStyle}
      {...rest}
    >
      {children}
    </button>
  );
};
