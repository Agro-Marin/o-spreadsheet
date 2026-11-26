import { linkNext } from "../helpers";
import { OperationSequenceNode, Transformation, TransformationFactory, UID } from "../types";
import { Branch } from "./branch";
import { Operation } from "./operation";
import { OperationSequence } from "./operation_sequence";

export class Tree<T = unknown> {
  private readonly branches: Branch<T>[];
  private branchingOperationIds: Map<Branch<T>, UID | undefined> = new Map();

  constructor(
    private readonly buildTransformation: TransformationFactory<T>,
    initialBranch: Branch<T>
  ) {
    this.branches = [initialBranch];
  }

  getLastBranch(): Branch<T> {
    return this.branches[this.branches.length - 1];
  }

  execution(branch: Branch<T>): OperationSequence<T> {
    return new OperationSequence(linkNext(this._execution(branch), this._execution(branch)));
  }

  revertedExecution(branch: Branch<T>): OperationSequence<T> {
    return new OperationSequence(
      linkNext(this._revertedExecution(branch), this._revertedExecution(branch))
    );
  }

  insertOperationLast(branch: Branch<T>, operation: Operation<T>) {
    const insertAfter =
      branch.getLastOperationId() || this.previousBranch(branch)?.getLastOperationId();
    branch.append(operation);
    if (insertAfter) {
      this.insertPrevious(branch, operation, insertAfter);
    }
  }

  insertOperationAfter(branch: Branch<T>, operation: Operation<T>, predecessorOpId: UID) {
    branch.insert(operation, predecessorOpId);
    this.updateNextWith(branch, operation, predecessorOpId);
    this.insertPrevious(branch, operation, predecessorOpId);
  }

  undo(branch: Branch<T>, operation: Operation<T>) {
    const transformation = this.buildTransformation.without(operation.data);
    const branchingId = this.branchingOperationIds.get(branch);
    this.branchingOperationIds.set(branch, operation.id);
    const nextBranch = branch.fork(operation.id);
    if (branchingId) {
      this.branchingOperationIds.set(nextBranch, branchingId);
    }
    this.insertBranchAfter(branch, nextBranch);
    this.transform(nextBranch, transformation);
  }

  redo(branch: Branch<T>) {
    const removedBranch = this.nextBranch(branch);
    if (!removedBranch) {
      return;
    }
    const nextBranch = this.nextBranch(removedBranch);
    this.removeBranchFromTree(removedBranch);

    const undoBranchingId = this.branchingOperationIds.get(removedBranch);
    if (undoBranchingId) {
      this.branchingOperationIds.set(branch, undoBranchingId);
    } else {
      this.branchingOperationIds.delete(branch);
    }
    if (nextBranch) {
      this.rebaseUp(nextBranch);
    }
  }

  drop(operationId: UID) {
    for (const branch of this.branches) {
      if (branch.contains(operationId)) {
        branch.cutBefore(operationId);
      }
    }
  }

  findOperation(branch: Branch<T>, operationId: UID): OperationSequenceNode<T> {
    for (const operation of this.revertedExecution(branch)) {
      if (operation.operation.id === operationId) {
        return operation;
      }
    }
    throw new Error(`Operation ${operationId} not found`);
  }

  private rebaseUp(branch: Branch<T>) {
    const { previousBranch, branchingOperation } = this.findPreviousBranchingOperation(branch);
    if (!previousBranch || !branchingOperation) {
      return;
    }
    const rebaseTransformation = this.buildTransformation.without(branchingOperation.data);
    const newBranch = previousBranch.fork(branchingOperation.id);
    this.branchingOperationIds.set(newBranch, this.branchingOperationIds.get(branch));
    this.removeBranchFromTree(branch);
    this.insertBranchAfter(previousBranch, newBranch);
    newBranch.transform(rebaseTransformation);
    const nextBranch = this.nextBranch(newBranch);
    if (nextBranch) {
      this.rebaseUp(nextBranch);
    }
  }

  private removeBranchFromTree(branch: Branch<T>) {
    const index = this.branches.findIndex((l) => l === branch);
    this.branches.splice(index, 1);
  }

  private insertBranchAfter(branch: Branch<T>, toInsert: Branch<T>) {
    const index = this.branches.findIndex((l) => l === branch);
    this.branches.splice(index + 1, 0, toInsert);
  }

  private updateNextWith(branch: Branch<T>, operation: Operation<T>, predecessorOpId: UID) {
    const branchingId = this.branchingOperationIds.get(branch);
    const nextBranch = this.nextBranch(branch);
    if (!branchingId || !nextBranch) {
      return;
    }
    if (branch.getFirstOperationAmong(predecessorOpId, branchingId) === branchingId) {
      const transformedOperation = this.addToNextBranch(
        branch,
        nextBranch,
        branchingId,
        operation,
        predecessorOpId
      );
      this.updateNextWith(nextBranch, transformedOperation, predecessorOpId);
    } else {
      const transformation = this.buildTransformation.with(operation.data);
      this.transform(nextBranch, transformation);
    }
  }

  private addToNextBranch(
    branch: Branch<T>,
    nextBranch: Branch<T>,
    branchingId: UID,
    operation: Operation<T>,
    predecessorOpId: UID
  ): Operation<T> {
    let transformedOperation: Operation<T> = operation;
    if (predecessorOpId === branchingId) {
      transformedOperation = this.getTransformedOperation(branch, branchingId, operation);
      nextBranch.prepend(transformedOperation);
    } else if (nextBranch.contains(predecessorOpId)) {
      transformedOperation = this.getTransformedOperation(branch, branchingId, operation);
      nextBranch.insert(transformedOperation, predecessorOpId);
    } else {
      nextBranch.append(operation);
    }
    return transformedOperation;
  }

  private getTransformedOperation(
    branch: Branch<T>,
    branchingId: UID,
    operation: Operation<T>
  ): Operation<T> {
    const branchingOperation = branch.getOperation(branchingId);
    const branchingTransformation = this.buildTransformation.without(branchingOperation.data);
    return operation.transformed(branchingTransformation);
  }

  private shouldExecute(branch: Branch<T>, operation: Operation<T>): boolean {
    return operation.id !== this.branchingOperationIds.get(branch);
  }

  private transform(branch: Branch<T>, transformation: Transformation<T>) {
    branch.transform(transformation);
    const nextBranch = this.nextBranch(branch);
    if (nextBranch) {
      this.transform(nextBranch, transformation);
    }
  }

  private insertPrevious(branch: Branch<T>, newOperation: Operation<T>, insertAfter: UID) {
    const { previousBranch, branchingOperation } = this.findPreviousBranchingOperation(branch);
    if (!previousBranch || !branchingOperation) {
      return;
    }
    const transformation = this.buildTransformation.with(branchingOperation.data);
    const branchTail = branch.fork(insertAfter);
    branchTail.transform(transformation);
    previousBranch.cutAfter(insertAfter);
    previousBranch.appendBranch(branchTail);
    const operationToInsert = newOperation.transformed(transformation);
    this.insertPrevious(previousBranch, operationToInsert, insertAfter);
  }

  private findPreviousBranchingOperation(branch: Branch<T>): {
    previousBranch?: Branch<T>;
    branchingOperation?: Operation<T>;
  } {
    const previousBranch = this.previousBranch(branch);
    if (!previousBranch) {
      return { previousBranch: undefined, branchingOperation: undefined };
    }
    const previousBranchingId = this.branchingOperationIds.get(previousBranch);
    if (!previousBranchingId) {
      return { previousBranch: undefined, branchingOperation: undefined };
    }
    return {
      previousBranch,
      branchingOperation: previousBranch.getOperation(previousBranchingId),
    };
  }

  private nextBranch(branch: Branch<T>): Branch<T> | undefined {
    const index = this.branches.findIndex((l) => l === branch);
    if (index === -1) {
      return undefined;
    }
    return this.branches[index + 1];
  }

  private previousBranch(branch: Branch<T>): Branch<T> | undefined {
    const index = this.branches.findIndex((l) => l === branch);
    if (index === -1) {
      return undefined;
    }
    return this.branches[index - 1];
  }

  private *_revertedExecution(
    branch: Branch<T>
  ): Generator<Omit<OperationSequenceNode<T>, "next">, void, undefined> {
    const branchingOperationId = this.branchingOperationIds.get(branch);
    let afterBranchingPoint = !!branchingOperationId;
    const operations = branch.getOperations();
    for (let i = operations.length - 1; i >= 0; i--) {
      const operation = operations[i];
      if (operation.id === branchingOperationId) {
        afterBranchingPoint = false;
      }
      if (!afterBranchingPoint) {
        yield {
          operation: operation,
          branch: branch,
          isCancelled: !this.shouldExecute(branch, operation),
        };
      }
    }
    const previous = this.previousBranch(branch);
    yield* previous ? this._revertedExecution(previous) : [];
  }

  private *_execution(
    branch: Branch<T>
  ): Generator<Omit<OperationSequenceNode<T>, "next">, void, undefined> {
    for (const operation of branch.getOperations()) {
      yield {
        operation: operation,
        branch: branch,
        isCancelled: !this.shouldExecute(branch, operation),
      };
      if (operation.id === this.branchingOperationIds.get(branch)) {
        const next = this.nextBranch(branch);
        yield* next ? this._execution(next) : [];
        return;
      }
    }
    if (!this.branchingOperationIds.get(branch)) {
      const next = this.nextBranch(branch);
      yield* next ? this._execution(next) : [];
    }
  }
}
