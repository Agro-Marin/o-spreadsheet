import { deepEquals, toHex } from "../../helpers";
import {
  getBoundingRectAsPOJO,
  getCurrentSelection,
  iterateChildren,
} from "../helpers/dom_helpers";
import { NEWLINE } from "./../../constants";
import { HtmlContent } from "./composer/composer";

export class ContentEditableHelper {
  el: HTMLElement;
  constructor(el: HTMLElement) {
    this.el = el;
  }

  updateEl(el: HTMLElement) {
    this.el = el;
  }

  selectRange(start: number, end: number) {
    const selection = window.getSelection()!;
    const { start: currentStart, end: currentEnd } = this.getCurrentSelection();

    if (currentStart === start && currentEnd === end) {
      return;
    }
    if (selection.rangeCount === 0) {
      const range = document.createRange();
      selection.addRange(range);
    }
    const currentRange = selection.getRangeAt(0);
    let range: Range;
    if (this.el.contains(currentRange.startContainer)) {
      range = currentRange;
    } else {
      range = document.createRange();
      selection.removeAllRanges();
      selection.addRange(range);
    }
    if (start === end && start === 0) {
      range.setStart(this.el, 0);
      range.setEnd(this.el, 0);
    } else {
      const textLength = this.getText().length;
      if (start < 0 || end > textLength) {
        console.warn(
          `wrong selection asked start ${start}, end ${end}, text content length ${textLength}`
        );
        if (start < 0) {
          start = 0;
        }
        if (end > textLength) {
          end = textLength;
        }
        if (start > textLength) {
          start = textLength;
        }
      }
      const startNode = this.findChildAtCharacterIndex(start);
      const endNode = this.findChildAtCharacterIndex(end);

      if (start <= end) {
        range.setStart(startNode.node, startNode.offset);
        range.setEnd(endNode.node, endNode.offset);
      } else {
        range.setStart(endNode.node, endNode.offset);
        range.setEnd(startNode.node, startNode.offset);
      }
    }
  }

  private findChildAtCharacterIndex(offset: number): { node: Node; offset: number } {
    const it = iterateChildren(this.el);
    let current, previous;
    let usedCharacters = offset;
    let isFirstParagraph = true;
    do {
      current = it.next();
      if (!current.done && !current.value.hasChildNodes()) {
        if (current.value.textContent && current.value.textContent.length < usedCharacters) {
          usedCharacters -= current.value.textContent.length;
        } else if (
          current.value.textContent &&
          current.value.textContent.length >= usedCharacters
        ) {
          it.return(current.value);
        }
        previous = current.value;
      }
      if (!current.done && current.value.nodeName === "P") {
        if (isFirstParagraph) {
          isFirstParagraph = false;
        } else {
          usedCharacters--;
        }
      }
    } while (!current.done && usedCharacters);

    if (current.value) {
      return { node: current.value, offset: usedCharacters };
    }
    return { node: previous, offset: usedCharacters };
  }

  setText(contents: HtmlContent[][]) {
    if (contents.length === 0) {
      this.removeAll();
      return;
    }

    const childElements = Array.from(this.el.childNodes);
    const contentLength = contents.length;

    for (let i = 0; i < contentLength; i++) {
      const line = contents[i];
      const childElement = childElements[i];

      let newChild = false;
      let p: HTMLParagraphElement;
      if (childElement && childElement.nodeName === "P") {
        p = childElement as HTMLParagraphElement;
      } else {
        newChild = true;
        p = document.createElement("p");
      }

      const lineLength = line.length;
      const existingChildren = Array.from(p.childNodes);

      for (let j = 0; j < lineLength; j++) {
        const content = line[j];
        const child = existingChildren[j];
        const childIsSpan = child && "tagName" in child && child.tagName === "SPAN";
        if (childIsSpan && compareContentToSpanElement(content, child as HTMLSpanElement)) {
          continue;
        }
        if (!content.value && !content.classes?.length) {
          if (child) {
            p.removeChild(child);
          }
          continue;
        }
        const span = document.createElement("span");
        span.innerText = content.value;
        span.style.color = content.color || "";
        span.addEventListener("mousemove", () => {
          content.onHover?.(getBoundingRectAsPOJO(span));
        });
        span.addEventListener("mouseleave", () => {
          content.onStopHover?.();
        });
        span.classList.add(...(content.classes || []));

        if (child) {
          p.replaceChild(span, child);
        } else {
          p.appendChild(span);
        }
      }

      if (existingChildren.length > lineLength) {
        for (let i = lineLength; i < existingChildren.length; i++) {
          p.removeChild(existingChildren[i]);
        }
      }

      if (!p.hasChildNodes()) {
        p.appendChild(document.createElement("span"));
      }

      if (newChild) {
        if (childElement) {
          this.el.replaceChild(p, childElement);
        } else {
          this.el.appendChild(p);
        }
      }
    }
    if (childElements.length > contentLength) {
      for (let i = contentLength; i < childElements.length; i++) {
        this.el.removeChild(childElements[i]);
      }
    }
  }

  scrollSelectionIntoView() {
    const focusedNode = document.getSelection()?.focusNode;
    if (!focusedNode || !this.el.contains(focusedNode)) {
      return;
    }
    const element = focusedNode instanceof HTMLElement ? focusedNode : focusedNode.parentElement;
    element?.scrollIntoView?.({ block: "nearest" });
  }

  removeSelection() {
    const selection = window.getSelection()!;
    selection.removeAllRanges();
  }

  private removeAll() {
    if (this.el) {
      while (this.el.firstChild) {
        this.el.removeChild(this.el.firstChild);
      }
    }
  }

  getCurrentSelection() {
    return getCurrentSelection(this.el);
  }

  getText(): string {
    let text = "";
    let isFirstParagraph = true;
    let emptyParagraph = false;
    const it = iterateChildren(this.el);
    for (let current = it.next(); !current.done; current = it.next()) {
      if (
        current.value.nodeName === "P" ||
        (current.value.nodeName === "DIV" && current.value !== this.el)
      ) {
        if (isFirstParagraph) {
          isFirstParagraph = false;
        } else {
          text += NEWLINE;
        }
        emptyParagraph = isEmptyParagraph(current.value);
        continue;
      }
      if (!current.value.hasChildNodes()) {
        if (current.value.nodeName === "BR" && !emptyParagraph) {
          text += NEWLINE;
        }
        text += current.value.textContent;
      }
    }
    return text;
  }
}

function compareContentToSpanElement(content: HtmlContent, node: HTMLElement): boolean {
  const contentColor = content.color ? toHex(content.color) : "";
  const nodeColor = node.style?.color ? toHex(node.style.color) : "";

  const sameColor = contentColor === nodeColor;
  const sameClass = deepEquals(content.classes, [...node.classList]);
  const sameContent = node.innerText === content.value;
  return sameColor && sameClass && sameContent;
}

const doc = new DOMParser();
const brNode = doc.parseFromString("<br>", "text/html").body.firstChild;
const spanBrNode = doc.parseFromString("<span><br></span>", "text/html").body.firstChild;

function isEmptyParagraph(node: Node) {
  if (node.childNodes.length > 1) {
    return false;
  }
  const node2 = node.firstChild?.cloneNode(true);
  if (!node2) {
    return true;
  }
  if (!(node2 instanceof Element)) {
    return false;
  }
  node2.removeAttribute("class");
  node2.removeAttribute("style");
  return node2.isEqualNode(brNode) || node2.isEqualNode(spanBrNode) || false;
}
