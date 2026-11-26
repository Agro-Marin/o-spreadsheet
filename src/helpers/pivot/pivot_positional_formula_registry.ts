import { Registry } from "../../registries/registry";

export const supportedPivotPositionalFormulaRegistry = new Registry<boolean>();

supportedPivotPositionalFormulaRegistry.add("SPREADSHEET", false);
