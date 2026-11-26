
import { Getters } from ".";
import { Cell } from "./cells";
import { Border, DIRECTION, UID, UpdateCellData } from "./misc";

export interface IncrementModifier {
  type: "INCREMENT_MODIFIER";
  increment: number;
  current: number;
}

export interface AlphanumericIncrementModifier {
  type: "ALPHANUMERIC_INCREMENT_MODIFIER";
  increment: number;
  current: number;
  prefix: string;
  numberPostfixLength: number;
}

export interface DateIncrementModifier {
  type: "DATE_INCREMENT_MODIFIER";
  current: number;
  increment: {
    years: number;
    months: number;
    days: number;
  };
}

export interface CopyModifier {
  type: "COPY_MODIFIER";
}

export interface FormulaModifier {
  type: "FORMULA_MODIFIER";
  increment: number;
  current: number;
}

export type AutofillModifier =
  | IncrementModifier
  | AlphanumericIncrementModifier
  | CopyModifier
  | FormulaModifier
  | DateIncrementModifier;

export interface Tooltip {
  props: any;
  component?: any;
}

export interface AutofillCellData extends UpdateCellData {
  border?: Border;
}

export interface AutofillData {
  cell?: Cell;
  col: number;
  row: number;
  sheetId: UID;
  border?: Border;
}

export interface AutofillResult {
  cellData: AutofillCellData;
  tooltip?: Tooltip;
  origin: {
    col: number;
    row: number;
  };
}
export interface GeneratorCell {
  data: AutofillData;
  rule: AutofillModifier;
}

export interface AutofillModifierImplementation {
  apply: (
    rule: AutofillModifier,
    data: AutofillData,
    getters: Getters,
    direction: DIRECTION
  ) => Omit<AutofillResult, "origin">;
}
