import { ModelConfig } from "../model";
import { StateObserver } from "../state_observer";
import {
  AdaptSheetName,
  CoreCommand,
  CoreCommandDispatcher,
  RangeProvider,
  UID,
  WorkbookData,
} from "../types";
import { CoreGetters } from "../types/getters";
import { RangeAdapterFunctions } from "../types/misc";
import { BasePlugin } from "./base_plugin";
import { RangeAdapterPlugin } from "./core/range";

export interface CorePluginConfig {
  readonly getters: CoreGetters;
  readonly stateObserver: StateObserver;
  readonly range: RangeAdapterPlugin;
  readonly dispatch: CoreCommandDispatcher["dispatch"];
  readonly canDispatch: CoreCommandDispatcher["dispatch"];
  readonly custom: ModelConfig["custom"];
  readonly external: ModelConfig["external"];
}

export interface CorePluginConstructor {
  new (config: CorePluginConfig): CorePlugin;
  getters: readonly string[];
}

export class CorePlugin<State = any>
  extends BasePlugin<State, CoreCommand>
  implements RangeProvider
{
  protected getters: CoreGetters;
  protected dispatch: CoreCommandDispatcher["dispatch"];
  protected canDispatch: CoreCommandDispatcher["dispatch"];

  constructor({ getters, stateObserver, range, dispatch, canDispatch }: CorePluginConfig) {
    super(stateObserver);
    range.addRangeProvider(this.adaptRanges.bind(this));
    this.getters = getters;
    this.dispatch = dispatch;
    this.canDispatch = canDispatch;
  }

  import(data: WorkbookData) {}
  export(data: WorkbookData) {}

  adaptRanges(
    rangeAdapterFunctions: RangeAdapterFunctions,
    sheetId: UID,
    sheetName: AdaptSheetName
  ): void {}

  garbageCollectExternalResources() {}
}
