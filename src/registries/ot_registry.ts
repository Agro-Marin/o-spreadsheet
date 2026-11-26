import { CoreCommand, CoreCommandTypes } from "../types";
import { Registry } from "./registry";


export type TransformationFunction<U extends CoreCommandTypes, V extends CoreCommandTypes> = (
  toTransform: Extract<CoreCommand, { type: U }>,
  executed: Extract<CoreCommand, { type: V }>
) => CoreCommand | undefined;

export class OTRegistry extends Registry<
  Map<CoreCommandTypes, TransformationFunction<CoreCommandTypes, CoreCommandTypes>>
> {
  addTransformation<U extends CoreCommandTypes, V extends CoreCommandTypes>(
    executed: U,
    toTransforms: V[],
    fn: TransformationFunction<CoreCommandTypes, CoreCommandTypes>
  ): this {
    if (!this.content[executed]) {
      this.content[executed] = new Map();
    }
    for (const toTransform of toTransforms) {
      this.content[executed].set(toTransform, fn);
    }
    return this;
  }

  getTransformation<U extends CoreCommandTypes, V extends CoreCommandTypes>(
    toTransform: U,
    executed: V
  ): TransformationFunction<CoreCommandTypes, CoreCommandTypes> | undefined {
    return this.content[executed] && this.content[executed].get(toTransform);
  }
}

export const otRegistry = new OTRegistry();
