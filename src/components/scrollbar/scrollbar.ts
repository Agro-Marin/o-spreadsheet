import { onMounted, xml } from "@odoo/owl";
import { BACKGROUND_GRAY_COLOR, ComponentsImportance, SCROLLBAR_WIDTH } from "../../constants";
import { Component, useLayoutEffect, useRef } from "../../owl3_compatibility_layer";
import { CSSProperties, Pixel, Ref } from "../../types";
import { cssPropertiesToCss } from "../helpers";
import { css } from "../helpers/css";
import { ScrollBar as ScrollBarElement, ScrollDirection } from "../scrollbar";

interface Props {
  width: Pixel;
  height: Pixel;
  direction: ScrollDirection;
  position: CSSProperties;
  offset: Pixel;
  onScroll: (offset: Pixel) => void;
}

css/* scss */ `
  .o-scrollbar {
    position: absolute;
    overflow: auto;
    z-index: ${ComponentsImportance.ScrollBar};
    background-color: ${BACKGROUND_GRAY_COLOR};

    &.corner {
      box-sizing: content-box;
      right: 0px;
      bottom: 0px;
      height: ${SCROLLBAR_WIDTH}px;
      width: ${SCROLLBAR_WIDTH}px;
      border-top: 1px solid #e2e3e3;
      border-left: 1px solid #e2e3e3;
    }
  }
`;

export class ScrollBar extends Component<Props> {
  static props = {
    width: { type: Number, optional: true },
    height: { type: Number, optional: true },
    direction: String,
    position: Object,
    offset: Number,
    onScroll: Function,
  };
  static template = xml/*xml*/ `
    <div
        t-attf-class="o-scrollbar {{this.props.direction}}"
        t-on-scroll="this.onScroll"
        t-custom-ref="scrollbar"
        t-att-style="this.positionCss">
      <div t-att-style="this.sizeCss"/>
    </div>
  `;
  static defaultProps = {
    width: 1,
    height: 1,
  };
  private scrollbarRef!: Ref<HTMLElement>;
  private scrollbar!: ScrollBarElement;

  setup() {
    this.scrollbarRef = useRef("scrollbar");
    this.scrollbar = new ScrollBarElement(this.scrollbarRef.el, this.props.direction);
    onMounted(() => {
      this.scrollbar.el = this.scrollbarRef.el!;
    });
    // TODO improve useEffect dependencies typing in owl
    useLayoutEffect(
      () => {
        if (this.scrollbar.scroll !== this.props.offset) {
          this.scrollbar.scroll = this.props.offset;
        }
      },
      () => [this.scrollbar.scroll, this.props.offset]
    );
  }

  get sizeCss() {
    return cssPropertiesToCss({
      width: `${this.props.width}px`,
      height: `${this.props.height}px`,
    });
  }

  get positionCss() {
    return cssPropertiesToCss(this.props.position);
  }

  onScroll(ev) {
    if (this.props.offset !== this.scrollbar.scroll) {
      this.props.onScroll(this.scrollbar.scroll);
    }
  }
}
