/**
 * Live local weather station telemetry service.
 * Primary source: NOAA / National Weather Service (api.weather.gov) — includes
 * nearby airport ASOS/AWOS and CAL FIRE / USFS RAWS stations (CORS-enabled, no API key).
 * Fallback source: Open-Meteo current conditions if NWS stations return empty data.
 */

const COMPASS_POINTS = [
  'N',
  'NNE',
  'NE',
  'ENE',
  'E',
  'ESE',
  'SE',
  'SSE',
  'S',
  'SSW',
  'SW',
  'WSW',
  'W',
  'WNW',
  'NW',
  'NNW',
];

export function degreesToCompass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return 'VRB';
  const idx = Math.round((((deg % 360) + 360) % 360) / 22.5) % 16;
  return COMPASS_POINTS[idx];
}

function haversineMiles(lat1, lon1, lat2, lon2) {
  const R = 3958.7613;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function convertTempToF(measurement) {
  const val = measurement?.value;
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  const unit = measurement?.unitCode || '';
  if (unit.includes('degF')) return Math.round(val);
  // Default WMO unit is degC
  return Math.round((val * 9) / 5 + 32);
}

function convertWindToMph(measurement) {
  const val = measurement?.value;
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  const unit = measurement?.unitCode || '';
  if (unit.includes('m_s-1')) return Math.round(val * 2.23694);
  if (unit.includes('km_h-1')) return Math.round(val * 0.621371);
  if (unit.includes('kt')) return Math.round(val * 1.15078);
  return Math.round(val);
}

function convertPressureToInHg(measurement) {
  const val = measurement?.value;
  if (val === null || val === undefined || Number.isNaN(val)) return null;
  // WMO Pa -> inHg
  return Math.round(val * 0.0002953 * 100) / 100;
}

export function formatRelativeTime(isoTimestamp) {
  if (!isoTimestamp) return '';
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'just now';
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

/**
 * Fetch nearby NWS / RAWS weather stations for a given lat/lng.
 */
export async function fetchNearbyStations(lat, lng) {
  const pointsUrl = `https://api.weather.gov/points/${lat.toFixed(4)},${lng.toFixed(4)}`;
  const pointsRes = await fetch(pointsUrl, {
    headers: { Accept: 'application/geo+json' },
  });

  if (!pointsRes.ok) {
    throw new Error(`NWS points lookup failed (HTTP ${pointsRes.status})`);
  }

  const pointsData = await pointsRes.json();
  const props = pointsData?.properties || {};
  const stationsUrl = props.observationStations;
  const relProps = props.relativeLocation?.properties;
  const relativeLocation = relProps
    ? `${relProps.city}, ${relProps.state}`
    : `${lat.toFixed(3)}, ${lng.toFixed(3)}`;

  if (!stationsUrl) {
    throw new Error('No NWS observation stations URL returned for this location.');
  }

  const stationsRes = await fetch(`${stationsUrl}?limit=8`, {
    headers: { Accept: 'application/geo+json' },
  });
  if (!stationsRes.ok) {
    throw new Error(`NWS stations list failed (HTTP ${stationsRes.status})`);
  }

  const stationsData = await stationsRes.json();
  const stations = (stationsData?.features || []).map((f) => {
    const p = f.properties || {};
    const coords = f.geometry?.coordinates || [lng, lat];
    const distMiles = haversineMiles(lat, lng, coords[1], coords[0]);
    const elevMeters = p.elevation?.value;
    const elevationFt =
      elevMeters !== null && elevMeters !== undefined
        ? Math.round(elevMeters * 3.28084)
        : null;

    return {
      id: p.stationIdentifier,
      name: p.name || p.stationIdentifier,
      distanceMiles: Math.round(distMiles * 10) / 10,
      elevationFt,
      lat: coords[1],
      lng: coords[0],
    };
  });

  // Strictly sort by Haversine distance so the physically closest station is always first
  stations.sort((a, b) => a.distanceMiles - b.distanceMiles);

  return { relativeLocation, stations };
}

/**
 * Fetch the latest observation from a specific NWS / RAWS station.
 */
export async function fetchStationObservation(station) {
  const res = await fetch(
    `https://api.weather.gov/stations/${encodeURIComponent(station.id)}/observations/latest`,
    { headers: { Accept: 'application/geo+json' } }
  );

  if (!res.ok) {
    throw new Error(`Station ${station.id} observation failed (HTTP ${res.status})`);
  }

  const data = await res.json();
  const p = data?.properties || {};

  const tempF = convertTempToF(p.temperature);
  const dewPointF = convertTempToF(p.dewpoint);
  const rh =
    p.relativeHumidity?.value !== null && p.relativeHumidity?.value !== undefined
      ? Math.round(p.relativeHumidity.value)
      : null;
  const windMph = convertWindToMph(p.windSpeed);
  const windGustMph = convertWindToMph(p.windGust);
  const windDeg =
    p.windDirection?.value !== null && p.windDirection?.value !== undefined
      ? Math.round(p.windDirection.value)
      : null;
  const pressureInHg = convertPressureToInHg(p.barometricPressure);

  return {
    source: 'NWS / RAWS',
    stationId: station.id,
    stationName: station.name,
    distanceMiles: station.distanceMiles,
    elevationFt: station.elevationFt,
    timestamp: p.timestamp || null,
    condition: p.textDescription || '',
    tempF,
    dewPointF,
    rh,
    windMph,
    windGustMph,
    windDeg,
    windCompass: windMph === 0 ? 'CALM' : degreesToCompass(windDeg),
    pressureInHg,
  };
}

/**
 * Fallback: Open-Meteo current weather if NWS stations are offline or missing.
 */
async function fetchOpenMeteoFallback(lat, lng, relativeLocation) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(
    4
  )}&current=temperature_2m,relative_humidity_2m,dew_point_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('Fallback weather service unavailable.');
  }
  const data = await res.json();
  const c = data?.current || {};
  const windMph = c.wind_speed_10m !== undefined ? Math.round(c.wind_speed_10m) : null;
  const windDeg = c.wind_direction_10m !== undefined ? Math.round(c.wind_direction_10m) : null;

  return {
    source: 'Open-Meteo Model',
    stationId: 'MODEL',
    stationName: relativeLocation || 'Local Grid',
    distanceMiles: 0,
    elevationFt: data?.elevation ? Math.round(data.elevation * 3.28084) : null,
    timestamp: c.time ? new Date(c.time).toISOString() : new Date().toISOString(),
    condition: 'Modeled Local Conditions',
    tempF: c.temperature_2m !== undefined ? Math.round(c.temperature_2m) : null,
    dewPointF: c.dew_point_2m !== undefined ? Math.round(c.dew_point_2m) : null,
    rh: c.relative_humidity_2m !== undefined ? Math.round(c.relative_humidity_2m) : null,
    windMph,
    windGustMph: c.wind_gusts_10m !== undefined ? Math.round(c.wind_gusts_10m) : null,
    windDeg,
    windCompass: windMph === 0 ? 'CALM' : degreesToCompass(windDeg),
    pressureInHg: c.surface_pressure
      ? Math.round(c.surface_pressure * 0.02953 * 100) / 100
      : null,
  };
}

/**
 * Full pipeline: find nearest physical weather stations and load live observation.
 */
export async function fetchLiveWeatherForLocation(lat, lng, preferredStationId = null) {
  let relativeLocation = '';
  let stations = [];

  try {
    const nearby = await fetchNearbyStations(lat, lng);
    relativeLocation = nearby.relativeLocation;
    stations = nearby.stations;

    // Order stations to try: preferred first (if selected), then closest stations
    const candidates = preferredStationId
      ? [
          ...stations.filter((s) => s.id === preferredStationId),
          ...stations.filter((s) => s.id !== preferredStationId),
        ]
      : stations;

    for (const st of candidates.slice(0, 5)) {
      try {
        const obs = await fetchStationObservation(st);
        // Accept first station that reports at least temperature or RH
        if (obs.tempF !== null || obs.rh !== null) {
          return {
            relativeLocation,
            stations,
            observation: obs,
          };
        }
      } catch {
        // Try next closest station
      }
    }
  } catch {
    // Fall through to Open-Meteo fallback
  }

  const fallbackObs = await fetchOpenMeteoFallback(lat, lng, relativeLocation);
  return {
    relativeLocation,
    stations,
    observation: fallbackObs,
  };
}
