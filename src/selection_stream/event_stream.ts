export interface StreamCallbacks<Event> {
  handleEvent: (event: Event) => void;
  release?: () => void;
}

type Owner = unknown;

interface StreamSubscription<Event> {
  owner: Owner;
  callbacks: StreamCallbacks<Event>;
}

interface SpyStreamSubscription<Event> {
  owner: Owner;
  callbacks: StreamCallbacks<Event>;
}

export class EventStream<Event> {
  private observers: Map<Owner, SpyStreamSubscription<Event>> = new Map();
  private defaultSubscription?: StreamSubscription<Event>;
  private mainSubscription?: StreamSubscription<Event>;

  registerAsDefault(owner: Owner, callbacks: StreamCallbacks<Event>) {
    this.defaultSubscription = { owner, callbacks };
    if (!this.mainSubscription) {
      this.mainSubscription = this.defaultSubscription;
    }
  }

  observe(owner: Owner, callbacks: StreamCallbacks<Event>) {
    this.observers.set(owner, { owner, callbacks });
  }

  capture(owner: Owner, callbacks: StreamCallbacks<Event>) {
    if (this.observers.get(owner)) {
      throw new Error("You are already subscribed forever");
    }
    if (this.mainSubscription?.owner && this.mainSubscription.owner !== owner) {
      this.mainSubscription.callbacks.release?.();
    }
    this.mainSubscription = { owner, callbacks };
  }

  release(owner: Owner) {
    if (this.mainSubscription?.owner !== owner || this.observers.get(owner)) {
      return;
    }
    this.mainSubscription = this.defaultSubscription;
  }

  getBackToDefault() {
    if (this.mainSubscription === this.defaultSubscription) {
      return;
    }
    this.mainSubscription?.callbacks.release?.();
    this.mainSubscription = this.defaultSubscription;
  }

  isListening(owner: Owner): boolean {
    return this.mainSubscription?.owner === owner;
  }

  send(event: Event): void {
    this.mainSubscription?.callbacks.handleEvent(event);
    this.observers.forEach((sub) => sub.callbacks.handleEvent(event));
  }
}
