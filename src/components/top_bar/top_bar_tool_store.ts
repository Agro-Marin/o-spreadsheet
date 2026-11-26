import { Component } from "@odoo/owl";

export class TopBarToolStore {
  mutators = ["closeDropdowns", "openDropdown"] as const;
  private _currentDropdown: Component | null = null;

  closeDropdowns() {
    this._currentDropdown = null;
  }

  openDropdown(dropdownComponent: Component) {
    this._currentDropdown = dropdownComponent;
  }

  get currentDropdown() {
    return this._currentDropdown;
  }
}
