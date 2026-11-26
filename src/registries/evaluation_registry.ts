import { Getters } from "../types";
import { Registry } from "./registry";

export const onIterationEndEvaluationRegistry = new Registry<(getters: Getters) => void>();

onIterationEndEvaluationRegistry.add("pivots", (getters: Getters) => {
  for (const pivotId of getters.getPivotIds()) {
    const pivot = getters.getPivot(pivotId);
    pivot.markAsDirtyForEvaluation?.();
  }
});
