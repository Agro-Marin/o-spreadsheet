import { Color, SpreadsheetChildEnv } from "../types";

export type MenuItemOrSeparator = Action | "separator";

export interface ActionSpec {
  name: string | ((env: SpreadsheetChildEnv) => string);
  description?: string | ((env: SpreadsheetChildEnv) => string);
  sequence?: number;
  id?: string;
  isVisible?: (env: SpreadsheetChildEnv) => boolean;
  isEnabled?: (env: SpreadsheetChildEnv) => boolean;
  isActive?: (env: SpreadsheetChildEnv) => boolean;
  icon?: string | ((env: SpreadsheetChildEnv) => string);
  iconColor?: Color;
  secondaryIcon?: string | ((env: SpreadsheetChildEnv) => string);
  isReadonlyAllowed?: boolean;
  execute?: (env: SpreadsheetChildEnv, isMiddleClick?: boolean) => unknown;
  children?: ActionChildren;
  separator?: boolean;
  textColor?: Color;
  onStartHover?: (env: SpreadsheetChildEnv) => void;
  onStopHover?: (env: SpreadsheetChildEnv) => void;
}

export interface Action {
  name: (env: SpreadsheetChildEnv) => string;
  description: (env: SpreadsheetChildEnv) => string;
  sequence: number;
  id: string;
  isVisible: (env: SpreadsheetChildEnv) => boolean;
  isEnabled: (env: SpreadsheetChildEnv) => boolean;
  isActive?: (env: SpreadsheetChildEnv) => boolean;
  icon: (env: SpreadsheetChildEnv) => string;
  iconColor?: Color;
  secondaryIcon: (env: SpreadsheetChildEnv) => string;
  isReadonlyAllowed: boolean;
  execute?: (env: SpreadsheetChildEnv, isMiddleClick?: boolean) => unknown;
  children: (env: SpreadsheetChildEnv) => Action[];
  separator: boolean;
  textColor?: Color;
  onStartHover?: (env: SpreadsheetChildEnv) => void;
  onStopHover?: (env: SpreadsheetChildEnv) => void;
}

export type ActionBuilder = (env: SpreadsheetChildEnv) => ActionSpec[];
type ActionChildren = (ActionSpec | ActionBuilder)[];

export function createActions(menuItems: ActionSpec[]): Action[] {
  return menuItems.map(createAction).sort((a, b) => a.sequence - b.sequence);
}

let nextItemId = 1;

export function createAction(item: ActionSpec): Action {
  const name = item.name;
  const children = item.children;
  const description = item.description;
  const icon = item.icon;
  const secondaryIcon = item.secondaryIcon;
  const itemId = item.id || nextItemId++;
  const isEnabled = item.isEnabled ? item.isEnabled : () => true;
  return {
    id: itemId.toString(),
    name: typeof name === "function" ? name : () => name,
    isVisible: item.isVisible ? item.isVisible : () => true,
    isEnabled: isEnabled,
    isActive: item.isActive,
    execute: item.execute
      ? (env, isMiddleClick) => {
          if (isEnabled(env)) {
            return item.execute!(env, isMiddleClick);
          }
          return undefined;
        }
      : undefined,
    children: children
      ? (env) => {
          return children
            .map((child) => (typeof child === "function" ? child(env) : child))
            .flat()
            .map(createAction)
            .sort((a, b) => a.sequence - b.sequence);
        }
      : () => [],
    isReadonlyAllowed: item.isReadonlyAllowed || false,
    separator: item.separator || false,
    icon: typeof icon === "function" ? icon : () => icon || "",
    iconColor: item.iconColor,
    secondaryIcon: typeof secondaryIcon === "function" ? secondaryIcon : () => secondaryIcon || "",
    description: typeof description === "function" ? description : () => description || "",
    textColor: item.textColor,
    sequence: item.sequence || 0,
    onStartHover: item.onStartHover,
    onStopHover: item.onStopHover,
  };
}

export function getMenuItemsAndSeparators(
  env: SpreadsheetChildEnv,
  actions: Action[]
): MenuItemOrSeparator[] {
  const menuItemsAndSeparators: MenuItemOrSeparator[] = [];
  for (let i = 0; i < actions.length; i++) {
    const menuItem = actions[i];
    if (menuItem.isVisible(env)) {
      menuItemsAndSeparators.push(menuItem);
    }
    if (
      menuItem.separator &&
      i !== actions.length - 1 &&
      menuItemsAndSeparators[menuItemsAndSeparators.length - 1] !== "separator"
    ) {
      menuItemsAndSeparators.push("separator");
    }
  }
  if (menuItemsAndSeparators[menuItemsAndSeparators.length - 1] === "separator") {
    menuItemsAndSeparators.pop();
  }
  if (menuItemsAndSeparators.length === 1 && menuItemsAndSeparators[0] === "separator") {
    return [];
  }
  return menuItemsAndSeparators;
}
