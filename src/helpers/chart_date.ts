import type { TimeScaleOptions } from "chart.js";
import { largeMax, largeMin, parseDateTime } from ".";
import { Alias, DeepPartial, Format, Locale } from "../types";


type LuxonFormat = string & Alias;
type TimeUnit = "year" | "month" | "day" | "hour" | "minute" | "second";

const UNIT_LENGTH: Record<TimeUnit, number> = {
  second: 1000,
  minute: 1000 * 60,
  hour: 1000 * 3600,
  day: 1000 * 3600 * 24,
  month: 1000 * 3600 * 24 * 30,
  year: 1000 * 3600 * 24 * 365,
};

const Milliseconds = {
  inSeconds: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.second);
  },
  inMinutes: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.minute);
  },
  inHours: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.hour);
  },
  inDays: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.day);
  },
  inMonths: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.month);
  },
  inYears: function (milliseconds: number) {
    return Math.floor(milliseconds / UNIT_LENGTH.year);
  },
};

export const timeFormatLuxonCompatible =
  /^((d|dd|m|mm|yyyy|yy|hh|h|ss|a)(-|:|\s|\/))*(d|dd|m|mm|yyyy|yy|hh|h|ss|a)$/i;

export function getChartTimeOptions(
  labels: string[],
  labelFormat: Format,
  locale: Locale
): DeepPartial<TimeScaleOptions["time"]> {
  const luxonFormat = convertDateFormatForLuxon(labelFormat);

  const timeUnit = getBestTimeUnitForScale(labels, luxonFormat, locale);
  const displayFormats = {};
  if (timeUnit) {
    displayFormats[timeUnit] = luxonFormat;
  }

  return {
    parser: luxonFormat,
    displayFormats,
    unit: timeUnit ?? false,
    tooltipFormat: luxonFormat,
  };
}

function convertDateFormatForLuxon(format: Format): LuxonFormat {
  const indexH = format.indexOf("h");
  if (indexH >= 0) {
    format = format.slice(0, indexH).replace(/m/g, "M") + format.slice(indexH);
  } else {
    format = format.replace(/m/g, "M");
  }

  if (!format.includes("a")) {
    format = format.replace(/h/g, "H");
  }

  return format;
}

function getFormatMinDisplayUnit(format: LuxonFormat): TimeUnit {
  if (format.includes("s")) {
    return "second";
  } else if (format.includes("m")) {
    return "minute";
  } else if (format.includes("h") || format.includes("H")) {
    return "hour";
  } else if (format.includes("d")) {
    return "day";
  } else if (format.includes("M")) {
    return "month";
  }
  return "year";
}

function getBestTimeUnitForScale(
  labels: string[],
  format: LuxonFormat,
  locale: Locale
): TimeUnit | undefined {
  const labelDates = labels.map((label) => parseDateTime(label, locale)?.jsDate);
  if (labelDates.some((date) => date === undefined) || labels.length < 2) {
    return undefined;
  }
  const labelsTimestamps = labelDates.map((date) => date!.getTime());
  const period = largeMax(labelsTimestamps) - largeMin(labelsTimestamps);

  const minUnit = getFormatMinDisplayUnit(format);

  if (UNIT_LENGTH.second >= UNIT_LENGTH[minUnit] && Milliseconds.inSeconds(period) < 180) {
    return "second";
  } else if (UNIT_LENGTH.minute >= UNIT_LENGTH[minUnit] && Milliseconds.inMinutes(period) < 180) {
    return "minute";
  } else if (UNIT_LENGTH.hour >= UNIT_LENGTH[minUnit] && Milliseconds.inHours(period) < 96) {
    return "hour";
  } else if (UNIT_LENGTH.day >= UNIT_LENGTH[minUnit] && Milliseconds.inDays(period) < 90) {
    return "day";
  } else if (UNIT_LENGTH.month >= UNIT_LENGTH[minUnit] && Milliseconds.inMonths(period) < 36) {
    return "month";
  }
  return "year";
}
