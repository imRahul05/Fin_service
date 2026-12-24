import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { formatCompactINR, formatCurrency } from "@/utils/financialUtils";

ChartJS.register(ArcElement, BarElement, CategoryScale, Filler, Legend, LinearScale, LineElement, PointElement, Tooltip);

const read = (name, fallback) => {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
};

/** Current token colours. Call inside render so a theme change is picked up. */
export function chartColors() {
  return {
    series: ["--chart-1", "--chart-2", "--chart-3", "--chart-4", "--chart-5", "--chart-6"].map((v) => read(v, "#2b59d9")),
    ink: read("--ink", "#0c111d"),
    ink3: read("--ink-3", "#667085"),
    line: read("--line", "#e4e7ec"),
    surface: read("--surface", "#ffffff"),
    pos: read("--pos", "#0f7a55"),
    neg: read("--neg", "#c4321f"),
    accent: read("--accent", "#2b59d9"),
  };
}

const tooltip = (c) => ({
  backgroundColor: c.ink,
  titleColor: c.surface,
  bodyColor: c.surface,
  padding: 10,
  cornerRadius: 8,
  boxPadding: 4,
  titleFont: { family: "Geist Variable", weight: "600", size: 12 },
  bodyFont: { family: "Geist Variable", size: 12 },
  callbacks: {
    label: (ctx) => ` ${ctx.dataset.label ? `${ctx.dataset.label}: ` : ""}${formatCurrency(ctx.parsed?.y ?? ctx.parsed)}`,
  },
});

/** Options for bar and line charts in INR. */
export function cartesianOptions({ stacked = false, legend = false } = {}) {
  const c = chartColors();
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: legend, position: "bottom", labels: { color: c.ink3, boxWidth: 8, boxHeight: 8, usePointStyle: true, font: { family: "Geist Variable", size: 12 } } },
      tooltip: tooltip(c),
    },
    scales: {
      x: { stacked, grid: { display: false }, border: { display: false }, ticks: { color: c.ink3, font: { family: "Geist Variable", size: 12 } } },
      y: {
        stacked,
        grid: { color: c.line, drawTicks: false },
        border: { display: false },
        ticks: { color: c.ink3, padding: 8, maxTicksLimit: 5, font: { family: "Geist Variable", size: 12 }, callback: (v) => formatCompactINR(v) },
      },
    },
  };
}

/** Options for a doughnut with the legend rendered by the page itself. */
export function doughnutOptions() {
  const c = chartColors();
  return {
    responsive: true,
    maintainAspectRatio: false,
    cutout: "72%",
    plugins: { legend: { display: false }, tooltip: tooltip(c) },
    elements: { arc: { borderWidth: 2, borderColor: c.surface, borderRadius: 2 } },
  };
}
