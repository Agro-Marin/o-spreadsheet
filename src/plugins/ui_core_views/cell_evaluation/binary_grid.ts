import { CellPosition } from "../../../types";

type Bit = 0 | 1;

export class BinaryGrid extends Uint32Array {
  private columnOffset = 0;
  cols = 0;
  rows = 0;

  static create(rows: number, columns: number): BinaryGrid {
    const columnOffset = log2Ceil(columns);
    const length = (rows << columnOffset) >> 5;
    const grid = new this(length + 1);
    grid.columnOffset = columnOffset;
    grid.cols = columns;
    grid.rows = rows;
    return grid;
  }

  getValue(position: CellPosition): Bit {
    const [bucket, bitPosition] = this.getCoordinates(position);
    return ((this[bucket] >> bitPosition) & 1) as Bit;
  }

  setValue(position: CellPosition, value: Bit) {
    const [bucket, bitPosition] = this.getCoordinates(position);
    const currentValue = (this[bucket] >> bitPosition) & 1;
    const hasBeenInserted = currentValue === 0 && value === 1;
    this[bucket] = (this[bucket] & ~(1 << bitPosition)) | (value << bitPosition);
    return hasBeenInserted;
  }

  isEmpty() {
    return !this.some((bucket) => bucket !== 0);
  }

  fillAllPositions() {
    const thirtyTwoOnes = -1 >>> 0;
    this.fill(thirtyTwoOnes);
  }

  clear() {
    this.fill(0);
  }

  private getCoordinates(position: CellPosition): [bucket: number, position: number] {
    const { row, col } = position;
    const index = (row << this.columnOffset) + col;
    const bucket = index >> 5;
    return [bucket, index - (bucket << 5)];
  }
}

function log2Ceil(value: number) {
  if (value === 0) {
    return -Infinity;
  } else if (value < 0) {
    return NaN;
  }
  return 32 - Math.clz32(--value);
}
