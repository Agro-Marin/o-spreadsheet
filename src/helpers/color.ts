import { Color, HSLA, RGBA } from "../types";

import { concat } from "./misc";

const RBA_REGEX = /rgba?\(|\s+|\)/gi;
const HEX_MATCH = /^#([A-F\d]{2}){3,4}$/;

export const colors = [
  "#eb6d00",
  "#0074d9",
  "#ad8e00",
  "#169ed4",
  "#b10dc9",
  "#00a82d",
  "#00a3a3",
  "#f012be",
  "#3d9970",
  "#111111",
  "#62A300",
  "#ff4136",
  "#949494",
  "#85144b",
  "#001f3f",
];

export function colorNumberToHex(color: number, alpha: number = 1): Color {
  const alphaHex =
    alpha !== 1
      ? Math.round(alpha * 255)
          .toString(16)
          .padStart(2, "0")
      : "";
  return toHex(color.toString(16).padStart(6, "0")) + alphaHex;
}

export function colorToNumber(color: Color | number): number {
  if (typeof color === "number") {
    return color;
  }
  return Number.parseInt(toHex(color).slice(1, 7), 16);
}

export function toHex(color: Color): Color {
  let hexColor = color;
  if (color.startsWith("rgb")) {
    hexColor = rgbaStringToHex(color);
  } else {
    hexColor = color.replace("#", "").toUpperCase();
    if (hexColor.length === 3 || hexColor.length === 4) {
      hexColor = hexColor.split("").reduce((acc, h) => acc + h + h, "");
    }
    hexColor = `#${hexColor}`;
  }
  if (!HEX_MATCH.test(hexColor)) {
    throw new Error(`invalid color input: ${color}`);
  }
  return hexColor;
}

export function isColorValid(color: Color): boolean {
  try {
    toHex(color);
    return true;
  } catch (error) {
    return false;
  }
}

export function isHSLAValid(color: HSLA): boolean {
  try {
    hslaToHex(color);
    return true;
  } catch (error) {
    return false;
  }
}

const isColorValueValid = (v) => v >= 0 && v <= 255;

export function rgba(r: number, g: number, b: number, a: number = 1): RGBA {
  const isInvalid =
    !isColorValueValid(r) || !isColorValueValid(g) || !isColorValueValid(b) || a < 0 || a > 1;
  if (isInvalid) {
    throw new Error(`Invalid RGBA values ${[r, g, b, a]}`);
  }
  return { a, b, g, r };
}

export function relativeLuminance(color: Color): number {
  let { r, g, b } = colorToRGBA(color);
  r /= 255;
  g /= 255;
  b /= 255;
  const toLinearValue = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const R = toLinearValue(r);
  const G = toLinearValue(g);
  const B = toLinearValue(b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function rgbaStringToHex(color: Color): Color {
  const stringVals = color.replace(RBA_REGEX, "").split(",");
  let alphaHex: number = 255;
  if (stringVals.length !== 3 && stringVals.length !== 4) {
    throw new Error("invalid color");
  } else if (stringVals.length === 4) {
    const alpha = parseFloat(stringVals.pop() || "1");
    if (isNaN(alpha)) {
      throw new Error("invalid alpha value");
    }
    alphaHex = Math.round(alpha * 255);
  }
  const vals = stringVals.map((val) => parseInt(val, 10));
  if (alphaHex !== 255) {
    vals.push(alphaHex);
  }
  return "#" + concat(vals.map((value) => value.toString(16).padStart(2, "0"))).toUpperCase();
}

export function rgbaToHex(rgba: RGBA): Color {
  let r = rgba.r.toString(16);
  let g = rgba.g.toString(16);
  let b = rgba.b.toString(16);
  let a = Math.round(rgba.a * 255).toString(16);

  if (r.length === 1) {
    r = "0" + r;
  }
  if (g.length === 1) {
    g = "0" + g;
  }
  if (b.length === 1) {
    b = "0" + b;
  }
  if (a.length === 1) {
    a = "0" + a;
  }
  if (a === "ff") {
    a = "";
  }

  return ("#" + r + g + b + a).toUpperCase();
}

export function colorToRGBA(color: Color): RGBA {
  color = toHex(color);
  let r: number;
  let g: number;
  let b: number;
  let a: number;

  if (color.length === 7) {
    r = parseInt(color[1] + color[2], 16);
    g = parseInt(color[3] + color[4], 16);
    b = parseInt(color[5] + color[6], 16);
    a = 255;
  } else if (color.length === 9) {
    r = parseInt(color[1] + color[2], 16);
    g = parseInt(color[3] + color[4], 16);
    b = parseInt(color[5] + color[6], 16);
    a = parseInt(color[7] + color[8], 16);
  } else {
    throw new Error("Invalid color");
  }
  a = +(a / 255).toFixed(3);

  return { a, r, g, b };
}

export function hslaToRGBA(hsla: HSLA): RGBA {
  hsla = { ...hsla };
  hsla.s /= 100;
  hsla.l /= 100;

  const c = (1 - Math.abs(2 * hsla.l - 1)) * hsla.s;
  const x = c * (1 - Math.abs(((hsla.h / 60) % 2) - 1));
  const m = hsla.l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;

  if (0 <= hsla.h && hsla.h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (60 <= hsla.h && hsla.h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (120 <= hsla.h && hsla.h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (180 <= hsla.h && hsla.h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (240 <= hsla.h && hsla.h < 300) {
    r = x;
    g = 0;
    b = c;
  } else if (300 <= hsla.h && hsla.h < 360) {
    r = c;
    g = 0;
    b = x;
  }
  r = Math.round((r + m) * 255);
  g = Math.round((g + m) * 255);
  b = Math.round((b + m) * 255);

  return { a: hsla.a, r, g, b };
}

export function rgbaToHSLA(rgba: RGBA): HSLA {
  const r = rgba.r / 255;
  const g = rgba.g / 255;
  const b = rgba.b / 255;

  const cMin = Math.min(r, g, b);
  const cMax = Math.max(r, g, b);
  const delta = cMax - cMin;
  let h = 0;
  let s = 0;
  let l = 0;

  if (delta === 0) {
    h = 0;
  }
  else if (cMax === r) {
    h = ((g - b) / delta) % 6;
  }
  else if (cMax === g) {
    h = (b - r) / delta + 2;
  }
  else {
    h = (r - g) / delta + 4;
  }

  h = Math.round(h * 60);

  if (h < 0) {
    h += 360;
  }

  l = (cMax + cMin) / 2;

  s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));

  s = +(s * 100).toFixed(1);
  l = +(l * 100).toFixed(1);

  return { a: rgba.a, h, s, l };
}

export function hslaToHex(hsla: HSLA): Color {
  return rgbaToHex(hslaToRGBA(hsla));
}

export function hexToHSLA(hex: Color): HSLA {
  return rgbaToHSLA(colorToRGBA(hex));
}

export function blendColors(color1: Color, color2: Color): Color {
  const rgba2 = colorToRGBA(color2);
  const rgba1 = colorToRGBA(color1);
  const a = rgba2.a + rgba1.a * (1 - rgba2.a);
  const r = Math.round((rgba2.r * rgba2.a + rgba1.r * rgba1.a * (1 - rgba2.a)) / a);
  const g = Math.round((rgba2.g * rgba2.a + rgba1.g * rgba1.a * (1 - rgba2.a)) / a);
  const b = Math.round((rgba2.b * rgba2.a + rgba1.b * rgba1.a * (1 - rgba2.a)) / a);
  return rgbaToHex({ r, g, b, a });
}

function colorOrNumberToRGBA(color: Color | number): RGBA {
  if (typeof color === "number") {
    return colorToRGBA(colorNumberToHex(color));
  }
  return colorToRGBA(color);
}

export function isSameColor(color1: Color, color2: Color, tolerance: number = 0): boolean {
  if (!(isColorValid(color1) && isColorValid(color2))) {
    return false;
  }

  const rgb1 = colorToRGBA(color1);
  const rgb2 = colorToRGBA(color2);

  if (rgb1.a !== rgb2.a) {
    return false;
  }

  const diff = Math.sqrt(
    ((rgb1.r - rgb2.r) / 255) ** 2 + ((rgb1.g - rgb2.g) / 255) ** 2 + ((rgb1.b - rgb2.b) / 255) ** 2
  );
  return diff <= tolerance;
}

export function setColorAlpha(color: Color, alpha: number): string {
  return alpha === 1 ? toHex(color).slice(0, 7) : rgbaToHex({ ...colorToRGBA(color), a: alpha });
}

export function lightenColor(color: Color, percentage: number): Color {
  const hsla = hexToHSLA(color);
  if (percentage === 1) {
    return "#fff";
  }
  hsla.l = percentage * (100 - hsla.l) + hsla.l;
  return hslaToHex(hsla);
}

export function darkenColor(color: Color, percentage: number): Color {
  const hsla = hexToHSLA(color);
  if (percentage === 1) {
    return "#000";
  }
  hsla.s = Math.min(100, percentage * hsla.s + hsla.s);
  hsla.l = hsla.l - percentage * hsla.l;
  return hslaToHex(hsla);
}

export function chipTextColor(chipBackgroundColor: Color): Color {
  return relativeLuminance(chipBackgroundColor) < 0.6
    ? lightenColor(chipBackgroundColor, 0.9)
    : darkenColor(chipBackgroundColor, 0.75);
}

const COLORS_SM = [
  "#4EA7F2",
  "#EA6175",
  "#43C5B1",
  "#F4A261",
  "#8481DD",
  "#FFD86D",
];
const COLORS_MD = [
  "#4EA7F2",
  "#3188E6",
  "#43C5B1",
  "#00A78D",
  "#EA6175",
  "#CE4257",
  "#F4A261",
  "#F48935",
  "#8481DD",
  "#5752D1",
  "#FFD86D",
  "#FFBC2C",
];
const COLORS_LG = [
  "#4EA7F2",
  "#3188E6",
  "#056BD9",
  "#A76DBC",
  "#7F4295",
  "#6D2387",
  "#EA6175",
  "#CE4257",
  "#982738",
  "#43C5B1",
  "#00A78D",
  "#0E8270",
  "#F4A261",
  "#F48935",
  "#BE5D10",
  "#8481DD",
  "#5752D1",
  "#3A3580",
  "#A4A8B6",
  "#7E8290",
  "#545B70",
  "#FFD86D",
  "#FFBC2C",
  "#C08A16",
];
const COLORS_XL = [
  "#4EA7F2",
  "#3188E6",
  "#056BD9",
  "#155193",
  "#A76DBC",
  "#7F4295",
  "#6D2387",
  "#4F1565",
  "#EA6175",
  "#CE4257",
  "#982738",
  "#791B29",
  "#43C5B1",
  "#00A78D",
  "#0E8270",
  "#105F53",
  "#F4A261",
  "#F48935",
  "#BE5D10",
  "#7D380D",
  "#8481DD",
  "#5752D1",
  "#3A3580",
  "#26235F",
  "#A4A8B6",
  "#7E8290",
  "#545B70",
  "#3F4250",
  "#FFD86D",
  "#FFBC2C",
  "#C08A16",
  "#936A12",
];


const ALTERNATING_COLORS_MD = [
  "#4EA7F2",
  "#43C5B1",
  "#EA6175",
  "#F4A261",
  "#8481DD",
  "#FFD86D",
  "#3188E6",
  "#00A78D",
  "#CE4257",
  "#F48935",
  "#5752D1",
  "#FFBC2C",
];
const ALTERNATING_COLORS_LG = [
  "#4EA7F2",
  "#A76DBC",
  "#EA6175",
  "#43C5B1",
  "#F4A261",
  "#8481DD",
  "#A4A8B6",
  "#FFD86D",
  "#3188E6",
  "#7F4295",
  "#CE4257",
  "#00A78D",
  "#F48935",
  "#5752D1",
  "#7E8290",
  "#FFBC2C",
  "#056BD9",
  "#6D2387",
  "#982738",
  "#0E8270",
  "#BE5D10",
  "#3A3580",
  "#545B70",
  "#C08A16",
];
const ALTERNATING_COLORS_XL = [
  "#4EA7F2",
  "#A76DBC",
  "#EA6175",
  "#43C5B1",
  "#F4A261",
  "#8481DD",
  "#A4A8B6",
  "#FFD86D",
  "#3188E6",
  "#7F4295",
  "#CE4257",
  "#00A78D",
  "#F48935",
  "#5752D1",
  "#7E8290",
  "#FFBC2C",
  "#056BD9",
  "#6D2387",
  "#982738",
  "#0E8270",
  "#BE5D10",
  "#3A3580",
  "#545B70",
  "#C08A16",
  "#155193",
  "#4F1565",
  "#791B29",
  "#105F53",
  "#7D380D",
  "#26235F",
  "#3F4250",
  "#936A12",
];

export function getNthColor(index: number, palette: Color[]): Color {
  return palette[index % palette.length];
}

export function getColorsPalette(quantity: number) {
  if (quantity <= 6) {
    return COLORS_SM;
  } else if (quantity <= 12) {
    return COLORS_MD;
  } else if (quantity <= 24) {
    return COLORS_LG;
  } else {
    return COLORS_XL;
  }
}

export function getAlternatingColorsPalette(quantity: number) {
  if (quantity <= 6) {
    return COLORS_SM;
  } else if (quantity <= 12) {
    return ALTERNATING_COLORS_MD;
  } else if (quantity <= 24) {
    return ALTERNATING_COLORS_LG;
  } else {
    return ALTERNATING_COLORS_XL;
  }
}

export class ColorGenerator {
  private currentColorIndex = 0;
  protected palette: Color[];

  constructor(paletteSize: number, private preferredColors: (Color | undefined | null)[] = []) {
    this.palette = getColorsPalette(paletteSize).filter((c) => !preferredColors.includes(c));
  }

  next(): string {
    return this.preferredColors?.[this.currentColorIndex]
      ? this.preferredColors[this.currentColorIndex++]!
      : getNthColor(this.currentColorIndex++, this.palette);
  }
}

export class AlternatingColorGenerator extends ColorGenerator {
  constructor(paletteSize: number, preferredColors: (string | undefined)[] = []) {
    super(paletteSize, preferredColors);
    this.palette = getAlternatingColorsPalette(paletteSize).filter(
      (c) => !preferredColors.includes(c)
    );
  }
}

export class AlternatingColorMap {
  private availableColors: AlternatingColorGenerator;
  private colors: Record<string, Color> = {};

  constructor(paletteSize: number = 12) {
    this.availableColors = new AlternatingColorGenerator(paletteSize);
  }

  get(id: string) {
    if (!this.colors[id]) {
      this.colors[id] = this.availableColors.next();
    }
    return this.colors[id];
  }
}

type ColorScaleThreshold = {
  min: number;
  max: number;
  minColor: number;
  maxColor: number;
  colorDiff: [number, number, number];
  minColorAlpha: number;
  maxColorAlpha: number;
};

export function getColorScale(
  colorScalePoints: { value: number; color: number | Color }[]
): (value: number) => Color {
  if (colorScalePoints.length < 2) {
    throw new Error("Color scale must have at least 2 points");
  }
  const sortedColorScalePoints = [...colorScalePoints.sort((a, b) => a.value - b.value)];
  const thresholds: ColorScaleThreshold[] = [];
  for (let i = 1; i < sortedColorScalePoints.length; i++) {
    const minColorAlpha = colorOrNumberToRGBA(sortedColorScalePoints[i - 1].color).a;
    const maxColorAlpha = colorOrNumberToRGBA(sortedColorScalePoints[i].color).a;

    const minColor = colorToNumber(sortedColorScalePoints[i - 1].color);
    const maxColor = colorToNumber(sortedColorScalePoints[i].color);

    thresholds.push({
      min: sortedColorScalePoints[i - 1].value,
      max: sortedColorScalePoints[i].value,
      minColor,
      maxColor,
      minColorAlpha: minColorAlpha,
      maxColorAlpha: maxColorAlpha,
      colorDiff: computeColorDiffUnits(
        sortedColorScalePoints[i - 1].value,
        sortedColorScalePoints[i].value,
        minColor,
        maxColor
      ),
    });
  }

  return (value: number) => {
    if (value < thresholds[0].min) {
      return colorNumberToHex(thresholds[0].minColor, thresholds[0].minColorAlpha);
    }
    for (const threshold of thresholds) {
      if (value >= threshold.min && value <= threshold.max) {
        return colorNumberToHex(
          colorCell(value, threshold.min, threshold.minColor, threshold.colorDiff),
          threshold.maxColorAlpha
        );
      }
    }
    return colorNumberToHex(
      thresholds[thresholds.length - 1].maxColor,
      thresholds[thresholds.length - 1].maxColorAlpha
    );
  };
}

function computeColorDiffUnits(
  minValue: number,
  maxValue: number,
  minColor: number,
  maxColor: number
): [number, number, number] {
  const deltaValue = maxValue - minValue;

  const deltaColorR = ((minColor >> 16) % 256) - ((maxColor >> 16) % 256);
  const deltaColorG = ((minColor >> 8) % 256) - ((maxColor >> 8) % 256);
  const deltaColorB = (minColor % 256) - (maxColor % 256);

  const colorDiffUnitR = deltaColorR / deltaValue;
  const colorDiffUnitG = deltaColorG / deltaValue;
  const colorDiffUnitB = deltaColorB / deltaValue;
  return [colorDiffUnitR, colorDiffUnitG, colorDiffUnitB];
}

function colorCell(
  value: number,
  minValue: number,
  minColor: number,
  colorDiffUnit: [number, number, number]
) {
  const [colorDiffUnitR, colorDiffUnitG, colorDiffUnitB] = colorDiffUnit;
  const r = Math.round(((minColor >> 16) % 256) - colorDiffUnitR * (value - minValue));
  const g = Math.round(((minColor >> 8) % 256) - colorDiffUnitG * (value - minValue));
  const b = Math.round((minColor % 256) - colorDiffUnitB * (value - minValue));
  return (r << 16) | (g << 8) | b;
}
