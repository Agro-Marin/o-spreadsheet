import type { ChartConfiguration, ChartOptions } from "chart.js";
import {
  areChartJSExtensionsLoaded,
  registerChartJSExtensions,
  unregisterChartJsExtensions,
} from "../../../components/figures/chart/chartJs/chart_js_extension";
import { Figure } from "../../../types";
import { ChartType, GaugeChartRuntime, ScorecardChartRuntime } from "../../../types/chart";
import { ChartRuntime } from "../../../types/chart/chart";
import { deepCopy } from "../../misc";
import { drawGaugeChart } from "./gauge_chart_rendering";
import { drawScoreChart } from "./scorecard_chart";
import { getScorecardConfiguration } from "./scorecard_chart_config_builder";

export const CHART_COMMON_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  elements: {
    line: {
      fill: false,
    },
    point: {
      hitRadius: 15,
    },
  },
  animation: false,
  events: ["mousemove", "mouseout", "click", "touchstart", "touchmove", "mouseup"],
} satisfies ChartOptions;

export function chartToImageUrl(
  runtime: ChartRuntime,
  figure: Figure,
  type: ChartType
): string | undefined {
  const div = document.createElement("div");
  div.style.width = `${figure.width}px`;
  div.style.height = `${figure.height}px`;
  const canvas = document.createElement("canvas");
  div.append(canvas);
  canvas.setAttribute("width", figure.width.toString());
  canvas.setAttribute("height", figure.height.toString());
  let imageContent: string | undefined;
  document.body.append(div);
  if ("chartJsConfig" in runtime) {
    const extensionsLoaded = areChartJSExtensionsLoaded();
    if (!extensionsLoaded) {
      registerChartJSExtensions();
    }
    const config = deepCopy(runtime.chartJsConfig);
    config.plugins = [backgroundColorChartJSPlugin];
    const chart = new globalThis.Chart(
      canvas as HTMLCanvasElement,
      config as ChartConfiguration<any>
    );
    imageContent = chart.toBase64Image() as string;
    chart.destroy();
    if (!extensionsLoaded) {
      unregisterChartJsExtensions();
    }
  } else if (type === "scorecard") {
    const design = getScorecardConfiguration(figure, runtime as ScorecardChartRuntime);
    drawScoreChart(design, canvas);
    imageContent = canvas.toDataURL();
  } else if (type === "gauge") {
    drawGaugeChart(canvas, runtime as GaugeChartRuntime);
    imageContent = canvas.toDataURL();
  }
  div.remove();
  return imageContent;
}

export async function chartToImageFile(
  runtime: ChartRuntime,
  figure: Figure,
  type: ChartType
): Promise<File | undefined> {
  const div = document.createElement("div");
  div.style.width = `${figure.width}px`;
  div.style.height = `${figure.height}px`;
  div.style.position = "fixed";
  div.style.opacity = "0";
  const canvas = document.createElement("canvas");
  div.append(canvas);
  canvas.setAttribute("width", figure.width.toString());
  canvas.setAttribute("height", figure.height.toString());
  document.body.append(div);
  let chartBlob: Blob | null = null;
  if ("chartJsConfig" in runtime) {
    const extensionsLoaded = areChartJSExtensionsLoaded();
    if (!extensionsLoaded) {
      registerChartJSExtensions();
    }
    const config = deepCopy(runtime.chartJsConfig);
    config.plugins = [backgroundColorChartJSPlugin];
    const chart = new globalThis.Chart(
      canvas as HTMLCanvasElement,
      config as ChartConfiguration<any>
    );
    chartBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    chart.destroy();
    if (!extensionsLoaded) {
      unregisterChartJsExtensions();
    }
  } else if (type === "scorecard") {
    const design = getScorecardConfiguration(figure, runtime as ScorecardChartRuntime);
    drawScoreChart(design, canvas);
    chartBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  } else if (type === "gauge") {
    drawGaugeChart(canvas, runtime as GaugeChartRuntime);
    chartBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  }
  div.remove();
  return chartBlob ? new File([chartBlob], "chart.png", { type: "image/png" }) : undefined;
}

const backgroundColorChartJSPlugin = {
  id: "customCanvasBackgroundColor",
  beforeDraw: (chart) => {
    const { ctx } = chart;
    ctx.save();
    ctx.globalCompositeOperation = "destination-over";
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  },
};
