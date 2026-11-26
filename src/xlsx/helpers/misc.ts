import { tokenize } from "../../formulas/tokenizer";
import { Dimension, ExcelHeaderData, ExcelSheetData } from "../../types";

export function getRelativePath(from: string, to: string): string {
  const fromPathParts = from.split("/");
  const toPathParts = to.split("/");

  let relPath = "";
  let startIndex = 0;
  for (let i = 0; i < fromPathParts.length - 1; i++) {
    if (fromPathParts[i] === toPathParts[i]) {
      startIndex++;
    } else {
      relPath += "../";
    }
  }
  relPath += toPathParts.slice(startIndex).join("/");

  return relPath;
}

export function arrayToObject<T>(array: T[], indexOffset = 0): { [key: number]: T } {
  const obj = {};
  for (let i = 0; i < array.length; i++) {
    if (array[i]) {
      obj[i + indexOffset] = array[i];
    }
  }
  return obj;
}

export function objectToArray<T>(obj: { [key: number]: T }): T[] {
  const arr: T[] = [];
  for (const key of Object.keys(obj).map(Number)) {
    arr[key] = obj[key];
  }
  return arr;
}

export function fixXlsxUnicode(str: string): string {
  return str.replace(/_x([0-9a-zA-Z]{4})_/g, (match, code) => {
    return String.fromCharCode(parseInt(code, 16));
  });
}

export function getSheetDataHeader(
  sheetData: ExcelSheetData,
  dimension: Dimension,
  index: number
): ExcelHeaderData {
  if (dimension === "COL") {
    if (!sheetData.cols[index]) {
      sheetData.cols[index] = {};
    }
    return sheetData.cols[index];
  }
  if (!sheetData.rows[index]) {
    sheetData.rows[index] = {};
  }
  return sheetData.rows[index];
}

export function prefixFormulaWithEqual(formula: string): string {
  if (formula[0] === "=") {
    return formula;
  }
  const tokens = tokenize(formula);
  return tokens.length === 1 && tokens[0].type !== "REFERENCE" ? formula : "=" + formula;
}
