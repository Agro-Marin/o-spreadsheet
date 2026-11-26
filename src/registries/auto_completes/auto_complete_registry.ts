import { HtmlContent } from "../../components/composer/composer/composer";
import { EnrichedToken } from "../../formulas/composer_tokenizer";
import { CellPosition, Getters } from "../../types";
import { Registry } from "../registry";

export interface AutoCompleteProposal {
  text: string;
  description?: string;
  htmlContent?: HtmlContent[];
  fuzzySearchKey?: string;
  alwaysExpanded?: boolean;
}

export interface AutoCompleteProvider {
  proposals: AutoCompleteProposal[];
  selectProposal(text: string): void;
  autoSelectFirstProposal: boolean;
  canBeToggled?: boolean;
}

interface ComposerStoreInterface {
  currentEditedCell?: CellPosition;
  changeComposerCursorSelection(start: number, end: number): void;
  replaceComposerCursorSelection(text: string): void;
  setCurrentContent(content: string): void;
  stopEdition(): void;
  currentContent: string;
  currentTokens: EnrichedToken[];
}

export interface AutoCompleteProviderDefinition {
  sequence?: number;
  autoSelectFirstProposal?: boolean;
  canBeToggled?: boolean;
  displayAllOnInitialContent?: boolean;
  maxDisplayedProposals?: number;
  getProposals(
    this: { composer: ComposerStoreInterface; getters: Getters },
    tokenAtCursor: EnrichedToken,
    content: string
  ): AutoCompleteProposal[] | Promise<AutoCompleteProposal[]> | undefined;
  selectProposal(
    this: { composer: ComposerStoreInterface },
    tokenAtCursor: EnrichedToken,
    text: string
  ): void;
}

export const autoCompleteProviders = new Registry<AutoCompleteProviderDefinition>();
