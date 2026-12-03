import { useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import { hexToHsv, hsvToHex, type Hsv } from "../../../lib/colors";
import { useMessages } from "../../../i18n/useMessages";
import styles from "./ColorPicker.module.scss";

const HEX_PATTERN = /^#?([0-9a-f]{6})$/i;
const DEFAULT_HSV: Hsv = { h: 0, s: 0, v: 0 };
const HUE_MAX = 360;
const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360];
const WHITE = hsvToHex({ h: 0, s: 0, v: 1 });
const BLACK = hsvToHex({ h: 0, s: 0, v: 0 });
const HUE_GRADIENT = `linear-gradient(to right, ${HUE_STOPS.map((h) => hsvToHex({ h, s: 1, v: 1 })).join(", ")})`;
const AREA_STEP = 0.01;
const HUE_STEP = 1;
const LARGE_STEP_FACTOR = 10;

function parseHex(value: string): string | null {
  const match = HEX_PATTERN.exec(value.trim());
  return match ? `#${match[1].toLowerCase()}` : null;
}

function clamp(value: number, max = 1): number {
  return Math.min(max, Math.max(0, value));
}

function percent(value: number): string {
  return `${value * 100}%`;
}

function keepHue(next: Hsv, current: Hsv): Hsv {
  if (next.v === 0) return { ...current, v: 0 };
  return next.s === 0 ? { ...next, h: current.h } : next;
}

function pointerFraction(e: PointerEvent<HTMLDivElement>): { x: number; y: number } {
  const rect = e.currentTarget.getBoundingClientRect();
  return { x: clamp((e.clientX - rect.left) / rect.width), y: clamp((e.clientY - rect.top) / rect.height) };
}

const ARROW_DELTAS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

function arrowDelta(e: KeyboardEvent): [number, number] | null {
  const delta = ARROW_DELTAS[e.key];
  if (!delta) return null;
  e.preventDefault();
  const factor = e.shiftKey ? LARGE_STEP_FACTOR : 1;
  return [delta[0] * factor, delta[1] * factor];
}

function useDrag(onMove: (x: number, y: number) => void) {
  return {
    onPointerDown(e: PointerEvent<HTMLDivElement>) {
      if (e.button !== 0) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.focus();
      const { x, y } = pointerFraction(e);
      onMove(x, y);
    },
    onPointerMove(e: PointerEvent<HTMLDivElement>) {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const { x, y } = pointerFraction(e);
      onMove(x, y);
    },
  };
}

function HexInput({ value, onChange }: { value: string; onChange: (hex: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const messages = useMessages();
  const invalid = draft !== null && parseHex(draft) === null;

  return (
    <label className={styles.hex}>
      <span>{messages.colors.hex}</span>
      <input
        value={draft ?? value}
        spellCheck={false}
        maxLength={7}
        aria-invalid={invalid}
        onChange={(e) => {
          setDraft(e.target.value);
          const hex = parseHex(e.target.value);
          if (hex) onChange(hex);
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  );
}

interface ColorPickerProps {
  color: string | undefined;
  onChange: (hex: string) => void;
}

export function ColorPicker({ color, onChange }: ColorPickerProps) {
  const messages = useMessages();
  const [hsv, setHsv] = useState<Hsv>(() => (color && hexToHsv(color)) || DEFAULT_HSV);
  const [syncedColor, setSyncedColor] = useState(color);
  const hex = hsvToHex(hsv);

  if (color !== syncedColor) {
    setSyncedColor(color);
    const next = color && color.toLowerCase() !== hex ? hexToHsv(color) : null;
    if (next) setHsv(keepHue(next, hsv));
  }

  function update(next: Hsv) {
    setHsv(next);
    onChange(hsvToHex(next));
  }

  const areaDrag = useDrag((x, y) => update({ ...hsv, s: x, v: 1 - y }));
  const hueDrag = useDrag((x) => update({ ...hsv, h: x * HUE_MAX }));
  const hueColor = hsvToHex({ h: hsv.h, s: 1, v: 1 });

  const areaStyle: CSSProperties = {
    background: `linear-gradient(to top, ${BLACK}, transparent), linear-gradient(to right, ${WHITE}, transparent), ${hueColor}`,
  };

  return (
    <div className={styles.picker}>
      <div
        className={styles.saturation}
        style={areaStyle}
        role="slider"
        tabIndex={0}
        aria-label={messages.colors.saturation}
        aria-valuetext={messages.colors.saturationValue(Math.round(hsv.s * 100), Math.round(hsv.v * 100))}
        {...areaDrag}
        onKeyDown={(e) => {
          const delta = arrowDelta(e);
          if (delta) update({ ...hsv, s: clamp(hsv.s + delta[0] * AREA_STEP), v: clamp(hsv.v + delta[1] * AREA_STEP) });
        }}
      >
        <span className={styles.thumb} style={{ left: percent(hsv.s), top: percent(1 - hsv.v), background: hex }} />
      </div>
      <div
        className={styles.hue}
        style={{ background: HUE_GRADIENT }}
        role="slider"
        tabIndex={0}
        aria-label={messages.colors.hue}
        aria-valuemin={0}
        aria-valuemax={HUE_MAX}
        aria-valuenow={Math.round(hsv.h)}
        {...hueDrag}
        onKeyDown={(e) => {
          const delta = arrowDelta(e);
          if (delta) update({ ...hsv, h: clamp(hsv.h + (delta[0] + delta[1]) * HUE_STEP, HUE_MAX) });
        }}
      >
        <span className={styles.thumb} style={{ left: percent(hsv.h / HUE_MAX), top: "50%", background: hueColor }} />
      </div>
      <HexInput value={hex} onChange={(value) => update(keepHue(hexToHsv(value) ?? hsv, hsv))} />
    </div>
  );
}
