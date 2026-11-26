import { CommandResult } from "./commands";
import { Validation } from "./misc";

export interface Validator {
  batchValidations<T>(...validations: Validation<T>[]): Validation<T>;

  chainValidations<T>(...validations: Validation<T>[]): Validation<T>;

  checkValidations<T>(command: T, ...validations: Validation<T>[]): CommandResult | CommandResult[];
}
