import { CellComposerStore } from "../../../src/components/composer/composer/cell_composer_store";
import { autoCompleteProviders } from "../../../src/registries/auto_completes";
import { registerCleanup } from "../../setup/jest.setup";
import { nextTick } from "../../test_helpers/helpers";
import { makeStore } from "../../test_helpers/stores";

describe("Async auto complete", () => {
  test("only the latest async auto-complete is taken into account", async () => {
    jest.useFakeTimers();
    let delay = 100;
    autoCompleteProviders.add("async_test", {
      sequence: 0,
      async getProposals() {
        const text = `async_test ${delay}`;
        await new Promise((resolve) => setTimeout(resolve, delay));
        return [{ text }];
      },
      selectProposal() {},
    });
    registerCleanup(() => autoCompleteProviders.remove("async_test"));
    const { store: composer } = makeStore(CellComposerStore);
    composer.startEdition();
    composer.setCurrentContent("=a");

    delay = 50;
    composer.setCurrentContent("=as");
    jest.advanceTimersByTime(150);
    await nextTick();
    const proposals = composer.autoCompleteProposals;
    expect(proposals).toHaveLength(1);
    expect(proposals?.[0].text).toEqual("async_test 50");
  });
});
