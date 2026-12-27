import area from '@turf/area';

const SQ_METERS_PER_ACRE = 4046.8564224;

/**
 * Auto-detect whether user input is an APN (digits/dashes/spaces) or a street address.
 */
export function detectInputType(rawInput) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return 'empty';
  // APN pattern: digits, dashes, optional spaces (e.g. 032-540-018-000, 032-540-018, 032540018000, 32-540-18)
  // Must contain at least 6 digits and no alphabetic characters (except optional trailing letter rare suffix)
  const digitsOnly = trimmed.replace(/[-\s]/g, '');
  if (/^[\d-\s]+$/.test(trimmed) && digitsOnly.length >= 6 && digitsOnly.length <= 15) {
    return 'apn';
  }
  return 'address';
}

/**
 * Generate normalized APN variants for flexible WHERE queries across CA counties.
 */
export function buildApnVariants(rawApn) {
  const trimmed = rawApn.trim();
  const digits = trimmed.replace(/\D/g, '');
  const variants = new Set();

  if (trimmed) variants.add(trimmed);
  if (digits) variants.add(digits);

  // Common 12-digit Nevada County format: 032540018000 -> 9-digit formatted 032-540-018
  if (digits.length === 12) {
    variants.add(`${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}`);
    variants.add(
      `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-${digits.slice(9, 12)}`
    );
    variants.add(digits.slice(0, 9));
  } else if (digits.length === 9) {
    variants.add(`${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}`);
    variants.add(`${digits}000`);
    variants.add(`${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 9)}-000`);
  } else if (digits.length === 8) {
    // Handle missing leading zero (e.g., 32-540-018 -> 032-540-018)
    const padded9 = `0${digits}`;
    variants.add(`${padded9.slice(0, 3)}-${padded9.slice(3, 6)}-${padded9.slice(6, 9)}`);
    variants.add(`${padded9}000`);
  }

  return Array.from(variants);
}

/**
 * Convert Esri JSON polygon/multipolygon feature to standard GeoJSON Feature.
 */
function esriFeatureToGeoJson(esriFeature) {
  const geom = esriFeature?.geometry;
  if (!geom || !Array.isArray(geom.rings) || geom.rings.length === 0) {
    return null;
  }

  return {
    type: 'Feature',
    properties: esriFeature.attributes || {},
    geometry: {
      type: 'Polygon',
      coordinates: geom.rings,
    },
  };
}

/**
 * Execute an ArcGIS REST /query call, trying f=geojson first and falling back to f=json.
 */
async function executeArcGisQuery(baseUrl, params) {
  const cleanUrl = baseUrl.trim().replace(/\/+$/, '').replace(/\/query$/i, '');
  if (!cleanUrl) {
    throw new Error('GIS FeatureServer / MapServer URL is empty. Configure it in County Settings.');
  }

  const queryEndpoint = `${cleanUrl}/query`;

  // Try GeoJSON first
  const geoJsonParams = new URLSearchParams({
    ...params,
    outFields: '*',
    outSR: '4326',
    returnGeometry: 'true',
    f: 'geojson',
  });

  let response;
  try {
    response = await fetch(`${queryEndpoint}?${geoJsonParams.toString()}`);
  } catch (err) {
    throw new Error(
      `Could not reach county GIS server (possible CORS block or network issue). You can use "Upload GeoJSON / KML" or "Draw Parcel Manually" as a fallback. (${err.message})`
    );
  }

  if (!response.ok) {
    throw new Error(`County GIS server responded with HTTP ${response.status}.`);
  }

  const data = await response.json();

  if (data && data.type === 'FeatureCollection' && Array.isArray(data.features)) {
    return data.features;
  }

  // If server returned an ArcGIS error about geojson format or invalid SQL, fallback to f=json
  if (data?.error) {
    const errMsg = data.error.message || 'ArcGIS query error';
    // Only retry as f=json if it wasn't a SQL error
    if (!/invalid sql|where|field/i.test(errMsg)) {
      const jsonParams = new URLSearchParams({
        ...params,
        outFields: '*',
        outSR: '4326',
        returnGeometry: 'true',
        f: 'json',
      });
      const fallbackRes = await fetch(`${queryEndpoint}?${jsonParams.toString()}`);
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        if (Array.isArray(fallbackData.features)) {
          return fallbackData.features.map(esriFeatureToGeoJson).filter(Boolean);
        }
      }
    }
    throw new Error(`County GIS Error: ${errMsg}`);
  }

  // Some servers return Esri JSON even when geojson is requested
  if (Array.isArray(data?.features)) {
    return data.features.map(esriFeatureToGeoJson).filter(Boolean);
  }

  return [];
}

/**
 * Discover available APN-like field names from the layer metadata when a custom county URL is used.
 */
async function discoverApnFields(baseUrl, fallbackFields) {
  try {
    const cleanUrl = baseUrl.trim().replace(/\/+$/, '').replace(/\/query$/i, '');
    const res = await fetch(`${cleanUrl}?f=json`);
    if (!res.ok) return fallbackFields;
    const meta = await res.json();
    if (!Array.isArray(meta?.fields)) return fallbackFields;

    const fieldNames = meta.fields.map((f) => f.name);
    const matching = fieldNames.filter((name) =>
      /^(apn|apn_formatted|apn9|apn_no|parcel_id|parcel_apn|assessor_parcel_number|ain)$/i.test(
        name
      )
    );
    return matching.length > 0 ? matching : fallbackFields;
  } catch {
    return fallbackFields;
  }
}

/**
 * Query a county ArcGIS Parcel FeatureServer/MapServer by APN.
 */
export async function queryParcelByApn(apnInput, { featureServerUrl, apnFields = ['APN', 'APN_FORMATTED'] }) {
  const variants = buildApnVariants(apnInput);
  if (variants.length === 0) {
    throw new Error('Please enter a valid APN.');
  }

  // Try configured fields first, and if SQL fails due to unknown field, auto-discover fields from layer metadata
  const buildWhere = (fields) => {
    const clauses = [];
    for (const field of fields) {
      const quoted = variants.map((v) => `'${v.replace(/'/g, "''")}'`).join(',');
      clauses.push(`${field} IN (${quoted})`);
    }
    return clauses.join(' OR ');
  };

  let features = [];
  try {
    features = await executeArcGisQuery(featureServerUrl, {
      where: buildWhere(apnFields),
    });
  } catch (err) {
    // Attempt field auto-discovery if configured fields didn't match a custom county schema
    const discovered = await discoverApnFields(featureServerUrl, apnFields);
    if (discovered.join(',') !== apnFields.join(',')) {
      features = await executeArcGisQuery(featureServerUrl, {
        where: buildWhere(discovered),
      });
    } else {
      throw err;
    }
  }

  if (!features.length) {
    throw new Error(
      `No parcel found matching APN "${apnInput.trim()}". Check the APN format or verify the selected county.`
    );
  }

  return normalizeParcelFeature(features[0]);
}

/**
 * Geocode a street address using Nominatim first, falling back to ArcGIS World Geocoder for rural addresses.
 */
export async function geocodeAddress(address, countyConfig) {
  const raw = address.trim();
  const hasState = /\b(ca|california)\b/i.test(raw);
  const queryText = hasState ? raw : `${raw}, ${countyConfig?.name || 'Nevada County, CA'}`;

  // 1. Try OpenStreetMap Nominatim
  try {
    const nomParams = new URLSearchParams({
      q: queryText,
      format: 'json',
      limit: '1',
      addressdetails: '1',
      countrycodes: 'us',
    });
    if (countyConfig?.searchBounds?.viewbox) {
      nomParams.set('viewbox', countyConfig.searchBounds.viewbox);
    }

    const nomRes = await fetch(
      `https://nominatim.openstreetmap.org/search?${nomParams.toString()}`,
      {
        headers: {
          Accept: 'application/json',
        },
      }
    );

    if (nomRes.ok) {
      const nomData = await nomRes.json();
      if (Array.isArray(nomData) && nomData.length > 0) {
        return {
          lat: parseFloat(nomData[0].lat),
          lng: parseFloat(nomData[0].lon),
          displayName: nomData[0].display_name,
          provider: 'OpenStreetMap Nominatim',
        };
      }
    }
  } catch {
    // Fall through to ArcGIS World Geocoder
  }

  // 2. Fallback: ArcGIS World Geocoder (excellent for rural California ranch roads)
  const arcParams = new URLSearchParams({
    SingleLine: queryText,
    f: 'json',
    maxLocations: '1',
    outSR: '4326',
  });

  const arcRes = await fetch(
    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?${arcParams.toString()}`
  );
  if (!arcRes.ok) {
    throw new Error('Geocoding failed. Try searching by APN or drawing the parcel manually.');
  }
  const arcData = await arcRes.json();
  const best = arcData?.candidates?.[0];
  if (!best?.location) {
    throw new Error(
      `Could not geocode "${raw}". Rural addresses sometimes fail geocoding — try searching by APN or use "Draw Parcel Manually".`
    );
  }

  return {
    lat: best.location.y,
    lng: best.location.x,
    displayName: best.address,
    provider: 'ArcGIS World Geocoder',
  };
}

/**
 * Spatial point-in-polygon query against the county ArcGIS Parcel FeatureServer.
 */
export async function queryParcelByPoint(lat, lng, { featureServerUrl }) {
  const features = await executeArcGisQuery(featureServerUrl, {
    geometry: `${lng},${lat}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
  });

  if (!features.length) {
    throw new Error(
      'Address geocoded successfully, but no parcel polygon intersected that point in the selected county GIS layer.'
    );
  }

  return normalizeParcelFeature(features[0]);
}

/**
 * Compute geodesic area of a GeoJSON Polygon/MultiPolygon feature in acres using Turf.js.
 */
export function computeFeatureAcres(feature) {
  if (!feature || !feature.geometry) return 0;
  try {
    const sqMeters = area(feature);
    return Math.round((sqMeters / SQ_METERS_PER_ACRE) * 100) / 100;
  } catch {
    return 0;
  }
}

/**
 * Extract standardized parcel metadata from varying county GIS schemas.
 */
export function normalizeParcelFeature(feature) {
  const props = feature?.properties || {};

  const pick = (...keys) => {
    for (const k of keys) {
      if (props[k] !== undefined && props[k] !== null && String(props[k]).trim() !== '') {
        return props[k];
      }
      // Case-insensitive match
      const foundKey = Object.keys(props).find((pk) => pk.toLowerCase() === k.toLowerCase());
      if (foundKey && props[foundKey] !== undefined && props[foundKey] !== null && String(props[foundKey]).trim() !== '') {
        return props[foundKey];
      }
    }
    return '';
  };

  const rawApn = String(
    pick('APN_FORMATTED', 'APN', 'PARCEL_ID', 'ASSESSOR_PARCEL_NUMBER', 'APN_NO', 'APN9') || ''
  ).trim();

  const fullApn = String(pick('APN', 'APN_FORMATTED', 'PARCEL_ID') || rawApn).trim();
  // Format 12-digit APN nicely if we don't already have dashes
  let displayApn = rawApn;
  if (!displayApn.includes('-') && /^\d{12}$/.test(displayApn)) {
    displayApn = `${displayApn.slice(0, 3)}-${displayApn.slice(3, 6)}-${displayApn.slice(6, 9)}-${displayApn.slice(9, 12)}`;
  } else if (!displayApn.includes('-') && /^\d{9}$/.test(displayApn)) {
    displayApn = `${displayApn.slice(0, 3)}-${displayApn.slice(3, 6)}-${displayApn.slice(6, 9)}`;
  }

  const street = String(
    pick('ADDRESS', 'SITUS_ADDRESS', 'SITUS', 'SITE_ADDR', 'FULL_ADDRESS', 'situs_address') || ''
  ).trim();
  const city = String(pick('PostOffice', 'CITY', 'SITUS_CITY', 'MAIL_CITY') || '').trim();
  const state = String(pick('State', 'STATE') || (city ? 'CA' : '')).trim();
  const zip = String(pick('ZipCode', 'ZIP', 'SITUS_ZIP') || '').trim();

  const addressParts = [street, [city, state].filter(Boolean).join(', '), zip].filter(Boolean);
  const formattedAddress = addressParts.join(' ').replace(/\s+,/g, ',').trim();

  const zoning = String(pick('ZONING', 'ZONE', 'ZONING_CODE', 'GPDES', 'LANDUSE') || '').trim();
  const jurisdiction = String(pick('JURISDICTION', 'COUNTY') || '').trim();

  const assessedRaw = pick('AssessedAcreage', 'ACRES', 'GIS_ACRES', 'ACREAGE', 'LOT_ACRES', 'CAL_ACRES');
  const parsedAssessed = parseFloat(assessedRaw);
  const computedAcres = computeFeatureAcres(feature);
  const grossAcres =
    !Number.isNaN(parsedAssessed) && parsedAssessed > 0
      ? Math.round(parsedAssessed * 100) / 100
      : computedAcres;

  return {
    feature,
    apn: displayApn || fullApn || 'Unassigned APN',
    rawApn: fullApn || displayApn,
    address: formattedAddress || 'Address not listed in GIS',
    street,
    city,
    zoning: zoning || 'N/A',
    jurisdiction,
    grossAcres,
    computedAcres,
    rawProperties: props,
  };
}
