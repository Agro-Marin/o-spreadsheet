import { lazy } from "../helpers";
import { Lazy, Transformation, UID } from "../types";

export class Operation<T> {
  constructor(readonly id: UID, readonly data: T) {}

  transformed(transformation: Transformation<T>): Operation<T> {
    return new LazyOperation<T>(
      this.id,
      lazy(() => transformation(this.data))
    );
  }
}

class LazyOperation<T> implements Operation<T> {
  constructor(readonly id: UID, private readonly lazyData: Lazy<T>) {}

  get data(): T {
    return this.lazyData();
  }

  transformed(transformation: Transformation<T>): Operation<T> {
    return new LazyOperation(this.id, this.lazyData.map(transformation));
  }
}
