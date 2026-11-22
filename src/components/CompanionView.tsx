import React, { useEffect, useRef } from "react";
import { ALL_COMPANIONS, COMPANIONS, CompanionId, CompanionReaction, ReactionPhase } from "../types";

interface CompanionViewProps {
  companion: CompanionId;
  level?: number;
  resting?: boolean;
  reaction?: CompanionReaction | null;
  interactive?: boolean;
  className?: string;
}

export const CompanionView: React.FC<CompanionViewProps> = ({
  companion,
  level = 1,
  resting = false,
  reaction = null,
  interactive = false,
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ width: 180, height: 150, dpr: typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1 });

  const stateRef = useRef({
    companion,
    level,
    resting,
    reaction,
    interactive,
  });
  stateRef.current = { companion, level, resting, reaction, interactive };

  const animMetaRef = useRef({
    restingMix: resting ? 1 : 0,
    lastFrameMs: 0,
    hoverTarget: 0,
    hoverMix: 0,
    petStartedAt: 0,
  });

  const drawFrameRef = useRef<(() => void) | null>(null);

  const compTitle = (COMPANIONS[companion] || COMPANIONS.pomo).title;
  const ariaState = reaction
    ? reaction.grew
      ? ", celebrating growth"
      : ", enjoying a treat"
    : resting
      ? ", resting"
      : "";
  const ariaLabel = `${compTitle}, bond level ${level}${ariaState}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let rafId: number | null = null;
    let isDisposed = false;

    const drawSparkle = (cx: number, cy: number, radius: number, fill: string) => {
      const inner = radius * 0.28;
      ctx.beginPath();
      ctx.moveTo(cx, cy - radius);
      ctx.quadraticCurveTo(cx + inner * 0.4, cy - inner * 0.4, cx + radius, cy);
      ctx.quadraticCurveTo(cx + inner * 0.4, cy + inner * 0.4, cx, cy + radius);
      ctx.quadraticCurveTo(cx - inner * 0.4, cy + inner * 0.4, cx - radius, cy);
      ctx.quadraticCurveTo(cx - inner * 0.4, cy - inner * 0.4, cx, cy - radius);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const drawHeart = (cx: number, cy: number, size: number, fill: string) => {
      const s = size * 0.52;
      ctx.beginPath();
      ctx.moveTo(cx, cy + s * 0.85);
      ctx.bezierCurveTo(cx - s * 1.4, cy + s * 0.05, cx - s * 1.15, cy - s * 1.05, cx, cy - s * 0.35);
      ctx.bezierCurveTo(cx + s * 1.15, cy - s * 1.05, cx + s * 1.4, cy + s * 0.05, cx, cy + s * 0.85);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };

    const drawFrame = () => {
      const nowMs = performance.now();
      const dt = animMetaRef.current.lastFrameMs
        ? Math.min(0.1, (nowMs - animMetaRef.current.lastFrameMs) / 1000)
        : 0.016;
      animMetaRef.current.lastFrameMs = nowMs;

      const { companion: comp, level: lv, resting: rest, reaction: react, interactive: inter } =
        stateRef.current;
      const reduceMotion = motionQuery.matches;

      // Smooth transitions for resting & hover
      const restTarget = rest ? 1 : 0;
      if (reduceMotion) {
        animMetaRef.current.restingMix = restTarget;
        animMetaRef.current.hoverMix = animMetaRef.current.hoverTarget;
      } else {
        animMetaRef.current.restingMix += (restTarget - animMetaRef.current.restingMix) * Math.min(1, dt * 11);
        animMetaRef.current.hoverMix +=
          (animMetaRef.current.hoverTarget - animMetaRef.current.hoverMix) * Math.min(1, dt * 12);
      }

      const { width: displayWidth, height: displayHeight, dpr } = sizeRef.current;
      if (displayWidth <= 0 || displayHeight <= 0) return;

      const pixelW = Math.max(1, Math.round(displayWidth * dpr));
      const pixelH = Math.max(1, Math.round(displayHeight * dpr));
      if (canvas.width !== pixelW || canvas.height !== pixelH) {
        canvas.width = pixelW;
        canvas.height = pixelH;
      }

      ctx.save();
      ctx.clearRect(0, 0, pixelW, pixelH);
      ctx.scale(dpr, dpr);

      const compInfo = COMPANIONS[comp] || COMPANIONS.pomo;
      const personality = Math.max(0, ALL_COMPANIONS.indexOf(comp));
      const time = Date.now() / 1000;
      const elapsed = react ? (Date.now() - react.startedAt) / 1000 : 0;

      let phase: ReactionPhase = "idle";
      const duration = react?.grew ? 4.6 : 2.6;
      if (react && elapsed >= 0 && elapsed < duration) {
        if (reduceMotion) {
          phase = react.grew ? "growing" : "happy";
        } else if (elapsed < 1.2) {
          phase = "eating";
        } else {
          phase = react.grew ? "growing" : "happy";
        }
      }

      const petElapsed = (nowMs - animMetaRef.current.petStartedAt) / 1000;
      const petting = !reduceMotion && inter && phase === "idle" && petElapsed >= 0 && petElapsed < 0.9;

      const celebrating = phase === "growing" || phase === "happy";
      const cycle = (time + personality * 0.73) % 7;
      const blinking = !reduceMotion && cycle < 0.18;
      const winking = !reduceMotion && cycle > 5.8 && cycle < 6.35;

      let bob = 0;
      if (!reduceMotion) {
        if (celebrating) {
          bob = -Math.abs(Math.sin(elapsed * (comp === "pip" ? 9 : 6))) * (phase === "growing" ? 12 : 5);
        } else if (petting) {
          bob = -Math.sin((petElapsed / 0.9) * Math.PI) * 9;
        } else {
          bob = Math.sin(time * 1.8 + personality) * 2.5 - animMetaRef.current.hoverMix * 2;
        }
      }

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

      const ink = "#3B3B36";
      const color = compInfo.color;
      const shadowScale = Math.max(0.84, 1 - Math.abs(bob) * 0.012);

      // Soft ground shadow reactive to hop height
      oval(100 - 52 * shadowScale, 169, 104 * shadowScale, 12, "rgba(0, 0, 0, 0.08)");

      ctx.save();
      ctx.translate(0, bob);

      if (!reduceMotion && (phase !== "idle" || petting || animMetaRef.current.hoverMix > 0.01)) {
        const pulse =
          phase !== "idle"
            ? Math.sin(elapsed * (phase === "eating" ? 12 : 7))
            : petting
              ? Math.sin(petElapsed * 14) * 0.7
              : 0;
        const hoverScale = animMetaRef.current.hoverMix * 0.025;
        ctx.translate(100, 168);
        if (celebrating) {
          ctx.rotate((pulse * (comp === "nook" ? 5 : 2) * Math.PI) / 180);
        }
        ctx.scale(1 + pulse * 0.035 + hoverScale, 1 - pulse * 0.025 + hoverScale);
        ctx.translate(-100, -168);
      }

      // Draw Companion silhouettes
      switch (comp) {
        case "pomo":
          oval(43, 65, 114, 105, color);
          oval(66, 48, 37, 21, "#668F59");
          oval(98, 45, 34, 23, "#75A163");
          line([[98, 64], [102, 44]], "rgba(59, 59, 54, 0.6)", 5);
          break;
        case "mori":
          oval(48, 41, 34, 59, color);
          oval(118, 41, 34, 59, color);
          oval(42, 69, 116, 102, color);
          oval(67, 96, 66, 66, "#DBDEB5");
          oval(59, 51, 12, 29, "rgba(255, 255, 255, 0.3)");
          oval(129, 51, 12, 29, "rgba(255, 255, 255, 0.3)");
          break;
        case "pip":
          oval(47, 60, 106, 108, color);
          oval(32, 104, 32, 43, "rgba(240, 179, 77, 0.85)");
          oval(136, 104, 32, 43, "rgba(240, 179, 77, 0.85)");
          oval(75, 41, 20, 33, color);
          oval(96, 45, 18, 26, color);
          oval(63, 159, 28, 10, "#FF9500");
          oval(111, 159, 28, 10, "#FF9500");
          break;
        case "sprout":
          rounded(56, 92, 88, 76, 30, "#C7916E");
          rounded(50, 88, 100, 16, 7, "#D9A37A");
          line([[100, 90], [100, 55]], color, 6);
          oval(57, 44, 45, 28, color);
          oval(102, 33, 43, 30, color);
          if (lv > 1) {
            oval(76, 24, 27, 28, "rgba(94, 166, 112, 0.78)");
          }
          break;
        case "nook":
          rounded(39, 66, 122, 104, 40, color);
          oval(42, 47, 35, 45, color);
          oval(123, 47, 35, 45, color);
          rounded(58, 93, 84, 62, 27, "#DECFE3");
          rounded(76, 156, 48, 15, 6, "rgba(156, 128, 184, 0.78)");
          break;
        case "ember": {
          ctx.beginPath();
          ctx.moveTo(100, 29);
          ctx.bezierCurveTo(100, 75, 166, 73, 157, 126);
          ctx.bezierCurveTo(154, 188, 37, 188, 43, 126);
          ctx.bezierCurveTo(30, 88, 85, 79, 100, 29);
          ctx.fillStyle = color;
          ctx.fill();
          oval(70, 107, 60, 51, "#FFC263");
          break;
        }
      }

      // Eyes
      const closedEye = (x: number, happy: boolean, softness = 1) => {
        const arcDepth = happy ? -10 : 3 * softness;
        ctx.beginPath();
        ctx.moveTo(x, 116);
        ctx.quadraticCurveTo(x + 5.5, 116 + arcDepth, x + 11, 116);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.stroke();
      };

      const restingMix = animMetaRef.current.restingMix;
      if (celebrating || petting) {
        closedEye(75, true);
        closedEye(114, true);
      } else if (restingMix > 0.55 || blinking) {
        closedEye(75, false, Math.max(0.6, restingMix));
        closedEye(114, false, Math.max(0.6, restingMix));
      } else {
        const openScale = 1 - restingMix;
        const eyeH = Math.max(2, 10 * openScale);
        const eyeY = 109 + (10 - eyeH) * 0.6;
        oval(77, eyeY, 7, eyeH, ink);
        if (winking && restingMix < 0.1) {
          closedEye(114, true);
        } else {
          oval(116, eyeY, 7, eyeH, ink);
        }
      }

      // Blush
      const blushOpacity =
        phase !== "idle" || petting ? 0.58 : 0.28 + animMetaRef.current.hoverMix * 0.12;
      oval(65, 123, 16, 8, `rgba(255, 105, 140, ${blushOpacity.toFixed(2)})`);
      oval(120, 123, 16, 8, `rgba(255, 105, 140, ${blushOpacity.toFixed(2)})`);

      // Mouth / eating
      if (phase === "eating") {
        const chew = reduceMotion ? 4 : 4 + Math.abs(Math.sin(elapsed * 13)) * 5;
        oval(95, 126, 10, chew, ink);
        const progress = reduceMotion ? 0.75 : Math.min(1, elapsed / 0.8);
        oval(139 - progress * 34, 151 - progress * 20, 9, 9, "#FF9500");
      } else if (celebrating) {
        oval(92, 124, 16, 13, ink);
        oval(95, 131, 10, 5, "rgba(255, 120, 155, 0.85)");
      } else {
        ctx.beginPath();
        ctx.moveTo(94, 127);
        ctx.quadraticCurveTo(100, rest ? 132 : 136, 106, 127);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.lineCap = "round";
        ctx.stroke();
      }

      // Celebrations with crisp vector stars and hearts
      if (celebrating) {
        const count = phase === "growing" ? 5 : 3;
        for (let idx = 0; idx < count; idx++) {
          const rise = reduceMotion ? 0 : (elapsed * 15 + idx * 7) % 28;
          const alpha = reduceMotion ? 0.9 : Math.max(0.15, 1 - rise / 30);
          const x = 28 + idx * (phase === "growing" ? 36 : 70);
          const y = 58 - rise;
          ctx.save();
          ctx.globalAlpha = alpha;
          if (phase === "growing") {
            drawSparkle(x, y, idx % 2 === 0 ? 7.5 : 5.5, color);
          } else {
            drawHeart(x, y, 11, "#FF4F79");
          }
          ctx.restore();
        }
      }

      // Level 2 details (warm SwiftUI palette)
      if (lv > 1) {
        switch (comp) {
          case "pomo":
            [-6, 0, 6].forEach((offset) => {
              oval(117 + offset, 49 - Math.abs(offset), 8, 8, "#FF7A9C");
            });
            oval(120, 47, 5, 5, "#FFD036");
            break;
          case "mori":
            oval(49, 68, 18, 9, "rgba(52, 199, 89, 0.72)");
            oval(56, 60, 9, 18, "rgba(52, 199, 89, 0.72)");
            break;
          case "pip":
            line([[39, 119], [48, 130]], "rgba(255, 255, 255, 0.65)");
            line([[152, 130], [161, 119]], "rgba(255, 255, 255, 0.65)");
            break;
          case "sprout":
            oval(118, 28, 12, 12, "#FF7A9C");
            oval(130, 28, 12, 12, "#FF7A9C");
            oval(124, 21, 12, 12, "#FF7A9C");
            oval(126, 29, 7, 7, "#FFD036");
            break;
          case "nook":
            line([[79, 79], [100, 69], [121, 79]], "rgba(255, 255, 255, 0.65)", 5);
            break;
          case "ember":
            oval(87, 72, 9, 16, "rgba(255, 214, 54, 0.78)");
            oval(99, 62, 7, 12, "rgba(255, 214, 54, 0.78)");
            break;
        }
        drawSparkle(162, 46, 8.5, color);
      }

      // Level 3 details
      if (lv > 2) {
        drawSparkle(32, 76, 6, color);
        rounded(73, 145, 54, 9, 4, "rgba(255, 255, 255, 0.72)");
      }

      ctx.restore();
      ctx.restore();
    };

    drawFrameRef.current = drawFrame;

    const scheduleLoop = () => {
      if (isDisposed || document.hidden || motionQuery.matches) {
        drawFrame();
        return;
      }
      drawFrame();
      rafId = requestAnimationFrame(scheduleLoop);
    };

    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      sizeRef.current = { width: rect.width, height: rect.height, dpr: window.devicePixelRatio || 1 };
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          sizeRef.current = { width, height, dpr: window.devicePixelRatio || 1 };
          drawFrame();
        }
      }
    });
    resizeObserver.observe(canvas);

    const onVisibility = () => {
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (!document.hidden) {
        scheduleLoop();
      }
    };

    const onMotionChange = () => {
      if (rafId != null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      scheduleLoop();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);

    scheduleLoop();

    return () => {
      isDisposed = true;
      drawFrameRef.current = null;
      if (rafId != null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, []);

  useEffect(() => {
    drawFrameRef.current?.();
  }, [companion, level, resting, reaction]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={ariaLabel}
      onMouseEnter={() => {
        if (interactive) animMetaRef.current.hoverTarget = 1;
      }}
      onMouseLeave={() => {
        animMetaRef.current.hoverTarget = 0;
      }}
      onClick={() => {
        if (interactive && !stateRef.current.reaction) {
          animMetaRef.current.petStartedAt = performance.now();
          drawFrameRef.current?.();
        }
      }}
      className={`w-full h-full block ${interactive ? "cursor-pointer" : ""} ${className}`.trim()}
    />
  );
};
