import { useMemo } from "react";
import { Line } from "react-chartjs-2";
import { cartesianOptions, chartColors } from "@/lib/charts";
import { useThemeVersion } from "@/hooks/useThemeVersion";

function withQuietXAxis(options) {
  const x = options.scales.x;
  return { ...options, scales: { ...options.scales, x: { ...x, ticks: { ...x.ticks, maxRotation: 0, autoSkipPadding: 18 } } } };
}

/**
 * Line chart for a projection. Series roles: "main" (the option being tried,
 * accent), "base" (today's path, grey) and "target" (a dashed reference line).
 */
export default function ProjectionChart({ chart, height = "h-72" }) {
  const theme = useThemeVersion();

  const { data, options } = useMemo(() => {
    const c = chartColors();
    const style = {
      main: { borderColor: c.series[0], backgroundColor: c.series[0], borderWidth: 2.5 },
      base: { borderColor: c.series[4], backgroundColor: c.series[4], borderWidth: 2 },
      target: { borderColor: c.ink3, backgroundColor: c.ink3, borderWidth: 1.5, borderDash: [5, 4] },
    };
    return {
      data: {
        labels: chart.labels,
        datasets: chart.series.map((s) => ({
          label: s.label,
          data: s.data.map((v) => Math.round(v)),
          tension: 0.25,
          pointRadius: 0,
          pointHoverRadius: 4,
          fill: false,
          ...style[s.role || "main"],
        })),
      },
      options: withQuietXAxis(cartesianOptions({ legend: chart.series.length > 1 })),
    };
    // theme re-reads the token colours after a theme switch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, theme]);

  return (
    <div className={height} role="img" aria-label={`${chart.label}: ${chart.series.map((s) => s.label).join(" and ")}`}>
      <Line key={theme} data={data} options={options} />
    </div>
  );
}
