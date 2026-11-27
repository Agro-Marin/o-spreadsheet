import RBush from "rbush";

import { deepEquals } from "../../../helpers";
import { UID, Zone } from "../../../types";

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
