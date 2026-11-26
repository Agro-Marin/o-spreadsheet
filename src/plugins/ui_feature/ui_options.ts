import { Command } from "../../types/index";
import { UIPlugin } from "../ui_plugin";

export class UIOptionsPlugin extends UIPlugin {
  static getters = ["shouldShowFormulas"] as const;
  private showFormulas: boolean = false;


  handle(cmd: Command) {
    switch (cmd.type) {
      case "SET_FORMULA_VISIBILITY":
        this.showFormulas = cmd.show;
        break;
    }
  }


  shouldShowFormulas(): boolean {
    return this.showFormulas;
  }
}
