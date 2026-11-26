import { Color, Locale } from "../types";
import { Token } from "./index";
import { AST, parseTokens } from "./parser";
import { rangeTokenize } from "./range_tokenizer";

interface FunctionContext {
  parent: string;
  argPosition: number;
  args: (AST | undefined)[];
  argsTokens?: Token[][];
}


export interface EnrichedToken extends Token {
  start: number;
  end: number;
  length: number;
  parenthesesCode?: string;
  functionContext?: FunctionContext;
  color?: Color;
  isBlurred?: boolean;
  isParenthesisLinkedToCursor?: boolean;
  isInHoverContext?: boolean;
}

function enrichTokens(tokens: Token[]): EnrichedToken[] {
  let current = 0;
  return tokens.map((x) => {
    const len = x.value.toString().length;
    const token: EnrichedToken = Object.assign({}, x, {
      start: current,
      end: current + len,
      length: len,
    });
    current = token.end;
    return token;
  });
}

function mapParenthesisCode(tokens: EnrichedToken[]): EnrichedToken[] {
  const code: number[] = [];
  let nextLevel = 0;
  return tokens.map((token, i) => {
    if (token.type === "LEFT_PAREN") {
      code.push(nextLevel + 1);
      nextLevel = 0;
      for (let previousIndex = i - 1; previousIndex >= 0; previousIndex--) {
        if (tokens[previousIndex].type === "SPACE") {
          tokens[previousIndex].parenthesesCode = code.join(":");
          continue;
        }
        if (tokens[previousIndex].type === "SYMBOL") {
          tokens[previousIndex].parenthesesCode = code.join(":");
        }
        break;
      }
    }

    token.parenthesesCode = code.join(":");

    if (token.type === "RIGHT_PAREN" && code.length) {
      nextLevel = code.pop()!;
    }

    return token;
  });
}

function mapParentFunction(tokens: EnrichedToken[]): EnrichedToken[] {
  const stack: FunctionContext[] = [];
  let functionStarted = "";

  function pushTokenToFunctionContext(token: Token) {
    if (stack.length === 0) {
      return;
    }
    const functionContext = stack.at(-1);
    if (functionContext && functionContext.argsTokens) {
      const { argsTokens, argPosition } = functionContext;
      if (!argsTokens[argPosition]) {
        argsTokens[argPosition] = [];
      }
      argsTokens[argPosition].push({ value: token.value, type: token.type });
    }
  }

  return tokens.map((token, i) => {
    if (!["SPACE", "LEFT_PAREN"].includes(token.type)) {
      functionStarted = "";
    }

    switch (token.type) {
      case "SYMBOL":
        pushTokenToFunctionContext(token);
        functionStarted = token.value;
        break;
      case "LEFT_PAREN":
        stack.push({ parent: functionStarted, argPosition: 0, argsTokens: [], args: [] });
        pushTokenToFunctionContext(token);
        functionStarted = "";
        break;
      case "RIGHT_PAREN":
        const child = stack.pop();
        child?.argsTokens?.flat().forEach(pushTokenToFunctionContext);
        pushTokenToFunctionContext(token);
        break;
      case "ARG_SEPARATOR":
        if (stack.length) {
          stack[stack.length - 1].argPosition++;
        }
        pushTokenToFunctionContext(token);
        break;
      default:
        pushTokenToFunctionContext(token);
        break;
    }

    if (stack.length) {
      const functionContext = stack[stack.length - 1];
      if (functionContext.parent) {
        token.functionContext = Object.assign({}, functionContext);
      }
    }
    return token;
  });
}

function addArgsAST(tokens: EnrichedToken[]): EnrichedToken[] {
  for (const token of tokens) {
    if (token.functionContext) {
      const { argsTokens, args } = token.functionContext;

      delete token.functionContext.argsTokens;

      if (args.length || !argsTokens) {
        continue;
      }
      if (argsTokens[0]?.[0]?.type === "LEFT_PAREN") {
        argsTokens[0] = argsTokens[0].slice(1);
      }
      for (const argTokens of argsTokens) {
        let tokens = argTokens;
        if (tokens.at(0)?.type === "ARG_SEPARATOR") {
          tokens = tokens.slice(1);
        }
        try {
          args.push(parseTokens(tokens));
        } catch (error) {
          args.push(undefined);
        }
      }
    }
  }
  return tokens;
}

/**
 * Take the result of the tokenizer and transform it to be usable in the composer.
 *
 * @param formula
 */
export function composerTokenize(formula: string, locale: Locale): EnrichedToken[] {
  const tokens = rangeTokenize(formula, locale);

  return addArgsAST(mapParentFunction(mapParenthesisCode(enrichTokens(tokens))));
}
