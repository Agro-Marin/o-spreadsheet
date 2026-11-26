import { Component } from "@odoo/owl";
import { clip, debounce } from "../../../../../helpers";
import { SpreadsheetChildEnv } from "../../../../../types";
import { Section } from "../../../components/section/section";

interface Props {
  onValueChange: (value: number) => void;
  value: number;
}

export class PieHoleSize extends Component<Props, SpreadsheetChildEnv> {
  static template = "o-spreadsheet.PieHoleSize";
  static components = { Section };
  static props = { onValueChange: Function, value: Number };

  debouncedOnChange = debounce(this.onChange.bind(this), 100);

  onChange(value: string) {
    if (!isNaN(Number(value))) {
      this.props.onValueChange(clip(Number(value), 0, 95));
    }
  }
}
