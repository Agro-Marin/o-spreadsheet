import { BoundedRange, UID } from "../../../types";
import { RTreeBoundingBox, RTreeItem, SpreadsheetRTree } from "./r_tree";
import { RangeSet } from "./range_set";

interface RangeSetItem {
  boundingBox: RTreeBoundingBox;
  data: RangeSet;
}

type RTreeRangeItem = RTreeItem<BoundedRange>;

export class DependenciesRTree {
  private readonly rTree: SpreadsheetRTree<RangeSet>;

  constructor(items: RTreeRangeItem[] = []) {
    const compactedBoxes = groupSameBoundingBoxes(items);
    this.rTree = new SpreadsheetRTree(compactedBoxes);
  }

  insert(item: RTreeRangeItem) {
    const data = this.rTree.search(item.boundingBox);
    const itemBoundingBox = item.boundingBox;
    const exactBoundingBox = data.find(
      ({ boundingBox }) =>
        boundingBox.sheetId === itemBoundingBox.sheetId &&
        boundingBox.zone.left === itemBoundingBox.zone.left &&
        boundingBox.zone.top === itemBoundingBox.zone.top &&
        boundingBox.zone.right === itemBoundingBox.zone.right &&
        boundingBox.zone.bottom === itemBoundingBox.zone.bottom
    );
    if (exactBoundingBox) {
      exactBoundingBox.data.add(item.data);
    } else {
      this.rTree.insert({ ...item, data: new RangeSet([item.data]) });
    }
  }

  search({ zone, sheetId }: RTreeBoundingBox): RangeSet {
    const results: RangeSet = new RangeSet();
    for (const { data } of this.rTree.search({ zone, sheetId })) {
      results.addMany(data);
    }
    return results;
  }

  remove(item: RTreeRangeItem) {
    const data = this.rTree.search(item.boundingBox);
    const itemBoundingBox = item.boundingBox;
    const exactBoundingBox = data.find(
      ({ boundingBox }) =>
        boundingBox.sheetId === itemBoundingBox.sheetId &&
        boundingBox.zone.left === itemBoundingBox.zone.left &&
        boundingBox.zone.top === itemBoundingBox.zone.top &&
        boundingBox.zone.right === itemBoundingBox.zone.right &&
        boundingBox.zone.bottom === itemBoundingBox.zone.bottom
    );
    if (exactBoundingBox) {
      exactBoundingBox.data.delete(item.data);
    } else {
      this.rTree.remove({ ...item, data: new RangeSet([item.data]) });
    }
  }
}

function groupSameBoundingBoxes(items: RTreeRangeItem[]): RangeSetItem[] {
  let maxCol = 0;
  let maxRow = 0;
  for (let i = 0; i < items.length; i++) {
    const zone = items[i].boundingBox.zone;
    if (zone.right > maxCol) {
      maxCol = zone.right;
    }
    if (zone.bottom > maxRow) {
      maxRow = zone.bottom;
    }
  }
  maxCol += 1;
  maxRow += 1;

  const maxPossibleKey = (((maxRow + 1) * maxCol + 1) * maxRow + 1) * maxCol;
  const useFastKey = maxPossibleKey <= Number.MAX_SAFE_INTEGER;
  if (!useFastKey) {
    console.warn("Max col/row size exceeded, using slow zone key");
  }
  const groupedByBBox: Record<UID, Record<string, RangeSetItem>> = {};
  for (const item of items) {
    const sheetId = item.boundingBox.sheetId;
    if (!groupedByBBox[sheetId]) {
      groupedByBBox[sheetId] = {};
    }
    const bBox = item.boundingBox.zone;
    let bBoxKey: number | string = 0;
    if (useFastKey) {
      bBoxKey =
        bBox.left +
        bBox.top * maxCol +
        bBox.right * maxCol * maxRow +
        bBox.bottom * maxCol * maxRow * maxCol;
    } else {
      bBoxKey = `${bBox.left},${bBox.top},${bBox.right},${bBox.bottom}`;
    }
    if (groupedByBBox[sheetId][bBoxKey]) {
      const ranges = groupedByBBox[sheetId][bBoxKey].data;
      ranges.add(item.data);
    } else {
      groupedByBBox[sheetId][bBoxKey] = {
        boundingBox: item.boundingBox,
        data: new RangeSet([item.data]),
      };
    }
  }
  const result: RangeSetItem[] = [];
  for (const sheetId in groupedByBBox) {
    const map = groupedByBBox[sheetId];
    for (const key in map) {
      result.push(map[key]);
    }
  }
  return result;
}
