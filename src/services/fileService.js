import { computeFeatureAcres, normalizeParcelFeature } from './gisService.js';

/**
 * Parse a KML string into a GeoJSON FeatureCollection (Polygon / MultiPolygon / Point).
 */
export function parseKmlToGeoJson(kmlText) {
  const parser = new DOMParser();
  const xml = parser.parseFromString(kmlText, 'text/xml');
  const parseError = xml.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid KML XML file.');
  }

  const features = [];
  const placemarks = Array.from(xml.getElementsByTagName('Placemark'));

  const parseCoordString = (text) => {
    return text
      .trim()
      .split(/\s+/)
      .map((tuple) => {
        const parts = tuple.split(',').map(Number);
        if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
          return [parts[0], parts[1]];
        }
        return null;
      })
      .filter(Boolean);
  };

  const extractPolygonRings = (polygonEl) => {
    const rings = [];
    const outer = polygonEl.getElementsByTagName('outerBoundaryIs')[0];
    if (outer) {
      const coordsEl = outer.getElementsByTagName('coordinates')[0];
      if (coordsEl) {
        const ring = parseCoordString(coordsEl.textContent || '');
        if (ring.length >= 3) {
          // Ensure closed ring
          const first = ring[0];
          const last = ring[ring.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push([...first]);
          }
          rings.push(ring);
        }
      }
    }
    const inners = Array.from(polygonEl.getElementsByTagName('innerBoundaryIs'));
    for (const inner of inners) {
      const coordsEl = inner.getElementsByTagName('coordinates')[0];
      if (coordsEl) {
        const ring = parseCoordString(coordsEl.textContent || '');
        if (ring.length >= 3) {
          const first = ring[0];
          const last = ring[ring.length - 1];
          if (first[0] !== last[0] || first[1] !== last[1]) {
            ring.push([...first]);
          }
          rings.push(ring);
        }
      }
    }
    return rings;
  };

  for (const pm of placemarks) {
    const nameEl = pm.getElementsByTagName('name')[0];
    const descEl = pm.getElementsByTagName('description')[0];
    const props = {
      name: nameEl?.textContent?.trim() || '',
      description: descEl?.textContent?.trim() || '',
    };

    const polygons = Array.from(pm.getElementsByTagName('Polygon'));
    if (polygons.length === 1) {
      const rings = extractPolygonRings(polygons[0]);
      if (rings.length > 0) {
        features.push({
          type: 'Feature',
          properties: props,
          geometry: { type: 'Polygon', coordinates: rings },
        });
      }
    } else if (polygons.length > 1) {
      const multiCoords = polygons.map(extractPolygonRings).filter((r) => r.length > 0);
      if (multiCoords.length > 0) {
        features.push({
          type: 'Feature',
          properties: props,
          geometry: { type: 'MultiPolygon', coordinates: multiCoords },
        });
      }
    }
  }

  if (features.length === 0) {
    throw new Error('No Polygon features found in the uploaded KML file.');
  }

  return { type: 'FeatureCollection', features };
}

/**
 * Parse an uploaded .geojson, .json, or .kml file.
 * Detects whether it's a saved Return California Burn Map Builder project or a raw parcel geometry file.
 */
export async function parseUploadedFile(file) {
  const text = await file.text();
  const lowerName = file.name.toLowerCase();

  let geojson;
  if (lowerName.endsWith('.kml')) {
    geojson = parseKmlToGeoJson(text);
  } else {
    try {
      geojson = JSON.parse(text);
    } catch {
      throw new Error('File is not valid JSON / GeoJSON.');
    }
  }

  // Detect saved Return California project file
  if (geojson?.returnCaliforniaProject === true && geojson?.type === 'FeatureCollection') {
    const parcelFeature = geojson.features.find(
      (f) => f.properties?.featureType === 'parcel'
    );
    const unitFeatures = geojson.features.filter(
      (f) => f.properties?.featureType === 'treatment_unit'
    );
    const pinFeatures = geojson.features.filter(
      (f) => f.properties?.featureType === 'private_pin'
    );

    return {
      kind: 'project',
      metadata: geojson.metadata || {},
      parcel: parcelFeature ? normalizeParcelFeature(parcelFeature) : null,
      treatmentUnits: unitFeatures.map((f, idx) => ({
        id: f.properties?.id || `unit-${Date.now()}-${idx}`,
        name: f.properties?.name || `Unit ${idx + 1}`,
        color: f.properties?.color || '#F26522',
        active: f.properties?.active !== false,
        acres: f.properties?.acres ?? computeFeatureAcres(f),
        notes: f.properties?.notes || '',
        feature: {
          type: 'Feature',
          properties: { name: f.properties?.name || `Unit ${idx + 1}` },
          geometry: f.geometry,
        },
      })),
      privatePins: pinFeatures.map((f, idx) => ({
        id: f.properties?.id || `pin-${Date.now()}-${idx}`,
        label: f.properties?.label || `Internal Note ${idx + 1}`,
        lat: f.geometry?.coordinates?.[1],
        lng: f.geometry?.coordinates?.[0],
      })),
    };
  }

  // Raw GeoJSON Feature, FeatureCollection, or Geometry
  let polygonFeature = null;
  if (geojson?.type === 'FeatureCollection' && Array.isArray(geojson.features)) {
    polygonFeature = geojson.features.find(
      (f) => f?.geometry?.type === 'Polygon' || f?.geometry?.type === 'MultiPolygon'
    );
  } else if (geojson?.type === 'Feature') {
    polygonFeature = geojson;
  } else if (geojson?.type === 'Polygon' || geojson?.type === 'MultiPolygon') {
    polygonFeature = { type: 'Feature', properties: {}, geometry: geojson };
  }

  if (!polygonFeature) {
    throw new Error('No Polygon or MultiPolygon geometry found in the uploaded file.');
  }

  const normalized = normalizeParcelFeature(polygonFeature);
  return {
    kind: 'parcel',
    parcel: normalized,
    fileName: file.name,
  };
}

/**
 * Build and download a reloadable Project GeoJSON file.
 */
export function downloadProjectGeoJson({
  propertyName,
  parcel,
  treatmentUnits,
  privatePins,
  redactionMode,
  parcelBorderColor,
  countyId,
  gisUrl,
  baseLayer,
  burnPlan,
}) {
  const features = [];

  if (parcel?.feature) {
    features.push({
      type: 'Feature',
      properties: {
        ...parcel.rawProperties,
        featureType: 'parcel',
        APN: parcel.rawApn || parcel.apn,
        APN_FORMATTED: parcel.apn,
        ADDRESS: parcel.address,
        ZONING: parcel.zoning,
        AssessedAcreage: parcel.grossAcres,
      },
      geometry: parcel.feature.geometry,
    });
  }

  for (const unit of treatmentUnits) {
    features.push({
      type: 'Feature',
      properties: {
        featureType: 'treatment_unit',
        id: unit.id,
        name: unit.name,
        color: unit.color,
        active: unit.active,
        acres: unit.acres,
        notes: unit.notes || '',
      },
      geometry: unit.feature.geometry,
    });
  }

  // Respect redaction mode when exporting project GeoJSON: omit private pins if redacted
  if (!redactionMode) {
    for (const pin of privatePins) {
      features.push({
        type: 'Feature',
        properties: {
          featureType: 'private_pin',
          id: pin.id,
          label: pin.label,
        },
        geometry: {
          type: 'Point',
          coordinates: [pin.lng, pin.lat],
        },
      });
    }
  }

  const totalActiveAcres = treatmentUnits
    .filter((u) => u.active)
    .reduce((sum, u) => sum + (u.acres || 0), 0);

  const payload = {
    type: 'FeatureCollection',
    returnCaliforniaProject: true,
    exportedAt: new Date().toISOString(),
    metadata: {
      propertyName,
      address: parcel?.address || '',
      apn: parcel?.apn || '',
      zoning: parcel?.zoning || '',
      grossAcres: parcel?.grossAcres || 0,
      totalActiveTreatmentAcres: Math.round(totalActiveAcres * 100) / 100,
      redactionMode,
      parcelBorderColor,
      countyId,
      gisUrl,
      baseLayer,
      burnPlan: burnPlan || null,
    },
    features,
  };

  const slug = sanitizeFilename(propertyName || parcel?.apn || 'burn-map');
  const suffix = redactionMode ? '-agency-redacted' : '';
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/geo+json;charset=utf-8',
  });
  triggerDownload(blob, `${slug}${suffix}.geojson`);
}

export function sanitizeFilename(str) {
  return (str || 'project-map')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project-map';
}

export function triggerDownload(blobOrDataUrl, filename) {
  const link = document.createElement('a');
  if (typeof blobOrDataUrl === 'string') {
    link.href = blobOrDataUrl;
  } else {
    link.href = URL.createObjectURL(blobOrDataUrl);
  }
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (typeof blobOrDataUrl !== 'string') {
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
  }
}
