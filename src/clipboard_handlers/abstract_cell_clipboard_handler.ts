import { recomputeZones } from "../helpers";
import { getPasteZones } from "../helpers/clipboard/clipboard_helpers";
import {
  ClipboardCellData,
  ClipboardCopyOptions,
  ClipboardOptions,
  HeaderIndex,
  UID,
  Zone,
} from "../types";
import { ClipboardHandler } from "./abstract_clipboard_handler";

export class AbstractCellClipboardHandler<T, T1> extends ClipboardHandler<T> {
  copy(
    data: ClipboardCellData,
    isCutOperation: boolean,
    mode: ClipboardCopyOptions = "copyPaste"
  ): T | undefined {
    return;
  }

  pasteFromCopy(sheetId: UID, target: Zone[], content: T1[][], options?: ClipboardOptions) {
    if (target.length === 1) {
      for (const zone of getPasteZones(target, content)) {
        this.pasteZone(sheetId, zone.left, zone.top, content, options);
      }
    } else {
      for (const zone of recomputeZones(target)) {
        for (let col = zone.left; col <= zone.right; col++) {
          for (let row = zone.top; row <= zone.bottom; row++) {
            this.pasteZone(sheetId, col, row, content, options);
          }
        }
      }
    }
  }

  protected pasteZone(
    sheetId: UID,
    col: HeaderIndex,
    row: HeaderIndex,
    data: T1[][],
    clipboardOptions?: ClipboardOptions
  ) {}
}
