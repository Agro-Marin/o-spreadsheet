import { deepCopy } from "../../src/helpers";
import { Model } from "../../src/model";
import { MockTransportService } from "../__mocks__/transport_service";
interface CollaborativeEnv {
  network: MockTransportService;
  alice: Model;
  bob: Model;
  charlie: Model;
}

export function setupCollaborativeEnv(
  modelData?: any,
  mockTransportService?: MockTransportService
): CollaborativeEnv {
  const network = mockTransportService || new MockTransportService();
  const emptySheetData = new Model(modelData).exportData();
  const alice = new Model(deepCopy(emptySheetData), {
    transportService: network,
    client: { id: "alice", name: "Alice" },
  });
  const bob = new Model(deepCopy(emptySheetData), {
    transportService: network,
    client: { id: "bob", name: "Bob" },
  });
  const charlie = new Model(deepCopy(emptySheetData), {
    transportService: network,
    client: { id: "charlie", name: "Charlie" },
  });
  return { network, alice, bob, charlie };
}
