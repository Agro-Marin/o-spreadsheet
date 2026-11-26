import {
  changeDecimalPlaces,
  createDefaultFormat,
  isDateTimeFormat,
  positions,
  positionToZone,
  recomputeZones,
} from "../../helpers";
import {
  CellPosition,
  CellValueType,
  Command,
  Format,
  PivotTableCell,
  PivotValueCell,
  Position,
  SetDecimalStep,
  UID,
  Zone,
} from "../../types/index";
import { UIPlugin } from "../ui_plugin";

export class FormatPlugin extends UIPlugin {

  handle(cmd: Command) {
    switch (cmd.type) {
      case "SET_DECIMAL":
        this.setDecimal(cmd.sheetId, cmd.target, cmd.step);
        break;
      case "SET_FORMATTING_WITH_PIVOT": {
        this.setContextualFormat(cmd.sheetId, cmd.target, cmd.format);
        break;
      }
    }
  }

  private setContextualFormat(sheetId: UID, zones: Zone[], format: Format) {
    const measurePositions: CellPosition[] = [];
    const measuresByPivotId: Record<string, Set<string>> = {};
    for (const zone of recomputeZones(zones)) {
      for (let col = zone.left; col <= zone.right; col++) {
        for (let row = zone.top; row <= zone.bottom; row++) {
          const position = { sheetId, col, row };
          const pivotCell = this.getters.getPivotCellFromPosition(position);
          if (this.isSpilledPivotValueFormula(position, pivotCell)) {
            measurePositions.push(position);
            const pivotId = this.getters.getPivotIdFromPosition(position) || "";
            measuresByPivotId[pivotId] ??= new Set();
            measuresByPivotId[pivotId].add(pivotCell.measure);
          }
        }
      }
    }
    const measureZones = recomputeZones(measurePositions.map(positionToZone));
    for (const pivotId in measuresByPivotId) {
      const measures = measuresByPivotId[pivotId];
      const pivotDefinition = this.getters.getPivotCoreDefinition(pivotId);
      this.dispatch("UPDATE_PIVOT", {
        pivotId,
        pivot: {
          ...pivotDefinition,
          measures: pivotDefinition.measures.map((measure) => {
            if (measures.has(measure.id)) {
              return { ...measure, format };
            }
            return measure;
          }),
        },
      });
    }
    this.dispatch("SET_FORMATTING", {
      sheetId,
      target: measureZones,
      format: "",
    });
    this.dispatch("SET_FORMATTING", {
      sheetId,
      target: recomputeZones(zones, measureZones),
      format,
    });
  }

  private isSpilledPivotValueFormula(
    position: CellPosition,
    pivotCell: PivotTableCell
  ): pivotCell is PivotValueCell {
    const cell = this.getters.getCell(position);
    return pivotCell.type === "VALUE" && !cell?.isFormula;
  }
  private setDecimal(sheetId: UID, zones: Zone[], step: SetDecimalStep) {
    const positionsByFormat: Record<Format, Position[]> = {};
    for (const zone of recomputeZones(zones)) {
      for (const position of positions(zone)) {
        const numberFormat = this.getCellNumberFormat({ sheetId, ...position });
        if (numberFormat !== undefined) {
          const newFormat = changeDecimalPlaces(numberFormat, step);
          positionsByFormat[newFormat] = positionsByFormat[newFormat] || [];
          positionsByFormat[newFormat].push(position);
        }
      }
    }
    for (const newFormat in positionsByFormat) {
      const zones = recomputeZones(
        positionsByFormat[newFormat].map((position) => positionToZone(position))
      );
      this.setContextualFormat(sheetId, zones, newFormat);
    }
  }

  private getCellNumberFormat(position: CellPosition): Format | undefined {
    for (const pos of [position]) {
      const cell = this.getters.getEvaluatedCell(pos);
      if (
        cell.type === CellValueType.number &&
        !(cell.format && isDateTimeFormat(cell.format))
      ) {
        return cell.format || createDefaultFormat(cell.value);
      }
    }
    return undefined;
  }
}
