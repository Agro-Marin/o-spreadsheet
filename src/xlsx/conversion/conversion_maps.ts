import { IconSetType } from "../../components/icons/icons";
import {
  Align,
  BorderStyle,
  ConditionalFormattingOperatorValues,
  ExcelChartType,
  ThresholdType,
  VerticalAlign,
} from "../../types";
import { LegendPosition } from "../../types/chart/common_chart";
import { AllowedImageMimeTypes } from "../../types/image";
import {
  ExcelIconSet,
  XLSXBorderStyle,
  XLSXCellType,
  XLSXCfOperatorType,
  XLSXCfType,
  XLSXCfValueObjectType,
  XLSXChartType,
  XLSXDataValidationDateOperatorType,
  XLSXDataValidationOperatorType,
  XLSXHorizontalAlignment,
} from "../../types/xlsx";
import { XLSXVerticalAlignment } from "./../../types/xlsx";

export const SUPPORTED_BORDER_STYLES = ["thin", "medium", "thick", "dashed", "dotted"];
export const SUPPORTED_HORIZONTAL_ALIGNMENTS: XLSXHorizontalAlignment[] = [
  "general",
  "left",
  "center",
  "right",
];
export const SUPPORTED_VERTICAL_ALIGNMENTS: XLSXVerticalAlignment[] = ["top", "center", "bottom"];
export const SUPPORTED_FONTS = ["Arial"];
export const SUPPORTED_FILL_PATTERNS = ["solid", "none"];
export const SUPPORTED_CF_TYPES = [
  "expression",
  "cellIs",
  "colorScale",
  "iconSet",
  "containsText",
  "notContainsText",
  "beginsWith",
  "endsWithText",
  "containsBlanks",
  "notContainsBlanks",
];

export const CELL_TYPE_CONVERSION_MAP: Record<string, XLSXCellType> = {
  b: "boolean",
  d: "date",
  e: "error",
  inlineStr: "inlineStr",
  n: "number",
  s: "sharedString",
  str: "str",
};

export const BORDER_STYLE_CONVERSION_MAP: Record<XLSXBorderStyle, BorderStyle | undefined> = {
  dashDot: "thin",
  dashDotDot: "thin",
  dashed: "dashed",
  dotted: "dotted",
  double: "thin",
  hair: "thin",
  medium: "medium",
  mediumDashDot: "thin",
  mediumDashDotDot: "thin",
  mediumDashed: "thin",
  none: undefined,
  slantDashDot: "thin",
  thick: "thick",
  thin: "thin",
};

export const H_ALIGNMENT_CONVERSION_MAP: Record<XLSXHorizontalAlignment, Align> = {
  general: undefined,
  left: "left",
  center: "center",
  right: "right",
  fill: "left",
  justify: "left",
  centerContinuous: "center",
  distributed: "center",
};

export const V_ALIGNMENT_CONVERSION_MAP: Record<XLSXVerticalAlignment, VerticalAlign> = {
  top: "top",
  center: "middle",
  bottom: "bottom",
  justify: "middle",
  distributed: "middle",
};

export const V_ALIGNMENT_EXPORT_CONVERSION_MAP: Record<
  Exclude<VerticalAlign, undefined>,
  XLSXVerticalAlignment
> = {
  top: "top",
  middle: "center",
  bottom: "bottom",
};

export const CF_OPERATOR_TYPE_CONVERSION_MAP: Record<
  XLSXCfOperatorType,
  ConditionalFormattingOperatorValues | undefined
> = {
  beginsWith: "beginsWithText",
  endsWith: "endsWithText",
  containsText: "containsText",
  notContains: "notContainsText",
  between: "isBetween",
  notBetween: "isNotBetween",
  equal: "isEqual",
  notEqual: "isNotEqual",
  greaterThan: "isGreaterThan",
  greaterThanOrEqual: "isGreaterOrEqualTo",
  lessThan: "isLessThan",
  lessThanOrEqual: "isLessOrEqualTo",
};

export const CF_TYPE_CONVERSION_MAP: Record<
  XLSXCfType,
  ConditionalFormattingOperatorValues | undefined
> = {
  aboveAverage: undefined,
  expression: "customFormula",
  cellIs: undefined,
  colorScale: undefined,
  dataBar: undefined,
  iconSet: undefined,
  top10: undefined,
  uniqueValues: undefined,
  duplicateValues: undefined,
  containsText: "containsText",
  notContainsText: "notContainsText",
  beginsWith: "beginsWithText",
  endsWith: "endsWithText",
  containsBlanks: "isEmpty",
  notContainsBlanks: "isNotEmpty",
  containsErrors: undefined,
  notContainsErrors: undefined,
  timePeriod: undefined,
};

export const CF_THRESHOLD_CONVERSION_MAP: Record<XLSXCfValueObjectType, ThresholdType> = {
  num: "number",
  percent: "percentage",
  max: "value",
  min: "value",
  percentile: "percentile",
  formula: "formula",
};

export const ICON_SET_CONVERSION_MAP: Record<ExcelIconSet, IconSetType | undefined> = {
  NoIcons: undefined,
  "3Arrows": "arrows",
  "3ArrowsGray": "arrows",
  "3Symbols": "smiley",
  "3Symbols2": "smiley",
  "3Signs": "dots",
  "3Flags": "dots",
  "3TrafficLights1": "dots",
  "3TrafficLights2": "dots",
  "4Arrows": "arrows",
  "4ArrowsGray": "arrows",
  "4RedToBlack": "dots",
  "4Rating": "smiley",
  "4TrafficLights": "dots",
  "5Arrows": "arrows",
  "5ArrowsGray": "arrows",
  "5Rating": "smiley",
  "5Quarters": "dots",
  "3Stars": "smiley",
  "3Triangles": "arrows",
  "5Boxes": "dots",
};

export const DRAWING_LEGEND_POSITION_CONVERSION_MAP: Record<string, LegendPosition> = {
  none: "none",
  b: "bottom",
  t: "top",
  l: "left",
  r: "right",
  tr: "right",
};

export const CHART_TYPE_CONVERSION_MAP: Record<XLSXChartType, ExcelChartType | undefined> = {
  areaChart: undefined,
  area3DChart: undefined,
  lineChart: "line",
  line3DChart: undefined,
  stockChart: undefined,
  radarChart: "radar",
  scatterChart: "scatter",
  pieChart: "pie",
  pie3DChart: undefined,
  doughnutChart: "pie",
  barChart: "bar",
  bar3DChart: undefined,
  ofPieChart: undefined,
  surfaceChart: undefined,
  surface3DChart: undefined,
  bubbleChart: undefined,
  comboChart: "combo",
};

export const EXCEL_TO_SPREADSHEET_TRENDLINE_TYPE_MAPPING = {
  exp: "exponential",
  log: "logarithmic",
  poly: "polynomial",
  movingAvg: "trailingMovingAverage",
} as const;

export const SUBTOTAL_FUNCTION_CONVERSION_MAP: Record<number, string> = {
  "1": "AVERAGE",
  "2": "COUNT",
  "3": "COUNTA",
  "4": "MAX",
  "5": "MIN",
  "6": "PRODUCT",
  "7": "STDEV",
  "8": "STDEVP",
  "9": "SUM",
  "10": "VAR",
  "11": "VARP",
  "101": "AVERAGE",
  "102": "COUNT",
  "103": "COUNTA",
  "104": "MAX",
  "105": "MIN",
  "106": "PRODUCT",
  "107": "STDEV",
  "108": "STDEVP",
  "109": "SUM",
  "110": "VAR",
  "111": "VARP",
};

export const XLSX_FORMATS_CONVERSION_MAP: Record<number, string | undefined> = {
  0: "General",
  1: "0",
  2: "0.00",
  3: "#,#00",
  4: "#,##0.00",
  9: "0%",
  10: "0.00%",
  11: undefined,
  12: undefined,
  13: undefined,
  14: "m/d/yyyy",
  15: "m/d/yyyy",
  16: "m/d/yyyy",
  17: "m/d/yyyy",
  18: "hh:mm:ss a",
  19: "hh:mm:ss a",
  20: "hhhh:mm:ss",
  21: "hhhh:mm:ss",
  22: "m/d/yy h:mm",
  37: undefined,
  38: undefined,
  39: undefined,
  40: undefined,
  45: "hhhh:mm:ss",
  46: "hhhh:mm:ss",
  47: "hhhh:mm:ss",
  48: undefined,
  49: "@",
};

export const XLSX_FORMAT_MAP = {
  "0": 1,
  "0.00": 2,
  "#,#00": 3,
  "#,##0.00": 4,
  "0%": 9,
  "0.00%": 10,
  "0.00E+00": 11,
  "# ?/?": 12,
  "# ??/??": 13,
  "mm-dd-yy": 14,
  "d-mm-yy": 15,
  "mm-yy": 16,
  "mmm-yy": 17,
  "h:mm AM/PM": 18,
  "h:mm:ss AM/PM": 19,
  "h:mm": 20,
  "h:mm:ss": 21,
  "m/d/yy h:mm": 22,
  "#,##0 ;(#,##0)": 37,
  "#,##0 ;[Red](#,##0)": 38,
  "#,##0.00;(#,##0.00)": 39,
  "#,##0.00;[Red](#,##0.00)": 40,
  "mm:ss": 45,
  "[h]:mm:ss": 46,
  "mmss.0": 47,
  "##0.0E+0": 48,
  "@": 49,
  "hh:mm:ss a": 19,
};

export const XLSX_INDEXED_COLORS = {
  0: "000000",
  1: "FFFFFF",
  2: "FF0000",
  3: "00FF00",
  4: "0000FF",
  5: "FFFF00",
  6: "FF00FF",
  7: "00FFFF",
  8: "000000",
  9: "FFFFFF",
  10: "FF0000",
  11: "00FF00",
  12: "0000FF",
  13: "FFFF00",
  14: "FF00FF",
  15: "00FFFF",
  16: "800000",
  17: "008000",
  18: "000080",
  19: "808000",
  20: "800080",
  21: "008080",
  22: "C0C0C0",
  23: "808080",
  24: "9999FF",
  25: "993366",
  26: "FFFFCC",
  27: "CCFFFF",
  28: "660066",
  29: "FF8080",
  30: "0066CC",
  31: "CCCCFF",
  32: "000080",
  33: "FF00FF",
  34: "FFFF00",
  35: "00FFFF",
  36: "800080",
  37: "800000",
  38: "008080",
  39: "0000FF",
  40: "00CCFF",
  41: "CCFFFF",
  42: "CCFFCC",
  43: "FFFF99",
  44: "99CCFF",
  45: "FF99CC",
  46: "CC99FF",
  47: "FFCC99",
  48: "3366FF",
  49: "33CCCC",
  50: "99CC00",
  51: "FFCC00",
  52: "FF9900",
  53: "FF6600",
  54: "666699",
  55: "969696",
  56: "003366",
  57: "339966",
  58: "003300",
  59: "333300",
  60: "993300",
  61: "993366",
  62: "333399",
  63: "333333",
  64: "000000",
  65: "FFFFFF",
};

type MimeExtensionMap = {
  [key in (typeof AllowedImageMimeTypes)[number]]: string;
};

export const IMAGE_MIMETYPE_TO_EXTENSION_MAPPING: MimeExtensionMap = {
  "image/avif": "avif",
  "image/bmp": "bmp",
  "image/gif": "gif",
  "image/vnd.microsoft.icon": "ico",
  "image/jpeg": "jpeg",
  "image/png": "png",
  "image/tiff": "tiff",
  "image/webp": "webp",
} as const;

export const IMAGE_EXTENSION_TO_MIMETYPE_MAPPING: {
  [K in keyof MimeExtensionMap as MimeExtensionMap[K]]: K;
} = {
  avif: "image/avif",
  bmp: "image/bmp",
  gif: "image/gif",
  ico: "image/vnd.microsoft.icon",
  jpeg: "image/jpeg",
  png: "image/png",
  tiff: "image/tiff",
  webp: "image/webp",
  jpg: "image/jpeg",
};

export const XLSX_DV_DECIMAL_OPERATOR_MAPPING = {
  between: "isBetween",
  notBetween: "isNotBetween",
  equal: "isEqual",
  notEqual: "isNotEqual",
  greaterThan: "isGreaterThan",
  greaterThanOrEqual: "isGreaterOrEqualTo",
  lessThan: "isLessThan",
  lessThanOrEqual: "isLessOrEqualTo",
} as const satisfies Record<XLSXDataValidationOperatorType, string>;

export const XLSX_DV_DATE_OPERATOR_TO_DV_TYPE_MAPPING = {
  between: "dateIsBetween",
  notBetween: "dateIsNotBetween",
  equal: "dateIs",
  greaterThan: "dateIsAfter",
  greaterThanOrEqual: "dateIsOnOrAfter",
  lessThan: "dateIsBefore",
  lessThanOrEqual: "dateIsOnOrBefore",
} as const satisfies Record<XLSXDataValidationDateOperatorType, string>;
