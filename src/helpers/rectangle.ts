import { Rect, Zone } from "../types";
import { intersection, union } from "./zones";

export function rectIntersection(rect1: Rect, rect2: Rect): Rect | undefined {
  return zoneToRect(intersection(rectToZone(rect1), rectToZone(rect2)));
}

export function rectUnion(...rects: Rect[]): Rect {
  return zoneToRect(union(...rects.map(rectToZone)))!;
}

function rectToZone(rect: Rect): Zone {
  return {
    left: rect.x,
    top: rect.y,
    right: rect.x + rect.width,
    bottom: rect.y + rect.height,
  };
}

function zoneToRect(zone: Zone | undefined): Rect | undefined {
  if (!zone) {
    return undefined;
  }
  return {
    x: zone.left,
    y: zone.top,
    width: zone.right - zone.left,
    height: zone.bottom - zone.top,
  };
}

export function isPointInsideRect(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && x <= rect.x + rect.width && y >= rect.y && y <= rect.y + rect.height;
}
