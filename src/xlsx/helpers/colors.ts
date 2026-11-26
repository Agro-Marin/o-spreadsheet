import { toHex } from "../../helpers";
import { Color } from "../../types";
import { XlsxHexColor } from "../../types/xlsx";

export function toXlsxHexColor(color: Color): XlsxHexColor {
  color = toHex(color).replace("#", "");
  if (color.length === 8) {
    return color.slice(6) + color.slice(0, 6);
  }
  return color;
}
