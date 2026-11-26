import { EventBus } from "../helpers/event_bus";
import { Get, StoreConstructor, StoreParams } from "./store";

interface StoreUpdateEvent {
  type: "store-updated";
}

export class DependencyContainer extends EventBus<StoreUpdateEvent> {
  private dependencies: Map<StoreConstructor, any> = new Map();
  private factory = new StoreFactory(this.get.bind(this));

  inject<T extends StoreConstructor>(Store: T, instance: InstanceType<T>): void {
    if (this.dependencies.has(Store) && this.dependencies.get(Store) !== instance) {
      throw new Error(`Store ${Store.name} already has an instance`);
    }
    this.dependencies.set(Store, instance);
  }

  get<T>(Store: StoreConstructor<T>): T {
    if (!this.dependencies.has(Store)) {
      this.dependencies.set(Store, this.instantiate(Store));
    }
    return this.dependencies.get(Store);
  }

  instantiate<T>(Store: StoreConstructor<T>, ...args: StoreParams<StoreConstructor<T>>): T {
    return this.factory.build(Store, ...args);
  }

  resetStores() {
    this.dependencies.clear();
  }

  dispose() {
    for (const instance of this.dependencies.values()) {
      if ("dispose" in instance && typeof instance.dispose === "function") {
        instance.dispose();
      }
    }
  }
}

class StoreFactory {
  private pendingBuilds: Set<StoreConstructor<any>> = new Set();

  constructor(private get: Get) {}
  build<T>(Store: StoreConstructor<T>, ...args: StoreParams<StoreConstructor<T>>): T {
    if (this.pendingBuilds.has(Store)) {
      throw new Error(
        `Circular dependency detected: ${[...this.pendingBuilds, Store]
          .map((s) => s.name)
          .join(" -> ")}`
      );
    }
    this.pendingBuilds.add(Store);
    const instance = new Store(this.get, ...args);
    this.pendingBuilds.delete(Store);
    return instance;
  }
}
