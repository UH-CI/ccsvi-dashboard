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
  opacity: number;
  // The map's fill for an area with no value, shown as the legend's last entry
  noValueFill: string;
}

// The "No data" entry: a swatch in the map's hatch
const NoValueItem = ({ fill, opacity }: { fill: string; opacity: number }) => (
  <div className={styles["legend-item"]}>
    <svg className={styles["legend-item-color"]} style={{ opacity }}>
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
  opacity,
  noValueFill,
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
          <div
            className={styles["legend-item-color"]}
            style={{ backgroundColor: colors[i], opacity }}
          />
          <span>{label}</span>
        </div>,
      );
    }
    return items;
  }, [bivariate, limits, colors, isCount]);

  if (!bivariate && (!limits || !colors)) return null;

  return (
    <CollapsibleLegend title={title} icon={<LayersIcon className={styles["legend-icon"]} />} order={1}>
      {bivariate ? (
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
                      style={{ backgroundColor: color, opacity }}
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
            <NoValueItem fill={noValueFill} opacity={opacity} />
          </div>
        </div>
      ) : (
        <div className={styles["legend-items"]}>
          {legendLevels}
          <NoValueItem fill={noValueFill} opacity={opacity} />
        </div>
      )}
    </CollapsibleLegend>
  );
};
