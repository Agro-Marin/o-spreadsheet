import { ClientPosition } from "../../src";
import { Session } from "../../src/collaborative/session";

const originalSessionMove = Session.prototype.move;

export function patchSessionMove() {
  Session.prototype.move = function (this: Session, position: ClientPosition) {
    this["_move"](position);
  };
}

export function unPatchSessionMove() {
  Session.prototype.move = originalSessionMove;
}
