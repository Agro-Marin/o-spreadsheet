import { FunctionResultObject, Lazy } from "../../types";
import {
  DimensionTree,
  DimensionTreeNode,
  PivotCollapsedDomains,
  PivotDomain,
  PivotSortedColumn,
  PivotTableCell,
  PivotTableColumn,
  PivotTableRow,
  PivotVisibilityOptions,
} from "../../types/pivot";
import { deepEquals, lazy } from "../misc";
import { isParentDomain, sortPivotTree } from "./pivot_domain_helpers";
import { parseDimension, toNormalizedPivotValue } from "./pivot_helpers";

interface CollapsiblePivotTableColumn extends PivotTableColumn {
  collapsedHeader?: boolean;
}


export class SpreadsheetPivotTable {
  readonly columns: CollapsiblePivotTableColumn[][];
  rows: PivotTableRow[];
  readonly measures: string[];
  readonly fieldsType: Record<string, string | undefined>;
  readonly maxIndent: number;
  readonly pivotCells: { [key: string]: PivotTableCell[][] } = {};
  private rowTree: Lazy<DimensionTree>;
  private colTree: Lazy<DimensionTree>;

  isSorted = false;

  constructor(
    columns: CollapsiblePivotTableColumn[][],
    rows: PivotTableRow[],
    measures: string[],
    fieldsType: Record<string, string | undefined>,
    collapsedDomains: PivotCollapsedDomains = { COL: [], ROW: [] }
  ) {
    this.measures = measures;
    this.fieldsType = fieldsType;

    if (collapsedDomains.COL.length) {
      columns = this.removeCollapsedColumns(columns, measures, collapsedDomains.COL);
    }
    this.columns = columns.map((cols) => {
      let offset = 1;
      return cols.map((col) => {
        col = { ...col, offset };
        offset += col.width;
        return col;
      });
    });

    this.rows = rows.filter((row) => !this.isParentCollapsed(collapsedDomains.ROW, row));
    this.maxIndent = Math.max(...this.rows.map((row) => row.indent));
    this.rowTree = lazy(() => this.buildRowsTree());
    this.colTree = lazy(() => this.buildColumnsTree());
  }

  private removeCollapsedColumns(
    columns: CollapsiblePivotTableColumn[][],
    measures: string[],
    collapsedDomains: PivotDomain[]
  ) {
    const replaceCollapsedChildrenWithSubTotalColumns = (
      parentCol: CollapsiblePivotTableColumn,
      depth: number
    ) => {
      const parentDomain = this.getDomain(parentCol);
      const cols = columns[depth];
      const startIndex = cols.findIndex((col) => isParentDomain(this.getDomain(col), parentDomain));
      const endIndex = cols.findLastIndex((col) =>
        isParentDomain(this.getDomain(col), parentDomain)
      );
      const isLeaf = depth === columns.length - 1;
      const newColumns = measures.map((measure) => {
        const fields = isLeaf ? [...parentCol.fields, "measure"] : [];
        const values = isLeaf ? [...parentCol.values, measure] : [];
        return { fields, values, width: 1, offset: 0, collapsedHeader: !isLeaf };
      });
      cols.splice(startIndex, endIndex - startIndex + 1, ...newColumns);
    };

    return columns.map((cols, i) => {
      for (const col of cols) {
        if (i >= columns.length - 2) {
          return cols;
        }
        const domain = this.getDomain(col);
        if (!collapsedDomains.some((collapsedDomain) => deepEquals(domain, collapsedDomain))) {
          continue;
        }
        col.width = measures.length;
        for (let depth = i + 1; depth < columns.length; depth++) {
          replaceCollapsedChildrenWithSubTotalColumns(col, depth);
        }
      }
      return cols;
    });
  }

  private isParentCollapsed(collapsedDomains: PivotDomain[], dim: PivotTableRow) {
    const domain = this.getDomain(dim);
    return collapsedDomains.some((collapsedDomain) => isParentDomain(domain, collapsedDomain));
  }

  getNumberOfDataColumns() {
    return this.columns.at(-1)?.length || 0;
  }

  private getSkippedRows(visibilityOptions: PivotVisibilityOptions) {
    const skippedRows: Set<number> = new Set();
    if (!visibilityOptions.displayColumnHeaders) {
      for (let i = 0; i < this.columns.length - 1; i++) {
        skippedRows.add(i);
      }
    }
    if (!visibilityOptions.displayMeasuresRow) {
      skippedRows.add(this.columns.length - 1);
    }
    return skippedRows;
  }

  getPivotCells(
    visibilityOptions: PivotVisibilityOptions = {
      displayColumnHeaders: true,
      displayTotals: true,
      displayMeasuresRow: true,
    }
  ): PivotTableCell[][] {
    const key = JSON.stringify(visibilityOptions);
    if (!this.pivotCells[key]) {
      const { displayTotals } = visibilityOptions;
      const numberOfDataRows = this.rows.length;
      const numberOfDataColumns = this.getNumberOfDataColumns();
      let pivotHeight = this.columns.length + numberOfDataRows;
      let pivotWidth = 1  + numberOfDataColumns;
      if (!displayTotals && numberOfDataRows !== 1) {
        pivotHeight -= 1;
      }
      if (!displayTotals && numberOfDataColumns !== this.measures.length) {
        pivotWidth -= this.measures.length;
      }
      const domainArray: PivotTableCell[][] = [];
      const skippedRows = this.getSkippedRows(visibilityOptions);
      for (let col = 0; col < pivotWidth; col++) {
        domainArray.push([]);
        for (let row = 0; row < pivotHeight; row++) {
          if (skippedRows.has(row)) {
            continue;
          }
          domainArray[col].push(this.getPivotCell(col, row, displayTotals));
        }
      }
      this.pivotCells[key] = domainArray;
    }
    return this.pivotCells[key];
  }

  getRowTree() {
    return this.rowTree();
  }

  getColTree() {
    return this.colTree();
  }

  private isTotalRow(index: number) {
    return this.rows[index].indent !== this.maxIndent;
  }

  private getPivotCell(col: number, row: number, includeTotal = true): PivotTableCell {
    const colHeadersHeight = this.columns.length;
    if (col > 0 && row === colHeadersHeight - 1) {
      const domain = this.getColHeaderDomain(col, row);
      if (!domain) {
        return EMPTY_PIVOT_CELL;
      }
      const measure = domain.at(-1)?.value?.toString() || "";
      return { type: "MEASURE_HEADER", domain: domain.slice(0, -1), measure };
    } else if (row <= colHeadersHeight - 1) {
      const domain = this.getColHeaderDomain(col, row);
      return domain ? { type: "HEADER", domain, dimension: "COL" } : EMPTY_PIVOT_CELL;
    } else if (col === 0) {
      const rowIndex = row - colHeadersHeight;
      const domain = this.getDomain(this.rows[rowIndex]);
      return { type: "HEADER", domain, dimension: "ROW" };
    } else {
      const rowIndex = row - colHeadersHeight;
      if (!includeTotal && this.isTotalRow(rowIndex)) {
        return EMPTY_PIVOT_CELL;
      }
      const domain = [...this.getDomain(this.rows[rowIndex]), ...this.getColDomain(col)];
      const measure = this.getColMeasure(col);
      return { type: "VALUE", domain, measure };
    }
  }

  private getColHeaderDomain(col: number, row: number) {
    if (col === 0) {
      return undefined;
    }
    const pivotCol = this.columns[row].find((pivotCol) => pivotCol.offset === col);
    if (!pivotCol || pivotCol.collapsedHeader) {
      return undefined;
    }
    return this.getDomain(pivotCol);
  }

  private getDomain(dim: PivotTableRow | PivotTableColumn) {
    return dim.fields.map((fieldWithGranularity, i) => {
      if (fieldWithGranularity === "measure") {
        return {
          type: "char",
          field: fieldWithGranularity,
          value: toNormalizedPivotValue({ displayName: "measure", type: "char" }, dim.values[i]),
        };
      } else {
        const { fieldName, granularity } = parseDimension(fieldWithGranularity);
        const type = this.fieldsType[fieldName] || "char";
        return {
          type,
          field: fieldWithGranularity,
          value: toNormalizedPivotValue(
            { displayName: fieldName, type, granularity },
            dim.values[i]
          ),
        };
      }
    });
  }

  private getColDomain(col: number) {
    const domain = this.getColHeaderDomain(col, this.columns.length - 1);
    return domain ? domain.slice(0, -1) : [];
  }

  private getColMeasure(col: number) {
    const domain = this.getColHeaderDomain(col, this.columns.length - 1);
    const measure = domain?.at(-1)?.value;
    if (measure === undefined || measure === null) {
      throw new Error("Measure is missing");
    }
    return measure.toString();
  }

  buildRowsTree(): DimensionTree {
    const tree: DimensionTree = [];
    let depth = 0;
    const treesAtDepth: Record<number, DimensionTree> = {};
    treesAtDepth[0] = tree;
    for (const row of this.rows) {
      if (row.fields.length === 0 || row.values.length === 0) {
        return tree;
      }
      const rowDepth = row.fields.length - 1;
      const fieldWithGranularity = row.fields[rowDepth];
      const { fieldName, granularity } = parseDimension(fieldWithGranularity);
      const type = this.fieldsType[fieldName] ?? "char";
      const value = toNormalizedPivotValue(
        { displayName: fieldName, type, granularity },
        row.values[rowDepth]
      );
      if (rowDepth > depth) {
        depth = rowDepth;
        treesAtDepth[depth] = [];
        const parentNode = treesAtDepth[depth - 1].at(-1);
        if (parentNode) {
          parentNode.children = treesAtDepth[depth];
        }
      }
      depth = rowDepth;
      const node: DimensionTreeNode = {
        value,
        field: row.fields[rowDepth],
        children: [],
        type: this.fieldsType[fieldName] || "char",
        width: 0,
      };
      treesAtDepth[depth].push(node);
    }
    return tree;
  }

  buildColumnsTree(): DimensionTree {
    const tree: DimensionTree = [];
    const columns = this.columns.at(-2) || [];
    const treesAtDepth: Record<number, DimensionTree> = {};
    treesAtDepth[0] = tree;
    for (const leaf of columns) {
      for (let depth = 0; depth < leaf.fields.length; depth++) {
        const fieldWithGranularity = leaf.fields[depth];
        const { fieldName, granularity } = parseDimension(fieldWithGranularity);
        const type = this.fieldsType[fieldName] ?? "char";
        const value = toNormalizedPivotValue(
          { displayName: fieldName, type, granularity },
          leaf.values[depth]
        );
        const node: DimensionTreeNode = {
          value,
          field: leaf.fields[depth],
          children: [],
          width: leaf.width,
          type: this.fieldsType[fieldName] || "char",
        };
        if (treesAtDepth[depth]?.at(-1)?.value !== value) {
          treesAtDepth[depth + 1] = [];
          node.children = treesAtDepth[depth + 1];
          treesAtDepth[depth].push(node);
        }
      }
    }
    return tree;
  }

  export() {
    return {
      cols: this.columns,
      rows: this.rows,
      measures: this.measures,
      fieldsType: this.fieldsType,
    };
  }

  sort(
    measure: string,
    sortedColumn: PivotSortedColumn,
    getValue: (measure: string, domain: PivotDomain) => FunctionResultObject
  ) {
    if (this.isSorted) {
      return;
    }
    const getSortValue = (measure: string, domain: PivotDomain): number => {
      const rawValue = getValue(measure, domain).value;
      return typeof rawValue === "number" ? rawValue : -Infinity;
    };
    const sortColDomain = sortedColumn.domain;

    const sortFn = (rowDomain1: PivotDomain, rowDomain2: PivotDomain) => {
      const value1 = getSortValue(measure, [...rowDomain1, ...sortColDomain]);
      const value2 = getSortValue(measure, [...rowDomain2, ...sortColDomain]);
      return sortedColumn.order === "asc" ? value1 - value2 : value2 - value1;
    };
    const sortedRowTree = sortPivotTree(this.rowTree(), [], sortFn);
    this.rowTree = lazy(sortedRowTree);
    this.rows = [...this.rowTreeToRows(sortedRowTree), this.rows[this.rows.length - 1]];
    this.isSorted = true;
  }

  private rowTreeToRows(tree: DimensionTree, parentRow?: PivotTableRow): PivotTableRow[] {
    return tree.flatMap((node) => {
      const row: PivotTableRow = {
        indent: parentRow ? parentRow.indent + 1 : 1,
        fields: [...(parentRow?.fields || []), node.field],
        values: [...(parentRow?.values || []), node.value],
      };
      return [row, ...this.rowTreeToRows(node.children, row)];
    });
  }

  get numberOfCells() {
    return this.rows.length * this.getNumberOfDataColumns();
  }
}

export const EMPTY_PIVOT_CELL = { type: "EMPTY" } as const;
