---
name: pa-chart-design
description: Chart selection, design and data storytelling for presentations with Apache ECharts (SVG renderer) — choosing the chart from the message, highlighting the takeaway, direct labelling, axis honesty, financial charts (waterfall/bridge, variance, small multiples), statistical charts (distributions, uncertainty, regression), KPI tiles and tables, RTL charts, animation-friendly options, and the ECharts option patterns that work in the deck runtime. Use whenever a slide shows data.
---

# Chart design & data storytelling

## 1. Message → chart
| Message | Chart | Avoid |
|---|---|---|
| Rank / compare categories | Horizontal bar (sorted) | Pie, 3D, unsorted bars |
| Change over time | Line (many points), column (few periods) | Area stacks with > 4 series |
| Part-to-whole (one total) | Single stacked bar / 100% bar, treemap | Pie > 4 slices, donut as decoration |
| Part-to-whole over time | 100% stacked column, stacked area (≤ 4) | Multiple pies |
| Contribution to change | Waterfall / bridge | Two separate bars |
| Plan vs actual / variance | Bullet chart, variance bars (+/−) | Red/green only |
| Distribution | Histogram, box/violin, strip plot | Averages without spread |
| Relationship | Scatter (+ trend line if justified) | Dual-axis lines |
| Flow | Sankey | Spaghetti arrows |
| Geography | Choropleth only if location matters | Maps for non-spatial data |
| Single headline number | Big number tile (+ sparkline) | A chart with one bar |
If the takeaway is a single comparison, consider two numbers side by side instead of a chart.

## 2. Design rules
- **One message per chart**, stated in the action title. The chart makes it obvious in 3 seconds.
- **Highlight**: focus series in `--pa-accent`/`--pa-chart-1`, context in neutral (`--pa-chart-8` or muted). Annotate the key point (markPoint/markLine or an HTML callout).
- **Direct labels** over legends; end-of-line labels for line charts; value labels on bars when ≤ 12 bars.
- **Honest axes**: bars start at 0; line charts may zoom but say so; same scale across small multiples; no dual axes unless labelled and unavoidable.
- **Text ≥ 20px** at 1920 (axis labels 20–24px; values 22–28px). Remove chart junk: no 3D, no heavy gridlines (light `--pa-chart-grid`), no borders/backgrounds.
- **Units, period, source** always present (axis name or subtitle + slide source line).
- **Colorblind-safe**: never encode only by red/green; vary lightness; add signs/icons for +/−.
- **Accuracy**: every value from facts-and-statistics.json or a CSV in research/sources; derived values documented in `charts/DATA.md`.

## 3. ECharts in the runtime
Options are plain JSON (`charts/<id>.json`) or a function (`charts/<id>.js`) — theme `pa` auto-applies fonts, palette, axis colors from tokens. Size the container in the slide (`style="height:620px"`), and always set `grid` margins with `containLabel: true`.
```json
{
  "grid": { "left": 24, "right": 140, "top": 24, "bottom": 24, "containLabel": true },
  "xAxis": { "type": "value", "show": false },
  "yAxis": { "type": "category", "inverse": true, "data": ["Riyadh", "Jeddah", "Dammam"],
             "axisTick": { "show": false }, "axisLine": { "show": false }, "axisLabel": { "fontSize": 26 } },
  "series": [{ "type": "bar", "barWidth": "56%", "data": [
      { "value": 41, "itemStyle": { "color": "#B4432B" } }, { "value": 23 }, { "value": 14 } ],
    "itemStyle": { "color": "#C9C3B8", "borderRadius": [0, 6, 6, 0] },
    "label": { "show": true, "position": "right", "fontSize": 26, "formatter": "{c}%" } }]
}
```
Function form for token colors and RTL:
```js
PA.chart('revenue', ({ rtl, cssVar }) => ({
  grid: { left: 24, right: 24, top: 40, bottom: 24, containLabel: true },
  xAxis: { type: 'category', inverse: rtl, data: ['2021','2022','2023','2024','2025'] },
  yAxis: { type: 'value', position: rtl ? 'right' : 'left', axisLabel: { formatter: '${value}M' } },
  series: [{ type: 'line', smooth: false, symbolSize: 12, data: [12,18,25,31,44],
    lineStyle: { width: 5, color: cssVar('--pa-accent') }, itemStyle: { color: cssVar('--pa-accent') },
    endLabel: { show: true, fontSize: 26, formatter: '${c}M' } }]
}));
```
Animation: the runtime plays ECharts' entry animation when the slide (or the chart's `data-step`) is reached and disables it for PDF. Bars grow from baseline, lines draw left→right — good defaults. Use `animationDelay: (i) => i * 80` for sequential bars in `.js` options. Don't use bounce easing on data.

## 4. Financial visualization
- **Waterfall**: stacked bar with transparent base series; start/end totals in neutral dark, increases positive color, decreases negative color, connectors optional; labels with signs (+4.2, −1.1).
- **Variance**: actual vs plan as bullet chart or diverging bars around 0; show pp vs %.
- **Small multiples** for segments/regions with shared axes.
- Tables: right-align numbers, tabular figures, units in header, highlight the row that matters, ≤ 8 rows on a presented slide.
- Currency & period in every title or axis ("USD m, FY2025").

## 5. Statistical visualization
- Show uncertainty: error bars/CI bands (custom series or `markArea`), sample size `n=` in labels.
- Distributions over means; box plots via the `boxplot` series; scatter with trend line only when the relationship is the point (state r²).
- Don't imply causation from correlation in titles.
- Indexed charts (base = 100) for growth comparisons across different scales; state the base year.

## 6. KPI tiles & tables (HTML, not charts)
Use HTML/CSS for KPI tiles and tables — crisper type, easier RTL, animatable with `data-anim="count"`.

## 7. Check
`pa all` → look at every chart PNG: labels not clipped, highlight visible, numbers equal the source, no empty chart (QA flags `empty-chart` as critical).
