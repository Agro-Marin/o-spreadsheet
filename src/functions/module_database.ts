import { _t } from "../translation";
import {
  AddFunctionDescription,
  Arg,
  FunctionResultNumber,
  FunctionResultObject,
  Locale,
  Matrix,
  Maybe,
} from "../types";
import { EvaluationError } from "../types/errors";
import { arg } from "./arguments";
import { toString, visitMatchingRanges } from "./helpers";
import { PRODUCT, SUM } from "./module_math";
import { AVERAGE, COUNT, COUNTA, MAX, MIN, STDEV, STDEVP, VAR, VARP } from "./module_statistical";

function getMatchingCells(
  database: Matrix<FunctionResultObject>,
  field: Maybe<FunctionResultObject>,
  criteria: Matrix<FunctionResultObject>,
  locale: Locale
): any[] {



  const indexColNameDB: Map<string, number> = new Map();
  const dimRowDB = database.length;
  for (let indexCol = dimRowDB - 1; indexCol >= 0; indexCol--) {
    indexColNameDB.set(toString(database[indexCol][0]).toUpperCase(), indexCol);
  }



  const fieldValue = field?.value;

  if (typeof fieldValue !== "number" && typeof fieldValue !== "string") {
    throw new EvaluationError(_t("The field must be a number or a string"));
  }

  let index: number;
  if (typeof fieldValue === "number") {
    index = Math.trunc(fieldValue) - 1;
    if (index < 0 || dimRowDB - 1 < index) {
      throw new EvaluationError(
        _t(
          "The field (%(fieldValue)s) must be one of %(dimRowDB)s or must be a number between 1 and %s inclusive.",
          {
            fieldValue: fieldValue.toString(),
            dimRowDB: dimRowDB.toString(),
          }
        )
      );
    }
  } else {
    const colName = toString(field).toUpperCase();
    index = indexColNameDB.get(colName) ?? -1;
    if (index === -1) {
      throw new EvaluationError(
        _t(
          "The field (%s) must be one of %s.",
          toString(field),
          [...indexColNameDB.keys()].toString()
        )
      );
    }
  }



  const dimColCriteria = criteria[0].length;

  if (dimColCriteria < 2) {
    throw new EvaluationError(
      _t(
        "The criteria range contains %s row, it must be at least 2 rows.",
        dimColCriteria.toString()
      )
    );
  }

  let matchingRows: Set<number> = new Set();
  const dimColDB = database[0].length;
  for (let indexRow = 1; indexRow < dimColCriteria; indexRow++) {
    const args: Arg[] = [];
    let existColNameDB = true;
    for (let indexCol = 0; indexCol < criteria.length; indexCol++) {
      const currentName = toString(criteria[indexCol][0]).toUpperCase();
      const indexColDB = indexColNameDB.get(currentName);
      const criter = criteria[indexCol][indexRow];
      if (criter.value !== null) {
        if (indexColDB !== undefined) {
          args.push([database[indexColDB].slice(1, dimColDB)]);
          args.push(criter);
        } else {
          existColNameDB = false;
          break;
        }
      }
    }

    if (existColNameDB) {
      if (args.length > 0) {
        visitMatchingRanges(
          args,
          (i, j) => {
            matchingRows.add(j);
          },
          locale,
          true
        );
      } else {
        matchingRows = new Set(Array(dimColDB - 1).keys());
        break;
      }
    }
  }



  const fieldCol = database[index];
  return [...matchingRows].map((x) => fieldCol[x + 1]);
}

const databaseArgs = [
  arg(
    "database (range)",
    _t(
      "The array or range containing the data to consider, structured in such a way that the first row contains the labels for each column's values."
    )
  ),
  arg(
    "field (number, string)",
    _t("Indicates which column in database contains the values to be extracted and operated on.")
  ),
  arg(
    "criteria (range)",
    _t(
      "An array or range containing zero or more criteria to filter the database values by before operating."
    )
  ),
];

export const DAVERAGE = {
  description: _t("Average of a set of values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): FunctionResultNumber {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return AVERAGE.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DCOUNT = {
  description: _t("Counts values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return COUNT.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DCOUNTA = {
  description: _t("Counts values and text from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return COUNTA.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DGET = {
  description: _t("Single value from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): FunctionResultObject {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    if (cells.length !== 1) {
      return new EvaluationError(_t("More than one match found in DGET evaluation."));
    }
    return cells[0];
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DMAX = {
  description: _t("Maximum of values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): FunctionResultNumber {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return MAX.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DMIN = {
  description: _t("Minimum of values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): FunctionResultNumber {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return MIN.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DPRODUCT = {
  description: _t("Product of values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ) {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return PRODUCT.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DSTDEV = {
  description: _t("Standard deviation of population sample from table."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return STDEV.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DSTDEVP = {
  description: _t("Standard deviation of entire population from table."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return STDEVP.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DSUM = {
  description: _t("Sum of values from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): FunctionResultNumber {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return SUM.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DVAR = {
  description: _t("Variance of population sample from table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return VAR.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;

export const DVARP = {
  description: _t("Variance of a population from a table-like range."),
  args: databaseArgs,
  compute: function (
    database: Matrix<FunctionResultObject>,
    field: Maybe<FunctionResultObject>,
    criteria: Matrix<FunctionResultObject>
  ): number {
    const cells = getMatchingCells(database, field, criteria, this.locale);
    return VARP.compute.bind(this)([cells]);
  },
  isExported: true,
} satisfies AddFunctionDescription;
