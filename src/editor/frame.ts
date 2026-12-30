/**
 * The beautify frame — padding, rounded corners, shadow, and a background —
 * around the screenshot.
 *
 * The frame is a document property, not an annotation: the screenshot's
 * top-left stays image coordinate (0,0) and the frame occupies negative
 * coordinates, so every tool, hit test, and crop keeps working untouched.
 *
 * Slider values are unitless 0..100 and resolve against the image's shorter
 * side, so one stored value looks the same on a 480px region and a 3000px
 * full-page capture.
 */
import type { ChromeMode, FrameBackground, LookId, PresetId, Settings } from '../shared/types';
import { normalizeHex } from './palette';
import { MAX_CANVAS_HEIGHT_PX } from '../shared/geometry';
import { tokens } from '../shared/design-tokens';
import { t } from './i18n';

export type { ChromeMode, FrameBackground, LookId, PresetId };

/** How the frame is dressed: a plain padding border, or a browser window shell. */
export type FrameStyle = 'border' | 'browser';

export interface FrameOptions {
  enabled: boolean;
  style: FrameStyle;
  /** Browser-shell appearance: automatic from ground brightness, or fixed day/dark. */
  chromeMode: ChromeMode;
  /** 0..100, resolved against the shorter image side. */
  padding: number;
  radius: number;
  shadow: number;
  background: FrameBackground;
  /** The named look these values came from, or null when none matches. */
  look: LookId | null;
}

export interface FrameWidth {
  id: 'none' | 'slim' | 'regular' | 'wide';
  label: string;
  /** The padding slider value this width selects. */
  padding: number;
}

/** Quick width choices above the fine-grained Spacing slider. */
export const FRAME_WIDTHS: FrameWidth[] = [
  { id: 'none', label: t('editorFrameWidthNone'), padding: 0 },
  { id: 'slim', label: t('editorFrameWidthSlim'), padding: 20 },
  { id: 'regular', label: t('editorFrameWidthRegular'), padding: 48 },
  { id: 'wide', label: t('editorFrameWidthWide'), padding: 85 },
];

export interface FrameTone {
  id: string;
  label: string;
  color: string;
  /** Whether the tone is a dark ground (used to tint the browser chrome). */
  dark: boolean;
}

/**
 * Low-chroma grounds chosen to sit quietly behind both near-black and
 * near-white captures, unlike the saturated gradient presets.
 */
export const FRAME_TONES: FrameTone[] = [
  {
    id: 'porcelain',
    label: t('editorTonePorcelain'),
    color: tokens.frameTonePorcelain,
    dark: false,
  },
  { id: 'linen', label: t('editorToneLinen'), color: tokens.frameToneLinen, dark: false },
  { id: 'mist', label: t('editorToneMist'), color: tokens.frameToneMist, dark: false },
  { id: 'sage', label: t('editorToneSage'), color: tokens.frameToneSage, dark: false },
  { id: 'stone', label: t('editorToneStone'), color: tokens.frameToneStone, dark: false },
  { id: 'graphite', label: t('editorToneGraphite'), color: tokens.frameToneGraphite, dark: true },
  { id: 'slate', label: t('editorToneSlate'), color: tokens.frameToneSlate, dark: true },
  { id: 'espresso', label: t('editorToneEspresso'), color: tokens.frameToneEspresso, dark: true },
  { id: 'midnight', label: t('editorToneMidnight'), color: tokens.frameToneMidnight, dark: true },
];

/** The four values a look sets — everything about the frame except whether it is on. */
type FrameValues = Pick<FrameOptions, 'padding' | 'radius' | 'shadow' | 'background'>;

export interface FrameMetrics {
  /** Ground margin around the window, in image pixels. */
  pad: number;
  /** Height of the browser toolbar above the picture (0 for border), in image pixels. */
  chromeH: number;
  /** Uniform scale applied to the picture inside the composed output (0.85..1). */
  contentScale: number;
  /** Distance from the outer canvas edge to the picture's origin, in output pixels. */
  offsetX: number;
  offsetY: number;
  radius: number;
  shadowBlur: number;
  shadowOffsetY: number;
  shadowAlpha: number;
  imgW: number;
  imgH: number;
  /** Final composed canvas size, in output pixels. */
  outerW: number;
  outerH: number;
}

export interface BackgroundPreset {
  id: PresetId;
  label: string;
  from: string;
  to: string;
  direction: 'diagonal' | 'vertical';
}

/** Swatch order in the panel. */
export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'ink',
    label: t('editorBgInk'),
    from: tokens.frameInkFrom,
    to: tokens.frameInkTo,
    direction: 'diagonal',
  },
  {
    id: 'coral',
    label: t('editorBgCoral'),
    from: tokens.frameCoralFrom,
    to: tokens.frameCoralTo,
    direction: 'diagonal',
  },
  {
    id: 'dusk',
    label: t('editorBgDusk'),
    from: tokens.frameDuskFrom,
    to: tokens.frameDuskTo,
    direction: 'diagonal',
  },
  {
    id: 'mint',
    label: t('editorBgMint'),
    from: tokens.frameMintFrom,
    to: tokens.frameMintTo,
    direction: 'diagonal',
  },
  {
    id: 'sand',
    label: t('editorBgSand'),
    from: tokens.frameSandFrom,
    to: tokens.frameSandTo,
    direction: 'vertical',
  },
  {
    id: 'sky',
    label: t('editorBgSky'),
    from: tokens.frameSkyFrom,
    to: tokens.frameSkyTo,
    direction: 'vertical',
  },
];

/**
 * A named look — every frame value in one click.
 *
 * Deliberately not called a preset: `BackgroundPreset` above already owns that
 * word for a gradient, and a look *contains* a background rather than being
 * one. Two things called "preset" in one file would have to be told apart by
 * context on every read. `LookId` itself lives in shared/types.ts beside
 * `PresetId`, for the same reason that one does: `Settings` stores it.
 */
export interface FrameLook extends FrameValues {
  id: LookId;
  label: string;
  /** What the look is for; shown as the button's tooltip. */
  hint: string;
}

/** Button order in the panel. */
export const FRAME_LOOKS: FrameLook[] = [
  {
    id: 'clean',
    label: t('editorLookCleanLabel'),
    hint: t('editorLookCleanHint'),
    // Kept equal to DEFAULT_FRAME on purpose, so a user who has never opened
    // the panel already sees a look selected rather than an empty row. A unit
    // test holds the two in step.
    padding: 48,
    radius: 30,
    shadow: 45,
    background: { kind: 'preset', id: 'ink' },
  },
  {
    id: 'airy',
    label: t('editorLookAiryLabel'),
    hint: t('editorLookAiryHint'),
    // A frame this large reads as a block of colour in its own right, so it
    // takes the warm light ground rather than ink.
    padding: 95,
    radius: 30,
    shadow: 45,
    background: { kind: 'preset', id: 'sand' },
  },
  {
    id: 'snug',
    label: t('editorLookSnugLabel'),
    hint: t('editorLookSnugHint'),
    padding: 16,
    radius: 18,
    shadow: 25,
    background: { kind: 'preset', id: 'ink' },
  },
  {
    id: 'flat',
    label: t('editorLookFlatLabel'),
    hint: t('editorLookFlatHint'),
    // The only one-click route to no rounding and no shadow at once.
    padding: 36,
    radius: 0,
    shadow: 0,
    background: { kind: 'preset', id: 'ink' },
  },
  {
    id: 'poster',
    label: t('editorLookPosterLabel'),
    hint: t('editorLookPosterHint'),
    padding: 80,
    radius: 55,
    shadow: 80,
    background: { kind: 'preset', id: 'sky' },
  },
  {
    id: 'cutout',
    label: t('editorLookCutoutLabel'),
    hint: t('editorLookCutoutHint'),
    // Transparent skips the background fill but still casts the shadow plate,
    // so a PNG export carries a real drop shadow with no ground behind it.
    padding: 30,
    radius: 45,
    shadow: 55,
    background: { kind: 'transparent' },
  },
];

/** Fractions of the shorter image side at slider value 100. */
const PAD_FRACTION = 0.16;
const RADIUS_FRACTION = 0.06;
const SHADOW_BLUR_FRACTION = 0.05;
const SHADOW_OFFSET_RATIO = 0.35;
const SHADOW_ALPHA_MIN = 0.06;
const SHADOW_ALPHA_MAX = 0.38;
/** The picture is inset inside the composed canvas so more ground shows around it. */
const CONTENT_SCALE_STRENGTH = 0.3;
const CONTENT_SCALE_MIN = 0.85;

export const DEFAULT_FRAME: FrameOptions = {
  enabled: false,
  style: 'border',
  chromeMode: 'auto',
  padding: 48,
  radius: 30,
  shadow: 45,
  background: { kind: 'preset', id: 'ink' },
  look: 'clean',
};

const LOOK_BY_ID: Record<LookId, FrameLook> = Object.fromEntries(
  FRAME_LOOKS.map((l) => [l.id, l]),
) as Record<LookId, FrameLook>;

function sameBackground(a: FrameBackground, b: FrameBackground): boolean {
  if (a.kind === 'preset' && b.kind === 'preset') return a.id === b.id;
  if (a.kind === 'solid' && b.kind === 'solid') return a.color === b.color;
  return a.kind === 'transparent' && b.kind === 'transparent';
}

/**
 * Whether the frame still holds every value the look set.
 *
 * A value comparison, not a dirty flag: a slider dragged away and dragged back
 * reads as unmodified again, which is what the panel should say. `enabled` is
 * left out because a look describes the frame's shape, not whether it is on —
 * switching beautify off and on must not mark the look as changed.
 */
function matchesLook(f: FrameValues, look: FrameLook): boolean {
  return (
    f.padding === look.padding &&
    f.radius === look.radius &&
    f.shadow === look.shadow &&
    sameBackground(f.background, look.background)
  );
}

/** The look a set of values spells out, or null when none does. */
export function matchLook(f: FrameValues): LookId | null {
  return FRAME_LOOKS.find((l) => matchesLook(f, l))?.id ?? null;
}

/** True when a look is selected but its values have since been changed. */
export function lookIsModified(f: FrameOptions): boolean {
  const look = f.look === null ? undefined : LOOK_BY_ID[f.look];
  return look !== undefined && !matchesLook(f, look);
}

/**
 * The patch a look applies. Beautify turns on with it: a one-click look that
 * left the frame disabled would change nothing on screen. Same bargain the
 * background swatches already strike (see `pickBackground` in BeautifyMenu).
 */
export function applyLook(id: LookId): Partial<FrameOptions> {
  const l = LOOK_BY_ID[id];
  return {
    enabled: true,
    look: id,
    padding: l.padding,
    radius: l.radius,
    shadow: l.shadow,
    background: l.background,
  };
}

const LOOK_IDS = new Set<string>(FRAME_LOOKS.map((l) => l.id));

/** Coerce a stored look id; anything unknown reads as no look selected. */
export function normalizeLook(value: unknown): LookId | null {
  return typeof value === 'string' && LOOK_IDS.has(value) ? (value as LookId) : null;
}

/** Slider value (0..100) to a 0..1 fraction, clamped. */
function unit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v)) / 100;
}

/** Minimum top bar height for the browser shell, so traffic lights stay legible. */
const BROWSER_MIN_PAD = 24;

export function frameMetrics(opts: FrameOptions, imgW: number, imgH: number): FrameMetrics {
  const base = {
    imgW,
    imgH,
    contentScale: 1,
    offsetX: 0,
    offsetY: 0,
    outerW: imgW,
    outerH: imgH,
  };
  if (!opts.enabled) {
    return {
      pad: 0,
      chromeH: 0,
      radius: 0,
      shadowBlur: 0,
      shadowOffsetY: 0,
      shadowAlpha: 0,
      ...base,
    };
  }
  const short = Math.max(1, Math.min(imgW, imgH));
  // Shrink the picture slightly inside the composed canvas so more of the
  // background shows around it. Never below 0.85, so text stays readable.
  const contentScale = Math.max(
    CONTENT_SCALE_MIN,
    Math.min(1, 1 - CONTENT_SCALE_STRENGTH * unit(opts.padding)),
  );
  // Padding can't push either outer side past the canvas cap — beautify alone
  // must never turn a legal capture into a canvas Chrome silently refuses to
  // draw into (toDataURL then returns "data:," with no error).
  const maxPad = Math.max(
    0,
    Math.floor(
      Math.min(
        (MAX_CANVAS_HEIGHT_PX / contentScale - imgW) / 2 - 1,
        (MAX_CANVAS_HEIGHT_PX / contentScale - imgH) / (opts.style === 'browser' ? 3 : 2) - 1,
      ),
    ),
  );
  let pad = Math.min(Math.round(unit(opts.padding) * PAD_FRACTION * short), maxPad);
  // A browser shell needs room for its toolbar even at the narrowest width;
  // at the canvas cap maxPad is 0 and both pad and chromeH stay 0.
  if (opts.style === 'browser' && maxPad > 0) {
    pad = Math.min(maxPad, Math.max(pad, Math.min(BROWSER_MIN_PAD, maxPad)));
  }
  const chromeH = opts.style === 'browser' ? Math.min(64, Math.max(22, Math.round(pad * 0.7))) : 0;
  // roundRect scales oversized radii itself, so no cap is needed here.
  const radius = Math.round(unit(opts.radius) * RADIUS_FRACTION * short);
  const shadowBlur = Math.round(unit(opts.shadow) * SHADOW_BLUR_FRACTION * short);
  const shadowAlpha =
    unit(opts.shadow) === 0
      ? 0
      : SHADOW_ALPHA_MIN + unit(opts.shadow) * (SHADOW_ALPHA_MAX - SHADOW_ALPHA_MIN);
  const offsetX = Math.round(pad * contentScale);
  const offsetY = Math.round((pad + chromeH) * contentScale);
  return {
    pad,
    chromeH,
    contentScale,
    offsetX,
    offsetY,
    radius,
    shadowBlur,
    shadowOffsetY: Math.round(shadowBlur * SHADOW_OFFSET_RATIO),
    shadowAlpha,
    imgW,
    imgH,
    outerW: Math.round((imgW + pad * 2) * contentScale),
    outerH: Math.round((imgH + pad * 2 + chromeH) * contentScale),
  };
}

const PRESET_BY_ID: Record<PresetId, BackgroundPreset> = Object.fromEntries(
  BACKGROUND_PRESETS.map((p) => [p.id, p]),
) as Record<PresetId, BackgroundPreset>;

/**
 * Paint the background and the drop shadow. The ctx origin must sit at the
 * screenshot's top-left; the frame is drawn out into negative coordinates.
 *
 * `scale` carries the caller's zoom because shadowBlur and shadowOffsetY are
 * applied in output space and ignore the transform matrix — without it the
 * preview and the export would disagree about shadow size.
 */
export function paintFrame(
  ctx: CanvasRenderingContext2D,
  m: FrameMetrics,
  bg: FrameBackground,
  scale: number,
  style: FrameStyle = 'border',
  chromeMode: ChromeMode = 'auto',
): void {
  if (m.pad === 0 && m.radius === 0 && m.shadowAlpha === 0 && m.chromeH === 0) return;

  const x = -m.pad;
  const y = -(m.pad + m.chromeH);
  const w = m.imgW + m.pad * 2;
  const h = m.imgH + m.pad * 2 + m.chromeH;

  // The ground fills the whole composed canvas behind the floating window.
  if (bg.kind !== 'transparent') {
    ctx.save();
    ctx.fillStyle = bg.kind === 'solid' ? bg.color : presetGradient(ctx, bg.id, x, y, w, h);
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  if (m.shadowAlpha > 0) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${m.shadowAlpha})`;
    ctx.shadowBlur = m.shadowBlur * scale;
    ctx.shadowOffsetY = m.shadowOffsetY * scale;
    // The plate is hidden by the chrome and screenshot drawn over it; it
    // exists to cast the window's drop shadow onto the ground.
    ctx.fillStyle = tokens.canvasPaper;
    const browser = style === 'browser' && m.chromeH > 0;
    const plate = browser
      ? { x: 1, y: 1 - m.chromeH, w: m.imgW - 2, h: m.imgH + m.chromeH - 2 }
      : shadowPlateRect(m.imgW, m.imgH);
    const topR = browser
      ? Math.min(Math.round(m.radius * 0.9), Math.round(m.chromeH * 0.45))
      : m.radius;
    ctx.beginPath();
    ctx.roundRect(
      plate.x,
      plate.y,
      plate.w,
      plate.h,
      browser ? [topR, topR, m.radius, m.radius] : m.radius,
    );
    ctx.fill();
    ctx.restore();
  }

  if (style === 'browser' && m.chromeH > 0) {
    paintBrowserChrome(ctx, m, bg, chromeMode);
  }
}

function backgroundLuminance(bg: FrameBackground): number {
  const hex =
    bg.kind === 'solid' ? bg.color : bg.kind === 'preset' ? PRESET_BY_ID[bg.id]?.from : undefined;
  if (!hex) return 0.2;
  const n = Number.parseInt(hex.replace('#', ''), 16);
  if (!Number.isFinite(n)) return 0.2;
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/**
 * Browser toolbar above the screenshot, in two explicit styles:
 *  - day: light gray bar, traffic lights, nav arrows, white address capsule,
 *    star and overflow dots (reference: Safari/Chrome light window);
 *  - dark: deep blue-gray bar, brighter traffic lights and subdued translucent
 *    controls (reference: dark window top bar).
 *
 * `auto` picks dark when the background ground is dark, otherwise day. Every
 * dimension derives from `h` so the chrome stays proportional at any padding.
 */
function paintBrowserChrome(
  ctx: CanvasRenderingContext2D,
  m: FrameMetrics,
  bg: FrameBackground,
  chromeMode: ChromeMode,
): void {
  const mode: 'day' | 'dark' =
    chromeMode === 'auto' ? (backgroundLuminance(bg) < 0.35 ? 'dark' : 'day') : chromeMode;
  const dark = mode === 'dark';
  const x = 0;
  const y = -m.chromeH;
  const w = m.imgW;
  const h = m.chromeH;
  const u = h / 40;
  const topR = Math.min(Math.round(m.radius * 0.9), Math.round(h * 0.45));
  const icon = dark ? tokens.chromeDarkIcon : tokens.chromeDayIcon;

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [topR, topR, 0, 0]);
  ctx.clip();

  ctx.fillStyle = dark ? tokens.chromeDarkBar : tokens.chromeDayBar;
  ctx.fillRect(x, y, w, h);

  const cy = y + h / 2;
  const r = Math.max(2.5, Math.min(6.5, 5.5 * u));
  const gap = Math.max(2, r * 0.8);
  const colors = dark ? ['#ff6961', '#ffd60a', '#30d158'] : ['#ff5f57', '#febc2e', '#28c840'];
  for (let i = 0; i < colors.length; i++) {
    ctx.beginPath();
    ctx.arc(x + 13 * u + r + i * (r * 2 + gap), cy, r, 0, Math.PI * 2);
    ctx.fillStyle = colors[i];
    ctx.fill();
    ctx.lineWidth = Math.max(0.5, 0.6 * u);
    ctx.strokeStyle = dark ? 'rgba(0, 0, 0, 0.28)' : 'rgba(0, 0, 0, 0.12)';
    ctx.stroke();
  }

  // Below 22 units the bar is too short for fine controls; traffic lights alone
  // stay legible instead of blurring into a smear.
  if (h >= 22 && w >= 180 * u) {
    ctx.strokeStyle = icon;
    ctx.lineWidth = Math.max(1, 1.6 * u);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Back, forward, reload.
    const navStart = x + 62 * u;
    drawChevron(ctx, navStart, cy, 4.5 * u, -1);
    drawChevron(ctx, navStart + 24 * u, cy, 4.5 * u, 1);
    drawReload(ctx, navStart + 48 * u, cy, 5.5 * u);

    // Centered address capsule with a small lock glyph.
    const left = navStart + 70 * u;
    const right = x + w - 54 * u;
    const pillW = Math.max(40 * u, Math.min(w * 0.48, right - left));
    const pillX = (left + right - pillW) / 2;
    const pillH = Math.max(8, 20 * u);
    const pillY = cy - pillH / 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fillStyle = dark ? tokens.chromeDarkPill : tokens.chromeDayPill;
    ctx.fill();
    ctx.lineWidth = Math.max(0.6, 0.8 * u);
    ctx.strokeStyle = dark ? tokens.chromeDarkDivider : tokens.chromeDayPillBorder;
    ctx.stroke();
    drawLock(ctx, pillX + 10 * u, cy, 4.5 * u, icon, Math.max(0.8, 1.2 * u));

    // Star + three-dot menu.
    drawStar(ctx, x + w - 38 * u, cy, 5.5 * u, icon);
    ctx.fillStyle = icon;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(x + w - 18 * u, cy + i * 4.6 * u, Math.max(0.9, 1.25 * u), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hairline divider between the toolbar and the picture.
  ctx.fillStyle = dark ? tokens.chromeDarkDivider : tokens.chromeDayDivider;
  ctx.fillRect(x, -1, w, 1);
  ctx.restore();
}

function drawChevron(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  dir: -1 | 1,
): void {
  ctx.beginPath();
  ctx.moveTo(cx - dir * size * 0.45, cy - size);
  ctx.lineTo(cx + dir * size * 0.45, cy);
  ctx.lineTo(cx - dir * size * 0.45, cy + size);
  ctx.stroke();
}

function drawReload(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  ctx.beginPath();
  ctx.arc(cx, cy, size, -Math.PI * 0.75, Math.PI * 0.65);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + size * 0.86, cy - size * 0.5);
  ctx.lineTo(cx + size * 0.62, cy - size * 0.95);
  ctx.lineTo(cx + size * 0.25, cy - size * 0.5);
  ctx.stroke();
}

function drawLock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lw: number,
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.3, size * 0.42, Math.PI, 0);
  ctx.stroke();
  const bw = size * 1.25;
  const bh = size * 0.9;
  ctx.beginPath();
  ctx.roundRect(cx - bw / 2, cy - size * 0.25, bw, bh, Math.max(1, size * 0.2));
  ctx.stroke();
  ctx.restore();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? size : size * 0.46;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + Math.cos(a) * rad;
    const py = cy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(0.8, size * 0.22);
  ctx.stroke();
}

/**
 * The shadow plate's rect, inset 1px so its own antialiased edge sits under
 * the image's opaque pixels instead of leaking a faint white ring past a
 * rounded corner. Degenerate sizes skip the inset — there is no edge to hide
 * once the plate itself is under 2px on a side.
 */
export function shadowPlateRect(
  imgW: number,
  imgH: number,
): { x: number; y: number; w: number; h: number } {
  if (imgW < 2 || imgH < 2) return { x: 0, y: 0, w: imgW, h: imgH };
  return { x: 1, y: 1, w: imgW - 2, h: imgH - 2 };
}

/** Clip to the screenshot's rounded rect. Callers draw the image inside it. */
export function clipToFrame(
  ctx: CanvasRenderingContext2D,
  m: FrameMetrics,
  style: FrameStyle = 'border',
): void {
  ctx.beginPath();
  ctx.roundRect(
    0,
    0,
    m.imgW,
    m.imgH,
    style === 'browser' && m.chromeH > 0 ? [0, 0, m.radius, m.radius] : m.radius,
  );
  ctx.clip();
}

function presetGradient(
  ctx: CanvasRenderingContext2D,
  id: PresetId,
  x: number,
  y: number,
  w: number,
  h: number,
): CanvasGradient {
  const p = PRESET_BY_ID[id] ?? BACKGROUND_PRESETS[0];
  const g =
    p.direction === 'vertical'
      ? ctx.createLinearGradient(x, y, x, y + h)
      : ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, p.from);
  g.addColorStop(1, p.to);
  return g;
}

const PRESET_IDS = new Set<string>(BACKGROUND_PRESETS.map((p) => p.id));

/** Coerce a stored background to a usable one; anything unknown falls back. */
export function normalizeBackground(value: unknown): FrameBackground {
  if (!value || typeof value !== 'object') return DEFAULT_FRAME.background;
  const v = value as { kind?: unknown; id?: unknown; color?: unknown };
  if (v.kind === 'transparent') return { kind: 'transparent' };
  if (v.kind === 'preset' && typeof v.id === 'string' && PRESET_IDS.has(v.id)) {
    return { kind: 'preset', id: v.id as PresetId };
  }
  if (v.kind === 'solid' && typeof v.color === 'string') {
    const hex = normalizeHex(v.color);
    if (hex) return { kind: 'solid', color: hex };
  }
  return DEFAULT_FRAME.background;
}

function slider(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(0, Math.min(100, value));
}

/**
 * The stored look id wins, so a look that was adjusted comes back as that
 * look, modified — the one state its values alone cannot spell out.
 *
 * Matching the values is the fallback, for the settings blob every install
 * upgrading from 1.3.0 holds: it has no `beautifyLook` key, `getSettings`
 * fills the null default in, and the frame reads back as whichever look its
 * values are. An untouched install lands on Clean that way; one whose sliders
 * were moved by hand lands on no look, which is the truth about it.
 */
const STYLE_IDS = new Set<string>(['border', 'browser']);
const CHROME_MODE_IDS = new Set<string>(['auto', 'day', 'dark']);

/** Coerce a stored frame style; anything unknown reads as the plain border. */
export function normalizeStyle(value: unknown): FrameStyle {
  return typeof value === 'string' && STYLE_IDS.has(value) ? (value as FrameStyle) : 'border';
}

/** Coerce a stored browser-chrome appearance; unknown values read as auto. */
export function normalizeChromeMode(value: unknown): ChromeMode {
  return typeof value === 'string' && CHROME_MODE_IDS.has(value) ? (value as ChromeMode) : 'auto';
}

export function frameFromSettings(s: Settings): FrameOptions {
  const values: FrameValues = {
    padding: slider(s.beautifyPadding, DEFAULT_FRAME.padding),
    radius: slider(s.beautifyRadius, DEFAULT_FRAME.radius),
    shadow: slider(s.beautifyShadow, DEFAULT_FRAME.shadow),
    background: normalizeBackground(s.beautifyBackground),
  };
  return {
    enabled: s.beautifyEnabled === true,
    style: normalizeStyle(s.beautifyStyle),
    chromeMode: normalizeChromeMode(s.beautifyChromeMode),
    ...values,
    look: normalizeLook(s.beautifyLook) ?? matchLook(values),
  };
}

export function frameToSettings(
  f: FrameOptions,
): Pick<
  Settings,
  | 'beautifyEnabled'
  | 'beautifyStyle'
  | 'beautifyChromeMode'
  | 'beautifyPadding'
  | 'beautifyRadius'
  | 'beautifyShadow'
  | 'beautifyBackground'
  | 'beautifyLook'
> {
  return {
    beautifyEnabled: f.enabled,
    beautifyStyle: f.style,
    beautifyChromeMode: f.chromeMode,
    beautifyPadding: f.padding,
    beautifyRadius: f.radius,
    beautifyShadow: f.shadow,
    beautifyBackground: f.background,
    beautifyLook: f.look,
  };
}
