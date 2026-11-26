import { PositionMap } from "../../../helpers/cells/position_map";
import { CellPosition, UID, Zone } from "../../../types";
import { SpreadsheetRTree } from "./r_tree";

export class SpreadingRelation {
  private readonly resultsToArrayFormulas = new SpreadsheetRTree<CellPosition>();
  private readonly arrayFormulasToResults: PositionMap<Zone> = new PositionMap();

  searchFormulaPositionsSpreadingOn(sheetId: UID, zone: Zone): CellPosition[] {
    return (
      this.resultsToArrayFormulas.search({ sheetId, zone }).map((node) => node.data) || EMPTY_ARRAY
    );
  }

  getArrayResultZone(formulasPosition: CellPosition): Zone | undefined {
    return this.arrayFormulasToResults.get(formulasPosition);
  }

  removeNode(position: CellPosition) {
    const resultZone = this.arrayFormulasToResults.get(position);
    if (!resultZone) {
      return;
    }
    this.resultsToArrayFormulas.remove({
      boundingBox: { sheetId: position.sheetId, zone: resultZone },
      data: position,
    });
    this.arrayFormulasToResults.delete(position);
  }

  addRelation({
    arrayFormulaPosition,
    resultZone: resultPosition,
  }: {
    arrayFormulaPosition: CellPosition;
    resultZone: Zone;
  }): void {
    this.resultsToArrayFormulas.insert({
      boundingBox: { sheetId: arrayFormulaPosition.sheetId, zone: resultPosition },
      data: arrayFormulaPosition,
    });
    this.arrayFormulasToResults.set(arrayFormulaPosition, resultPosition);
  }

  isArrayFormula(position: CellPosition): boolean {
    return this.arrayFormulasToResults.has(position);
  }
}

const EMPTY_ARRAY = [] as const;
