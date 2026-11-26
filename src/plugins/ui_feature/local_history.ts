import { Session } from "../../collaborative/session";
import { MAX_HISTORY_STEPS } from "../../constants";
import { canRepeatRevision, repeatRevision } from "../../history/repeat_commands/repeat_revision";
import { Command, CommandResult, UID } from "../../types";
import { UIPlugin, UIPluginConfig } from "../ui_plugin";

export class HistoryPlugin extends UIPlugin {
  static getters = ["canUndo", "canRedo"] as const;
  private undoStack: UID[] = [];

  private redoStack: UID[] = [];

  private session: Session;

  constructor(config: UIPluginConfig) {
    super(config);
    this.session = config.session;
    this.session.on("new-local-state-update", this, this.onNewLocalStateUpdate);
    this.session.on("snapshot", this, () => {
      this.undoStack = [];
      this.redoStack = [];
    });
  }

  allowDispatch(cmd: Command): CommandResult {
    switch (cmd.type) {
      case "REQUEST_UNDO":
        if (!this.canUndo()) {
          return CommandResult.EmptyUndoStack;
        }
        break;
      case "REQUEST_REDO":
        if (!this.canRedo()) {
          return CommandResult.EmptyRedoStack;
        }
        break;
    }
    return CommandResult.Success;
  }

  handle(cmd: Command) {
    switch (cmd.type) {
      case "REQUEST_UNDO":
      case "REQUEST_REDO":
        // We wait a global confirmation from the server. The goal is to avoid handling concurrent
        this.requestHistoryChange(cmd.type === "REQUEST_UNDO" ? "UNDO" : "REDO");
    }
  }

  finalize() {}

  private requestHistoryChange(type: "UNDO" | "REDO") {
    const id = type === "UNDO" ? this.undoStack.pop() : this.redoStack.pop();
    if (!id) {
      const lastNonRedoRevision = this.getPossibleRevisionToRepeat();
      if (!lastNonRedoRevision) {
        return;
      }

      const repeatedCommands = repeatRevision(lastNonRedoRevision, this.getters);
      if (!repeatedCommands) {
        return;
      }

      if (!Array.isArray(repeatedCommands)) {
        this.dispatch(repeatedCommands.type, repeatedCommands);
        return;
      }

      for (const command of repeatedCommands) {
        this.dispatch(command.type, command);
      }
      return;
    }
    if (type === "UNDO") {
      this.session.undo(id);
      this.redoStack.push(id);
    } else {
      this.session.redo(id);
      this.undoStack.push(id);
    }
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }

  canRedo(): boolean {
    if (this.redoStack.length > 0) {
      return true;
    }
    const lastNonRedoRevision = this.getPossibleRevisionToRepeat();
    return canRepeatRevision(lastNonRedoRevision);
  }

  private onNewLocalStateUpdate({ id }: { id: UID }) {
    this.undoStack.push(id);
    this.redoStack = [];
    if (this.undoStack.length > MAX_HISTORY_STEPS) {
      this.undoStack.shift();
    }
  }

  private getPossibleRevisionToRepeat() {
    return this.session.getLastLocalNonEmptyRevision();
  }
}
