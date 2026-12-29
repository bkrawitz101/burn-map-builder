import { useRef, useState } from 'react';
import {
  Search,
  Settings2,
  Upload,
  PenTool,
  Layers,
  Shield,
  ShieldOff,
  Download,
  FileJson,
  FileText,
  Trash2,
  Crosshair,
  MapPin,
  Plus,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { BRAND_COLORS, COUNTY_PRESETS, UNIT_COLOR_OPTIONS } from '../config/counties';
import { detectInputType } from '../services/gisService';

export default function Sidebar({
  searchQuery,
  onSearchQueryChange,
  onSearchSubmit,
  isSearching,
  statusMessage,
  selectedCountyId,
  onCountyChange,
  gisUrl,
  onGisUrlChange,
  onResetGisUrl,
  parcel,
  propertyName,
  onPropertyNameChange,
  parcelBorderColor,
  onParcelBorderColorChange,
  onFitParcel,
  drawMode,
  onToggleDrawMode,
  activeUnitColor,
  onActiveUnitColorChange,
  treatmentUnits,
  onRenameUnit,
  onChangeUnitColor,
  onToggleUnitActive,
  onDeleteUnit,
  onZoomToUnit,
  privatePins,
  onRenamePin,
  onDeletePin,
  redactionMode,
  onRedactionModeChange,
  onFileUpload,
  onExportPng,
  isExportingPng,
  onExportGeoJson,
  onOpenBurnPlan,
  totalActiveAcres,
}) {
  const [showGisSettings, setShowGisSettings] = useState(false);
  const fileInputRef = useRef(null);

  const detectedType = detectInputType(searchQuery);
  const currentCounty = COUNTY_PRESETS.find((c) => c.id === selectedCountyId) || COUNTY_PRESETS[0];

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(file);
      e.target.value = '';
    }
  };

  return (
    <aside className="flex h-full w-[372px] shrink-0 flex-col border-r border-[#0A1D37]/12 bg-[#FAF9F6] shadow-lg">
      {/* Studio Brand Header */}
      <div className="flex items-center justify-between border-b border-[#0A1D37]/10 bg-[#0A1D37] px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F26522] font-black text-white shadow-sm">
            RC
          </div>
          <div>
            <h1 className="text-[13.5px] leading-tight font-bold tracking-tight">
              Burn Map Builder
            </h1>
            <p className="text-[10.5px] text-white/70">
              Return California · Print-Ready Parcel Studio
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onRedactionModeChange(!redactionMode)}
          title={
            redactionMode
              ? 'Redaction Mode ON: Private pins hidden'
              : 'Redaction Mode OFF: Private pins visible'
          }
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition ${
            redactionMode
              ? 'bg-[#F26522] text-white shadow-sm'
              : 'bg-white/12 text-white/85 hover:bg-white/20'
          }`}
        >
          {redactionMode ? <Shield className="h-3 w-3" /> : <ShieldOff className="h-3 w-3" />}
          {redactionMode ? 'Redacted' : 'Internal'}
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="studio-scroll flex-1 space-y-4 overflow-y-auto p-4">
        {/* 1. Unified Search & County Lookup */}
        <section className="rounded-xl border border-[#0A1D37]/12 bg-white p-3.5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-[#0A1D37]/70 uppercase">
              1. Property Lookup
            </span>
            {detectedType !== 'empty' && (
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  detectedType === 'apn'
                    ? 'bg-[#0A1D37]/10 text-[#0A1D37]'
                    : 'bg-[#F26522]/12 text-[#F26522]'
                }`}
              >
                {detectedType === 'apn' ? 'APN Detected' : 'Address Detected'}
              </span>
            )}
          </div>

          {/* County Selector + GIS Settings toggle */}
          <div className="mb-2.5 flex items-center gap-1.5">
            <select
              value={selectedCountyId}
              onChange={(e) => onCountyChange(e.target.value)}
              aria-label="County Selector"
              className="flex-1 rounded-lg border border-[#0A1D37]/15 bg-[#F6F5F2] px-2.5 py-1.5 text-[12px] font-semibold text-[#0A1D37] focus:border-[#F26522] focus:bg-white focus:outline-none"
            >
              {COUNTY_PRESETS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowGisSettings((v) => !v)}
              title="Edit County GIS FeatureServer URL"
              className={`flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                showGisSettings
                  ? 'border-[#F26522] bg-[#F26522]/10 text-[#F26522]'
                  : 'border-[#0A1D37]/15 bg-white text-[#0A1D37]/75 hover:bg-[#F6F5F2]'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" />
              {showGisSettings ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>

          {/* Expandable GIS FeatureServer URL Settings */}
          {showGisSettings && (
            <div className="mb-3 rounded-lg border border-[#AD957A]/40 bg-[#F6F5F2] p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[10.5px] font-bold text-[#0A1D37]">
                  GIS FeatureServer / MapServer URL
                </label>
                <button
                  type="button"
                  onClick={onResetGisUrl}
                  className="flex items-center gap-1 text-[10px] font-semibold text-[#F26522] hover:underline"
                >
                  <RotateCcw className="h-2.5 w-2.5" /> Reset
                </button>
              </div>
              <input
                type="url"
                value={gisUrl}
                onChange={(e) => onGisUrlChange(e.target.value)}
                placeholder="https://.../ArcGIS/rest/services/.../MapServer/0"
                className="font-mono-code w-full rounded border border-[#0A1D37]/20 bg-white px-2 py-1.5 text-[10.5px] text-[#0A1D37] focus:border-[#F26522] focus:outline-none"
              />
              <p className="mt-1 text-[10px] leading-snug text-[#0A1D37]/60">
                {currentCounty.notes}
              </p>
            </div>
          )}

          {/* Unified Search Form */}
          <form onSubmit={onSearchSubmit} className="flex gap-1.5">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#0A1D37]/45" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Address or APN (e.g. 032-540-018-000)"
                className="w-full rounded-lg border border-[#0A1D37]/20 bg-white py-2 pr-2.5 pl-8 text-[12.5px] text-[#0A1D37] placeholder-[#0A1D37]/40 focus:border-[#F26522] focus:ring-2 focus:ring-[#F26522]/15 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching || !searchQuery.trim()}
              className="flex items-center justify-center rounded-lg bg-[#0A1D37] px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#132f56] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Find'}
            </button>
          </form>

          {/* Sample quick-fill chips */}
          {currentCounty.sampleApn && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px]">
              <span className="text-[#0A1D37]/50">Quick test:</span>
              <button
                type="button"
                onClick={() => onSearchQueryChange(currentCounty.sampleApn)}
                className="font-mono-code rounded bg-[#F6F5F2] px-1.5 py-0.5 font-medium text-[#0A1D37] transition hover:bg-[#F26522]/15 hover:text-[#F26522]"
              >
                {currentCounty.sampleApn}
              </button>
              {currentCounty.sampleAddress && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange(currentCounty.sampleAddress)}
                  className="max-w-[175px] truncate rounded bg-[#F6F5F2] px-1.5 py-0.5 font-medium text-[#0A1D37] transition hover:bg-[#F26522]/15 hover:text-[#F26522]"
                >
                  {currentCounty.sampleAddress}
                </button>
              )}
            </div>
          )}

          {/* Status / Error Banner */}
          {statusMessage && (
            <div
              className={`mt-2.5 flex items-start gap-2 rounded-lg p-2 text-[11px] leading-snug ${
                statusMessage.type === 'error'
                  ? 'border border-red-200 bg-red-50 text-red-800'
                  : statusMessage.type === 'success'
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border border-[#AD957A]/40 bg-[#F6F5F2] text-[#0A1D37]'
              }`}
            >
              {statusMessage.type === 'error' ? (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          {/* Fallback Tools: Upload GeoJSON/KML & Draw Parcel Manually */}
          <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#0A1D37]/10 pt-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".geojson,.json,.kml"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center justify-center gap-1.5 rounded-lg border border-[#0A1D37]/15 bg-[#F6F5F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#0A1D37] transition hover:border-[#0A1D37]/30 hover:bg-[#ECEAE4]"
            >
              <Upload className="h-3.5 w-3.5 text-[#F26522]" />
              Upload GeoJSON / KML
            </button>
            <button
              type="button"
              onClick={() => onToggleDrawMode('parcel')}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                drawMode === 'parcel'
                  ? 'border-[#F26522] bg-[#F26522] text-white shadow-sm'
                  : 'border-[#0A1D37]/15 bg-[#F6F5F2] text-[#0A1D37] hover:border-[#0A1D37]/30 hover:bg-[#ECEAE4]'
              }`}
            >
              <PenTool className="h-3.5 w-3.5" />
              {drawMode === 'parcel' ? 'Drawing Parcel...' : 'Draw Parcel Manually'}
            </button>
          </div>
        </section>

        {/* 2. Parcel Boundary & Metadata */}
        <section className="rounded-xl border border-[#0A1D37]/12 bg-white p-3.5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-[#0A1D37]/70 uppercase">
              2. Parcel Boundary
            </span>
            {parcel && (
              <button
                type="button"
                onClick={onFitParcel}
                className="flex items-center gap-1 text-[11px] font-semibold text-[#F26522] hover:underline"
              >
                <Crosshair className="h-3 w-3" /> Fit Parcel
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-[#0A1D37]/65">
                Property / Project Name (shown on corner card)
              </label>
              <input
                type="text"
                value={propertyName}
                onChange={(e) => onPropertyNameChange(e.target.value)}
                placeholder="e.g. McKitrick Ranch Prescribed Burn"
                className="w-full rounded-lg border border-[#0A1D37]/15 bg-[#F6F5F2] px-2.5 py-1.5 text-[12px] font-semibold text-[#0A1D37] focus:border-[#F26522] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#0A1D37]/70">
                3px Outline Color
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => onParcelBorderColorChange(BRAND_COLORS.deepNavy)}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    parcelBorderColor === BRAND_COLORS.deepNavy
                      ? 'border-[#0A1D37] bg-[#0A1D37] text-white'
                      : 'border-[#0A1D37]/20 bg-white text-[#0A1D37]'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full border border-white/60 bg-[#0A1D37]" />
                  Deep Navy
                </button>
                <button
                  type="button"
                  onClick={() => onParcelBorderColorChange(BRAND_COLORS.flameOrange)}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    parcelBorderColor === BRAND_COLORS.flameOrange
                      ? 'border-[#F26522] bg-[#F26522] text-white'
                      : 'border-[#0A1D37]/20 bg-white text-[#0A1D37]'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full border border-white/60 bg-[#F26522]" />
                  Flame Orange
                </button>
              </div>
            </div>

            {parcel && (
              <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#F6F5F2] p-2 text-center">
                <div>
                  <div className="text-[9.5px] font-semibold text-[#0A1D37]/50 uppercase">APN</div>
                  <div className="font-mono-code truncate text-[10.5px] font-bold text-[#0A1D37]">
                    {parcel.apn}
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] font-semibold text-[#0A1D37]/50 uppercase">Gross</div>
                  <div className="text-[11px] font-bold text-[#0A1D37]">
                    {parcel.grossAcres.toFixed(2)} ac
                  </div>
                </div>
                <div>
                  <div className="text-[9.5px] font-semibold text-[#0A1D37]/50 uppercase">
                    Zoning
                  </div>
                  <div className="truncate text-[11px] font-bold text-[#0A1D37]">
                    {parcel.zoning}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Treatment Units (Leaflet-Geoman + Turf.js Acreage) */}
        <section className="rounded-xl border border-[#0A1D37]/12 bg-white p-3.5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[#0A1D37]/70 uppercase">
              <Layers className="h-3.5 w-3.5 text-[#F26522]" />
              3. Treatment Units
            </span>
            <span className="font-mono-code rounded bg-[#F26522]/12 px-2 py-0.5 text-[11px] font-bold text-[#F26522]">
              {totalActiveAcres.toFixed(2)} ac active
            </span>
          </div>

          {/* Draw Unit Action + Color Picker */}
          <div className="mb-2.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleDrawMode('unit')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold transition ${
                drawMode === 'unit'
                  ? 'bg-[#F26522] text-white shadow-sm ring-2 ring-[#F26522]/30'
                  : 'bg-[#0A1D37] text-white hover:bg-[#132f56]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" />
              {drawMode === 'unit' ? 'Click Map to Draw Unit...' : 'Draw Treatment Unit'}
            </button>

            <div className="flex items-center gap-1 rounded-lg border border-[#0A1D37]/15 bg-[#F6F5F2] p-1">
              {UNIT_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={`${opt.label} — ${opt.role}`}
                  onClick={() => onActiveUnitColorChange(opt.hex)}
                  className={`h-6 w-6 rounded-md border-2 transition ${
                    activeUnitColor === opt.hex
                      ? 'scale-105 border-[#0A1D37] shadow-xs'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: opt.hex }}
                />
              ))}
            </div>
          </div>

          {/* Units List */}
          {treatmentUnits.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#0A1D37]/15 bg-[#F6F5F2]/60 px-3 py-3 text-center text-[11px] text-[#0A1D37]/55">
              Click <strong>Draw Treatment Unit</strong> (or use the polygon tool on the map) to
              outline treatment areas. Acreage calculates automatically via Turf.js.
            </p>
          ) : (
            <div className="space-y-1.5">
              {treatmentUnits.map((unit) => (
                <div
                  key={unit.id}
                  className="flex items-center gap-2 rounded-lg border border-[#0A1D37]/10 bg-[#FAF9F6] px-2 py-1.5"
                >
                  <input
                    type="checkbox"
                    checked={unit.active}
                    onChange={(e) => onToggleUnitActive(unit.id, e.target.checked)}
                    title="Include in Active Treatment Acres"
                    className="h-3.5 w-3.5 accent-[#F26522]"
                  />

                  {/* Cycle color swatch */}
                  <button
                    type="button"
                    title="Click to cycle Return California color"
                    onClick={() => {
                      const idx = UNIT_COLOR_OPTIONS.findIndex((o) => o.hex === unit.color);
                      const next = UNIT_COLOR_OPTIONS[(idx + 1) % UNIT_COLOR_OPTIONS.length];
                      onChangeUnitColor(unit.id, next.hex);
                    }}
                    className="h-4 w-4 shrink-0 rounded border border-black/15"
                    style={{ backgroundColor: unit.color }}
                  />

                  <input
                    type="text"
                    value={unit.name}
                    onChange={(e) => onRenameUnit(unit.id, e.target.value)}
                    className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 text-[12px] font-semibold text-[#0A1D37] hover:border-[#0A1D37]/15 focus:border-[#F26522] focus:bg-white focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => onZoomToUnit(unit.feature)}
                    title="Zoom to unit"
                    className="font-mono-code shrink-0 rounded bg-white px-1.5 py-0.5 text-[10.5px] font-bold text-[#0A1D37] shadow-2xs hover:text-[#F26522]"
                  >
                    {unit.acres.toFixed(2)} ac
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteUnit(unit.id)}
                    title="Delete treatment unit"
                    className="rounded p-1 text-[#0A1D37]/40 transition hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 4. Privacy, Internal Pins & Redaction Mode */}
        <section className="rounded-xl border border-[#0A1D37]/12 bg-white p-3.5 shadow-xs">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-bold tracking-wider text-[#0A1D37]/70 uppercase">
              4. Privacy &amp; Redaction
            </span>
            <button
              type="button"
              onClick={() => onToggleDrawMode('pin')}
              disabled={redactionMode}
              className={`flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                drawMode === 'pin'
                  ? 'bg-red-600 text-white'
                  : 'bg-[#F6F5F2] text-[#0A1D37] hover:bg-[#ECEAE4] disabled:opacity-45'
              }`}
            >
              <MapPin className="h-3 w-3" />
              {drawMode === 'pin' ? 'Click Map...' : 'Add Private Pin'}
            </button>
          </div>

          {/* Redaction Mode Switch Card */}
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-[#0A1D37]/12 bg-[#F6F5F2] p-2.5">
            <div className="pr-2">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#0A1D37]">
                <Shield className="h-3.5 w-3.5 text-[#F26522]" />
                Redaction Mode (Agency Export)
              </div>
              <p className="text-[10.5px] leading-snug text-[#0A1D37]/60">
                Hides all internal/private pin markers on the map and omits them from PNG &amp;
                GeoJSON exports.
              </p>
            </div>
            <input
              type="checkbox"
              checked={redactionMode}
              onChange={(e) => onRedactionModeChange(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[#F26522]"
            />
          </label>

          {privatePins.length > 0 && (
            <div className="mt-2 space-y-1">
              {privatePins.map((pin) => (
                <div
                  key={pin.id}
                  className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] ${
                    redactionMode
                      ? 'border-dashed border-[#0A1D37]/15 bg-[#F6F5F2]/50 opacity-55'
                      : 'border-red-200 bg-red-50/50'
                  }`}
                >
                  <MapPin className="h-3 w-3 shrink-0 text-red-600" />
                  <input
                    type="text"
                    value={pin.label}
                    onChange={(e) => onRenamePin(pin.id, e.target.value)}
                    className="min-w-0 flex-1 bg-transparent font-medium text-[#0A1D37] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => onDeletePin(pin.id)}
                    className="text-[#0A1D37]/40 hover:text-red-600"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Sticky Footer Export Actions */}
      <div className="space-y-2 border-t border-[#0A1D37]/12 bg-white p-3.5">
        <button
          type="button"
          onClick={onOpenBurnPlan}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0A1D37] px-3 py-2.5 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#132f56]"
        >
          <FileText className="h-4 w-4 text-[#F26522]" />
          Generate Burn Plan (PDF / Word)
        </button>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportPng}
            disabled={isExportingPng}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-[#F26522] px-3 py-2 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#da5719] disabled:opacity-60"
          >
            {isExportingPng ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            {isExportingPng ? 'Rendering...' : 'Export Map PNG'}
          </button>
          <button
            type="button"
            onClick={onExportGeoJson}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-[#0A1D37] bg-white px-3 py-2 text-[12px] font-bold text-[#0A1D37] transition hover:bg-[#0A1D37] hover:text-white"
          >
            <FileJson className="h-4 w-4" />
            Save Project JSON
          </button>
        </div>
      </div>
    </aside>
  );
}
