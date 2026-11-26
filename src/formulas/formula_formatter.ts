import { memoize } from "../helpers";
import { AST, ASTOperation, ASTUnaryOperation, OP_PRIORITY } from "./parser";
import { DEBUGGER_CHAR } from "./tokenizer";

const ASSOCIATIVE_OPERATORS = ["*", "+", "&"];

export function prettify(ast: AST, width = 60): string {
  return "=" + print(astToDoc(ast), width - 1);
}


type Doc = string | ChooseBetween | Concat | Nest | InsertLine;

type ChooseBetween = { type: "chooseBetween"; doc1: Doc; doc2: Doc };
type Concat = { type: "concat"; docs: Doc[] };
type Nest = { type: "nest"; indentLevel: number; doc: Doc };
type InsertLine = { type: "insertLine" };

function line(): InsertLine {
  return { type: "insertLine" };
}

function nest(indentLevel: number, doc: Doc): Nest {
  return { type: "nest", indentLevel, doc };
}

function concat(docs: Doc[]): Concat {
  return { type: "concat", docs };
}

function group(doc: Doc): ChooseBetween {
  return chooseBetween(flatten(doc), doc);
}

function chooseBetween(doc1: Doc, doc2: Doc): ChooseBetween {
  return { type: "chooseBetween", doc1, doc2 };
}

function flatten(doc: Doc): Doc {
  if (typeof doc === "string") {
    return doc;
  }
  if (doc.type === "chooseBetween") {
    return flatten(doc.doc1);
  }
  if (doc.type === "concat") {
    return concat(doc.docs.map(flatten));
  }
  if (doc.type === "nest") {
    return {
      type: "nest",
      indentLevel: doc.indentLevel,
      doc: flatten(doc.doc),
    };
  }
  if (doc.type === "insertLine") {
    return "";
  }
  return doc;
}


interface LinkedString {
  subString: string;
  next: LinkedString | null;
}

const getIndentationString = memoize(function getIndentationString(indentLevel: number): string {
  return "\n" + "\t".repeat(indentLevel);
});

function print(doc: Doc, width: number): string {
  return stringify(selectBestLayout(width, doc));
}

function stringify(linkedString: LinkedString | null): string {
  let result = "";
  while (linkedString) {
    result += linkedString.subString;
    linkedString = linkedString.next;
  }
  return result;
}

function selectBestLayout(width: number, doc: Doc): LinkedString | null {
  const head: RestToFitNode = {
    indentLevel: 0,
    doc,
    next: null,
  };
  return _selectBestLayout(width, 0, head);
}

interface RestToFitNode {
  indentLevel: number;
  doc: Doc;
  next: RestToFitNode | null;
}

function _selectBestLayout(
  width: number,
  currentIndentLevel: number,
  head: RestToFitNode | null
): LinkedString | null {
  if (head === null) {
    return null;
  }

  const { indentLevel, doc, next } = head;

  if (typeof doc === "string") {
    return {
      subString: doc,
      next: _selectBestLayout(width, currentIndentLevel + doc.length, next),
    };
  }
  if (doc.type === "concat") {
    let newHead = next;
    for (let i = doc.docs.length - 1; i >= 0; i--) {
      newHead = { indentLevel, doc: doc.docs[i], next: newHead };
    }
    return _selectBestLayout(width, currentIndentLevel, newHead);
  }
  if (doc.type === "nest") {
    return _selectBestLayout(width, currentIndentLevel, {
      indentLevel: indentLevel + doc.indentLevel,
      doc: doc.doc,
      next,
    });
  }
  if (doc.type === "insertLine") {
    return {
      subString: getIndentationString(indentLevel),
      next: _selectBestLayout(width, indentLevel, next),
    };
  }
  if (doc.type === "chooseBetween") {
    const head1 = { indentLevel, doc: doc.doc1, next };
    const possibleLinkedString = _selectBestLayout(width, currentIndentLevel, head1);
    if (fits(width - currentIndentLevel, possibleLinkedString)) {
      return possibleLinkedString;
    }

    const head2 = { indentLevel, doc: doc.doc2, next };
    return _selectBestLayout(width, currentIndentLevel, head2);
  }
  return null;
}

function fits(width: number, linkedString: LinkedString | null): boolean {
  while (linkedString) {
    if (linkedString.subString[0] === "\n") {
      return true;
    }
    width -= linkedString.subString.length;
    if (width < 0) {
      return false;
    }
    linkedString = linkedString.next;
  }
  return true;
}

function astToDoc(ast: AST): Doc {
  const debugPrefix = ast.debug ? `${DEBUGGER_CHAR}` : "";
  switch (ast.type) {
    case "NUMBER":
      return debugPrefix + String(ast.value);

    case "STRING":
      return debugPrefix + `"${ast.value}"`;

    case "BOOLEAN":
      return debugPrefix + (ast.value ? "TRUE" : "FALSE");

    case "FUNCALL":
      const docs = ast.args.map(astToDoc);
      return wrapInParentheses(
        concat(docs.map((doc, i) => (i < 1 ? doc : concat([", ", line(), doc])))),
        debugPrefix + ast.value
      );

    case "UNARY_OPERATION":
      const operandDoc = astToDoc(ast.operand);
      const needParenthesis = ast.postfix
        ? leftOperandNeedsParenthesis(ast)
        : rightOperandNeedsParenthesis(ast);
      const finalOperandDoc = needParenthesis ? wrapInParentheses(operandDoc) : operandDoc;

      return ast.postfix
        ? concat([finalOperandDoc, debugPrefix + ast.value])
        : concat([debugPrefix + ast.value, finalOperandDoc]);

    case "BIN_OPERATION": {
      const leftDoc = astToDoc(ast.left);
      const needParenthesisLeftDoc = leftOperandNeedsParenthesis(ast);
      const finalLeftDoc = needParenthesisLeftDoc ? wrapInParentheses(leftDoc) : leftDoc;

      const rightDoc = astToDoc(ast.right);
      const needParenthesisRightDoc = rightOperandNeedsParenthesis(ast);
      const finalRightDoc = needParenthesisRightDoc ? wrapInParentheses(rightDoc) : rightDoc;

      const operator = `${debugPrefix}${ast.value}`;
      return group(concat([finalLeftDoc, operator, nest(1, concat([line(), finalRightDoc]))]));
    }
    default:
      return debugPrefix + ast.value;
  }
}

function wrapInParentheses(doc: Doc, functionName: undefined | string = undefined): Doc {
  const docToConcat = ["(", nest(1, concat([line(), doc])), line(), ")"];
  if (functionName) {
    docToConcat.unshift(functionName);
  }
  return group(concat(docToConcat));
}

export function astToFormula(ast: AST): string {
  const debugPrefix = ast.debug ? `${DEBUGGER_CHAR}` : "";
  switch (ast.type) {
    case "FUNCALL":
      const args = ast.args.map((arg) => astToFormula(arg));
      return `${debugPrefix}${ast.value}(${args.join(",")})`;
    case "NUMBER":
      return debugPrefix + ast.value.toString();
    case "STRING":
      return debugPrefix + `"${ast.value}"`;
    case "BOOLEAN":
      return debugPrefix + (ast.value ? "TRUE" : "FALSE");
    case "UNARY_OPERATION":
      if (ast.postfix) {
        const leftOperand = leftOperandNeedsParenthesis(ast)
          ? `(${astToFormula(ast.operand)})`
          : astToFormula(ast.operand);
        return leftOperand + debugPrefix + ast.value;
      }
      const rightOperand = rightOperandNeedsParenthesis(ast)
        ? `(${astToFormula(ast.operand)})`
        : astToFormula(ast.operand);
      return debugPrefix + ast.value + rightOperand;
    case "BIN_OPERATION":
      const leftOperation = leftOperandNeedsParenthesis(ast)
        ? `(${astToFormula(ast.left)})`
        : astToFormula(ast.left);
      const rightOperation = rightOperandNeedsParenthesis(ast)
        ? `(${astToFormula(ast.right)})`
        : astToFormula(ast.right);
      return leftOperation + debugPrefix + ast.value + rightOperation;
    default:
      return debugPrefix + ast.value;
  }
}

function leftOperandNeedsParenthesis(operationAST: ASTOperation | ASTUnaryOperation): boolean {
  const mainOperator = operationAST.value;
  const leftOperation = "left" in operationAST ? operationAST.left : operationAST.operand;
  const leftOperator = leftOperation.value;
  return (
    leftOperation.type === "BIN_OPERATION" && OP_PRIORITY[leftOperator] < OP_PRIORITY[mainOperator]
  );
}

function rightOperandNeedsParenthesis(operationAST: ASTOperation | ASTUnaryOperation): boolean {
  const mainOperator = operationAST.value;
  const rightOperation = "right" in operationAST ? operationAST.right : operationAST.operand;
  const rightPriority = OP_PRIORITY[rightOperation.value];
  const mainPriority = OP_PRIORITY[mainOperator];
  if (rightOperation.type !== "BIN_OPERATION") {
    return false;
  }
  if (rightPriority < mainPriority) {
    return true;
  }
  return rightPriority === mainPriority && !ASSOCIATIVE_OPERATORS.includes(mainOperator);
}
