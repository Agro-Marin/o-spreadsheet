import { FORMULA_REF_IDENTIFIER } from "../constants";
import { rangeTokenize } from "../formulas/range_tokenizer";
import { cellReference } from "../helpers";

type LegacyNormalizedFormula = {
  text: string;
  dependencies: string[];
  value?: any;
};
export function normalizeV9(formula: string): LegacyNormalizedFormula {
  const tokens = rangeTokenize(formula);

  const dependencies: string[] = [];

  const noRefFormula = "".concat(
    ...tokens.map<string>((token) => {
      if (token.type === "REFERENCE" && cellReference.test(token.value)) {
        const value = token.value.trim();
        if (!dependencies.includes(value)) {
          dependencies.push(value);
        }
        return `${FORMULA_REF_IDENTIFIER}${dependencies.indexOf(value)}${FORMULA_REF_IDENTIFIER}`;
      } else {
        return token.value;
      }
    })
  );
  return { text: noRefFormula, dependencies };
}
