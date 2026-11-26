import { Transformation, TransformationFactory, UID } from "../types";
import { Operation } from "./operation";

/**
 * A branch holds a sequence of operations.
 * It can be represented as "A - B - C - D" if A, B, C and D are executed one
 * after the other.
 *
 * @param buildTransformation Factory to build transformations
 * @param operations initial operations
 */
export class Branch<T> {
  constructor(
    private readonly buildTransformation: TransformationFactory<T>,
    private operations: Operation<T>[] = []
  ) {}

  getOperations(): readonly Operation<T>[] {
    return this.operations;
  }

  getOperation(operationId: UID): Operation<T> {
    const operation = this.operations.find((op) => op.id === operationId);
    if (!operation) {
      throw new Error(`Operation ${operationId} not found`);
    }
    return operation;
  }

  getLastOperationId(): UID | undefined {
    return this.operations[this.operations.length - 1]?.id;
  }

  getFirstOperationAmong(op1: UID, op2: UID): UID {
    for (const operation of this.operations) {
      if (operation.id === op1) {
        return op1;
      }
      if (operation.id === op2) {
        return op2;
      }
    }
    throw new Error(`Operation ${op1} and ${op2} not found`);
  }

  contains(operationId: UID): boolean {
    return !!this.operations.find((operation) => operation.id === operationId);
  }

  prepend(operation: Operation<T>) {
    const transformation = this.buildTransformation.with(operation.data);
    this.operations = [
      operation,
      ...this.operations.map((operation) => operation.transformed(transformation)),
    ];
  }

  insert(newOperation: Operation<T>, predecessorOpId: UID) {
    const transformation = this.buildTransformation.with(newOperation.data);
    const { before, operation, after } = this.locateOperation(predecessorOpId);
    this.operations = [
      ...before,
      operation,
      newOperation,
      ...after.map((operation) => operation.transformed(transformation)),
    ];
  }

  append(operation: Operation<T>) {
    this.operations.push(operation);
  }

  appendBranch(branch: Branch<T>) {
    this.operations = this.operations.concat(branch.operations);
  }

  fork(operationId: UID): Branch<T> {
    const { after } = this.locateOperation(operationId);
    return new Branch(this.buildTransformation, after);
  }

  transform(transformation: Transformation<T>) {
    this.operations = this.operations.map((operation) => operation.transformed(transformation));
  }

  cutBefore(operationId: UID) {
    this.operations = this.locateOperation(operationId).before;
  }

  cutAfter(operationId: UID) {
    const { before, operation } = this.locateOperation(operationId);
    this.operations = before.concat([operation]);
  }

  private locateOperation(operationId: UID): {
    before: Operation<T>[];
    operation: Operation<T>;
    after: Operation<T>[];
  } {
    const operationIndex = this.operations.findIndex((step) => step.id === operationId);
    if (operationIndex === -1) {
      throw new Error(`Operation ${operationId} not found`);
    }
    return {
      before: this.operations.slice(0, operationIndex),
      operation: this.operations[operationIndex],
      after: this.operations.slice(operationIndex + 1),
    };
  }
}
