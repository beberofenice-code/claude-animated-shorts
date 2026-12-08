// Crisp DOM overlay layer rendered ABOVE <ThreeCanvas> so WebGL Bokeh DOF & Bloom never blur text or UI.
//   - <PopCaptions>: centered lower-third, 1–2 words per beat, bold white sans-serif with thick black outline & shadow
//   - <CameraHUD>: optional diegetic dashcam / bodycam / CCTV overlay
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { WordTiming } from "../characters/types";

export interface CaptionBeat {
  text: string;
  s: number;
  e: number;
  accent?: boolean;
}

/** Group raw word timings into rapid 1–2 word centered lower-third caption beats. */
export function groupCaptionBeats(words: WordTiming[], maxWords = 2, maxChars = 15): CaptionBeat[] {
  const beats: CaptionBeat[] = [];
  let buf: WordTiming[] = [];
  const flush = () => {
    if (!buf.length) return;
    beats.push({
      text: buf.map((x) => x.w).join(" "),
      s: buf[0].s,
      e: buf[buf.length - 1].e,
      accent: Boolean(buf[0].speaker && buf[0].speaker !== "narrator"),
    });
    buf = [];
  };
  for (const w of words) {
    const nextText = [...buf, w].map((x) => x.w).join(" ");
    const gap = buf.length ? w.s - buf[buf.length - 1].e : 0;
    const prevEnd = buf.length ? /[.!?,;:—]$/.test(buf[buf.length - 1].w) : false;
    const speakerChanged = buf.length ? buf[0].speaker !== w.speaker : false;
    if (buf.length >= maxWords || nextText.length > maxChars || gap > 0.26 || prevEnd || speakerChanged) {
      flush();
    }
    buf.push(w);
  }
  flush();
  return beats;
}

export const PopCaptions: React.FC<{
  words?: WordTiming[];
  beats?: CaptionBeat[];
  enabled?: boolean;
  staticText?: string;
  /** Vertical offset from bottom as % of frame height (default 17.5% = centered lower-third). */
  bottomPct?: number;
}> = ({ words = [], beats, enabled = true, staticText, bottomPct = 17.5 }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (!enabled) return null;

  let text = staticText ?? "";
  let accent = false;
  let popScale = 1.0;

  if (!text) {
    const list = beats ?? groupCaptionBeats(words, 2, 15);
    if (!list.length) return null;
    const t = f / fps;
    const active = list.find((b) => t >= b.s && t < b.e);
    if (!active) return null;
    text = active.text;
    accent = Boolean(active.accent);
    const ageF = (t - active.s) * fps;
    popScale = ageF < 3 ? 1.1 - 0.1 * (ageF / 3) : 1.0;
  }

  const k = width / 720;
  const fontSize = Math.round(54 * k);
  const strokePx = Math.round(13 * k);

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          bottom: `${bottomPct}%`,
          left: Math.round(28 * k),
          right: Math.round(28 * k),
          textAlign: "center",
          transform: `scale(${popScale.toFixed(3)})`,
        }}
      >
        <span
          style={{
            fontFamily: "'Inter', 'Montserrat', 'Liberation Sans', 'DejaVu Sans', 'Arial Black', sans-serif",
            fontWeight: 900,
            fontSize,
            lineHeight: 1.06,
            color: accent ? "#ffe678" : "#ffffff",
            WebkitTextStroke: `${strokePx}px #08080c`,
            paintOrder: "stroke fill",
            letterSpacing: "-0.02em",
            textShadow: `0 ${Math.round(5 * k)}px ${Math.round(12 * k)}px rgba(0,0,0,0.78)`,
          }}
        >
          {text}
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const CameraHUD: React.FC<{
  enabled?: boolean;
  mode?: "dashcam" | "bodycam" | "cctv";
  mph?: number;
  timestamp?: string;
  label?: string;
  forceRecOn?: boolean;
}> = ({
  enabled = false,
  mode = "dashcam",
  mph = 0,
  timestamp = "2026/12/07  22:14:",
  label,
  forceRecOn,
}) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  if (!enabled) return null;

  const k = width / 720;
  const sec = Math.floor(f / fps);
  const pad2 = (n: number) => String(n % 60).padStart(2, "0");
  const blinkOn = forceRecOn ?? Math.floor(f / 15) % 2 === 0;
  const camLabel =
    label ?? (mode === "dashcam" ? "CAM-01  FRONT" : mode === "bodycam" ? "AXON  BODY 3" : "CH-04  CCTV");

  const pad = Math.round(28 * k);
  const br = Math.round(26 * k);
  const bw = `${Math.max(2, Math.round(3 * k))}px solid rgba(255,255,255,0.72)`;
  const shadow = `0 ${Math.round(2 * k)}px ${Math.round(6 * k)}px rgba(0,0,0,0.92)`;

  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        fontFamily: "'JetBrains Mono', 'DejaVu Sans Mono', 'Courier New', monospace",
        color: "#f4f7fb",
      }}
    >
      <div style={{ position: "absolute", top: pad, left: pad, width: br, height: br, borderTop: bw, borderLeft: bw }} />
      <div style={{ position: "absolute", top: pad, right: pad, width: br, height: br, borderTop: bw, borderRight: bw }} />
      <div style={{ position: "absolute", bottom: pad, left: pad, width: br, height: br, borderBottom: bw, borderLeft: bw }} />
      <div style={{ position: "absolute", bottom: pad, right: pad, width: br, height: br, borderBottom: bw, borderRight: bw }} />

      <div
        style={{
          position: "absolute",
          top: Math.round(44 * k),
          left: Math.round(48 * k),
          display: "flex",
          alignItems: "center",
          gap: Math.round(9 * k),
          fontSize: Math.round(20 * k),
          fontWeight: 800,
          letterSpacing: "0.06em",
          textShadow: shadow,
        }}
      >
        <div
          style={{
            width: Math.round(13 * k),
            height: Math.round(13 * k),
            borderRadius: "50%",
            backgroundColor: blinkOn ? "#ff2c2c" : "#5a1414",
            boxShadow: blinkOn ? `0 0 ${Math.round(12 * k)}px #ff2c2c` : "none",
          }}
        />
        <span>REC</span>
      </div>
      <div
        style={{
          position: "absolute",
          top: Math.round(45 * k),
          right: Math.round(48 * k),
          fontSize: Math.round(18 * k),
          fontWeight: 700,
          letterSpacing: "0.06em",
          opacity: 0.92,
          textShadow: shadow,
        }}
      >
        {camLabel}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: Math.round(44 * k),
          left: Math.round(48 * k),
          right: Math.round(48 * k),
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: Math.round(19 * k),
          fontWeight: 700,
          letterSpacing: "0.04em",
          textShadow: shadow,
        }}
      >
        <span>
          {timestamp}
          {timestamp.endsWith(":") ? pad2(12 + sec) : ""}
        </span>
        {mode === "dashcam" && (
          <span style={{ color: mph === 0 ? "#ffd859" : "#9df7c4" }}>
            {String(Math.round(mph)).padStart(2, "0")} MPH
          </span>
        )}
      </div>
    </AbsoluteFill>
  );
};
