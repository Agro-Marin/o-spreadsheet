import { positionToZone } from "../../../helpers";
import { PositionMap } from "../../../helpers/cells/position_map";
import { BoundedRange, CellPosition } from "../../../types";
import { DependenciesRTree } from "./dependencies_r_tree";
import { RTreeBoundingBox, RTreeItem } from "./r_tree";
import { RangeSet } from "./range_set";

export class FormulaDependencyGraph {
  private readonly dependencies: PositionMap<RTreeItem<BoundedRange>[]> = new PositionMap();
  private readonly rTree: DependenciesRTree;

  constructor(data: RTreeItem<BoundedRange>[] = []) {
    this.rTree = new DependenciesRTree(data);
  }

  removeAllDependencies(formulaPosition: CellPosition) {
    const ranges = this.dependencies.get(formulaPosition);
    if (!ranges) {
      return;
    }
    for (const range of ranges) {
      this.rTree.remove(range);
    }
    this.dependencies.delete(formulaPosition);
  }

  addDependencies(formulaPosition: CellPosition, dependencies: RTreeBoundingBox[]): void {
    const rTreeItems = dependencies.map(({ sheetId, zone }) => ({
      data: {
        sheetId: formulaPosition.sheetId,
        zone: positionToZone(formulaPosition),
      },
      boundingBox: {
        zone,
        sheetId,
      },
    }));
    for (const item of rTreeItems) {
      this.rTree.insert(item);
    }
    const existingDependencies = this.dependencies.get(formulaPosition);
    if (existingDependencies) {
      existingDependencies.push(...rTreeItems);
    } else {
      this.dependencies.set(formulaPosition, rTreeItems);
    }
  }

  getCellsDependingOn(ranges: Iterable<BoundedRange>, visited = new RangeSet()): RangeSet {
    visited = visited.copy();

    let initialRangesToRemove = visited.copy();

    const queue: BoundedRange[] = Array.from(ranges).reverse();
    while (queue.length > 0) {
      const range = queue.pop()!;
      visited.add(range);
      const impactedRanges = this.rTree.search(range);
      queue.push(...impactedRanges.difference(visited));
      initialRangesToRemove = initialRangesToRemove.difference(impactedRanges);
    }

    for (const range of initialRangesToRemove) {
      visited.delete(range);
    }

    return visited;
  }
}
