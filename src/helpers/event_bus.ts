export class EventBus<Event extends { type: string }> {
  subscriptions: { [eventType: string]: Subscription[] } = {};

  on<T extends Event["type"], E extends Extract<Event, { type: T }>>(
    type: T,
    owner: any,
    callback: (r: Omit<E, "type">) => void
  ) {
    if (!callback) {
      throw new Error("Missing callback");
    }
    if (!this.subscriptions[type]) {
      this.subscriptions[type] = [];
    }
    this.subscriptions[type].push({
      owner,
      callback,
    });
  }

  trigger<T extends Event["type"], E extends Extract<Event, { type: T }>>(
    type: T,
    payload?: Omit<E, "type">
  ) {
    const subs = this.subscriptions[type] || [];
    for (let i = 0, iLen = subs.length; i < iLen; i++) {
      const sub = subs[i];
      sub.callback.call(sub.owner, payload);
    }
  }

  off<T extends Event["type"]>(eventType: T, owner: any) {
    const subs = this.subscriptions[eventType];
    if (subs) {
      this.subscriptions[eventType] = subs.filter((s) => s.owner !== owner);
    }
  }

  clear() {
    this.subscriptions = {};
  }
}


type Callback = (...args: any[]) => void;

interface Subscription {
  owner: any;
  callback: Callback;
}
