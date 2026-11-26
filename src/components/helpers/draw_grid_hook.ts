import { useEffect, useRef } from "@odoo/owl";
import { CANVAS_SHIFT } from "../../constants";
import { Model } from "../../model";
import { useStore } from "../../store_engine";
import { GridRenderer } from "../../stores/grid_renderer_store";
import { RendererStore } from "../../stores/renderer_store";
import { DOMDimension } from "../../types";

export function useGridDrawing(refName: string, model: Model, canvasSize: () => DOMDimension) {
  const canvasRef = useRef(refName);
  useEffect(drawGrid);
  const rendererStore = useStore(RendererStore);
  useStore(GridRenderer);

  function drawGrid() {
    const canvas = canvasRef.el as HTMLCanvasElement;
    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext("2d", { alpha: false })!;
    const thinLineWidth = 0.4 * dpr;
    const renderingContext = {
      ctx,
      dpr,
      thinLineWidth,
    };
    const { width, height } = canvasSize();
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.setAttribute("style", `width:${width}px;height:${height}px;`);
    if (width === 0 || height === 0) {
      return;
    }
    ctx.translate(-CANVAS_SHIFT, -CANVAS_SHIFT);
    ctx.scale(dpr, dpr);

    rendererStore.draw(renderingContext);
  }
}
