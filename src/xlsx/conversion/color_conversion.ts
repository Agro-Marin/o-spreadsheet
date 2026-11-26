import { colorToRGBA, hslaToRGBA, rgbaToHex, rgbaToHSLA } from "../../helpers";
import { Color } from "../../types";
import { XLSXColor } from "../../types/xlsx";
import { AUTO_COLOR } from "../constants";
import { XLSX_INDEXED_COLORS } from "./conversion_maps";

/**
 * Most of the functions could stay private, but are exported for testing purposes
 */

export function convertColor(xlsxColor: XLSXColor | undefined): Color | undefined {
  if (!xlsxColor) {
    return undefined;
  }
  let rgb: string;
  if (xlsxColor.rgb) {
    rgb = xlsxColor.rgb;
  } else if (xlsxColor.auto) {
    rgb = AUTO_COLOR;
  } else if (xlsxColor.indexed) {
    rgb = XLSX_INDEXED_COLORS[xlsxColor.indexed];
  } else {
    return undefined;
  }

  rgb = xlsxColorToHEXA(rgb);

  if (xlsxColor.tint) {
    rgb = applyTint(rgb, xlsxColor.tint);
  }
  rgb = rgb.toUpperCase();

  if (rgb.length === 9 && rgb.endsWith("FF")) {
    rgb = rgb.slice(0, 7);
  }
  return rgb;
}

function xlsxColorToHEXA(color: Color): Color {
  if (color.length === 6) {
    return "#" + color + "FF";
  }
  return "#" + color.slice(2) + color.slice(0, 2);
}

function applyTint(color: Color, tint: number): Color {
  const rgba = colorToRGBA(color);
  const hsla = rgbaToHSLA(rgba);

  if (tint < 0) {
    hsla.l = hsla.l * (1 + tint);
  }
  if (tint > 0) {
    hsla.l = hsla.l * (1 - tint) + (100 - 100 * (1 - tint));
  }

  return rgbaToHex(hslaToRGBA(hsla));
}

export function hexaToInt(hex: Color) {
  if (hex.length === 9) {
    hex = hex.slice(0, 7);
  }
  return parseInt(hex.replace("#", ""), 16);
}

export const DEFAULT_SYSTEM_COLOR = "FF000000";
