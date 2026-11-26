import { XLSXColorScheme, XLSXTheme } from "../../types/xlsx";
import { AUTO_COLOR } from "../constants";
import { XlsxBaseExtractor } from "./base_extractor";

export class XlsxMiscExtractor extends XlsxBaseExtractor {
  getTheme(): XLSXTheme {
    const clrScheme = this.mapOnElements(
      { query: "a:clrScheme", parent: this.rootFile.file.xml, children: true },
      (element): XLSXColorScheme => {
        return {
          name: element.tagName,
          value: this.extractChildAttr(element, 0, "val", {
            required: true,
            default: AUTO_COLOR,
          }).asString()!,
          lastClr: this.extractChildAttr(element, 0, "lastClr", {
            default: AUTO_COLOR,
          }).asString(),
        };
      }
    );
    return { clrScheme };
  }

  getSharedStrings(): string[] {
    return this.mapOnElements(
      { parent: this.rootFile.file.xml, query: "si" },
      (ssElement): string => {
        return this.mapOnElements({ parent: ssElement, query: "t" }, (textElement): string => {
          return this.extractTextContent(textElement) || "";
        }).join("");
      }
    );
  }
}
