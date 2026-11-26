import { toNumber } from "../../../functions/helpers";
import { CellValue, DEFAULT_LOCALE, EvaluatedCell } from "../../../types";
import {
  DimensionTree,
  PivotDimension,
  PivotTableColumn,
  PivotTableRow,
} from "../../../types/pivot";
import { SpreadsheetPivotTable } from "../table_spreadsheet_pivot";
import { SpreadsheetPivotRuntimeDefinition } from "./runtime_definition_spreadsheet_pivot";

export type FieldName = string;
export type FieldValue = Pick<EvaluatedCell, "type" | "format" | "value" | "formattedValue">;

export type DataEntry = Record<FieldName, FieldValue | undefined>;
export type DataEntries = DataEntry[];

export function dataEntriesToSpreadsheetPivotTable(
  dataEntries: DataEntries,
  definition: SpreadsheetPivotRuntimeDefinition,
  mode: "collapsed" | "expanded"
) {
  const measureIds = definition.measures.filter((measure) => !measure.isHidden).map((m) => m.id);
  const columnsTree = dataEntriesToColumnsTree(dataEntries, definition.columns, 0);
  computeWidthOfColumnsNodes(columnsTree, measureIds.length);
  const cols = columnsTreeToColumns(columnsTree, definition);

  const rows = dataEntriesToRows(dataEntries, 0, definition.rows, [], []);
  rows.push({
    fields: [],
    values: [],
    indent: 0,
  });

  const fieldsType: Record<string, string> = {};
  for (const columns of definition.columns) {
    fieldsType[columns.fieldName] = columns.type;
  }
  for (const row of definition.rows) {
    fieldsType[row.fieldName] = row.type;
  }
  const collapsedDomains = mode === "collapsed" ? definition.collapsedDomains : undefined;
  return new SpreadsheetPivotTable(cols, rows, measureIds, fieldsType, collapsedDomains);
}


function dataEntriesToRows(
  dataEntries: DataEntries,
  index: number,
  rows: PivotDimension[],
  fields: string[],
  values: CellValue[]
): PivotTableRow[] {
  if (index >= rows.length) {
    return [];
  }
  const row = rows[index];
  const rowName = row.nameWithGranularity;
  const groups = groupPivotDataEntriesBy(dataEntries, row);
  const orderedKeys = orderDataEntriesKeys(groups, row);
  const pivotTableRows: PivotTableRow[] = [];
  const _fields = fields.concat(rowName);
  for (const value of orderedKeys) {
    const _values = values.concat(value);
    pivotTableRows.push({
      fields: _fields,
      values: _values,
      indent: index + 1,
    });
    const record = groups[value];
    if (record) {
      pivotTableRows.push(...dataEntriesToRows(record, index + 1, rows, _fields, _values));
    }
  }
  return pivotTableRows;
}


function dataEntriesToColumnsTree(
  dataEntries: DataEntries,
  columns: PivotDimension[],
  index: number
): DimensionTree {
  if (index >= columns.length) {
    return [];
  }
  const column = columns[index];
  const colName = columns[index].nameWithGranularity;
  const groups = groupPivotDataEntriesBy(dataEntries, column);
  const orderedKeys = orderDataEntriesKeys(groups, columns[index]);
  return orderedKeys.map((key) => {
    return {
      value: groups[key]?.[0]?.[column.nameWithGranularity]?.value ?? null,
      field: colName,
      children: dataEntriesToColumnsTree(groups[key] || [], columns, index + 1),
      type: column.type,
      width: 0,
    };
  });
}
function computeWidthOfColumnsNodes(tree: DimensionTree, measureCount: number) {
  for (const key in tree) {
    const node = tree[key];
    if (node.children.length === 0) {
      node.width = measureCount;
    } else {
      computeWidthOfColumnsNodes(node.children, measureCount);
      node.width = node.children.reduce((acc, child) => acc + child.width, 0);
    }
  }
}

function columnsTreeToColumns(
  mainTree: DimensionTree,
  definition: SpreadsheetPivotRuntimeDefinition
): PivotTableColumn[][] {
  const columnNames = definition.columns.map((col) => col.nameWithGranularity);
  const height = columnNames.length;
  const measures = definition.measures.filter((measure) => !measure.isHidden);
  const measureCount = measures.length;

  const headers: PivotTableColumn[][] = new Array(height).fill(0).map(() => []);

  function generateTreeHeaders(tree: DimensionTree, rowIndex: number, val: CellValue[]) {
    const row = headers[rowIndex];
    for (const node of tree) {
      const localVal = val.concat([node.value]);
      const cell: PivotTableColumn = {
        fields: columnNames.slice(0, rowIndex + 1),
        values: localVal,
        width: node.width,
        offset: 0,
      };
      row.push(cell);
      if (rowIndex <= height - 1) {
        generateTreeHeaders(node.children, rowIndex + 1, localVal);
      }
    }
  }
  generateTreeHeaders(mainTree, 0, []);
  const hasColGroupBys = columnNames.length > 0;

  const measureRow: PivotTableColumn[] = [];

  if (hasColGroupBys) {
    headers[headers.length - 1].forEach((cell) => {
      measures.forEach((measure) => {
        const measureCell = {
          fields: [...cell.fields, "measure"],
          values: [...cell.values, measure.id],
          width: 1,
          offset: 0,
        };
        measureRow.push(measureCell);
      });
    });
  }
  measures.forEach((measure) => {
    const measureCell = {
      fields: ["measure"],
      values: [measure.id],
      width: 1,
      offset: 0,
    };
    measureRow.push(measureCell);
  });
  headers.push(measureRow);
  if (headers.length === 1) {
    headers.unshift([]);
  }
  headers[headers.length - 2].push({
    fields: [],
    values: [],
    width: measureCount,
    offset: 0,
  });

  return headers;
}


export function groupPivotDataEntriesBy(dataEntries: DataEntries, dimension: PivotDimension) {
  return Object.groupBy(dataEntries, keySelector(dimension));
}

function keySelector(dimension: PivotDimension): (item: DataEntry, index: number) => string {
  const name = dimension.nameWithGranularity;
  return (item) => {
    return `${item[name]?.value ?? null}`;
  };
}

export function orderDataEntriesKeys(
  groups: Partial<Record<string, DataEntries>>,
  dimension: PivotDimension
): string[] {
  const order = dimension.order;
  const othersGroup = dimension.customGroups?.find((group) => group.isOtherGroup);
  if (!order && !othersGroup) {
    return Object.keys(groups);
  }

  return Object.keys(groups).sort((a: string, b: string) => {
    if (othersGroup && a === othersGroup.name) {
      return 1;
    }
    if (othersGroup && b === othersGroup.name) {
      return -1;
    }
    return order ? compareDimensionValues(dimension, a, b) : 0;
  });
}

function compareDimensionValues(dimension: PivotDimension, a: string, b: string): number {
  if (a === "null") {
    return dimension.order === "asc" ? 1 : -1;
  }
  if (b === "null") {
    return dimension.order === "asc" ? -1 : 1;
  }
  if (dimension.type === "integer" || dimension.type === "datetime") {
    return dimension.order === "asc"
      ? toNumber(a, DEFAULT_LOCALE) - toNumber(b, DEFAULT_LOCALE)
      : toNumber(b, DEFAULT_LOCALE) - toNumber(a, DEFAULT_LOCALE);
  }
  return dimension.order === "asc" ? a.localeCompare(b) : b.localeCompare(a);
}
