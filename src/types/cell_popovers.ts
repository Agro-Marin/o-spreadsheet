import { ComponentConstructor } from "@odoo/owl";
import { Getters } from "./index";
import { CellPosition, PropsOf } from "./misc";
import { Rect } from "./rendering";

export type CellPopoverType = "ErrorToolTip" | "LinkDisplay" | "FilterMenu" | "LinkEditor";
export type PopoverPropsPosition = "top-right" | "bottom-left";

type MaxSizedComponentConstructor = ComponentConstructor & {
  maxSize?: { maxWidth?: number; maxHeight?: number };
};

type CellPopoverBuilder = (
  position: CellPosition,
  getters: Getters
) => CellPopoverComponent<MaxSizedComponentConstructor>;

export interface PopoverBuilders {
  onOpen?: CellPopoverBuilder;
  onHover?: CellPopoverBuilder;
}

export interface ClosedCellPopover {
  isOpen: false;
}

export interface OpenCellPopover {
  isOpen: true;
  type: CellPopoverType;
  col: number;
  row: number;
}

type OpenCellPopoverComponent<C extends ComponentConstructor> = {
  isOpen: true;
  Component: C;
  props: PropsOf<C>;
  cellCorner: PopoverPropsPosition;
};

export type CellPopoverComponent<
  C extends MaxSizedComponentConstructor = MaxSizedComponentConstructor
> = ClosedCellPopover | OpenCellPopoverComponent<C>;

export type PositionedCellPopoverComponent<
  C extends MaxSizedComponentConstructor = MaxSizedComponentConstructor
> = {
  isOpen: true;
  Component: C;
  props: PropsOf<C>;
  anchorRect: Rect;
  cellCorner: PopoverPropsPosition;
};
