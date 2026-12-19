import React, { useCallback } from "react";
import type { Feature, FeatureCollection, Geometry, GeoJsonProperties } from "geojson";
import type { LeafletMouseEvent } from "leaflet";
import { GenericPolygonLayer, type StyleConfig } from "../GenericPolygonLayer/GenericPolygonLayer";
import { AreaPopupContent } from "../../FeaturePopup/AreaPopupContent";
import type { MetricLookup } from "../../SingleMapView/hooks/useMetricLookups";
import { useBoundary } from "../../../api/queries/boundaries";
import { useFilteredGeoids } from "../../../api/queries/filter";
import { useFilterStore } from "../../../stores/useFilterStore";
import { useMapState, useMapStore } from "../../../stores/useMapStore";
import { useMapLayersStore } from "../../../stores/useMapLayersStore";
import { OUTSIDE_RANGE_FILL, OUTSIDE_RANGE_OUTLINE } from "../../../config/colorSchemes";
import { POLYGON_LAYERS } from "../../../config/layers";

type AreaFeature = Feature<Geometry, GeoJsonProperties>;

interface ChoroplethLayerProps {
  mapId: string;
  // Hawaiian Homelands areas, else block groups
  homelands: boolean;
  metric1: MetricLookup;
  metric2: MetricLookup | null;
  // The indicators' names, as the popup shows them
  label1: string;
  label2?: string;
  getColor: (value: number | null, value2?: number | null) => string;
  boundaryBreaks1: number[] | null;
  boundaryBreaks2: number[] | null;
}

// Block groups or Hawaiian Homelands coloured by the map's indicator; clicking one selects it and
// opens its popup. An area left out by the Filter can't be clicked.
export const ChoroplethLayer: React.FC<ChoroplethLayerProps> = ({
  mapId,
  homelands,
  metric1,
  metric2,
  label1,
  label2,
  getColor,
  boundaryBreaks1,
  boundaryBreaks2,
}) => {
  const config = POLYGON_LAYERS[homelands ? "hawaiianHomelands" : "censusBlockGroups"];
  const data = useBoundary(homelands ? "homelands" : "blockGroups") as
    | FeatureCollection<Geometry, GeoJsonProperties>
    | undefined;
  const filteredGeoids = useFilteredGeoids();
  const { primary: filterRange, comparison: filterRange2 } = useFilterStore(
    (state) => state.ranges,
  );
  const map = useMapState(mapId)!;
  const activeFeatureGeoid = map.activeFeature?.geoid;
  const opacity = map.opacities[homelands ? "hawaiianHomelands" : "census"];
  const updateMapActiveFeature = useMapStore((state) => state.updateMapActiveFeature);
  const raster = useMapLayersStore((state) => state.rasters[mapId]);

  const geoidOf = useCallback(
    (feature: AreaFeature) => String(feature.properties?.[config.geoidProperty] ?? ""),
    [config],
  );

  const isMatched = useCallback(
    (feature: AreaFeature) => filteredGeoids == null || filteredGeoids.has(geoidOf(feature)),
    [filteredGeoids, geoidOf],
  );

  const getStyle = useCallback(
    (feature: AreaFeature | undefined): StyleConfig => {
      const geoid = feature ? geoidOf(feature) : "";
      if (!geoid) return config.styles.default as StyleConfig;

      const metricValue = metric1.getData(geoid).value;
      const metricValue2 = metric2?.getData(geoid).value ?? undefined;
      const noValue = metricValue === null || (metric2 !== null && metricValue2 == null);

      const outOfRange =
        (filterRange != null &&
          metricValue != null &&
          (metricValue < filterRange[0] || metricValue > filterRange[1])) ||
        (filterRange2 != null &&
          metricValue2 != null &&
          (metricValue2 < filterRange2[0] || metricValue2 > filterRange2[1]));

      const fillColor = outOfRange ? OUTSIDE_RANGE_FILL : getColor(metricValue, metricValue2);

      if (raster) {
        const classOf = (value: number | null | undefined, breaks: number[] | null) =>
          value == null || !breaks ? 1 : value <= breaks[0] ? 0 : value <= breaks[1] ? 1 : 2;
        const primaryClass = classOf(metricValue, boundaryBreaks1);
        const comparisonClass = classOf(metricValue2, boundaryBreaks2);
        const weight = [0.75, 1.4, 2.2][primaryClass];
        const dashArray = metric2 ? ["1, 4", "5, 3", undefined][comparisonClass] : undefined;
        const encodingStyle: StyleConfig = {
          fillColor,
          fillOpacity: noValue ? 0.45 : 0,
          color:
            filteredGeoids != null && !filteredGeoids.has(geoid)
              ? "#888888"
              : outOfRange
                ? OUTSIDE_RANGE_OUTLINE
                : "#263238",
          weight,
          opacity: filteredGeoids != null && !filteredGeoids.has(geoid) ? 0.45 : 0.9,
          ...(dashArray && { dashArray }),
        };

        if (filteredGeoids != null && !filteredGeoids.has(geoid)) {
          return {
            ...encodingStyle,
            fillColor: noValue ? fillColor : "transparent",
            fillOpacity: noValue ? 0.45 : 0,
            weight: 0.6,
          };
        }

        if (filteredGeoids != null) {
          return {
            ...encodingStyle,
            color: config.styles.filterMatch.color as string,
            weight: 2.6,
            opacity: 1,
          };
        }

        return encodingStyle;
      }

      if (filteredGeoids != null) {
        if (filteredGeoids.has(geoid)) {
          return {
            ...config.styles.default,
            fillColor,
            ...config.styles.filterMatch,
          } as StyleConfig;
        }
        // Left out by the Filter; an area with no value keeps its hatch so it still reads as "no value"
        return { ...config.styles.disabled, ...(noValue && { fillColor }) } as StyleConfig;
      }

      return {
        ...config.styles.default,
        fillColor,
        color: outOfRange ? OUTSIDE_RANGE_OUTLINE : config.styles.default.color,
      } as StyleConfig;
    },
    [
      config,
      geoidOf,
      metric1,
      metric2,
      getColor,
      filteredGeoids,
      raster,
      boundaryBreaks1,
      boundaryBreaks2,
      filterRange,
      filterRange2,
    ],
  );

  const getHighlightStyle = useCallback(
    (feature: AreaFeature, baseStyle: StyleConfig | undefined): StyleConfig => {
      if (raster) {
        return {
          ...config.styles.highlight,
          fillColor: baseStyle?.fillColor || config.styles.default.fillColor,
          fillOpacity: baseStyle?.fillOpacity ?? 0,
        } as StyleConfig;
      }
      const base = {
        ...config.styles.highlight,
        fillColor: baseStyle?.fillColor || config.styles.default.fillColor,
      } as StyleConfig;
      if (filteredGeoids != null && isMatched(feature)) {
        return { ...base, color: config.styles.filterMatch.color as string };
      }
      return base;
    },
    [config, filteredGeoids, isMatched, raster],
  );

  // Selects the clicked area, or clears the selection when it's the one already selected
  const handleClick = useCallback(
    (feature: AreaFeature, e: LeafletMouseEvent) => {
      if (!isMatched(feature)) return;
      e.target.bringToFront();
      const geoid = geoidOf(feature);
      updateMapActiveFeature(mapId, geoid === activeFeatureGeoid ? undefined : { geoid });
    },
    [isMatched, geoidOf, updateMapActiveFeature, mapId, activeFeatureGeoid],
  );

  // An area the Filter left out has no popup
  const renderPopup = useCallback(
    (feature: AreaFeature) =>
      isMatched(feature) ? (
        <AreaPopupContent
          feature={feature}
          mapId={mapId}
          homelands={homelands}
          fields={config.popup.fields}
          geoidProperty={config.geoidProperty}
          label1={label1}
          metric1={metric1}
          label2={label2}
          metric2={metric2}
        />
      ) : null,
    [isMatched, mapId, homelands, config, label1, metric1, label2, metric2],
  );

  return (
    <GenericPolygonLayer
      data={data ?? null}
      mapId={mapId}
      layerType={homelands ? "hawaiian-homelands" : "census"}
      geoidProperty={config.geoidProperty}
      // While filtered, or over a raster, the styles set their own opacity
      layerOpacity={filteredGeoids != null || raster ? undefined : opacity}
      getStyle={getStyle}
      getHighlightStyle={getHighlightStyle}
      activeFeatureGeoid={activeFeatureGeoid}
      onFeatureClick={handleClick}
      renderPopup={renderPopup}
    />
  );
};
