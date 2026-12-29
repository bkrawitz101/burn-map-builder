import { useState, useRef, useMemo, useCallback, useEffect } from 'react';
import html2canvas from 'html2canvas';
import centerOfMass from '@turf/center-of-mass';
import { Globe, Mountain, Compass, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import MapCanvas from './components/MapCanvas';
import CornerCard from './components/CornerCard';
import WeatherHud from './components/WeatherHud';
import BurnPlanModal from './components/BurnPlanModal';
import { BRAND_COLORS, COUNTY_PRESETS } from './config/counties';
import { createDefaultBurnPlan, formatToDMM } from './config/burnPlanDefaults';
import { openBurnPlanPrintView, downloadBurnPlanWordDoc } from './services/burnPlanExport';
import {
  detectInputType,
  queryParcelByApn,
  geocodeAddress,
  queryParcelByPoint,
  computeFeatureAcres,
} from './services/gisService';
import {
  parseUploadedFile,
  downloadProjectGeoJson,
  sanitizeFilename,
  triggerDownload,
} from './services/fileService';
import {
  fetchLiveWeatherForLocation,
  fetchStationObservation,
} from './services/weatherService';

const STORAGE_KEY_URLS = 'rc_burn_map_custom_gis_urls';

function loadSavedGisUrls() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY_URLS) || '{}');
  } catch {
    return {};
  }
}

export default function App() {
  const mapCanvasRef = useRef(null);
  const mapStageRef = useRef(null);

  const [savedGisUrls, setSavedGisUrls] = useState(loadSavedGisUrls);
  const [selectedCountyId, setSelectedCountyId] = useState(COUNTY_PRESETS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const [baseLayer, setBaseLayer] = useState('satellite');
  const [parcel, setParcel] = useState(null);
  const [geocodedPoint, setGeocodedPoint] = useState(null);
  const [propertyName, setPropertyName] = useState('');
  const [parcelBorderColor, setParcelBorderColor] = useState(BRAND_COLORS.deepNavy);

  const [treatmentUnits, setTreatmentUnits] = useState([]);
  const [activeUnitColor, setActiveUnitColor] = useState(BRAND_COLORS.flameOrange);
  const [privatePins, setPrivatePins] = useState([]);
  const [redactionMode, setRedactionMode] = useState(false);

  // drawMode: null | 'parcel' | 'unit' | 'pin'
  const [drawMode, setDrawMode] = useState(null);

  const [scaleInfo, setScaleInfo] = useState({
    label: '500 ft',
    metricLabel: '152 m',
    widthPx: 96,
  });
  const [isExportingPng, setIsExportingPng] = useState(false);

  // Burn Plan Document State
  const [isBurnPlanOpen, setIsBurnPlanOpen] = useState(false);
  const [burnPlan, setBurnPlan] = useState(() => createDefaultBurnPlan(COUNTY_PRESETS[0].id));
  const [burnPlanMapPreview, setBurnPlanMapPreview] = useState(null);
  const [isCapturingPlanMap, setIsCapturingPlanMap] = useState(false);

  // Live Local Weather Station HUD State
  const [weatherTarget, setWeatherTarget] = useState({
    lat: COUNTY_PRESETS[0].defaultCenter[0],
    lng: COUNTY_PRESETS[0].defaultCenter[1],
  });
  const [weatherData, setWeatherData] = useState(null);
  const [selectedStationId, setSelectedStationId] = useState(null);
  const [isLoadingWeather, setIsLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState(null);
  const [includeWeatherInExport, setIncludeWeatherInExport] = useState(false);

  const currentCounty = useMemo(
    () => COUNTY_PRESETS.find((c) => c.id === selectedCountyId) || COUNTY_PRESETS[0],
    [selectedCountyId]
  );

  // Fetch live station weather whenever target coordinates change (and auto-refresh every 5 min)
  const loadWeather = useCallback(
    async (lat, lng, preferredId = null) => {
      setIsLoadingWeather(true);
      setWeatherError(null);
      try {
        const result = await fetchLiveWeatherForLocation(lat, lng, preferredId);
        setWeatherData(result);
        setSelectedStationId(result.observation?.stationId || null);
      } catch (err) {
        setWeatherError(err.message || 'Could not load live weather station data.');
      } finally {
        setIsLoadingWeather(false);
      }
    },
    []
  );

  useEffect(() => {
    loadWeather(weatherTarget.lat, weatherTarget.lng, null);
    const interval = setInterval(() => {
      loadWeather(weatherTarget.lat, weatherTarget.lng, selectedStationId);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weatherTarget.lat, weatherTarget.lng]);

  // Automatically sync weather target to parcel centroid when a new parcel loads
  useEffect(() => {
    if (!parcel?.feature) return;
    try {
      const center = centerOfMass(parcel.feature);
      const [lng, lat] = center.geometry.coordinates;
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        setWeatherTarget({ lat, lng });
      }
    } catch {
      // Ignore centroid error
    }
  }, [parcel]);

  const handleSelectWeatherStation = async (stationId) => {
    setSelectedStationId(stationId);
    const st = weatherData?.stations?.find((s) => s.id === stationId);
    if (!st) return;
    setIsLoadingWeather(true);
    setWeatherError(null);
    try {
      const obs = await fetchStationObservation(st);
      setWeatherData((prev) => (prev ? { ...prev, observation: obs } : prev));
    } catch (err) {
      setWeatherError(`Station ${stationId} unavailable (${err.message})`);
    } finally {
      setIsLoadingWeather(false);
    }
  };

  const handleSyncWeatherToMapCenter = () => {
    const map = mapCanvasRef.current?.getMap();
    if (!map) return;
    const c = map.getCenter();
    setWeatherTarget({ lat: c.lat, lng: c.lng });
  };

  const gisUrl =
    savedGisUrls[selectedCountyId] !== undefined
      ? savedGisUrls[selectedCountyId]
      : currentCounty.featureServerUrl;

  const handleGisUrlChange = (newUrl) => {
    const updated = { ...savedGisUrls, [selectedCountyId]: newUrl };
    setSavedGisUrls(updated);
    try {
      localStorage.setItem(STORAGE_KEY_URLS, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleResetGisUrl = () => {
    const updated = { ...savedGisUrls };
    delete updated[selectedCountyId];
    setSavedGisUrls(updated);
    try {
      localStorage.setItem(STORAGE_KEY_URLS, JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const handleCountyChange = (newCountyId) => {
    setSelectedCountyId(newCountyId);
    const county = COUNTY_PRESETS.find((c) => c.id === newCountyId);
    if (county) {
      setWeatherTarget({
        lat: county.defaultCenter[0],
        lng: county.defaultCenter[1],
      });
      if (mapCanvasRef.current) {
        mapCanvasRef.current.flyTo(
          county.defaultCenter[0],
          county.defaultCenter[1],
          county.defaultZoom
        );
      }
    }
  };

  // Unified Search Pipeline (APN direct query vs. Address geocode -> point-in-polygon)
  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;

    setIsSearching(true);
    setStatusMessage(null);
    setGeocodedPoint(null);

    try {
      const inputType = detectInputType(trimmed);

      if (inputType === 'apn') {
        const result = await queryParcelByApn(trimmed, {
          featureServerUrl: gisUrl,
          apnFields: currentCounty.apnFields,
        });
        setParcel(result);
        setPropertyName((prev) =>
          prev && parcel?.apn === result.apn
            ? prev
            : result.street
            ? toTitleCase(result.street)
            : `APN ${result.apn}`
        );
        setStatusMessage({
          type: 'success',
          text: `Loaded APN ${result.apn} (${result.grossAcres.toFixed(2)} ac · ${result.zoning}).`,
        });
      } else {
        const geo = await geocodeAddress(trimmed, currentCounty);
        setGeocodedPoint(geo);
        setWeatherTarget({ lat: geo.lat, lng: geo.lng });

        try {
          const result = await queryParcelByPoint(geo.lat, geo.lng, {
            featureServerUrl: gisUrl,
          });
          setParcel(result);
          setPropertyName(
            result.street ? toTitleCase(result.street) : toTitleCase(trimmed.split(',')[0])
          );
          setStatusMessage({
            type: 'success',
            text: `Geocoded via ${geo.provider} → Matched APN ${result.apn} (${result.grossAcres.toFixed(2)} ac).`,
          });
        } catch (spatialErr) {
          // Zoom to geocoded point even if county parcel server blocked/missed
          setParcel(null);
          setStatusMessage({
            type: 'error',
            text: `${spatialErr.message} Map zoomed to geocoded location — you can use "Draw Parcel Manually" to outline it.`,
          });
        }
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Lookup failed.',
      });
    } finally {
      setIsSearching(false);
    }
  };

  // Fallback: Manual Upload GeoJSON / KML or Reload Saved Project
  const handleFileUpload = async (file) => {
    setStatusMessage(null);
    try {
      const parsed = await parseUploadedFile(file);
      if (parsed.kind === 'project') {
        if (parsed.metadata?.countyId) setSelectedCountyId(parsed.metadata.countyId);
        if (parsed.metadata?.gisUrl) handleGisUrlChange(parsed.metadata.gisUrl);
        if (parsed.metadata?.baseLayer) setBaseLayer(parsed.metadata.baseLayer);
        if (parsed.metadata?.parcelBorderColor)
          setParcelBorderColor(parsed.metadata.parcelBorderColor);
        if (typeof parsed.metadata?.redactionMode === 'boolean')
          setRedactionMode(parsed.metadata.redactionMode);
        if (parsed.metadata?.burnPlan) {
          setBurnPlan({
            ...createDefaultBurnPlan(parsed.metadata?.countyId || selectedCountyId),
            ...parsed.metadata.burnPlan,
          });
        }
        setPropertyName(parsed.metadata?.propertyName || '');
        setParcel(parsed.parcel);
        setTreatmentUnits(parsed.treatmentUnits || []);
        setPrivatePins(parsed.privatePins || []);
        setStatusMessage({
          type: 'success',
          text: `Reloaded saved project "${parsed.metadata?.propertyName || file.name}" (${parsed.treatmentUnits.length} unit${parsed.treatmentUnits.length === 1 ? '' : 's'}).`,
        });
      } else {
        setParcel(parsed.parcel);
        setPropertyName(
          parsed.parcel.street
            ? toTitleCase(parsed.parcel.street)
            : file.name.replace(/\.(geo)?json$|\.kml$/i, '')
        );
        setStatusMessage({
          type: 'success',
          text: `Imported parcel boundary from ${file.name} (${parsed.parcel.grossAcres.toFixed(2)} ac).`,
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Could not parse uploaded file.',
      });
    }
  };

  // Fallback: Draw Parcel Manually
  const handleManualParcelDrawn = useCallback((geojson) => {
    const acres = computeFeatureAcres(geojson);
    setParcel({
      feature: geojson,
      apn: 'Manual Parcel',
      rawApn: '',
      address: 'User-drawn boundary',
      street: '',
      city: '',
      zoning: 'N/A',
      jurisdiction: '',
      grossAcres: acres,
      computedAcres: acres,
      rawProperties: {},
    });
    setPropertyName((prev) => prev || 'Custom Parcel Map');
    setStatusMessage({
      type: 'success',
      text: `Manual parcel boundary created (${acres.toFixed(2)} ac calculated via Turf.js).`,
    });
  }, []);

  // Treatment Unit Handlers
  const handleUnitCreated = useCallback((geojson, acres, color) => {
    setTreatmentUnits((prev) => [
      ...prev,
      {
        id: `unit-${Date.now()}`,
        name: `Unit ${prev.length + 1}`,
        color,
        active: true,
        acres,
        notes: '',
        feature: geojson,
      },
    ]);
  }, []);

  const handleUnitUpdated = useCallback((id, updatedGeo, newAcres) => {
    setTreatmentUnits((prev) =>
      prev.map((u) => (u.id === id ? { ...u, feature: updatedGeo, acres: newAcres } : u))
    );
  }, []);

  const handleUnitDeleted = useCallback((id) => {
    setTreatmentUnits((prev) => prev.filter((u) => u.id !== id));
  }, []);

  const handleRenameUnit = (id, name) => {
    setTreatmentUnits((prev) => prev.map((u) => (u.id === id ? { ...u, name } : u)));
  };

  const handleChangeUnitColor = (id, color) => {
    setTreatmentUnits((prev) => prev.map((u) => (u.id === id ? { ...u, color } : u)));
  };

  const handleToggleUnitActive = (id, active) => {
    setTreatmentUnits((prev) => prev.map((u) => (u.id === id ? { ...u, active } : u)));
  };

  // Private Pin Handlers
  const handlePinAdded = useCallback((lat, lng) => {
    setPrivatePins((prev) => [
      ...prev,
      {
        id: `pin-${Date.now()}`,
        label: `Private Note ${prev.length + 1}`,
        lat,
        lng,
      },
    ]);
    setDrawMode(null);
  }, []);

  const handleRenamePin = (id, label) => {
    setPrivatePins((prev) => prev.map((p) => (p.id === id ? { ...p, label } : p)));
  };

  const handleDeletePin = (id) => {
    setPrivatePins((prev) => prev.filter((p) => p.id !== id));
  };

  const handleToggleDrawMode = (mode) => {
    setDrawMode((prev) => (prev === mode ? null : mode));
  };

  // Active Treatment Acres Summary
  const activeUnits = useMemo(
    () => treatmentUnits.filter((u) => u.active),
    [treatmentUnits]
  );
  const totalActiveAcres = useMemo(
    () => activeUnits.reduce((sum, u) => sum + (u.acres || 0), 0),
    [activeUnits]
  );

  // Capture current map canvas as a high-res PNG DataURL (shared by PNG Export & Burn Plan Pg 7)
  const captureMapDataUrl = useCallback(async () => {
    if (!mapStageRef.current) return null;
    setIsExportingPng(true);
    setDrawMode(null);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const canvas = await html2canvas(mapStageRef.current, {
        useCORS: true,
        allowTaint: false,
        scale: 2,
        backgroundColor: '#0A1D37',
        logging: false,
        ignoreElements: (el) =>
          el.classList?.contains('no-export') ||
          el.classList?.contains('leaflet-control-container'),
      });
      return canvas.toDataURL('image/png');
    } finally {
      setIsExportingPng(false);
    }
  }, []);

  // Export Map as High-Res Print-Ready PNG
  const handleExportPng = async () => {
    try {
      const dataUrl = await captureMapDataUrl();
      if (!dataUrl) return;
      const slug = sanitizeFilename(propertyName || parcel?.apn || 'burn-map');
      const suffix = redactionMode ? '-agency-redacted' : '';
      triggerDownload(dataUrl, `${slug}${suffix}.png`);

      setStatusMessage({
        type: 'success',
        text: `Exported print-ready PNG (${slug}${suffix}.png).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: `PNG export failed: ${err.message}. Note: some third-party tile servers restrict canvas export; Esri World Imagery & USGS Topo support CORS.`,
      });
    }
  };

  // Sync map parcel, centroid coordinates (DMM), and active treatment acres into the Burn Plan
  const syncBurnPlanFromMap = useCallback(
    (overwriteExisting = true) => {
      let lat = weatherTarget.lat;
      let lng = weatherTarget.lng;
      const targetFeature = activeUnits[0]?.feature || parcel?.feature;
      if (targetFeature) {
        try {
          const c = centerOfMass(targetFeature);
          lng = c.geometry.coordinates[0];
          lat = c.geometry.coordinates[1];
        } catch {
          // keep fallback
        }
      }

      const locString = parcel
        ? `${parcel.address}${parcel.apn && parcel.apn !== 'Manual Parcel' ? ` (APN ${parcel.apn})` : ''}`
        : '';
      const computedSize =
        totalActiveAcres > 0
          ? totalActiveAcres.toFixed(2)
          : parcel?.grossAcres > 0
          ? parcel.grossAcres.toFixed(2)
          : '';

      setBurnPlan((prev) => ({
        ...prev,
        projectTitle:
          overwriteExisting || !prev.projectTitle
            ? propertyName || prev.projectTitle
            : prev.projectTitle,
        locationDescription:
          overwriteExisting || !prev.locationDescription
            ? locString || prev.locationDescription
            : prev.locationDescription,
        latitude:
          overwriteExisting || !prev.latitude ? formatToDMM(lat, true) : prev.latitude,
        longitude:
          overwriteExisting || !prev.longitude ? formatToDMM(lng, false) : prev.longitude,
        unitSizeAcres:
          overwriteExisting || !prev.unitSizeAcres
            ? computedSize || prev.unitSizeAcres
            : prev.unitSizeAcres,
      }));
    },
    [activeUnits, parcel, propertyName, totalActiveAcres, weatherTarget.lat, weatherTarget.lng]
  );

  const handleCapturePlanMap = useCallback(async () => {
    setIsCapturingPlanMap(true);
    try {
      const dataUrl = await captureMapDataUrl();
      if (dataUrl) setBurnPlanMapPreview(dataUrl);
    } catch {
      // Ignore CORS error gracefully
    } finally {
      setIsCapturingPlanMap(false);
    }
  }, [captureMapDataUrl]);

  const handleOpenBurnPlan = async () => {
    syncBurnPlanFromMap(false);
    // Capture map BEFORE modal overlay covers the canvas
    await handleCapturePlanMap();
    setIsBurnPlanOpen(true);
  };

  const handlePrintBurnPlanPdf = () => {
    try {
      openBurnPlanPrintView(burnPlan, {
        mapImageDataUrl: burnPlanMapPreview,
        parcel,
        treatmentUnits,
      });
    } catch (err) {
      setStatusMessage({ type: 'error', text: err.message });
    }
  };

  const handleDownloadBurnPlanWord = () => {
    downloadBurnPlanWordDoc(burnPlan, {
      mapImageDataUrl: burnPlanMapPreview,
      parcel,
      treatmentUnits,
    });
    setStatusMessage({
      type: 'success',
      text: 'Downloaded California Standardized Prescribed Fire Plan (.doc).',
    });
  };

  // Export Project JSON/GeoJSON
  const handleExportGeoJson = () => {
    downloadProjectGeoJson({
      propertyName,
      parcel,
      treatmentUnits,
      privatePins,
      redactionMode,
      parcelBorderColor,
      countyId: selectedCountyId,
      gisUrl,
      baseLayer,
      burnPlan,
    });
    setStatusMessage({
      type: 'success',
      text: 'Saved reloadable Project GeoJSON file (includes Burn Plan data).',
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0A1D37]">
      {/* Left Control Sidebar */}
      <Sidebar
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        isSearching={isSearching}
        statusMessage={statusMessage}
        selectedCountyId={selectedCountyId}
        onCountyChange={handleCountyChange}
        gisUrl={gisUrl}
        onGisUrlChange={handleGisUrlChange}
        onResetGisUrl={handleResetGisUrl}
        parcel={parcel}
        propertyName={propertyName}
        onPropertyNameChange={setPropertyName}
        parcelBorderColor={parcelBorderColor}
        onParcelBorderColorChange={setParcelBorderColor}
        onFitParcel={() => mapCanvasRef.current?.fitParcel()}
        drawMode={drawMode}
        onToggleDrawMode={handleToggleDrawMode}
        activeUnitColor={activeUnitColor}
        onActiveUnitColorChange={setActiveUnitColor}
        treatmentUnits={treatmentUnits}
        onRenameUnit={handleRenameUnit}
        onChangeUnitColor={handleChangeUnitColor}
        onToggleUnitActive={handleToggleUnitActive}
        onDeleteUnit={handleUnitDeleted}
        onZoomToUnit={(feature) => mapCanvasRef.current?.zoomToUnit(feature)}
        privatePins={privatePins}
        onRenamePin={handleRenamePin}
        onDeletePin={handleDeletePin}
        redactionMode={redactionMode}
        onRedactionModeChange={setRedactionMode}
        onFileUpload={handleFileUpload}
        onExportPng={handleExportPng}
        isExportingPng={isExportingPng}
        onExportGeoJson={handleExportGeoJson}
        onOpenBurnPlan={handleOpenBurnPlan}
        totalActiveAcres={totalActiveAcres}
      />

      {/* Right Full-Bleed Printable Map Stage */}
      <main
        ref={mapStageRef}
        className={`relative flex-1 overflow-hidden ${isExportingPng ? 'exporting-map' : ''}`}
      >
        <MapCanvas
          ref={mapCanvasRef}
          county={currentCounty}
          baseLayer={baseLayer}
          parcel={parcel}
          parcelBorderColor={parcelBorderColor}
          treatmentUnits={treatmentUnits}
          privatePins={privatePins}
          redactionMode={redactionMode}
          drawMode={drawMode}
          activeUnitColor={activeUnitColor}
          onDrawModeChange={setDrawMode}
          onManualParcelDrawn={handleManualParcelDrawn}
          onUnitCreated={handleUnitCreated}
          onUnitUpdated={handleUnitUpdated}
          onUnitDeleted={handleUnitDeleted}
          onPinAdded={handlePinAdded}
          onScaleChange={setScaleInfo}
          geocodedPoint={geocodedPoint}
        />

        {/* Floating Base Layer Switcher (hidden during PNG export) */}
        <div className="no-export absolute top-4 right-4 z-[900] flex items-center gap-1 rounded-xl border border-[#0A1D37]/15 bg-white/95 p-1 shadow-lg backdrop-blur-md">
          <button
            type="button"
            onClick={() => setBaseLayer('satellite')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition ${
              baseLayer === 'satellite'
                ? 'bg-[#0A1D37] text-white shadow-xs'
                : 'text-[#0A1D37]/75 hover:bg-[#F6F5F2]'
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Esri Imagery
          </button>
          <button
            type="button"
            onClick={() => setBaseLayer('usgs-topo')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition ${
              baseLayer === 'usgs-topo'
                ? 'bg-[#0A1D37] text-white shadow-xs'
                : 'text-[#0A1D37]/75 hover:bg-[#F6F5F2]'
            }`}
          >
            <Mountain className="h-3.5 w-3.5" />
            USGS Topo
          </button>
          <button
            type="button"
            onClick={() => setBaseLayer('opentopo')}
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold transition ${
              baseLayer === 'opentopo'
                ? 'bg-[#0A1D37] text-white shadow-xs'
                : 'text-[#0A1D37]/75 hover:bg-[#F6F5F2]'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            OpenTopoMap
          </button>
        </div>

        {/* Active Draw Mode Helper Pill (hidden during PNG export) */}
        {drawMode && (
          <div className="no-export absolute top-4 left-1/2 z-[900] flex -translate-x-1/2 items-center gap-2.5 rounded-full border border-white/25 bg-[#0A1D37]/95 px-4 py-2 text-[12px] font-semibold text-white shadow-xl backdrop-blur-md">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#F26522]" />
            {drawMode === 'parcel' &&
              'Drawing Parcel Manually — Click corners on the map, click first point to finish.'}
            {drawMode === 'unit' &&
              'Drawing Treatment Unit — Click vertices inside parcel, click first point to finish.'}
            {drawMode === 'pin' &&
              'Private Pin Mode — Click anywhere on the map to drop an internal marker.'}
            <button
              type="button"
              onClick={() => setDrawMode(null)}
              className="ml-1 rounded-full bg-white/15 p-0.5 hover:bg-white/25"
              title="Cancel drawing"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Live Local Weather Station HUD (bottom-left) */}
        <WeatherHud
          weatherData={weatherData}
          isLoading={isLoadingWeather}
          error={weatherError}
          selectedStationId={selectedStationId}
          onSelectStation={handleSelectWeatherStation}
          onRefresh={() => loadWeather(weatherTarget.lat, weatherTarget.lng, selectedStationId)}
          onSyncToMapCenter={handleSyncWeatherToMapCenter}
          includeInExport={includeWeatherInExport}
          onToggleIncludeInExport={setIncludeWeatherInExport}
        />

        {/* Printable Agency-Ready Corner Card */}
        <CornerCard
          propertyName={propertyName}
          onPropertyNameChange={setPropertyName}
          parcel={parcel}
          countyName={currentCounty.name}
          totalActiveAcres={totalActiveAcres}
          activeUnitCount={activeUnits.length}
          parcelBorderColor={parcelBorderColor}
          redactionMode={redactionMode}
          scaleInfo={scaleInfo}
          isExporting={isExportingPng}
        />
      </main>

      {/* California Standardized Prescribed Fire Plan Modal */}
      <BurnPlanModal
        isOpen={isBurnPlanOpen}
        onClose={() => setIsBurnPlanOpen(false)}
        plan={burnPlan}
        onChangePlan={setBurnPlan}
        onSyncFromMap={() => syncBurnPlanFromMap(true)}
        mapPreviewUrl={burnPlanMapPreview}
        isCapturingMap={isCapturingPlanMap}
        onCaptureMap={async () => {
          setIsBurnPlanOpen(false);
          await handleCapturePlanMap();
          setIsBurnPlanOpen(true);
        }}
        onPrintPdf={handlePrintBurnPlanPdf}
        onDownloadWord={handleDownloadBurnPlanWord}
        parcel={parcel}
        treatmentUnits={treatmentUnits}
      />
    </div>
  );
}

function toTitleCase(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
