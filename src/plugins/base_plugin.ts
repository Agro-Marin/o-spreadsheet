import { StateObserver } from "../state_observer";
import {
  CommandHandler,
  CommandResult,
  ExcelWorkbookData,
  Validation,
  WorkbookHistory,
} from "../types/index";
import { Validator } from "../types/validator";


export class BasePlugin<State = any, C = any> implements CommandHandler<C>, Validator {
  static getters: readonly string[] = [];

  protected history: WorkbookHistory<State>;

  constructor(stateObserver: StateObserver) {
    this.history = Object.assign(Object.create(stateObserver), {
      update: stateObserver.addChange.bind(stateObserver, this),
      selectCell: () => {},
    });
  }

  exportForExcel(data: ExcelWorkbookData) {}


  allowDispatch(command: C): CommandResult | CommandResult[] {
    return CommandResult.Success;
  }

  beforeHandle(command: C): void {}

  handle(command: C): void {}

  finalize(): void {}

  batchValidations<T>(...validations: Validation<T>[]): Validation<T> {
    return (toValidate: T) =>
      validations.map((validation) => validation.call(this, toValidate)).flat();
  }

  chainValidations<T>(...validations: Validation<T>[]): Validation<T> {
    return (toValidate: T) => {
      for (const validation of validations) {
        let results: CommandResult | CommandResult[] = validation.call(this, toValidate);
        if (!Array.isArray(results)) {
          results = [results];
        }
        const cancelledReasons = results.filter((result) => result !== CommandResult.Success);
        if (cancelledReasons.length) {
          return cancelledReasons;
        }
      }
      return CommandResult.Success;
    };
  }

  checkValidations<T>(
    command: T,
    ...validations: Validation<NoInfer<T>>[]
  ): CommandResult | CommandResult[] {
    return this.batchValidations(...validations)(command);
  }
}
