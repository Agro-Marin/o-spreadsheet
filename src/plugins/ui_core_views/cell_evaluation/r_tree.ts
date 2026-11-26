import RBush from "rbush";

import { deepEquals } from "../../../helpers";
import { UID, Zone } from "../../../types";

/**
 * R-Tree Data Structure
 *
 * R-Tree is a spatial data structure used for efficient indexing and querying
 * of multi-dimensional objects, particularly in geometric and spatial applications.
 *
 * It organizes objects into a tree hierarchy, grouping nearby objects together
 * in bounding boxes. Each node in the tree represents a bounding box that
 * contains its child nodes or leaf objects. This hierarchical structure allows
 * for faster spatial queries.
 *
 * @see https://en.wikipedia.org/wiki/R-tree
 *
 * Consider a 2D Space with four zones: A, B, C, D
 * +--------------------------+
 * |                          |
 * |   +---+     +-------+    |
 * |   | A |     |   B   |    |
 * |   +---+     +-------+    |
 * |                          |
 * |                          |
 * |          +---+           |
 * |          | C |           |
 * |          +---+           |
 * |      +-----------+       |
 * |      |     D     |       |
 * |      +-----------+       |
 * |                          |
 * +--------------------------+
 *
 * It groups together zones that are spatially close into a minimum bounding box.
 * For example, A and B are grouped together in rectangle R1, and C and D are grouped
 * in R2.
 *
 * R0
 * +--------------------------+
 * |   R1                     |
 * |   +-----------------+    |
 * |   | A |     |   B   |    |
 * |   +-----------------+    |
 * |                          |
 * |      R2                  |
 * |      +---+---+---+       |
 * |      |   | C |   |       |
 * |      |   +---+   |       |
 * |      +-----------+       |
 * |      |     D     |       |
 * |      +-----------+       |
 * |                          |
 * +--------------------------+
 *
 * The tree would look like this:
 *          R0
 *         /  \
 *        /    \
 *       R1     R2
 *       |      |
 *      A,B    C,D

 * Choosing how to group the zones is crucial for the performance of the tree.
 * Key considerations include avoiding excessive empty space coverage and minimizing overlap
 * to reduce the number of subtrees processed during searches.
 *
 * Various heuristics exist for determining the optimal grouping strategy, such as "least enlargement"
 * which prioritizes grouping nodes resulting in the smallest increase in bounding box size. In cases where
 * the choice cannot be made based on this criterion due to the same enlargement for different groupings,
 * we then evaluate "least area," aiming to minimize the overall area of bounding boxes.
 *
 * This implementation is tailored for spreadsheet use, indexing objects associated
 * with a zone and a sheet.
 *
 * It uses the RBush library under the hood. One 2D RBush R-tree per sheet.
 * @see https://github.com/mourner/rbush
 */
export class SpreadsheetRTree<T> {
  private rTrees: Record<UID, RBush<RTreeItem<T>>> = {};

  constructor(items: RTreeItem[] = []) {
    const rangesPerSheet = {};
    for (const item of items) {
      const sheetId = item.boundingBox.sheetId;
      if (!rangesPerSheet[sheetId]) {
        rangesPerSheet[sheetId] = [];
      }
      rangesPerSheet[sheetId].push(item);
    }
    for (const sheetId in rangesPerSheet) {
      this.rTrees[sheetId] = new ZoneRBush();
      this.rTrees[sheetId].load(rangesPerSheet[sheetId]);
    }
  }

  insert(item: RTreeItem<T>) {
    const sheetId = item.boundingBox.sheetId;
    if (!this.rTrees[sheetId]) {
      this.rTrees[sheetId] = new ZoneRBush();
    }
    this.rTrees[sheetId].insert(item);
  }

  search({ zone, sheetId }: RTreeBoundingBox): RTreeItem<T>[] {
    if (!this.rTrees[sheetId]) {
      return [];
    }
    return this.rTrees[sheetId].search({
      minX: zone.left,
      minY: zone.top,
      maxX: zone.right,
      maxY: zone.bottom,
    });
  }

  remove(item: RTreeItem<T>) {
    const sheetId = item.boundingBox.sheetId;
    if (!this.rTrees[sheetId]) {
      return;
    }
    this.rTrees[sheetId].remove(item, this.rtreeItemComparer);
  }

  rtreeItemComparer(left: RTreeItem<T>, right: RTreeItem<T>) {
    return (
      left.boundingBox.sheetId === right.boundingBox.sheetId &&
      left.boundingBox?.zone.left === right.boundingBox.zone.left &&
      left.boundingBox?.zone.top === right.boundingBox.zone.top &&
      left.boundingBox?.zone.right === right.boundingBox.zone.right &&
      left.boundingBox?.zone.bottom === right.boundingBox.zone.bottom &&
      deepEquals(left.data, right.data)
    );
  }
}

class ZoneRBush<T> extends RBush<RTreeItem<T>> {
  toBBox({ boundingBox }: RTreeItem) {
    const zone = boundingBox.zone;
    return {
      minX: zone.left,
      minY: zone.top,
      maxX: zone.right,
      maxY: zone.bottom,
    };
  }
  compareMinX(a: RTreeItem, b: RTreeItem) {
    return a.boundingBox.zone.left - b.boundingBox.zone.left;
  }
  compareMinY(a: RTreeItem, b: RTreeItem) {
    return a.boundingBox.zone.top - b.boundingBox.zone.top;
  }
}

export interface RTreeItem<T = unknown> {
  boundingBox: RTreeBoundingBox;
  data: T;
}

export interface RTreeBoundingBox {
  sheetId: UID;
  zone: Zone;
}
