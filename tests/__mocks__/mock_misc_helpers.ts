import { DebouncedFunction } from "../../src/types";

export function debounce<T extends (...args: any) => void>(func: T): DebouncedFunction<T> {
  const debounced = function (this: any): void {
    func.apply(this, Array.from(arguments));
  };
  debounced.isDebouncePending = () => false;
  debounced.stopDebounce = () => {};
  return debounced as DebouncedFunction<T>;
}
