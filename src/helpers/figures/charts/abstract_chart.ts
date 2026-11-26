import {
  CommandResult,
  CoreGetters,
  Getters,
  Range,
  RangeAdapter,
  RangeAdapterFunctions,
  UID,
} from "../../../types";
import {
  ChartCreationContext,
  ChartDefinition,
  ChartType,
  DataSet,
  ExcelChartDataset,
  ExcelChartDefinition,
  TitleDesign,
} from "../../../types/chart/chart";
import { CellErrorType } from "../../../types/errors";
import { Validator } from "../../../types/validator";
import { toExcelDataset, toExcelLabelRange } from "./chart_common";

export abstract class AbstractChart {
  readonly sheetId: UID;
  readonly title: TitleDesign;
  abstract readonly type: ChartType;
  protected readonly getters: CoreGetters;
  readonly humanize: boolean;

  constructor(definition: ChartDefinition, sheetId: UID, getters: CoreGetters) {
    this.title = definition.title;
    this.sheetId = sheetId;
    this.getters = getters;
    this.humanize = definition.humanize ?? true;
  }

  static validateChartDefinition(
    validator: Validator,
    definition: ChartDefinition
  ): CommandResult | CommandResult[] {
    throw new Error("This method should be implemented by sub class");
  }

  static transformDefinition(
    chartSheetId: UID,
    definition: ChartDefinition,
    applyChange: RangeAdapter
  ): ChartDefinition {
    throw new Error("This method should be implemented by sub class");
  }

  static getDefinitionFromContextCreation(context: ChartCreationContext): ChartDefinition {
    throw new Error("This method should be implemented by sub class");
  }

  abstract getDefinition(): ChartDefinition;

  abstract getDefinitionForExcel(getters: Getters): ExcelChartDefinition | undefined;

  abstract updateRanges(rangeAdapters: RangeAdapterFunctions): AbstractChart;

  abstract duplicateInDuplicatedSheet(newSheetId: UID): AbstractChart;

  abstract copyInSheetId(sheetId: UID): AbstractChart;

  abstract getContextCreation(): ChartCreationContext;

  protected getCommonDataSetAttributesForExcel(
    labelRange: Range | undefined,
    dataSets: DataSet[],
    shouldRemoveFirstLabel: boolean
  ) {
    const excelDataSets: ExcelChartDataset[] = dataSets
      .map((ds: DataSet) => toExcelDataset(this.getters, ds))
      .filter((ds) => ds.range !== "" && ds.range !== CellErrorType.InvalidReference);
    const excelLabelRange = toExcelLabelRange(this.getters, labelRange, shouldRemoveFirstLabel);
    return {
      dataSets: excelDataSets,
      labelRange: excelLabelRange,
    };
  }
}
