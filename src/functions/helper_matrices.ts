import { Matrix, isMatrix } from "../types";

export function getUnitMatrix(n: number): Matrix<number> {
  const matrix: Matrix<number> = Array(n);
  for (let i = 0; i < n; i++) {
    matrix[i] = Array(n).fill(0);
    matrix[i][i] = 1;
  }
  return matrix;
}

export function invertMatrix(M: Matrix<number>): {
  inverted?: Matrix<number>;
  determinant: number;
} {
  // Use Gaussian Elimination to calculate the inverse:
  // (1) 'augment' the matrix (left) by the identity (on the right)
  // (2) Turn the matrix on the left into the identity using elementary row operations
  // (3) The matrix on the right becomes the inverse (was the identity matrix)
  //
  // There are 3 elementary row operations:
  // (a) Swap 2 rows. This multiply the determinant by -1.
  // (b) Multiply a row by a scalar. This multiply the determinant by that scalar.
  // (c) Add to a row a multiple of another row. This does not change the determinant.

  if (M.length < 1 || M[0].length < 1) {
    throw new Error("invertMatrix: an empty matrix cannot be inverted.");
  }

  if (M.length !== M[0].length) {
    throw new Error("invertMatrix: only square matrices are invertible");
  }

  let determinant = 1;
  const dim = M.length;
  const I: Matrix<number> = getUnitMatrix(dim);
  const C: Matrix<number> = M.map((row) => row.slice());

  for (let pivot = 0; pivot < dim; pivot++) {
    let diagonalElement = C[pivot][pivot];

    if (diagonalElement === 0) {
      for (let row = pivot + 1; row < dim; row++) {
        if (C[pivot][row] !== 0) {
          swapMatrixRows(C, pivot, row);
          swapMatrixRows(I, pivot, row);
          determinant *= -1;
          break;
        }
      }
      diagonalElement = C[pivot][pivot];
      if (diagonalElement === 0) {
        return { determinant: 0 };
      }
    }

    for (let col = 0; col < dim; col++) {
      C[col][pivot] = C[col][pivot] / diagonalElement;
      I[col][pivot] = I[col][pivot] / diagonalElement;
    }
    determinant *= diagonalElement;

    for (let row = 0; row < dim; row++) {
      if (row === pivot) {
        continue;
      }

      const e = C[pivot][row];


      for (let col = 0; col < dim; col++) {
        C[col][row] -= e * C[col][pivot];
        I[col][row] -= e * I[col][pivot];
      }
    }
  }

  return { inverted: I, determinant };
}

function swapMatrixRows(matrix: number[][], row1: number, row2: number) {
  for (let i = 0; i < matrix.length; i++) {
    const tmp = matrix[i][row1];
    matrix[i][row1] = matrix[i][row2];
    matrix[i][row2] = tmp;
  }
}

export function multiplyMatrices(matrix1: Matrix<number>, matrix2: Matrix<number>): Matrix<number> {
  if (matrix1.length < 1 || matrix2.length < 1) {
    throw new Error("multiplyMatrices: empty matrices cannot be multiplied.");
  }
  if (matrix1.length !== matrix2[0].length) {
    throw new Error("multiplyMatrices: incompatible matrices size.");
  }

  const rowsM1 = matrix1[0].length;
  const colsM2 = matrix2.length;
  const n = matrix1.length;

  const result: Matrix<number> = Array(colsM2);
  for (let col = 0; col < colsM2; col++) {
    result[col] = Array(rowsM1);
    for (let row = 0; row < rowsM1; row++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += matrix1[k][row] * matrix2[col][k];
      }
      result[col][row] = sum;
    }
  }
  return result;
}

export function toScalar<T>(arg: Matrix<T> | T): T {
  if (!isMatrix(arg)) {
    return arg;
  }
  if (!isSingleElementMatrix(arg)) {
    throw new Error("The value should be a scalar or a 1x1 matrix");
  }
  return arg[0][0];
}

function isSingleElementMatrix<T>(matrix: Matrix<T>) {
  return matrix.length === 1 && matrix[0].length === 1;
}

export function isMultipleElementMatrix(arg: any) {
  return isMatrix(arg) && !isSingleElementMatrix(arg);
}
