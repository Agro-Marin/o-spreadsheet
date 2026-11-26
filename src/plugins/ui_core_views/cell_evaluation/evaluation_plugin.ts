import { isExportableToExcel } from "../../../formulas/index";
import { matrixMap } from "../../../functions/helpers";
import { getItemId, positions, toXC } from "../../../helpers/index";
import { CellErrorType } from "../../../types/errors";
import {
  CellPosition,
  CellValue,
  CellValueType,
  Command,
  EvaluatedCell,
  ExcelWorkbookData,
  Format,
  FormattedValue,
  FormulaCell,
  FunctionResultObject,
  GetSymbolValue,
  Matrix,
  Range,
  RangeCompiledFormula,
  UID,
  Zone,
  invalidateDependenciesCommands,
  isMatrix,
} from "../../../types/index";
import { FormulaCellWithDependencies } from "../../core";
import { CoreViewPlugin, CoreViewPluginConfig } from "../../core_view_plugin";
import { CoreViewCommand, invalidateEvaluationCommands } from "./../../../types/commands";
import { Evaluator } from "./evaluator";

//#region























//#endregion
export class EvaluationPlugin extends CoreViewPlugin {
  static getters = [
    "evaluateFormula",
    "evaluateFormulaResult",
    "evaluateCompiledFormula",
    "getCorrespondingFormulaCell",
    "getRangeFormattedValues",
    "getRangeValues",
    "getRangeFormats",
    "getEvaluatedCell",
    "getEvaluatedCells",
    "getEvaluatedCellsInZone",
    "getEvaluatedCellsPositions",
    "getSpreadZone",
    "getArrayFormulaSpreadingOn",
    "isArrayFormulaSpillBlocked",
    "isEmpty",
  ] as const;

  private shouldRebuildDependenciesGraph = true;

  private evaluator: Evaluator;
  private positionsToUpdate: CellPosition[] = [];

  constructor(config: CoreViewPluginConfig) {
    super(config);
    this.evaluator = new Evaluator(config.custom, this.getters);
  }


  beforeHandle(cmd: Command) {
    if (
      invalidateEvaluationCommands.has(cmd.type) ||
      invalidateDependenciesCommands.has(cmd.type)
    ) {
      this.shouldRebuildDependenciesGraph = true;
    }
  }

  handle(cmd: CoreViewCommand) {
    switch (cmd.type) {
      case "UPDATE_CELL":
        if (!("content" in cmd || "format" in cmd) || this.shouldRebuildDependenciesGraph) {
          return;
        }
        const position = { sheetId: cmd.sheetId, row: cmd.row, col: cmd.col };
        this.positionsToUpdate.push(position);

        if ("content" in cmd) {
          this.evaluator.updateDependencies(position);
        }
        break;
      case "EVALUATE_CELLS":
        if (cmd.cellIds) {
          for (let i = 0; i < cmd.cellIds.length; i++) {
            this.positionsToUpdate.push(this.getters.getCellPosition(cmd.cellIds[i]));
          }
        } else {
          this.evaluator.evaluateAllCells();
        }
        break;
    }
  }

  finalize() {
    if (this.shouldRebuildDependenciesGraph) {
      this.evaluator.buildDependencyGraph();
      this.evaluator.evaluateAllCells();
      this.shouldRebuildDependenciesGraph = false;
    } else if (this.positionsToUpdate.length) {
      this.evaluator.evaluateCells(this.positionsToUpdate);
    }
    this.positionsToUpdate = [];
  }


  evaluateFormula(
    sheetId: UID,
    formulaString: string,
    cellPosition?: CellPosition
  ): CellValue | Matrix<CellValue> {
    const result = this.evaluateFormulaResult(sheetId, formulaString, cellPosition);
    if (isMatrix(result)) {
      return matrixMap(result, (cell) => cell.value);
    }
    return result.value;
  }

  evaluateFormulaResult(
    sheetId: UID,
    formulaString: string,
    cellPosition?: CellPosition
  ): Matrix<FunctionResultObject> | FunctionResultObject {
    return this.evaluator.evaluateFormulaResult(sheetId, formulaString, cellPosition);
  }

  evaluateCompiledFormula(
    sheetId: UID,
    compiledFormula: RangeCompiledFormula,
    getSymbolValue: GetSymbolValue
  ): FunctionResultObject | Matrix<FunctionResultObject> {
    return this.evaluator.evaluateCompiledFormula(sheetId, compiledFormula, getSymbolValue);
  }

  getRangeFormattedValues(range: Range): FormattedValue[] {
    const sheet = this.getters.tryGetSheet(range.sheetId);
    if (sheet === undefined) {
      return [];
    }
    return this.mapVisiblePositions(range, (p) => this.getters.getEvaluatedCell(p).formattedValue);
  }

  getRangeValues(range: Range): CellValue[] {
    const sheet = this.getters.tryGetSheet(range.sheetId);
    if (sheet === undefined) {
      return [];
    }
    return this.mapVisiblePositions(range, (p) => this.getters.getEvaluatedCell(p).value);
  }

  getRangeFormats(range: Range): (Format | undefined)[] {
    const sheet = this.getters.tryGetSheet(range.sheetId);
    if (sheet === undefined) {
      return [];
    }
    return this.getters.getEvaluatedCellsInZone(sheet.id, range.zone).map((cell) => cell.format);
  }

  getEvaluatedCell(position: CellPosition): EvaluatedCell {
    return this.evaluator.getEvaluatedCell(position);
  }

  getEvaluatedCells(sheetId: UID): EvaluatedCell[] {
    return this.evaluator
      .getEvaluatedPositionsInSheet(sheetId)
      .map((position) => this.getEvaluatedCell(position));
  }

  getEvaluatedCellsPositions(sheetId: UID): CellPosition[] {
    return this.evaluator.getEvaluatedPositionsInSheet(sheetId);
  }

  getEvaluatedCellsInZone(sheetId: UID, zone: Zone): EvaluatedCell[] {
    return positions(zone).map(({ col, row }) =>
      this.getters.getEvaluatedCell({ sheetId, col, row })
    );
  }

  getSpreadZone(position: CellPosition, options = { ignoreSpillError: false }): Zone | undefined {
    return this.evaluator.getSpreadZone(position, options);
  }

  getArrayFormulaSpreadingOn(position: CellPosition): CellPosition | undefined {
    return this.evaluator.getArrayFormulaSpreadingOn(position);
  }

  isArrayFormulaSpillBlocked(position: CellPosition): boolean {
    return this.evaluator.isArrayFormulaSpillBlocked(position);
  }

  isEmpty(sheetId: UID, zone: Zone): boolean {
    return positions(zone)
      .map(({ col, row }) => this.getEvaluatedCell({ sheetId, col, row }))
      .every((cell) => cell.type === CellValueType.empty);
  }

  /**
   * Maps the visible positions of a range  according to a provided callback
   * @param range - the range we filter out
   * @param evaluationCallback - the callback applied to the filtered positions
   * @returns the values filtered (ie we keep only the not hidden values)
   */
  private mapVisiblePositions<T>(range: Range, evaluationCallback: (p: CellPosition) => T): T[] {
    const { sheetId, zone } = range;
    const xcPositions = positions(zone);
    return xcPositions.reduce((acc, position) => {
      const { col, row } = position;
      if (!this.getters.isColHidden(sheetId, col) && !this.getters.isRowHidden(sheetId, row)) {
        acc.push(evaluationCallback({ sheetId, ...position }));
      }
      return acc;
    }, [] as T[]);
  }


  exportForExcel(data: ExcelWorkbookData) {
    for (const sheet of data.sheets) {
      sheet.cellValues = {};
      sheet.formulaSpillRanges = {};
    }
    for (const position of this.evaluator.getEvaluatedPositions()) {
      const evaluatedCell = this.evaluator.getEvaluatedCell(position);

      const xc = toXC(position.col, position.row);
      const value = evaluatedCell.value;
      let isFormula = false;
      let newContent: string | undefined = undefined;
      let isExported: boolean = true;

      const exportedSheetData = data.sheets.find((sheet) => sheet.id === position.sheetId)!;

      const formulaCell = this.getCorrespondingFormulaCell(position);
      if (formulaCell) {
        const cell = this.getters.getCell(position);
        isExported = isExportableToExcel(formulaCell.compiledFormula.tokens);
        isFormula = isExported && cell?.content === formulaCell.content;

        // If the cell contains a non-exported formula and that is evaluates to
        if (!isExported && value !== "") {
          newContent = (value ?? "").toString();
          const newFormat = evaluatedCell.format;
          if (newFormat) {
            const newFormatId = getItemId<Format>(newFormat, data.formats);
            exportedSheetData.formats[xc] = newFormatId;
          }
        }
      }

      const exportedCellData = exportedSheetData.cells[xc];

      let content: string | undefined;
      if (isExported && isFormula && formulaCell instanceof FormulaCellWithDependencies) {
        content = formulaCell.contentWithFixedReferences;
      } else {
        content = !isExported ? newContent : exportedCellData;
      }
      exportedSheetData.cells[xc] = content;
      exportedSheetData.cellValues[xc] = value === CellErrorType.BadExpression ? undefined : value;
      const spillZone = this.getSpreadZone(position);
      if (spillZone) {
        exportedSheetData.formulaSpillRanges[xc] = this.getters.getRangeString(
          this.getters.getRangeFromZone(position.sheetId, spillZone),
          position.sheetId
        );
      }
    }
  }

  getCorrespondingFormulaCell(position: CellPosition): FormulaCell | undefined {
    const cell = this.getters.getCell(position);

    if (cell && cell.isFormula) {
      return cell.compiledFormula.isBadExpression ? undefined : cell;
    } else if (cell && cell.content) {
      return undefined;
    }

    const spreadingFormulaPosition = this.getArrayFormulaSpreadingOn(position);

    if (spreadingFormulaPosition === undefined) {
      return undefined;
    }

    const spreadingFormulaCell = this.getters.getCell(spreadingFormulaPosition);

    if (spreadingFormulaCell?.isFormula) {
      return spreadingFormulaCell;
    }
    return undefined;
  }
}
