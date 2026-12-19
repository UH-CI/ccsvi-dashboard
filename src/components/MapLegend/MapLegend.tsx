import React, { useMemo, useState } from "react";
import LayersIcon from "@mui/icons-material/Layers";
import { Tooltip } from "@mui/material";
import styles from "./MapLegend.module.scss";
import { ComputedBivariateColorScale } from "../../utils/colorThresholds";
import { CollapsibleLegend } from "./CollapsibleLegend";

interface MapLegendProps {
  title: string;
  limits: number[] | null;
  colors: string[] | null;
  bivariate?: ComputedBivariateColorScale;
  metric1Label?: string;
  metric2Label?: string;
  isCount?: boolean;
  // The map's fill for an area with no value, shown as the legend's last entry
  noValueFill: string;
  boundaryEncoding?: { breaks1: number[]; breaks2?: number[] };
}

// The "No data" entry: a swatch in the map's hatch
const NoValueItem = ({ fill }: { fill: string }) => (
  <div className={styles["legend-item"]}>
    <svg className={styles["legend-item-color"]}>
      <rect width="100%" height="100%" fill={fill} />
    </svg>
    <span>No data</span>
  </div>
);

export const MapLegend: React.FC<MapLegendProps> = ({
  title,
  limits,
  colors,
  bivariate,
  metric1Label,
  metric2Label,
  isCount,
  noValueFill,
  boundaryEncoding,
}) => {
  const [labelsHovered, setLabelsHovered] = useState(false);

  const legendLevels = useMemo(() => {
    if (bivariate || !limits || !colors || limits.length < 2) return [];

    const items = [];
    for (let i = limits.length - 2; i >= 0; i--) {
      const fmt = (n: number) => (isCount ? n.toFixed(0) : `${Math.round(n)}%`);
      const label =
        i === limits.length - 2
          ? `> ${fmt(limits[i])}`
          : i === 0
            ? isCount
              ? "0"
              : `≤ ${fmt(limits[i + 1])}`
            : `${fmt(limits[i])} – ${fmt(limits[i + 1])}`;
      items.push(
        <div key={i} className={styles["legend-item"]}>
          <div className={styles["legend-item-color"]} style={{ backgroundColor: colors[i] }} />
          <span>{label}</span>
        </div>,
      );
    }
    return items;
  }, [bivariate, limits, colors, isCount]);

  if (!boundaryEncoding && !bivariate && (!limits || !colors)) return null;

  const formatValue = (value: number) => (isCount ? value.toFixed(0) : `${Math.round(value)}%`);
  const boundaryWidths = [0.75, 1.4, 2.2];
  const boundaryPatterns: Array<"dotted" | "dashed" | "solid"> = ["dotted", "dashed", "solid"];

  return (
    <CollapsibleLegend title={title} icon={<LayersIcon className={styles["legend-icon"]} />} order={1}>
      {boundaryEncoding ? (
        boundaryEncoding.breaks2 ? (
          <div className={styles["legend-bivariate"]}>
            <span className={styles["legend-bivariate-label-y"]}>{metric2Label ?? "Metric 2"}</span>
            <div className={styles["legend-bivariate-right"]}>
              <div className={styles["legend-bivariate-grid"]}>
                {[2, 1, 0].map((row) => (
                  <div key={row} className={styles["legend-bivariate-row"]}>
                    {[0, 1, 2].map((column) => (
                      <div key={column} className={styles["legend-bivariate-cell"]}>
                        <span
                          className={styles["legend-boundary-line"]}
                          style={{
                            borderTopWidth: `${boundaryWidths[column]}px`,
                            borderTopStyle: boundaryPatterns[row],
                          }}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              <span className={styles["legend-bivariate-label-x"]}>
                Width: {metric1Label ?? "Metric 1"} low-to-high / Pattern:{" "}
                {metric2Label ?? "Metric 2"} low-to-high
              </span>
              <NoValueItem fill={noValueFill} />
            </div>
          </div>
        ) : (
          <div className={styles["legend-items"]}>
            {boundaryWidths.map((width, index) => {
              const label =
                index === 0
                  ? `≤ ${formatValue(boundaryEncoding.breaks1[0])}`
                  : index === 1
                    ? `> ${formatValue(boundaryEncoding.breaks1[0])} – ≤ ${formatValue(boundaryEncoding.breaks1[1])}`
                    : `> ${formatValue(boundaryEncoding.breaks1[1])}`;
              return (
                <div key={index} className={styles["legend-item"]}>
                  <span
                    className={styles["legend-boundary-line"]}
                    style={{ borderTopWidth: `${width}px` }}
                  />
                  <span>{label}</span>
                </div>
              );
            })}
            <NoValueItem fill={noValueFill} />
          </div>
        )
      ) : bivariate ? (
        <div className={styles["legend-bivariate"]}>
          <Tooltip title={<span>{metric2Label ?? ""}</span>} placement="left" open={labelsHovered}>
            <span
              className={styles["legend-bivariate-label-y"]}
              onMouseEnter={() => setLabelsHovered(true)}
              onMouseLeave={() => setLabelsHovered(false)}
            >
              {metric2Label ?? "Metric 2"}
            </span>
          </Tooltip>
          <div className={styles["legend-bivariate-right"]}>
            <div className={styles["legend-bivariate-grid"]}>
              {[...bivariate.palette].reverse().map((rowColors, rowIdx) => (
                <div key={rowIdx} className={styles["legend-bivariate-row"]}>
                  {rowColors.map((color, col) => (
                    <div
                      key={`${rowIdx}-${col}`}
                      className={styles["legend-bivariate-cell"]}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <Tooltip title={metric1Label ?? ""} placement="bottom" open={labelsHovered}>
              <span
                className={styles["legend-bivariate-label-x"]}
                onMouseEnter={() => setLabelsHovered(true)}
                onMouseLeave={() => setLabelsHovered(false)}
              >
                {metric1Label ?? "Metric 1"}
              </span>
            </Tooltip>
            <NoValueItem fill={noValueFill} />
          </div>
        </div>
      ) : (
        <div className={styles["legend-items"]}>
          {legendLevels}
          <NoValueItem fill={noValueFill} />
        </div>
      )}
    </CollapsibleLegend>
  );
};
