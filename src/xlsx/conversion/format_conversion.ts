import { formatValue } from "../../helpers";
import { DEFAULT_LOCALE } from "../../types";
import { XLSXNumFormat } from "../../types/xlsx";
import { WarningTypes, XLSXImportWarningManager } from "../helpers/xlsx_parser_error_manager";
import { XLSX_FORMATS_CONVERSION_MAP } from "./conversion_maps";

const XLSX_DATE_FORMAT_REGEX = /^(yy|yyyy|m{1,5}|d{1,4}|h{1,2}|s{1,2}|am\/pm|a\/m|\s|-|\/|\.|:)+$/i;

export function convertXlsxFormat(
  numFmtId: number,
  formats: XLSXNumFormat[],
  warningManager: XLSXImportWarningManager
): string | undefined {
  const format =
    XLSX_FORMATS_CONVERSION_MAP[numFmtId] || formats.find((f) => f.id === numFmtId)?.format;

  if (format === "General") {
    return undefined;
  }
  if (format) {
    try {
      let convertedFormat = format.replace(/\[(.*)-[A-Z0-9]{3}\]/g, "[$1]");
      convertedFormat = convertedFormat.replace(/\[\$\]/g, "");

      convertedFormat = convertedFormat.replace(/_.{1}/g, "");
      convertedFormat = convertedFormat.replace(/\*.{1}/g, "");

      if (isXlsxDateFormat(convertedFormat)) {
        convertedFormat = convertDateFormat(convertedFormat);
      }

      if (isFormatSupported(convertedFormat)) {
        return convertedFormat;
      }
    } catch (e) {}
  }

  warningManager.generateNotSupportedWarning(
    WarningTypes.NumFmtIdNotSupported,
    format || `nmFmtId ${numFmtId}`
  );
  return undefined;
}

function isFormatSupported(format: string): boolean {
  try {
    formatValue(0, { format, locale: DEFAULT_LOCALE });
    return true;
  } catch (e) {
    return false;
  }
}

function isXlsxDateFormat(format: string): boolean {
  return XLSX_DATE_FORMAT_REGEX.test(format);
}

function convertDateFormat(format: string): string {

  format = format.toLowerCase();
  format = format.replace(/mmmmm/g, "mmm");
  format = format.replace(/am\/pm|a\/m/g, "a");
  format = format.replace(/hhhh/g, "hh");
  format = format.replace(/\bh\b/g, "hh");

  return format;
}
