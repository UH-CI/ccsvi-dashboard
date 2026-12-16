import tempfile
import zipfile
from collections.abc import Iterator
from pathlib import Path

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse

from registry import point_layers, rasters, shape_layers

router = APIRouter(prefix="/api/v1/downloads")
CHUNK_SIZE = 1024 * 1024


def export_catalog() -> dict[str, tuple[str, Path]]:
    return {
        **{
            f"shape:{layer.id}": ("shapes", layer.data_file)
            for layer in shape_layers()
            if layer.exportable
        },
        **{
            f"point:{layer.id}": ("points", layer.data_file)
            for layer in point_layers()
            if layer.exportable
        },
        **{
            f"raster:{raster.id}": ("rasters", raster.data_file)
            for raster in rasters()
            if raster.exportable
        },
    }


def archive_chunks(archive_file) -> Iterator[bytes]:
    try:
        chunk = archive_file.read(CHUNK_SIZE)
        while chunk:
            yield chunk
            chunk = archive_file.read(CHUNK_SIZE)
    finally:
        archive_file.close()


@router.get(
    "/map-data",
    summary="Download selected map layers as a ZIP",
    response_description="A ZIP archive containing the selected map-ready GIS files",
)
def download_map_data(
    layer: list[str] = Query(min_length=1, description="Exportable layer ID, e.g. 'shape:flood_hazard.Zone_AE'"),
) -> StreamingResponse:
    catalog = export_catalog()
    if len(set(layer)) != len(layer):
        raise HTTPException(status_code=400, detail="A layer was selected more than once")
    unknown = [layer_id for layer_id in layer if layer_id not in catalog]
    if unknown:
        raise HTTPException(status_code=404, detail=f"Unknown or non-exportable layer: '{unknown[0]}'")

    selected = [(catalog[layer_id][0], catalog[layer_id][1]) for layer_id in layer]
    missing = [path.name for _, path in selected if not path.is_file()]
    if missing:
        raise HTTPException(status_code=404, detail=f"Map data file is unavailable: '{missing[0]}'")

    archive_file = tempfile.SpooledTemporaryFile(max_size=16 * 1024 * 1024)
    with zipfile.ZipFile(archive_file, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for folder, path in selected:
            archive.write(path, f"{folder}/{path.name}")
    archive_file.seek(0)
    return StreamingResponse(
        archive_chunks(archive_file),
        media_type="application/zip",
        headers={"Content-Disposition": 'attachment; filename="ccsvi-map-data.zip"'},
    )
