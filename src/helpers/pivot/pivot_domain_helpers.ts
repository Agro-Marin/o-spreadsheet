import {
  CellValue,
  DimensionTree,
  Pivot,
  PivotColRowDomain,
  PivotDomain,
  PivotNode,
} from "../../types";
import { clip, deepCopy, deepEquals } from "../misc";

export const PREVIOUS_VALUE = "(previous)";
export const NEXT_VALUE = "(next)";

export function getDomainOfParentRow(pivot: Pivot, domain: PivotDomain): PivotDomain {
  const { colDomain, rowDomain } = domainToColRowDomain(pivot, domain);
  return [...colDomain, ...rowDomain.slice(0, rowDomain.length - 1)];
}

export function getDomainOfParentCol(pivot: Pivot, domain: PivotDomain): PivotDomain {
  const { colDomain, rowDomain } = domainToColRowDomain(pivot, domain);
  return [...colDomain.slice(0, colDomain.length - 1), ...rowDomain];
}

export function domainToColRowDomain(pivot: Pivot, domain: PivotDomain): PivotColRowDomain {
  const rowFields = pivot.definition.rows.map((c) => c.nameWithGranularity);
  const rowDomain = domain.filter((node) => rowFields.includes(node.field));
  const columnFields = pivot.definition.columns.map((c) => c.nameWithGranularity);
  const colDomain = domain.filter((node) => columnFields.includes(node.field));
  return { colDomain, rowDomain };
}

export function getDimensionDomain(
  pivot: Pivot,
  dimension: "column" | "row",
  domain: PivotDomain
): PivotDomain {
  return dimension === "column"
    ? domainToColRowDomain(pivot, domain).colDomain
    : domainToColRowDomain(pivot, domain).rowDomain;
}

function getFieldValueInDomain(
  fieldNameWithGranularity: string,
  domain: PivotDomain
): CellValue | undefined {
  const node = domain.find((n) => n.field === fieldNameWithGranularity);
  return node?.value;
}

export function isDomainIsInPivot(pivot: Pivot, domain: PivotDomain) {
  for (const node of domain) {
    if (
      pivot.definition.rows.find((row) => row.nameWithGranularity === node.field) === undefined &&
      pivot.definition.columns.find((col) => col.nameWithGranularity === node.field) === undefined
    ) {
      return false;
    }
  }
  const { rowDomain, colDomain } = domainToColRowDomain(pivot, domain);
  return (
    checkIfDomainInInTree(rowDomain, pivot.getExpandedTableStructure().getRowTree()) &&
    checkIfDomainInInTree(colDomain, pivot.getExpandedTableStructure().getColTree())
  );
}

function checkIfDomainInInTree(domain: PivotDomain, tree: DimensionTree) {
  return walkDomainTree(domain, tree) !== undefined;
}

/**
 * Given a tree of the col/rows of a pivot, and a domain related to those col/rows, return the node of the tree
 * corresponding to the domain.
 *
 * @param domain The domain to find in the tree
 * @param tree The tree to search in7
 * @param stopAtField If provided, the search will stop at the field with this name
 */
function walkDomainTree(
  domain: PivotDomain,
  tree: DimensionTree,
  stopAtField?: string
): DimensionTree | undefined {
  let currentTreeNode = tree;
  for (const node of domain) {
    const child = currentTreeNode.find((n) => n.value === node.value);
    if (!child) {
      return undefined;
    }
    if (child.field === stopAtField) {
      return currentTreeNode;
    }
    currentTreeNode = child.children;
  }
  return currentTreeNode;
}

export function getFieldParentDomain(
  pivot: Pivot,
  parentFieldName: string,
  domain: PivotDomain
): PivotDomain {
  let { rowDomain, colDomain } = domainToColRowDomain(pivot, domain);
  const dimension = getFieldDimensionType(pivot, parentFieldName);

  if (dimension === "row") {
    const index = rowDomain.findIndex((node) => node.field === parentFieldName);
    if (index === -1) {
      return domain;
    }
    rowDomain = rowDomain.slice(0, index + 1);
  } else {
    const index = colDomain.findIndex((node) => node.field === parentFieldName);
    if (index === -1) {
      return domain;
    }
    colDomain = colDomain.slice(0, index + 1);
  }

  return [...rowDomain, ...colDomain];
}

export function replaceFieldValueInDomain(
  domain: PivotDomain,
  fieldNameWithGranularity: string,
  value: CellValue
): PivotDomain {
  domain = deepCopy(domain);
  const node = domain.find((n) => n.field === fieldNameWithGranularity);
  if (!node) {
    return domain;
  }
  node.value = value;
  return domain;
}

export function isFieldInDomain(nameWithGranularity: string, domain: PivotDomain): boolean {
  return domain.some((node) => node.field === nameWithGranularity);
}

export function getFieldDimensionType(pivot: Pivot, nameWithGranularity: string): "row" | "column" {
  const rowFields = pivot.definition.rows.map((c) => c.nameWithGranularity);
  if (rowFields.includes(nameWithGranularity)) {
    return "row";
  }
  const columnFields = pivot.definition.columns.map((c) => c.nameWithGranularity);
  if (columnFields.includes(nameWithGranularity)) {
    return "column";
  }
  throw new Error(`Field ${nameWithGranularity} not found in pivot`);
}

export function getPreviousOrNextValueDomain(
  pivot: Pivot,
  domain: PivotDomain,
  fieldNameWithGranularity: string,
  direction: typeof PREVIOUS_VALUE | typeof NEXT_VALUE
): PivotDomain | undefined {
  const dimension = getFieldDimensionType(pivot, fieldNameWithGranularity);
  const tree =
    dimension === "row"
      ? pivot.getExpandedTableStructure().getRowTree()
      : pivot.getExpandedTableStructure().getColTree();
  const dimDomain = getDimensionDomain(pivot, dimension, domain);

  const currentTreeNode = walkDomainTree(dimDomain, tree, fieldNameWithGranularity);
  const values = currentTreeNode?.map((n) => n.value) ?? [];
  const value = getFieldValueInDomain(fieldNameWithGranularity, domain);
  if (value === undefined) {
    return undefined;
  }

  const valueIndex = values.indexOf(value);
  if (value === undefined || valueIndex === -1) {
    return undefined;
  }

  const offset = direction === PREVIOUS_VALUE ? -1 : 1;
  const newIndex = clip(valueIndex + offset, 0, values.length - 1);
  return replaceFieldValueInDomain(domain, fieldNameWithGranularity, values[newIndex]);
}

export function domainToString(domain: PivotDomain | undefined): string {
  return domain ? domain.map(domainNodeToString).join(", ") : "";
}

export function domainNodeToString(domainNode: PivotNode | undefined): string {
  return domainNode ? `${domainNode.field}=${domainNode.value}` : "";
}

export function getRankingDomainKey(domain: PivotDomain, fieldNameWithGranularity: string): string {
  const index = domain.findIndex((node) => node.field === fieldNameWithGranularity);
  if (index === -1) {
    return "";
  }

  const parent = domain.slice(0, index);
  const lastNode = domain.at(-1)!;
  return domainToString(
    lastNode.field === fieldNameWithGranularity ? parent : [...parent, lastNode]
  );
}

export function getRunningTotalDomainKey(
  domain: PivotDomain,
  fieldNameWithGranularity: string
): string {
  const index = domain.findIndex((node) => node.field === fieldNameWithGranularity);
  if (index === -1) {
    return "";
  }
  return domainToString([...domain.slice(0, index), ...domain.slice(index + 1)]);
}

export function sortPivotTree(
  tree: DimensionTree,
  baseDomain: PivotDomain,
  sortFn: (a: PivotDomain, b: PivotDomain) => number
) {
  const sortedTree = [...tree];
  const domain = [...baseDomain];
  sortedTree.sort((node1, node2) => sortFn([...domain, node1], [...domain, node2]));
  for (const node of tree) {
    const children = sortPivotTree(node.children, [...domain, node], sortFn);
    node.children = children;
  }
  return sortedTree;
}

export function isParentDomain(domain: PivotDomain, parentDomain: PivotDomain) {
  return (
    domain.length > parentDomain.length &&
    parentDomain.every((node, i) => deepEquals(node, domain[i]))
  );
}
