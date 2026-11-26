import {
  groupConsecutive,
  isDateTimeFormat,
  isInside,
  isOneDimensional,
  largeMax,
  largeMin,
  positions,
  range,
  union,
  zoneToDimension,
} from "../../helpers";
import {
  CellValueType,
  Command,
  Dimension,
  EvaluatedCell,
  Position,
  Sheet,
  UID,
  Zone,
} from "../../types";
import { HeaderIndex } from "../../types/misc";
import { UIPlugin } from "../ui_plugin";

interface AutomaticSum {
  position: Position;
  zone: Zone;
}

export class AutomaticSumPlugin extends UIPlugin {
  static getters = ["getAutomaticSums"] as const;

  handle(cmd: Command) {
    switch (cmd.type) {
      case "SUM_SELECTION":
        const sheetId = this.getters.getActiveSheetId();
        const { zones, anchor } = this.getters.getSelection();
        for (const zone of zones) {
          const sums = this.getAutomaticSums(sheetId, zone, anchor.cell);
          this.dispatchCellUpdates(sheetId, sums);
        }
        break;
    }
  }

  getAutomaticSums(sheetId: UID, zone: Zone, anchor: Position): AutomaticSum[] {
    return this.shouldFindData(sheetId, zone)
      ? this.sumAdjacentData(sheetId, zone, anchor)
      : this.sumData(sheetId, zone);
  }


  private sumData(sheetId: UID, zone: Zone): AutomaticSum[] {
    const dimensions = this.dimensionsToSum(sheetId, zone);
    const sums = this.sumDimensions(sheetId, zone, dimensions).filter(
      ({ zone }) => !this.getters.isEmpty(sheetId, zone)
    );
    if (dimensions.has("ROW") && dimensions.has("COL")) {
      sums.push(this.sumTotal(zone));
    }
    return sums;
  }

  private sumAdjacentData(sheetId: UID, zone: Zone, anchor: Position): AutomaticSum[] {
    const { col, row } = isInside(anchor.col, anchor.row, zone)
      ? anchor
      : { col: zone.left, row: zone.top };
    const dataZone = this.findAdjacentData(sheetId, col, row);
    if (!dataZone) {
      return [];
    }
    if (
      this.getters.isSingleCellOrMerge(sheetId, zone) ||
      isOneDimensional(union(dataZone, zone))
    ) {
      return [{ position: { col, row }, zone: dataZone }];
    } else {
      return this.sumDimensions(
        sheetId,
        union(dataZone, zone),
        this.transpose(this.dimensionsToSum(sheetId, zone))
      );
    }
  }

  private findAdjacentData(sheetId: UID, col: HeaderIndex, row: HeaderIndex): Zone | undefined {
    const sheet = this.getters.getSheet(sheetId);
    const mainCellPosition = this.getters.getMainCellPosition({ sheetId, col, row });
    const zone = this.findSuitableZoneToSum(sheet, mainCellPosition.col, mainCellPosition.row);
    if (zone) {
      return this.getters.expandZone(sheetId, zone);
    }
    return undefined;
  }

  /**
   * Return the zone to sum if a valid one is found.
   * @see getAutomaticSumZone
   */
  private findSuitableZoneToSum(
    sheet: Sheet,
    col: HeaderIndex,
    row: HeaderIndex
  ): Zone | undefined {
    const topCell = this.getters.getEvaluatedCell({ sheetId: sheet.id, col, row: row - 1 });
    const leftCell = this.getters.getEvaluatedCell({ sheetId: sheet.id, col: col - 1, row });
    if (this.isNumber(leftCell) && !this.isNumber(topCell)) {
      return this.findHorizontalZone(sheet, col, row);
    }
    const verticalZone = this.findVerticalZone(sheet, col, row);
    if (this.isZoneValid(verticalZone)) {
      return verticalZone;
    }
    const horizontalZone = this.findHorizontalZone(sheet, col, row);
    if (this.isZoneValid(horizontalZone)) {
      return horizontalZone;
    }
    return undefined;
  }

  private findVerticalZone(sheet: Sheet, col: HeaderIndex, row: HeaderIndex): Zone {
    const zone: Zone = {
      top: 0,
      bottom: row - 1,
      left: col,
      right: col,
    };
    const top = this.reduceZoneStart(sheet, zone, zone.bottom);
    return { ...zone, top };
  }

  private findHorizontalZone(sheet: Sheet, col: HeaderIndex, row: HeaderIndex): Zone {
    const zone: Zone = {
      top: row,
      bottom: row,
      left: 0,
      right: col - 1,
    };
    const left = this.reduceZoneStart(sheet, zone, zone.right);
    return { ...zone, left };
  }

  /**
   * Reduces a column or row zone to a valid zone for the automatic sum.
   * @see getAutomaticSumZone
   * @param sheet
   * @param zone one dimensional zone (a single row or a single column). The zone is
   *             assumed to start at the beginning of the column (top=0) or the row (left=0)
   * @param end end index of the zone (`bottom` or `right` depending on the dimension)
   * @returns the starting position of the valid zone or Infinity if the zone is not valid.
   */
  private reduceZoneStart(sheet: Sheet, zone: Zone, end: HeaderIndex): number {
    const cells = this.getters.getEvaluatedCellsInZone(sheet.id, zone);
    const cellPositions = range(end, -1, -1);
    const invalidCells = cellPositions.filter(
      (position) => cells[position] && !cells[position].isAutoSummable
    );
    const maxValidPosition = largeMax(invalidCells);
    const numberSequences = groupConsecutive(
      cellPositions.filter((position) => this.isNumber(cells[position]))
    );
    const firstSequence = numberSequences[0] || [];
    if (largeMax(firstSequence) < maxValidPosition) {
      return Infinity;
    }
    return largeMin(firstSequence);
  }

  private shouldFindData(sheetId: UID, zone: Zone): boolean {
    return this.getters.isEmpty(sheetId, zone) || this.getters.isSingleCellOrMerge(sheetId, zone);
  }

  private isNumber(cell: EvaluatedCell): boolean {
    return cell.type === CellValueType.number && !(cell.format && isDateTimeFormat(cell.format));
  }

  private isZoneValid(zone: Zone): boolean {
    return zone.bottom >= zone.top && zone.right >= zone.left;
  }

  private lastColIsEmpty(sheetId: UID, zone: Zone): boolean {
    return this.getters.isEmpty(sheetId, { ...zone, left: zone.right });
  }

  private lastRowIsEmpty(sheetId: UID, zone: Zone): boolean {
    return this.getters.isEmpty(sheetId, { ...zone, top: zone.bottom });
  }

  private dimensionsToSum(sheetId: UID, zone: Zone): Set<Dimension> {
    const dimensions = new Set<Dimension>();
    if (isOneDimensional(zone)) {
      dimensions.add(zoneToDimension(zone).numberOfCols === 1 ? "COL" : "ROW");
      return dimensions;
    }
    if (this.lastColIsEmpty(sheetId, zone)) {
      dimensions.add("ROW");
    }
    if (this.lastRowIsEmpty(sheetId, zone)) {
      dimensions.add("COL");
    }
    if (dimensions.size === 0) {
      dimensions.add("COL");
    }
    return dimensions;
  }

  private sumDimensions(sheetId: UID, zone: Zone, dimensions: Set<Dimension>): AutomaticSum[] {
    return [
      ...(dimensions.has("COL") ? this.sumColumns(zone, sheetId) : []),
      ...(dimensions.has("ROW") ? this.sumRows(zone, sheetId) : []),
    ];
  }

  private sumTotal(zone: Zone): AutomaticSum {
    const { bottom, right } = zone;
    return {
      position: { col: right, row: bottom },
      zone: { ...zone, top: bottom, right: right - 1 },
    };
  }

  private sumColumns(zone: Zone, sheetId: UID): AutomaticSum[] {
    const target = this.nextEmptyRow(sheetId, { ...zone, bottom: zone.bottom - 1 });
    zone = { ...zone, bottom: Math.min(zone.bottom, target.bottom - 1) };
    return positions(target).map((position) => ({
      position,
      zone: { ...zone, right: position.col, left: position.col },
    }));
  }

  private sumRows(zone: Zone, sheetId: UID): AutomaticSum[] {
    const target = this.nextEmptyCol(sheetId, { ...zone, right: zone.right - 1 });
    zone = { ...zone, right: Math.min(zone.right, target.right - 1) };
    return positions(target).map((position) => ({
      position,
      zone: { ...zone, top: position.row, bottom: position.row },
    }));
  }

  private dispatchCellUpdates(sheetId: UID, sums: AutomaticSum[]): void {
    for (const sum of sums) {
      const { col, row } = sum.position;
      this.dispatch("UPDATE_CELL", {
        sheetId,
        col,
        row,
        content: `=SUM(${this.getters.zoneToXC(sheetId, sum.zone)})`,
      });
    }
  }

  private nextEmptyRow(sheetId: UID, zone: Zone): Zone {
    let start: HeaderIndex = zone.bottom + 1;
    const { left, right } = zone;
    while (!this.getters.isEmpty(sheetId, { bottom: start, top: start, left, right })) {
      start++;
    }
    return {
      ...zone,
      top: start,
      bottom: start,
    };
  }

  private nextEmptyCol(sheetId: UID, zone: Zone): Zone {
    let start: HeaderIndex = zone.right + 1;
    const { top, bottom } = zone;
    while (!this.getters.isEmpty(sheetId, { left: start, right: start, top, bottom })) {
      start++;
    }
    return {
      ...zone,
      left: start,
      right: start,
    };
  }

  private transpose(dimensions: Set<Dimension>): Set<Dimension> {
    return new Set(
      [...dimensions.values()].map((dimension) => (dimension === "COL" ? "ROW" : "COL"))
    );
  }
}
