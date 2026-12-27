import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import L from 'leaflet';
import '@geoman-io/leaflet-geoman-free';
import centerOfMass from '@turf/center-of-mass';
import { computeFeatureAcres } from '../services/gisService';
import { BRAND_COLORS } from '../config/counties';

const BASE_LAYERS = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery © Esri, Maxar, Earthstar Geographics',
    maxZoom: 19,
  },
  'usgs-topo': {
    url: 'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}',
    attribution: 'USGS The National Map: USGSTopo',
    maxZoom: 16,
  },
  opentopo: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: 'Map data: © OpenStreetMap contributors, SRTM | Style: © OpenTopoMap',
    maxZoom: 17,
  },
};

function computeScaleBar(map) {
  const center = map.getCenter();
  const zoom = map.getZoom();
  const metersPerPx =
    (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) / Math.pow(2, zoom);
  const feetPerPx = metersPerPx * 3.28084;

  const targetMaxPx = 128;
  const maxFeet = feetPerPx * targetMaxPx;

  const niceFeet = [
    25, 50, 100, 200, 250, 500, 1000, 1320, 2000, 2640, 5280, 10560, 26400, 52800,
  ];

  let chosenFeet = niceFeet[0];
  for (const val of niceFeet) {
    if (val <= maxFeet) chosenFeet = val;
  }

  const widthPx = Math.max(48, Math.min(140, Math.round(chosenFeet / feetPerPx)));
  const label =
    chosenFeet >= 5280
      ? `${(chosenFeet / 5280).toFixed(chosenFeet % 5280 === 0 ? 0 : 1)} mi`
      : chosenFeet === 2640
      ? '0.5 mi'
      : chosenFeet === 1320
      ? '0.25 mi'
      : `${chosenFeet.toLocaleString()} ft`;

  const meters = Math.round(chosenFeet / 3.28084);
  const metricLabel =
    meters >= 1000 ? `${(meters / 1000).toFixed(2)} km` : `${meters} m`;

  return { label, metricLabel, widthPx };
}

const MapCanvas = forwardRef(function MapCanvas(
  {
    county,
    baseLayer,
    parcel,
    parcelBorderColor,
    treatmentUnits,
    privatePins,
    redactionMode,
    drawMode,
    activeUnitColor,
    onDrawModeChange,
    onManualParcelDrawn,
    onUnitCreated,
    onUnitUpdated,
    onUnitDeleted,
    onPinAdded,
    onScaleChange,
    geocodedPoint,
  },
  ref
) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const parcelLayerRef = useRef(null);
  const unitsGroupRef = useRef(null);
  const pinsGroupRef = useRef(null);
  const geocodeMarkerRef = useRef(null);

  // Keep latest callbacks in refs so Leaflet event listeners never go stale
  const callbacksRef = useRef({
    drawMode,
    activeUnitColor,
    onDrawModeChange,
    onManualParcelDrawn,
    onUnitCreated,
    onUnitUpdated,
    onUnitDeleted,
    onPinAdded,
    onScaleChange,
  });
  callbacksRef.current = {
    drawMode,
    activeUnitColor,
    onDrawModeChange,
    onManualParcelDrawn,
    onUnitCreated,
    onUnitUpdated,
    onUnitDeleted,
    onPinAdded,
    onScaleChange,
  };

  // Expose imperative helpers (fitParcel, flyToCounty, zoomToUnit)
  useImperativeHandle(ref, () => ({
    fitParcel() {
      if (mapRef.current && parcelLayerRef.current) {
        fitParcelTightly(mapRef.current, parcelLayerRef.current);
      }
    },
    flyTo(lat, lng, zoom = 14) {
      if (mapRef.current) {
        mapRef.current.flyTo([lat, lng], zoom, { duration: 0.9 });
      }
    },
    zoomToUnit(unitFeature) {
      if (mapRef.current && unitFeature) {
        const temp = L.geoJSON(unitFeature);
        const bounds = temp.getBounds();
        if (bounds.isValid()) {
          mapRef.current.fitBounds(bounds, { padding: [90, 90], maxZoom: 18 });
        }
      }
    },
    getMap() {
      return mapRef.current;
    },
  }));

  function fitParcelTightly(map, layer) {
    const bounds = layer.getBounds();
    if (!bounds.isValid()) return;
    const size = map.getSize();
    // Fit parcel to ~75-80% of the viewport with balanced margins
    const padX = Math.round(size.x * 0.12);
    const padY = Math.round(size.y * 0.12);
    map.fitBounds(bounds, {
      paddingTopLeft: [padX, padY],
      paddingBottomRight: [Math.max(padX, 60), Math.max(padY, 60)],
      maxZoom: 18,
      animate: true,
    });
  }

  // Initialize Leaflet map + Geoman once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: county.defaultCenter,
      zoom: county.defaultZoom,
      zoomControl: true,
      preferCanvas: true, // Ensures crisp html2canvas PNG capture for vectors
      attributionControl: false,
    });

    map.pm.addControls({
      position: 'topleft',
      drawMarker: false,
      drawCircleMarker: false,
      drawPolyline: false,
      drawRectangle: false,
      drawCircle: false,
      drawText: false,
      drawPolygon: true,
      editMode: true,
      dragMode: true,
      cutPolygon: false,
      removalMode: true,
      rotateMode: false,
    });

    map.pm.setGlobalOptions({
      allowSelfIntersection: false,
      snappable: true,
      snapDistance: 15,
    });

    unitsGroupRef.current = L.featureGroup().addTo(map);
    pinsGroupRef.current = L.featureGroup().addTo(map);

    const updateScale = () => {
      callbacksRef.current.onScaleChange(computeScaleBar(map));
    };
    map.on('zoomend moveend', updateScale);
    updateScale();

    // Handle Geoman polygon creation (either Treatment Unit or Manual Parcel)
    map.on('pm:create', (e) => {
      const layer = e.layer;
      const geojson = layer.toGeoJSON();
      map.removeLayer(layer); // React state manages rendering

      const {
        drawMode: currentMode,
        activeUnitColor: unitColor,
        onManualParcelDrawn: handleManualParcel,
        onUnitCreated: handleUnitCreated,
        onDrawModeChange: setMode,
      } = callbacksRef.current;

      if (currentMode === 'parcel') {
        handleManualParcel(geojson);
        setMode(null);
      } else {
        const acres = computeFeatureAcres(geojson);
        handleUnitCreated(geojson, acres, unitColor);
        setMode(null);
      }
    });

    // Handle map click for Private Pin mode
    map.on('click', (e) => {
      if (callbacksRef.current.drawMode === 'pin') {
        callbacksRef.current.onPinAdded(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch Base Layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = BASE_LAYERS[baseLayer] || BASE_LAYERS.satellite;
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      crossOrigin: 'anonymous',
    });
    layer.addTo(map);
    layer.bringToBack();
    tileLayerRef.current = layer;
  }, [baseLayer]);

  // Sync programmatic Draw Modes with Leaflet-Geoman
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    map.pm.disableDraw();
    map.getContainer().style.cursor = '';

    if (drawMode === 'parcel') {
      map.pm.enableDraw('Polygon', {
        snappable: true,
        templineStyle: { color: parcelBorderColor, weight: 3, dashArray: '6, 4' },
        hintlineStyle: { color: parcelBorderColor, weight: 2, dashArray: '4, 4' },
        pathOptions: {
          color: parcelBorderColor,
          weight: 3,
          fillOpacity: 0.05,
        },
      });
    } else if (drawMode === 'unit') {
      map.pm.enableDraw('Polygon', {
        snappable: true,
        templineStyle: { color: activeUnitColor, weight: 2.5 },
        hintlineStyle: { color: activeUnitColor, weight: 2, dashArray: '4, 4' },
        pathOptions: {
          color: activeUnitColor,
          weight: 2,
          fillColor: activeUnitColor,
          fillOpacity: 0.28,
        },
      });
    } else if (drawMode === 'pin') {
      map.getContainer().style.cursor = 'crosshair';
    }
  }, [drawMode, parcelBorderColor, activeUnitColor]);

  // Render Parcel Boundary Layer
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (parcelLayerRef.current) {
      map.removeLayer(parcelLayerRef.current);
      parcelLayerRef.current = null;
    }

    if (!parcel?.feature) return;

    const layer = L.geoJSON(parcel.feature, {
      pmIgnore: true, // Prevent accidental editing of official parcel boundary
      interactive: false,
      style: {
        color: parcelBorderColor,
        weight: 3,
        opacity: 1,
        fillOpacity: 0,
      },
    }).addTo(map);

    parcelLayerRef.current = layer;
    fitParcelTightly(map, layer);
  }, [parcel]); // Re-fit only when parcel geometry changes

  // Update Parcel Border Color without re-zooming
  useEffect(() => {
    if (parcelLayerRef.current) {
      parcelLayerRef.current.setStyle({
        color: parcelBorderColor,
        weight: 3,
        opacity: 1,
        fillOpacity: 0,
      });
    }
  }, [parcelBorderColor]);

  // Render Geocoded Point Marker (briefly or hidden in redaction mode)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (geocodeMarkerRef.current) {
      map.removeLayer(geocodeMarkerRef.current);
      geocodeMarkerRef.current = null;
    }

    if (geocodedPoint && !parcel) {
      const marker = L.circleMarker([geocodedPoint.lat, geocodedPoint.lng], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: BRAND_COLORS.flameOrange,
        fillOpacity: 0.95,
        pmIgnore: true,
      }).addTo(map);
      geocodeMarkerRef.current = marker;
      map.flyTo([geocodedPoint.lat, geocodedPoint.lng], 16, { duration: 0.8 });
    }
  }, [geocodedPoint, parcel]);

  // Render Treatment Units + On-Map Labels + Geoman Edit/Drag/Delete Hooks
  useEffect(() => {
    const group = unitsGroupRef.current;
    if (!group) return;

    group.clearLayers();

    for (const unit of treatmentUnits) {
      const geoLayer = L.geoJSON(unit.feature, {
        style: {
          color: unit.color,
          weight: unit.active ? 2.5 : 1.75,
          dashArray: unit.active ? null : '6, 5',
          fillColor: unit.color,
          fillOpacity: unit.active ? 0.28 : 0.12,
        },
      });

      geoLayer.eachLayer((polygonLayer) => {
        polygonLayer.options.unitId = unit.id;

        // Bind permanent centered label with unit name + acreage
        try {
          const center = centerOfMass(unit.feature);
          const [lng, lat] = center.geometry.coordinates;
          const labelMarker = L.marker([lat, lng], {
            opacity: 0,
            interactive: false,
            pmIgnore: true,
          });
          labelMarker.bindTooltip(
            `<div style="font-size:11px;font-weight:700;letter-spacing:0.02em;">${escapeHtml(
              unit.name
            )}</div><div style="font-size:10px;opacity:0.9;font-family:'JetBrains Mono',monospace;">${unit.acres.toFixed(
              2
            )} ac${unit.active ? '' : ' (inactive)'}</div>`,
            {
              permanent: true,
              direction: 'center',
              className: 'unit-label-tooltip',
            }
          );
          group.addLayer(labelMarker);
        } catch {
          // Ignore centroid error on degenerate polygon
        }

        // Sync edits & drags back to React state + recalculate Turf acres
        const handleGeometryChange = () => {
          const updatedGeo = polygonLayer.toGeoJSON();
          const newAcres = computeFeatureAcres(updatedGeo);
          callbacksRef.current.onUnitUpdated(unit.id, updatedGeo, newAcres);
        };

        polygonLayer.on('pm:edit', handleGeometryChange);
        polygonLayer.on('pm:dragend', handleGeometryChange);
        polygonLayer.on('pm:remove', () => {
          callbacksRef.current.onUnitDeleted(unit.id);
        });

        group.addLayer(polygonLayer);
      });
    }
  }, [treatmentUnits]);

  // Render Private / Internal Pins (strictly hidden when Redaction Mode is ON)
  useEffect(() => {
    const group = pinsGroupRef.current;
    if (!group) return;

    group.clearLayers();
    if (redactionMode) return;

    for (const pin of privatePins) {
      const marker = L.circleMarker([pin.lat, pin.lng], {
        radius: 7,
        color: '#ffffff',
        weight: 2,
        fillColor: '#DC2626',
        fillOpacity: 0.95,
        pmIgnore: true,
      });

      marker.bindTooltip(`🔒 ${escapeHtml(pin.label)}`, {
        permanent: true,
        direction: 'top',
        offset: [0, -8],
        className: 'private-pin-tooltip',
      });

      group.addLayer(marker);
    }
  }, [privatePins, redactionMode]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Interactive Burn Map"
    />
  );
});

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export default MapCanvas;
