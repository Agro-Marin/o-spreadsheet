import { CoreCommand } from "../commands";
import { UID } from "../misc";
import { WorkbookData } from "../workbook_data";
import { ClientId, ClientWithPosition } from "./session";

interface AbstractMessage {
  version: number;
}

export interface RemoteRevisionMessage extends AbstractMessage {
  type: "REMOTE_REVISION";
  clientId: ClientId;
  commands: readonly CoreCommand[];
  nextRevisionId: UID;
  serverRevisionId: UID;
  timestamp?: number;
}

export interface RevisionUndoneMessage extends AbstractMessage {
  type: "REVISION_UNDONE";
  undoneRevisionId: UID;
  nextRevisionId: UID;
  serverRevisionId: UID;
}

export interface RevisionRedoneMessage extends AbstractMessage {
  type: "REVISION_REDONE";
  redoneRevisionId: UID;
  nextRevisionId: UID;
  serverRevisionId: UID;
}

export interface ClientJoinedMessage extends AbstractMessage {
  type: "CLIENT_JOINED";
  client: ClientWithPosition;
}

export interface ClientLeftMessage extends AbstractMessage {
  type: "CLIENT_LEFT";
  clientId: ClientId;
}

export interface ClientMovedMessage extends AbstractMessage {
  type: "CLIENT_MOVED";
  client: ClientWithPosition;
}

interface SnapshotMessage extends AbstractMessage {
  type: "SNAPSHOT";
  data: WorkbookData;
  serverRevisionId: UID;
  nextRevisionId: UID;
}

export interface SnapshotCreatedMessage extends AbstractMessage {
  type: "SNAPSHOT_CREATED";
  serverRevisionId: UID;
  nextRevisionId: UID;
}

export type CollaborationMessage =
  | RevisionUndoneMessage
  | RevisionRedoneMessage
  | RemoteRevisionMessage
  | SnapshotMessage
  | SnapshotCreatedMessage
  | ClientMovedMessage
  | ClientJoinedMessage
  | ClientLeftMessage;

export type StateUpdateMessage = Extract<CollaborationMessage, { nextRevisionId: UID }>;

export type NewMessageCallback<T = any> = (message: T) => void;

export interface TransportService<T = any> {
  sendMessage: (message: T) => Promise<void>;
  onNewMessage: (id: UID, callback: NewMessageCallback<T>) => void;

  leave: (id: UID) => void;
}
