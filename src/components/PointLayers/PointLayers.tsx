import React, { useState, useEffect, useMemo } from "react";
import { Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import { renderToString } from "react-dom/server";
import * as FaIcons from "react-icons/fa";
import L from "leaflet";
import "leaflet.markercluster";
import { Feature, Point } from "geojson";
import Supercluster from "supercluster";
import styles from "./PointLayers.module.scss";
import type { PointLayerConfig } from "../../types";
import { usePointFilter } from "../../api/queries/filter";
import { useFilteredPoints, usePointFile } from "../../api/queries/points";
import { LayerPopup } from "../FeaturePopup/FeaturePopup";

interface GenericPointMarkersProps {
  config: PointLayerConfig;
}

function pointId(properties: Feature["properties"], idFields: string[]): string | undefined {
  const values = idFields.map((field) => properties?.[field]);
  if (values.some((value) => value == null)) return undefined;
  return values.join("|");
}

interface SuperclusterPointMarkersProps {
  config: PointLayerConfig;
  features: Feature<Point>[];
  matchingIds: Set<string> | null;
  customIcon: L.DivIcon;
  createClusterIcon: (count: number) => L.DivIcon;
}

const SuperclusterPointMarkers: React.FC<SuperclusterPointMarkersProps> = ({
  config,
  features,
  matchingIds,
  customIcon,
  createClusterIcon,
}) => {
  const map = useMap() as L.Map;
  const clusterIndex = useMemo(
    () => {
      const validFeatures = features.filter(
        (
          feature,
        ): feature is Feature<Point, NonNullable<Feature<Point>["properties"]>> => {
          if (
            feature.geometry?.type !== "Point" ||
            !feature.properties ||
            feature.geometry.coordinates.length < 2
          ) {
            return false;
          }

          const [longitude, latitude] = feature.geometry.coordinates;
          if (
            !Number.isFinite(longitude) ||
            !Number.isFinite(latitude) ||
            longitude < -180 ||
            longitude > 180 ||
            latitude < -90 ||
            latitude > 90
          ) {
            return false;
          }

          const featureId = pointId(feature.properties, config.idFields);
          return !matchingIds || (featureId !== undefined && matchingIds.has(featureId));
        },
      );

      return new Supercluster<NonNullable<Feature<Point>["properties"]>>({
        radius: 50,
        maxZoom: 18,
      }).load(validFeatures);
    },
    [config.idFields, features, matchingIds],
  );
  const [visibleFeatures, setVisibleFeatures] =
    useState<ReturnType<typeof clusterIndex.getClusters>>([]);

  useEffect(() => {
    const updateVisibleFeatures = () => {
      const bounds = map.getBounds();
      const clusters = clusterIndex.getClusters(
        [
          bounds.getWest(),
          bounds.getSouth(),
          bounds.getEast(),
          bounds.getNorth(),
        ],
        Math.floor(map.getZoom()),
      );
      setVisibleFeatures(clusters);
    };

    updateVisibleFeatures();
    map.on("moveend", updateVisibleFeatures);
    map.on("zoomend", updateVisibleFeatures);
    return () => {
      map.off("moveend", updateVisibleFeatures);
      map.off("zoomend", updateVisibleFeatures);
    };
  }, [clusterIndex, map]);

  return (
    <>
      {visibleFeatures.map((feature, index) => {
        const [longitude, latitude] = feature.geometry.coordinates;
        const isCluster = feature.properties?.cluster === true;

        if (isCluster) {
          const clusterId = feature.properties?.cluster_id;
          const childCount = feature.properties?.point_count;
          if (typeof clusterId !== "number" || typeof childCount !== "number") return null;

          return (
            <Marker
              key={`cluster-${clusterId}`}
              position={[latitude, longitude]}
              icon={createClusterIcon(childCount)}
              eventHandlers={{
                click: () => {
                  const expansionZoom = clusterIndex.getClusterExpansionZoom(clusterId);
                  map.setView([latitude, longitude], expansionZoom);
                },
              }}
            />
          );
        }

        return (
          <Marker
            key={`${config.id}-${pointId(feature.properties, config.idFields) ?? index}`}
            position={[latitude, longitude]}
            icon={customIcon}
          >
            <Popup>
              <LayerPopup
                properties={feature.properties ?? {}}
                popup={config.popup}
                layerName={config.name}
              />
            </Popup>
          </Marker>
        );
      })}
    </>
  );
};

// Which of this layer's points passed the last Filter press.
// Returns nothing when this layer isn't being filtered, meaning show all its points.
function useMatchingIds({ id, idFields }: PointLayerConfig): Set<string> | null {
  const criteria = usePointFilter(id);
  const points = useFilteredPoints(id, criteria);

  return useMemo(() => {
    if (criteria === null) return null;
    // No neighborhoods matched, so show no points without asking the server
    if (criteria?.noAreasMatched) return new Set();
    if (!points) return null;
    return new Set(
      points.features
        .map((f) => pointId(f.properties, idFields))
        .filter((id): id is string => id !== undefined),
    );
  }, [criteria, points, idFields]);
}

// One point layer's markers, drawn while the layer is on
export const GenericPointMarkers: React.FC<GenericPointMarkersProps> = ({ config }) => {
  const map = useMap() as L.Map;
  const [zoom, setZoom] = useState(map.getZoom());

  const data = usePointFile(config.id);
  const matchingIds = useMatchingIds(config);

  // Calculate icon size based on zoom
  const getIconSize = (currentZoom: number): number => {
    const baseZoom = 8;
    const baseSize = 18;
    const scaleFactor = 0.15;
    const calculatedSize = baseSize + (currentZoom - baseZoom) * scaleFactor * baseSize;
    return Math.max(8, Math.min(32, Math.round(calculatedSize)));
  };

  const iconSize = getIconSize(zoom);
  const iconElementSize = Math.round(iconSize * 0.67);
  const IconComponent = FaIcons[config.icon as keyof typeof FaIcons] || FaIcons.FaCircle;

  const customIcon = useMemo(
    () =>
      L.divIcon({
        html: renderToString(
          <div
            className={styles["icon-container"]}
            style={{
              width: `${iconSize}px`,
              height: `${iconSize}px`,
              color: config.color,
            }}
          >
            <IconComponent size={iconElementSize} />
          </div>,
        ),
        className: styles["generic-point-marker"],
        iconSize: [iconSize, iconSize],
        iconAnchor: [iconSize / 2, iconSize / 2],
      }),
    [iconSize, iconElementSize, config.color, IconComponent],
  );

  // Track zoom level
  useEffect(() => {
    const handleZoom = () => setZoom(map.getZoom());
    map.on("zoomend", handleZoom);
    return () => {
      map.off("zoomend", handleZoom);
    };
  }, [map]);

  // Nothing to draw until the layer's file arrives
  if (!data) return null;

  // const createClusterIcon = (cluster: L.MarkerCluster) =>
  //     L.divIcon({
  //         html: `
  //     <div style="
  //     background:${config.color};
  //     width:40px;
  //     height:40px;
  //     border-radius:50%;
  //     display:flex;
  //     align-items:center;
  //     justify-content:center;
  //     color:white;
  //     font-weight:bold;
  //     box-shadow: 0 0 0 4px rgba(0,0,0,0.2);
  //     ">
  //     ${cluster.getChildCount()}
  //     </div>`,
  //         className: "",
  //         iconSize: [40, 40],
  //     });
  const createClusterIcon = (childCount: number) =>
    L.divIcon({
      html: renderToString(
        <div
          className={`${styles["icon-container"]} ${styles["cluster"]}`}
          style={{ color: config.color }}
        >
          {/* POI icon */}
          <div className={styles["cluster-icon"]}>
            <IconComponent size={22} />
          </div>

          {/* Count text ON TOP */}
          <span className={styles["cluster-count"]}>{childCount}</span>
        </div>,
      ),
      className: styles["generic-point-marker"],
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
    if (config.clusterStrategy === "supercluster") {
      return (
        <SuperclusterPointMarkers
          config={config}
          features={data.features}
          matchingIds={matchingIds}
          customIcon={customIcon}
          createClusterIcon={createClusterIcon}
        />
      );
    }

  return (
    <>
      <MarkerClusterGroup
        iconCreateFunction={(cluster) => createClusterIcon(cluster.getChildCount())}
        chunkedLoading
        spiderfyOnMaxZoom
        showCoverageOnHover={false}
        maxClusterRadius={50}
      >
        {data.features
          .filter(
            (feature) =>
              feature.geometry &&
              feature.geometry.type === "Point" &&
              feature.properties,
          )
          .map((feature, index) => {
            const featureId = pointId(feature.properties, config.idFields);

            // A filter is running and this point isn't in its result — hide it
            if (matchingIds && (featureId === undefined || !matchingIds.has(featureId))) return null;

            const coords = feature.geometry.coordinates;
            if (!coords || coords.length < 2) return null; // skip invalid

            const [longitude, latitude] = coords;

            return (
              <Marker
                key={`${config.id}-${index}`}
                position={[latitude, longitude]}
                icon={customIcon}
              >
                <Popup>
                  <LayerPopup
                    properties={feature.properties ?? {}}
                    popup={config.popup}
                    layerName={config.name}
                    displayValues={config.displayValues}
                  />
                </Popup>
              </Marker>
            );
          })}
      </MarkerClusterGroup>
    </>
  );
};
