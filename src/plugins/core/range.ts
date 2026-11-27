import { compile } from "../../formulas";
import { rangeReference, splitReference } from "../../helpers";
import { adaptFormulaStringRanges, adaptStringRange } from "../../helpers/formulas";
import {
  createInvalidRange,
  createRange,
  createRangeFromXc,
  duplicateRangeInDuplicatedSheet,
  getRangeAdapter,
  getRangeString,
  isFullColRange,
  isFullRowRange,
  isZoneValid,
  orderRange,
  recomputeZones,
  unionUnboundedZones,
} from "../../helpers/index";
import { CellErrorType } from "../../types/errors";
import {
  ApplyRangeChange,
  ApplyRangeChangeResult,
  Command,
  CommandHandler,
  CommandResult,
  CoreCommand,
  CoreGetters,
  Dimension,
  Range,
  RangeAdapter,
  RangeAdapterFunctions,
  RangeData,
  RangeProvider,
  RangeStringOptions,
  UID,
  UnboundedZone,
  Zone,
} from "../../types/index";

export class RangeAdapterPlugin implements CommandHandler<CoreCommand> {
  private getters: CoreGetters;
  private providers: Array<RangeProvider["adaptRanges"]> = [];
  private isAdaptingRanges: boolean = false;
  constructor(getters: CoreGetters) {
    this.getters = getters;
  }

  static getters = [
    "copyFormulaStringForSheet",
    "extendRange",
    "getRangeString",
    "getRangeFromSheetXC",
    "createAdaptedRanges",
    "getRangeData",
    "getRangeDataFromXc",
    "getRangeDataFromZone",
    "getRangeFromRangeData",
    "getRangeFromZone",
    "getRangesUnion",
    "recomputeRanges",
    "isRangeValid",
    "removeRangesSheetPrefix",
  ] as const;

  allowDispatch(cmd: CoreCommand): CommandResult {
    if (cmd.type === "MOVE_RANGES") {
      return cmd.target.length === 1 ? CommandResult.Success : CommandResult.InvalidZones;
    }
    return CommandResult.Success;
  }
  beforeHandle(command: Command) {}

  handle(cmd: CoreCommand) {
    if (this.isAdaptingRanges) {
      throw new Error("Plugins cannot dispatch commands during adaptRanges phase");
    }
    const rangeAdapter = getRangeAdapter(cmd);
    if (rangeAdapter) {
      this.executeOnAllRanges(rangeAdapter);
    }
  }

  finalize() {}

  private verifyRangeRemoved(adaptRange: ApplyRangeChange): ApplyRangeChange {
    return (range: Range) => {
      const result: ApplyRangeChangeResult<Range> = adaptRange(range);
      if (result.changeType !== "NONE" && !isZoneValid(result.range.zone)) {
        return { range: result.range, changeType: "REMOVE" };
      }
      return result;
    };
  }

  private executeOnAllRanges(rangeAdapter: RangeAdapter) {
    this.isAdaptingRanges = true;
    const adapterFunctions: RangeAdapterFunctions = {
      applyChange: this.verifyRangeRemoved(rangeAdapter.applyChange),
      adaptRangeString: (defaultSheetId: UID, sheetXC: string) =>
        adaptStringRange(defaultSheetId, sheetXC, rangeAdapter),
      adaptFormulaString: (defaultSheetId: UID, formula: string) =>
        adaptFormulaStringRanges(defaultSheetId, formula, rangeAdapter),
    };
    for (const provider of this.providers) {
      provider(adapterFunctions, rangeAdapter.sheetId, rangeAdapter.sheetName);
    }
    this.isAdaptingRanges = false;
  }

  addRangeProvider(provider: RangeProvider["adaptRanges"]) {
    this.providers.push(provider);
  }

  createAdaptedRanges(ranges: Range[], offsetX: number, offsetY: number, sheetId: UID): Range[] {
    return ranges.map((range) => {
      if (!isZoneValid(range.zone)) {
        return range;
      }
      const copySheetId = range.prefixSheet ? range.sheetId : sheetId;
      const isFullRow = isFullRowRange(range);
      const isFullCol = isFullColRange(range);
      const unboundZone = {
        ...range.unboundedZone,
        left:
          isFullRow && !range.unboundedZone.hasHeader
            ? range.unboundedZone.left
            : range.unboundedZone.left + (range.parts[0].colFixed ? 0 : offsetX),
        right: isFullRow
          ? range.unboundedZone.right
          : range.unboundedZone.right! +
            ((range.parts[1] || range.parts[0]).colFixed ? 0 : offsetX),
        top:
          isFullCol && !range.unboundedZone.hasHeader
            ? range.unboundedZone.top
            : range.unboundedZone.top + (range.parts[0].rowFixed ? 0 : offsetY),
        bottom: isFullCol
          ? range.unboundedZone.bottom
          : range.unboundedZone.bottom! +
            ((range.parts[1] || range.parts[0]).rowFixed ? 0 : offsetY),
      };
      return orderRange(
        createRange(
          { ...range, sheetId: copySheetId, zone: unboundZone },
          this.getters.getSheetSize
        )
      );
    });
  }

  removeRangesSheetPrefix(sheetId: UID, ranges: Range[]): Range[] {
    return ranges.map((range) => {
      if (range.prefixSheet && range.sheetId === sheetId) {
        return { ...range, prefixSheet: false };
      }
      return range;
    });
  }

  extendRange(range: Range, dimension: Dimension, quantity: number): Range {
    const right = dimension === "COL" ? range.zone.right + quantity : range.zone.right;
    const bottom = dimension === "ROW" ? range.zone.bottom + quantity : range.zone.bottom;
    const unboundedZone = {
      left: range.zone.left,
      top: range.zone.top,
      right: isFullRowRange(range) ? undefined : right,
      bottom: isFullColRange(range) ? undefined : bottom,
    };
    return createRange({ ...range, zone: unboundedZone }, this.getters.getSheetSize);
  }

  getRangeFromSheetXC(defaultSheetId: UID, sheetXC: string): Range {
    if (!rangeReference.test(sheetXC) || !this.getters.tryGetSheet(defaultSheetId)) {
      return createInvalidRange(sheetXC);
    }

    const { sheetName } = splitReference(sheetXC);
    const sheetId = this.getters.getSheetIdByName(sheetName) || defaultSheetId;
    const invalidSheetName =
      sheetName && !this.getters.getSheetIdByName(sheetName) ? sheetName : undefined;

    return createRangeFromXc({ xc: sheetXC, sheetId, invalidSheetName }, this.getters.getSheetSize);
  }

  getRangeString(
    range: Range,
    forSheetId: UID,
    options: RangeStringOptions = { useBoundedReference: false, useFixedReference: false }
  ): string {
    if (!range) {
      return CellErrorType.InvalidReference;
    }
    if (range.invalidXc) {
      return range.invalidXc;
    }
    if (!this.getters.tryGetSheet(range.sheetId)) {
      return CellErrorType.InvalidReference;
    }
    return getRangeString(range, forSheetId, this.getters.getSheetName, options);
  }

  getRangeDataFromXc(sheetId: UID, xc: string): RangeData {
    const range = this.getters.getRangeFromSheetXC(sheetId, xc);
    return this.getRangeDataFromZone(range.sheetId, range.unboundedZone);
  }

  getRangeDataFromZone(sheetId: UID, zone: Zone | UnboundedZone): RangeData {
    zone = this.getters.getUnboundedZone(sheetId, zone);
    return { _sheetId: sheetId, _zone: zone };
  }

  getRangeData(range: Range): RangeData {
    return this.getRangeDataFromZone(range.sheetId, range.unboundedZone);
  }

  getRangeFromZone(sheetId: UID, zone: Zone | UnboundedZone): Range {
    return createRange(
      {
        sheetId,
        zone,
        parts: [
          { colFixed: false, rowFixed: false },
          { colFixed: false, rowFixed: false },
        ],
        prefixSheet: false,
      },
      this.getters.getSheetSize
    );
  }

  recomputeRanges(ranges: Range[], rangesToRemove: Range[]): Range[] {
    const zones = ranges.map((range) => range.unboundedZone);
    const zonesToRemove = rangesToRemove.map((range) => range.unboundedZone);
    return recomputeZones(zones, zonesToRemove).map((zone) =>
      this.getRangeFromZone(ranges[0].sheetId, zone)
    );
  }

  getRangeFromRangeData(data: RangeData): Range {
    if (!this.getters.tryGetSheet(data._sheetId)) {
      return createInvalidRange(CellErrorType.InvalidReference);
    }
    const rangeInterface = {
      prefixSheet: false,
      zone: data._zone,
      sheetId: data._sheetId,
      invalidSheetName: undefined,
      parts: [
        { colFixed: false, rowFixed: false },
        { colFixed: false, rowFixed: false },
      ],
    };
    return createRange(rangeInterface, this.getters.getSheetSize);
  }

  isRangeValid(rangeStr: string): boolean {
    if (!rangeStr) {
      return false;
    }
    const { xc, sheetName } = splitReference(rangeStr);
    return (
      xc.match(rangeReference) !== null &&
      (!sheetName || this.getters.getSheetIdByName(sheetName) !== undefined)
    );
  }

  getRangesUnion(ranges: Range[]): Range {
    const zones = ranges.map((range) => range.unboundedZone);
    const unionOfZones = unionUnboundedZones(...zones);
    return this.getRangeFromZone(ranges[0].sheetId, unionOfZones);
  }

  copyFormulaStringForSheet(
    sheetIdFrom: UID,
    sheetIdTo: UID,
    formula: string,
    mode: "keepSameReference" | "moveReference"
  ): string {
    if (!formula.startsWith("=")) {
      return formula;
    }

    const compiledFormula = compile(formula);
    const updatedDependencies = compiledFormula.dependencies.map((dep) => {
      const range = this.getters.getRangeFromSheetXC(sheetIdFrom, dep);
      return mode === "keepSameReference"
        ? range
        : duplicateRangeInDuplicatedSheet(sheetIdFrom, sheetIdTo, range);
    });
    return this.getters.getFormulaString(sheetIdTo, compiledFormula.tokens, updatedDependencies);
  }
}
