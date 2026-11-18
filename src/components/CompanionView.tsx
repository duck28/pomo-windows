import React, { useEffect, useRef } from "react";
import { COMPANIONS, CompanionId, CompanionReaction, ReactionPhase } from "../types";

interface CompanionViewProps {
  companion: CompanionId;
  level?: number;
  resting?: boolean;
  reaction?: CompanionReaction | null;
  className?: string;
}

export const CompanionView: React.FC<CompanionViewProps> = ({
  companion,
  level = 1,
  resting = false,
  reaction = null,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const compInfo = COMPANIONS[companion] || COMPANIONS.pomo;
    const allComps: CompanionId[] = ["pomo", "mori", "pip", "sprout", "nook", "ember"];
    const personality = allComps.indexOf(companion);

    const render = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const displayWidth = rect.width || 180;
      const displayHeight = rect.height || 150;

      if (canvas.width !== displayWidth * dpr || canvas.height !== displayHeight * dpr) {
        canvas.width = displayWidth * dpr;
        canvas.height = displayHeight * dpr;
      }

      ctx.save();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr);

      const time = Date.now() / 1000;
      const elapsed = reaction ? (Date.now() - reaction.startedAt) / 1000 : 0;
      
      let phase: ReactionPhase = "idle";
      const duration = reaction?.grew ? 4.6 : 2.6;
      if (reaction && elapsed >= 0 && elapsed < duration) {
        if (elapsed < 1.2) {
          phase = "eating";
        } else {
          phase = reaction.grew ? "growing" : "happy";
        }
      }

      const celebrating = phase === "growing" || phase === "happy";
      const cycle = (time + personality * 0.73) % 7;
      const blinking = cycle < 0.18;
      const winking = cycle > 5.8 && cycle < 6.35;
      const bob = celebrating
        ? -Math.abs(Math.sin(elapsed * (companion === "pip" ? 9 : 6))) * (phase === "growing" ? 12 : 5)
        : Math.sin(time * 1.8 + personality) * 2.5;

      const unit = Math.min(displayWidth, displayHeight) / 200;
      ctx.translate((displayWidth - 200 * unit) / 2, (displayHeight - 200 * unit) / 2);
      ctx.scale(unit, unit);

      const oval = (x: number, y: number, w: number, h: number, fill: string) => {
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
      };

      const rounded = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, r);
        ctx.fillStyle = fill;
        ctx.fill();
      };

      const line = (points: [number, number][], stroke: string, width = 3) => {
        if (points.length < 2) return;
        ctx.beginPath();
        ctx.moveTo(points[0][0], points[0][1]);
        for (let i = 1; i < points.length; i++) {
          ctx.lineTo(points[i][0], points[i][1]);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.stroke();
      };

      const ink = "rgb(59, 59, 54)";
      const color = compInfo.color;

      // Base shadow
      oval(48, 169, 104, 12, "rgba(0, 0, 0, 0.07)");

      ctx.save();
      ctx.translate(0, bob);

      if (phase !== "idle") {
        const pulse = Math.sin(elapsed * (phase === "eating" ? 12 : 7));
        ctx.translate(100, 168);
        if (celebrating) {
          ctx.rotate((pulse * (companion === "nook" ? 5 : 2) * Math.PI) / 180);
        }
        ctx.scale(1 + pulse * 0.035, 1 - pulse * 0.025);
        ctx.translate(-100, -168);
      }

      // Draw Companion silhouettes
      switch (companion) {
        case "pomo":
          oval(43, 65, 114, 105, color);
          oval(66, 48, 37, 21, "rgb(102, 143, 89)");
          oval(98, 45, 34, 23, "rgb(117, 161, 99)");
          line([[98, 64], [102, 44]], "rgba(59, 59, 54, 0.6)", 5);
          break;
        case "mori":
          oval(48, 41, 34, 59, color);
          oval(118, 41, 34, 59, color);
          oval(42, 69, 116, 102, color);
          oval(67, 96, 66, 66, "rgb(219, 222, 181)");
          oval(59, 51, 12, 29, "rgba(255, 255, 255, 0.3)");
          oval(129, 51, 12, 29, "rgba(255, 255, 255, 0.3)");
          break;
        case "pip":
          oval(47, 60, 106, 108, color);
          oval(32, 104, 32, 43, "rgba(240, 179, 77, 0.85)");
          oval(136, 104, 32, 43, "rgba(240, 179, 77, 0.85)");
          oval(75, 41, 20, 33, color);
          oval(96, 45, 18, 26, color);
          oval(63, 159, 28, 10, "orange");
          oval(111, 159, 28, 10, "orange");
          break;
        case "sprout":
          rounded(56, 92, 88, 76, 30, "rgb(199, 145, 110)");
          rounded(50, 88, 100, 16, 7, "rgb(217, 163, 122)");
          line([[100, 90], [100, 55]], color, 6);
          oval(57, 44, 45, 28, color);
          oval(102, 33, 43, 30, color);
          if (level > 1) {
            oval(76, 24, 27, 28, "rgba(94, 166, 112, 0.75)");
          }
          break;
        case "nook":
          rounded(39, 66, 122, 104, 40, color);
          oval(42, 47, 35, 45, color);
          oval(123, 47, 35, 45, color);
          rounded(58, 93, 84, 62, 27, "rgb(222, 207, 227)");
          rounded(76, 156, 48, 15, 6, "rgba(156, 128, 184, 0.75)");
          break;
        case "ember": {
          ctx.beginPath();
          ctx.moveTo(100, 29);
          ctx.bezierCurveTo(100, 75, 166, 73, 157, 126);
          ctx.bezierCurveTo(154, 188, 37, 188, 43, 126);
          ctx.bezierCurveTo(30, 88, 85, 79, 100, 29);
          ctx.fillStyle = color;
          ctx.fill();
          oval(70, 107, 60, 51, "rgb(255, 194, 99)");
          break;
        }
      }

      // Eyes
      const closedEye = (x: number, happy: boolean) => {
        ctx.beginPath();
        ctx.moveTo(x, 116);
        ctx.quadraticCurveTo(x + 5.5, happy ? 106 : 119, x + 11, 116);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();
      };

      if (celebrating) {
        closedEye(75, true);
        closedEye(114, true);
      } else if (resting || blinking) {
        closedEye(75, false);
        closedEye(114, false);
      } else {
        oval(77, 109, 7, 10, ink);
        if (winking) {
          closedEye(114, true);
        } else {
          oval(116, 109, 7, 10, ink);
        }
      }

      // Blush
      const blushOpacity = phase === "idle" ? 0.28 : 0.55;
      oval(65, 123, 16, 8, `rgba(255, 192, 203, ${blushOpacity})`);
      oval(120, 123, 16, 8, `rgba(255, 192, 203, ${blushOpacity})`);

      // Mouth / eating
      if (phase === "eating") {
        const chew = 4 + Math.abs(Math.sin(elapsed * 13)) * 5;
        oval(95, 126, 10, chew, ink);
        const progress = Math.min(1, elapsed / 0.8);
        oval(139 - progress * 34, 151 - progress * 20, 9, 9, "orange");
      } else if (celebrating) {
        oval(92, 124, 16, 13, ink);
        oval(95, 131, 10, 5, "rgba(255, 192, 203, 0.8)");
      } else {
        ctx.beginPath();
        ctx.moveTo(94, 127);
        ctx.quadraticCurveTo(100, resting ? 132 : 136, 106, 127);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Celebrations
      if (celebrating) {
        const symbols = phase === "growing" ? ["✦", "✧", "✦", "✧", "✦"] : ["♥", "♥", "♥"];
        ctx.font = `${phase === "growing" ? 17 : 13}px sans-serif`;
        ctx.fillStyle = phase === "growing" ? color : "pink";
        symbols.forEach((sym, idx) => {
          const rise = (elapsed * 15 + idx * 7) % 28;
          ctx.fillText(sym, 28 + idx * (phase === "growing" ? 36 : 70), 58 - rise);
        });
      }

      // Level 2 details
      if (level > 1) {
        switch (companion) {
          case "pomo":
            [-6, 0, 6].forEach((offset) => {
              oval(117 + offset, 49 - Math.abs(offset), 8, 8, "pink");
            });
            oval(120, 47, 5, 5, "yellow");
            break;
          case "mori":
            oval(49, 68, 18, 9, "rgba(0, 128, 0, 0.7)");
            oval(56, 60, 9, 18, "rgba(0, 128, 0, 0.7)");
            break;
          case "pip":
            line([[39, 119], [48, 130]], "rgba(255, 255, 255, 0.6)");
            line([[152, 130], [161, 119]], "rgba(255, 255, 255, 0.6)");
            break;
          case "sprout":
            oval(118, 28, 12, 12, "pink");
            oval(130, 28, 12, 12, "pink");
            oval(124, 21, 12, 12, "pink");
            oval(126, 29, 7, 7, "yellow");
            break;
          case "nook":
            line([[79, 79], [100, 69], [121, 79]], "rgba(255, 255, 255, 0.6)", 5);
            break;
          case "ember":
            oval(87, 72, 9, 16, "rgba(255, 255, 0, 0.7)");
            oval(99, 62, 7, 12, "rgba(255, 255, 0, 0.7)");
            break;
        }
        ctx.font = "21px sans-serif";
        ctx.fillStyle = color;
        ctx.fillText("✦", 162, 54);
      }

      // Level 3 details
      if (level > 2) {
        ctx.font = "14px sans-serif";
        ctx.fillStyle = color;
        ctx.fillText("✦", 32, 83);
        rounded(73, 145, 54, 9, 4, "rgba(255, 255, 255, 0.7)");
      }

      ctx.restore();
      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [companion, level, resting, reaction]);

  return <canvas ref={canvasRef} className={`w-full h-full block ${className}`} />;
};
