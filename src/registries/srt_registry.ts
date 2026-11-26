import { CoreCommand, RangeAdapter } from "../types";
import { Registry } from "./registry";


type CommandAdaptRangeFunction<C extends CoreCommand> = (cmd: C, applyChange: RangeAdapter) => C;

class SpecificRangeTransformRegistry extends Registry<CommandAdaptRangeFunction<CoreCommand>> {
  add<C extends CoreCommand>(cmdType: C["type"], fn: CommandAdaptRangeFunction<C>): this {
    super.add(cmdType, fn);
    return this;
  }

  replace<C extends CoreCommand>(cmdType: C["type"], fn: CommandAdaptRangeFunction<C>): this {
    super.replace(cmdType, fn);
    return this;
  }

  get<C extends CoreCommand>(cmdType: C["type"]): CommandAdaptRangeFunction<CoreCommand> {
    return this.content[cmdType];
  }
}

export const specificRangeTransformRegistry = new SpecificRangeTransformRegistry();
