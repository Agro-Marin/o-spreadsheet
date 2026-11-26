import { Style, UID } from "./misc";
import { Range } from "./range";



export interface ConditionalFormat {
  id: UID;
  rule: ConditionalFormatRule;
  stopIfTrue?: boolean;
  ranges: string[];
}

export interface ConditionalFormatInternal extends Omit<ConditionalFormat, "ranges" | "rule"> {
  ranges: Range[];
  rule: ConditionalFormatRuleInternal;
}

export type ConditionalFormatRule = SingleColorRules | ColorScaleRule | IconSetRule | DataBarRule;
export type ConditionalFormatRuleInternal =
  | SingleColorRules
  | ColorScaleRule
  | IconSetRule
  | DataBarRuleInternal;
export type SingleColorRules = CellIsRule;

export interface SingleColorRule {
  style: Style;
}

export interface TextRule extends SingleColorRule {
  text: string;
}
export interface CellIsRule extends SingleColorRule {
  type: "CellIsRule";
  operator: ConditionalFormattingOperatorValues;
  values: string[];
}
export interface ExpressionRule extends SingleColorRule {
  type: "ExpressionRule";
}

export type ThresholdType = "value" | "number" | "percentage" | "percentile" | "formula";

export type ColorScaleThreshold = {
  color: number;
  type: ThresholdType;
  value?: string;
};

export type ColorScaleMidPointThreshold = {
  color: number;
  type: Exclude<ThresholdType, "value">;
  value: string;
};

export type IconThreshold = {
  type: Exclude<ThresholdType, "value">;
  operator: "gt" | "ge";
  value: string;
};

export interface ColorScaleRule {
  type: "ColorScaleRule";
  minimum: ColorScaleThreshold;
  maximum: ColorScaleThreshold;
  midpoint?: ColorScaleMidPointThreshold;
}

export interface DataBarRule {
  type: "DataBarRule";
  color: number;
  rangeValues?: string;
}

export interface DataBarRuleInternal extends Omit<DataBarRule, "rangeValues"> {
  rangeValues?: Range;
}

export interface IconSet {
  upper: string;
  middle: string;
  lower: string;
}
export interface IconSetRule {
  type: "IconSetRule";
  icons: IconSet;
  upperInflectionPoint: IconThreshold;
  lowerInflectionPoint: IconThreshold;
}
export interface ContainsTextRule extends TextRule {
  type: "ContainsTextRule";
}
export interface NotContainsTextRule extends TextRule {
  type: "NotContainsTextRule";
}
export interface BeginsWithRule extends TextRule {
  type: "BeginsWithRule";
}
export interface EndsWithRule extends TextRule {
  type: "EndsWithRule";
}
export interface containsBlanksRule extends TextRule {
  type: "containsBlanksRule";
}
export interface notContainsBlanksRule extends TextRule {
  type: "notContainsBlanksRule";
}
export interface containsErrorsRule extends SingleColorRule {
  type: "containsErrorsRule";
}
export interface notContainsErrorsRule extends SingleColorRule {
  type: "notContainsErrorsRule";
}
export interface TimePeriodRule extends SingleColorRule {
  type: "TimePeriodRule";
  timePeriod: string;
}
export interface AboveAverageRule extends SingleColorRule {
  type: "AboveAverageRule";
  aboveAverage: boolean;
  equalAverage: boolean;
}

export interface Top10Rule extends SingleColorRule {
  type: "Top10Rule";
  percent: boolean;
  bottom: boolean;
  rank: number;
}
export type ConditionalFormattingOperatorValues =
  | "beginsWithText"
  | "isBetween"
  | "containsText"
  | "isEmpty"
  | "isNotEmpty"
  | "endsWithText"
  | "isEqual"
  | "isGreaterThan"
  | "isGreaterOrEqualTo"
  | "isLessThan"
  | "isLessOrEqualTo"
  | "isNotBetween"
  | "notContainsText"
  | "isNotEqual"
  | "customFormula";

export const availableConditionalFormatOperators: Set<ConditionalFormattingOperatorValues> =
  new Set([
    "containsText",
    "notContainsText",
    "isGreaterThan",
    "isGreaterOrEqualTo",
    "isLessThan",
    "isLessOrEqualTo",
    "isBetween",
    "isNotBetween",
    "beginsWithText",
    "endsWithText",
    "isNotEmpty",
    "isEmpty",
    "isNotEqual",
    "isEqual",
    "customFormula",
  ]);
