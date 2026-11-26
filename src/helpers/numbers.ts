import { Locale } from "../types";
import { escapeRegExp, memoize } from "./misc";

export const getFormulaNumberRegex = memoize(function getFormulaNumberRegex(
  decimalSeparator: string
) {
  decimalSeparator = escapeRegExp(decimalSeparator);
  return new RegExp(
    `(?:^-?\\d+(?:${decimalSeparator}?\\d*(?:e(\\+|-)?\\d+)?)?|^-?${decimalSeparator}\\d+)(?!\\w|!)`
  );
});

const getNumberRegex = memoize(function getNumberRegex(locale: Locale) {
  const decimalSeparator = escapeRegExp(locale.decimalSeparator);
  const thousandsSeparator = escapeRegExp(locale.thousandsSeparator || "");

  const pIntegerAndDecimals = `(?:\\d+(?:${thousandsSeparator}\\d{3,})*(?:${decimalSeparator}\\d*)?)`;
  const pOnlyDecimals = `(?:${decimalSeparator}\\d+)`;
  const pScientificFormat = "(?:e(?:\\+|-)?\\d+)?";
  const pPercentFormat = "(?:\\s*%)?";
  const pNumber =
    "(?:\\s*" +
    pIntegerAndDecimals +
    "|" +
    pOnlyDecimals +
    ")" +
    pScientificFormat +
    pPercentFormat;
  const pMinus = "(?:\\s*-)?";
  const pCurrencyFormat = "(?:\\s*[\\$€])?";

  const p1 = pMinus + pCurrencyFormat + pNumber;
  const p2 = pMinus + pNumber + pCurrencyFormat;
  const p3 = pCurrencyFormat + pMinus + pNumber;

  const pNumberExp = "^(?:(?:" + [p1, p2, p3].join(")|(?:") + "))$";

  return new RegExp(pNumberExp, "i");
});

export function isNumber(value: string | undefined, locale: Locale): boolean {
  if (!value) {
    return false;
  }
  return getNumberRegex(locale).test(value.trim());
}

const getInvaluableSymbolsRegexp = memoize(function getInvaluableSymbolsRegexp(locale: Locale) {
  return new RegExp(`[\$€${escapeRegExp(locale.thousandsSeparator || "")}]`, "g");
});
export function parseNumber(str: string, locale: Locale): number {
  str = str.replace(getInvaluableSymbolsRegexp(locale), "");

  if (locale.decimalSeparator !== ".") {
    str = str.replace(locale.decimalSeparator, ".");
  }
  let n = Number(str);
  if (isNaN(n) && str.includes("%")) {
    n = Number(str.split("%")[0]);
    if (!isNaN(n)) {
      return n / 100;
    }
  }
  return n;
}

export function percentile(values: number[], percent: number, isInclusive: boolean) {
  const sortedValues = [...values].sort((a, b) => a - b);

  let percentIndex = (sortedValues.length + (isInclusive ? -1 : 1)) * percent;
  if (!isInclusive) {
    percentIndex--;
  }
  if (Number.isInteger(percentIndex)) {
    return sortedValues[percentIndex];
  }
  const indexSup = Math.ceil(percentIndex);
  const indexLow = Math.floor(percentIndex);
  return (
    sortedValues[indexSup] * (percentIndex - indexLow) +
    sortedValues[indexLow] * (indexSup - percentIndex)
  );
}
