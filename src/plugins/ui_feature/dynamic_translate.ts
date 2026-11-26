import { UIPlugin } from "../ui_plugin";

export class DynamicTranslate extends UIPlugin {
  static getters = ["dynamicTranslate"] as const;

  dynamicTranslate(term: string) {
    return term;
  }
}
