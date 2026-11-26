import { isZoneInside, positionToZone, zoneToXc } from "../helpers";
import { _t } from "../translation";
import { EvalContext, FunctionResultObject, Getters, Maybe, Range, UID } from "../types";
import { CircularDependencyError, EvaluationError, InvalidReferenceError } from "../types/errors";
import { PivotCoreMeasure } from "../types/pivot";

export function getPivotId(pivotFormulaId: string, getters: Getters) {
  const pivotId = getters.getPivotId(pivotFormulaId);
  if (!pivotId) {
    throw new EvaluationError(_t('There is no pivot with id "%s"', pivotFormulaId));
  }
  return pivotId;
}

export function assertMeasureExist(pivotId: UID, measure: string, getters: Getters) {
  const { measures } = getters.getPivotCoreDefinition(pivotId);
  if (!measures.find((m) => m.id === measure)) {
    const validMeasures = `(${measures.map((m) => m.id).join(", ")})`;
    throw new EvaluationError(
      _t(
        "The argument %s is not a valid measure. Here are the measures: %s",
        measure,
        validMeasures
      )
    );
  }
}

export function assertDomainLength(domain: Maybe<FunctionResultObject>[]) {
  if (domain.length % 2 !== 0) {
    throw new EvaluationError(_t("Function PIVOT takes an even number of arguments."));
  }
}

export function addPivotDependencies(
  evalContext: EvalContext,
  pivotId: UID,
  forMeasures: PivotCoreMeasure[]
) {
  const dependencies: Range[] = [];
  const coreDefinition = evalContext.getters.getPivotCoreDefinition(pivotId);

  if (coreDefinition.type === "SPREADSHEET" && coreDefinition.dataSet) {
    const { sheetId, zone } = coreDefinition.dataSet;
    const xc = zoneToXc(zone);
    const range = evalContext.getters.getRangeFromSheetXC(sheetId, xc);
    if (range === undefined || range.invalidXc || range.invalidSheetName) {
      throw new InvalidReferenceError();
    }
    if (
      evalContext.__originCellPosition &&
      range.sheetId === evalContext.__originSheetId &&
      isZoneInside(positionToZone(evalContext.__originCellPosition), zone)
    ) {
      throw new CircularDependencyError();
    }
    dependencies.push(range);
  }

  for (const measure of forMeasures) {
    if (measure.computedBy) {
      dependencies.push(...evalContext.getters.getMeasureFullDependencies(pivotId, measure));
    }
  }
  const originPosition = evalContext.__originCellPosition;
  if (originPosition && dependencies.length) {
    evalContext.updateDependencies?.(originPosition);
    evalContext.addDependencies?.(originPosition, dependencies);
  }
}
