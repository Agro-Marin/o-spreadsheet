import { onMounted, onPatched, useComponent, useState } from "@odoo/owl";
import { Rect } from "../../types";

export function useSpreadsheetRect(): Rect {
  const position = useState({ x: 0, y: 0, width: 0, height: 0 });
  let spreadsheetElement: Element | null = null;
  function updatePosition() {
    if (!spreadsheetElement) {
      spreadsheetElement = document.querySelector(".o-spreadsheet");
    }
    if (spreadsheetElement) {
      const { top, left, width, height } = spreadsheetElement.getBoundingClientRect();
      position.x = left;
      position.y = top;
      position.width = width;
      position.height = height;
    }
  }
  onMounted(updatePosition);
  onPatched(updatePosition);
  return position;
}

export function usePopoverContainer(): Rect {
  const container = useState({ x: 0, y: 0, width: 0, height: 0 });
  const component = useComponent();
  const spreadsheetRect = useSpreadsheetRect();
  function updateRect() {
    const env = component.env;
    const newRect =
      "getPopoverContainerRect" in env && env.getPopoverContainerRect
        ? env.getPopoverContainerRect()
        : spreadsheetRect;
    container.x = newRect.x;
    container.y = newRect.y;
    container.width = newRect.width;
    container.height = newRect.height;
  }
  updateRect();
  onMounted(updateRect);
  onPatched(updateRect);
  return container;
}
