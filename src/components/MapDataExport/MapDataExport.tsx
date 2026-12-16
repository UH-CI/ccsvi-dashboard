import React, { useEffect, useMemo, useState } from "react";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import {
  Alert,
  Button,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  Popover,
  Stack,
  Typography,
} from "@mui/material";
import { getMapDataArchive } from "../../api/client";
import { HAZARD_LAYERS } from "../../config/hazardLayers";
import { subLayerId } from "../../config/layerFiles";
import { POINT_LAYERS } from "../../config/pointLayers";
import { rasterExportable } from "../../config/rasterLayers";
import { useMapRaster, useVisibleIds } from "../../stores/useMapLayersStore";

interface MapDataExportProps {
  mapId: string;
}

interface ExportItem {
  id: string;
  label: string;
  format: string;
}

export const MapDataExport: React.FC<MapDataExportProps> = ({ mapId }) => {
  const visible = useVisibleIds(mapId);
  const raster = useMapRaster(mapId);
  const [anchorEl, setAnchorEl] = useState<HTMLButtonElement | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const items = useMemo(() => {
    const available: ExportItem[] = [];

    for (const layer of POINT_LAYERS) {
      if (visible.point.has(layer.id) && layer.exportable !== false) {
        available.push({ id: `point:${layer.id}`, label: layer.name, format: "GeoJSON" });
      }
    }

    for (const layer of HAZARD_LAYERS) {
      if (layer.file && visible.shape.has(layer.id) && layer.exportable !== false) {
        available.push({ id: `shape:${layer.id}`, label: layer.name, format: "GeoJSON" });
      }
      for (const sub of layer.subLayers ?? []) {
        const exportable = sub.exportable ?? (layer.exportable !== false);
        if (
          sub.file &&
          visible.shape.has(subLayerId(layer.id, sub.id)) &&
          exportable
        ) {
          available.push({
            id: `shape:${subLayerId(layer.id, sub.id)}`,
            label: `${layer.name} – ${sub.name}`,
            format: "GeoJSON",
          });
        }
      }
    }

    if (raster?.raster.kind === "cog") {
      if (rasterExportable(raster.raster.id)) {
        available.push({ id: `raster:${raster.raster.id}`, label: raster.name, format: "GeoTIFF" });
      }
    }

    return available;
  }, [raster, visible.point, visible.shape]);

  useEffect(() => {
    setSelectedIds(items.map((item) => item.id));
    setError(null);
  }, [items]);

  const download = async () => {
    setDownloading(true);
    setError(null);
    try {
      const blob = await getMapDataArchive(selectedIds);
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = "ccsvi-map-data.zip";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The data archive could not be downloaded.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        size="small"
        variant="outlined"
        startIcon={<ArchiveOutlinedIcon fontSize="small" />}
        onClick={(event) => {
          event.stopPropagation();
          setAnchorEl(event.currentTarget);
        }}
        title="Download visible map data"
        aria-label="Download visible map data"
      >
        Export
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => {
          setAnchorEl(null);
          setError(null);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Stack spacing={1.5} sx={{ p: 2, width: 320, maxWidth: "90vw" }}>
          <Typography variant="subtitle1" fontWeight={600}>
            Download visible map data
          </Typography>
          {items.length ? (
            <FormGroup>
              {items.map((item) => (
                <FormControlLabel
                  key={item.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={selectedIds.includes(item.id)}
                      onChange={(event) =>
                        setSelectedIds((ids) =>
                          event.target.checked
                            ? [...ids, item.id]
                            : ids.filter((id) => id !== item.id),
                        )
                      }
                    />
                  }
                  label={
                    <span>
                      {item.label} <small>({item.format})</small>
                    </span>
                  }
                />
              ))}
            </FormGroup>
          ) : (
            <Typography variant="body2" color="text.secondary">
              Turn on an exportable shape, point, or GeoTIFF layer to download its data.
            </Typography>
          )}
          {error && <Alert severity="error">{error}</Alert>}
          <Button
            variant="contained"
            disabled={!selectedIds.length || downloading}
            onClick={() => void download()}
            startIcon={downloading ? <CircularProgress size={16} color="inherit" /> : undefined}
          >
            {downloading ? "Preparing ZIP…" : "Download ZIP"}
          </Button>
        </Stack>
      </Popover>
    </>
  );
};
