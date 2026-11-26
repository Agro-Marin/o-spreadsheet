import { _t } from "../../translation";
import { EvaluationError } from "../../types/errors";
import {
  CommonPivotCoreDefinition,
  PivotCollapsedDomains,
  PivotCoreDimension,
  PivotCoreMeasure,
  PivotCustomGroupedField,
  PivotDimension,
  PivotFields,
  PivotMeasure,
  PivotSortedColumn,
} from "../../types/pivot";
import { isDateOrDatetimeField } from "./pivot_helpers";

export class PivotRuntimeDefinition {
  readonly measures: PivotMeasure[];
  readonly columns: PivotDimension[];
  readonly rows: PivotDimension[];
  readonly sortedColumn?: PivotSortedColumn;
  readonly collapsedDomains?: PivotCollapsedDomains;
  readonly customFields?: Record<string, PivotCustomGroupedField>;

  constructor(definition: CommonPivotCoreDefinition, fields: PivotFields) {
    this.columns = definition.columns.map((dimension) =>
      this.createPivotDimension(fields, dimension)
    );
    this.rows = definition.rows.map((dimension) => this.createPivotDimension(fields, dimension));
    this.measures = definition.measures.map((measure) => this.createMeasure(fields, measure));
    this.sortedColumn = definition.sortedColumn;
    this.collapsedDomains = definition.collapsedDomains;
    this.customFields = definition.customFields;
  }

  getDimension(nameWithGranularity: string): PivotDimension {
    const dimension =
      this.columns.find((d) => d.nameWithGranularity === nameWithGranularity) ||
      this.rows.find((d) => d.nameWithGranularity === nameWithGranularity);
    if (!dimension) {
      throw new EvaluationError(_t("Dimension %s does not exist", nameWithGranularity));
    }
    return dimension;
  }

  getMeasure(id: string): PivotMeasure {
    const measure = this.measures.find((measure) => measure.id === id);
    if (!measure) {
      throw new EvaluationError(_t("Field %s is not a measure", id));
    }
    return measure;
  }

  get invalidAggregatorsForCustomField(): string[] {
    return [];
  }

  private createMeasure(fields: PivotFields, measure: PivotCoreMeasure): PivotMeasure {
    const fieldName = measure.fieldName;
    const field =
      fieldName === "__count"
        ? { name: "__count", string: _t("Count"), type: "integer", aggregator: "sum" }
        : fields[fieldName];
    const aggregator = measure.aggregator;

    let isValid = !!(field || measure.computedBy);
    for (const dimension of [...this.rows, ...this.columns]) {
      const field = fields[dimension.fieldName];
      if (field?.isCustomField && this.invalidAggregatorsForCustomField.includes(aggregator)) {
        isValid = false;
        break;
      }
    }

    return {
      id: measure.id,
      get displayName() {
        return measure.userDefinedName ?? field?.string ?? measure.fieldName;
      },
      userDefinedName: measure.userDefinedName,
      fieldName,
      aggregator,
      type: fieldName === "__count" ? "integer" : field?.type ?? "integer",
      isValid,
      isHidden: measure.isHidden,
      format: measure.format,
      computedBy: measure.computedBy,
      display: measure.display,
    };
  }

  private createPivotDimension(fields: PivotFields, dimension: PivotCoreDimension): PivotDimension {
    const field = fields[dimension.fieldName];
    const type = field?.type ?? "integer";
    const granularity = field && isDateOrDatetimeField(field) ? dimension.granularity : undefined;

    return {
      displayName: field?.string ?? dimension.fieldName,

      nameWithGranularity: dimension.fieldName + (granularity ? `:${granularity}` : ""),

      fieldName: dimension.fieldName,

      granularity,

      type: field?.isCustomField ? "custom" : type,

      order: dimension.order,

      isValid: !!field,
      isCustomField: !!field?.isCustomField,
      customGroups: field?.customGroups,
      parentField: field?.parentField,
    };
  }
}
