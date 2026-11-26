
import { CSSProperties, Style } from "../../types";

const STYLESHEETS: { [id: string]: HTMLStyleElement } = {};
let nextId: number = 0;

export function css(strings, ...args) {
  const name = `__sheet__${nextId++}`;
  const value = String.raw(strings, ...args);
  registerSheet(name, value);
  activateSheet(name);
  return name;
}

export function processSheet(str: string): string {
  const tokens = str.split(/(\{|\}|;)/).map((s) => s.trim());
  const selectorStack: string[][] = [];
  const parts: string[] = [];
  let rules: string[] = [];
  function generateSelector(stackIndex: number, parentSelector?: string) {
    const parts: string[] = [];
    for (const selector of selectorStack[stackIndex]) {
      let part = (parentSelector && parentSelector + " " + selector) || selector;
      if (part.includes("&")) {
        part = selector.replace(/&/g, parentSelector || "");
      }
      if (stackIndex < selectorStack.length - 1) {
        part = generateSelector(stackIndex + 1, part);
      }
      parts.push(part);
    }
    return parts.join(", ");
  }
  function generateRules() {
    if (rules.length) {
      parts.push(generateSelector(0) + " {");
      parts.push(...rules);
      parts.push("}");
      rules = [];
    }
  }
  while (tokens.length) {
    const token = tokens.shift()!;
    if (token === "}") {
      generateRules();
      selectorStack.pop();
    } else {
      if (tokens[0] === "{") {
        generateRules();
        selectorStack.push(token.split(/\s*,\s*/));
        tokens.shift();
      }
      if (tokens[0] === ";") {
        rules.push("  " + token + ";");
      }
    }
  }
  return parts.join("\n");
}
function registerSheet(id: string, css: string) {
  const sheet = document.createElement("style");
  sheet.textContent = processSheet(css);
  STYLESHEETS[id] = sheet;
}

function activateSheet(id: string) {
  const sheet = STYLESHEETS[id];
  sheet.setAttribute("component", id);
  document.head.appendChild(sheet);
}

export function getTextDecoration({
  strikethrough,
  underline,
}: {
  strikethrough?: boolean;
  underline?: boolean;
}): string {
  if (!strikethrough && !underline) {
    return "none";
  }
  return `${strikethrough ? "line-through" : ""} ${underline ? "underline" : ""}`;
}

export function cellStyleToCss(style: Style | undefined): CSSProperties {
  const attributes = cellTextStyleToCss(style);
  if (!style) {
    return attributes;
  }

  if (style.fillColor) {
    attributes["background"] = style.fillColor;
  }

  return attributes;
}

export function cellTextStyleToCss(style: Style | undefined): CSSProperties {
  const attributes: Record<string, string> = {};
  if (!style) {
    return attributes;
  }

  if (style.bold) {
    attributes["font-weight"] = "bold";
  }
  if (style.italic) {
    attributes["font-style"] = "italic";
  }
  if (style.fontSize) {
    attributes["font-size"] = `${style.fontSize}px`;
  }
  if (style.strikethrough || style.underline) {
    let decoration = style.strikethrough ? "line-through" : "";
    decoration = style.underline ? decoration + " underline" : decoration;
    attributes["text-decoration"] = decoration;
  }
  if (style.textColor) {
    attributes["color"] = style.textColor;
  }

  return attributes;
}

export function cssPropertiesToCss(attributes: CSSProperties): string {
  let styleStr = "";
  for (const attName in attributes) {
    if (!attributes[attName]) {
      continue;
    }
    styleStr += `${attName}:${attributes[attName]}; `;
  }

  return styleStr;
}

export function getElementMargins(el: Element) {
  const style = window.getComputedStyle(el);
  return {
    top: parseInt(style.marginTop, 10) || 0,
    bottom: parseInt(style.marginBottom, 10) || 0,
    left: parseInt(style.marginLeft, 10) || 0,
    right: parseInt(style.marginRight, 10) || 0,
  };
}
