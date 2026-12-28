import { useState } from 'react';
import {
  Wind,
  Droplets,
  Thermometer,
  RefreshCw,
  Radio,
  ChevronDown,
  ChevronUp,
  Camera,
  LocateFixed,
} from 'lucide-react';
import { BRAND_COLORS } from '../config/counties';
import { formatRelativeTime } from '../services/weatherService';

/**
 * Floating Live Local Weather Station HUD (bottom-left of map canvas).
 * Uses standard hex/rgba colors so html2canvas captures cleanly when "Include in PNG" is enabled.
 */
export default function WeatherHud({
  weatherData,
  isLoading,
  error,
  selectedStationId,
  onSelectStation,
  onRefresh,
  onSyncToMapCenter,
  includeInExport,
  onToggleIncludeInExport,
}) {
  const [expanded, setExpanded] = useState(false);

  const obs = weatherData?.observation;
  const stations = weatherData?.stations || [];

  // Fire-weather visual cue: low RH (<25%) or brisk wind (>=15 mph) highlights in Flame Orange
  const isLowRh = obs?.rh !== null && obs?.rh !== undefined && obs.rh <= 25;
  const isHighWind =
    (obs?.windMph !== null && obs?.windMph !== undefined && obs.windMph >= 15) ||
    (obs?.windGustMph !== null && obs?.windGustMph !== undefined && obs.windGustMph >= 20);

  const windDisplay =
    obs?.windMph === null || obs?.windMph === undefined
      ? '—'
      : obs.windMph === 0
      ? 'Calm'
      : `${obs.windCompass} ${obs.windMph} mph${obs.windGustMph ? ` (G${obs.windGustMph})` : ''}`;

  return (
    <div
      className={`${
        includeInExport ? '' : 'no-export'
      } pointer-events-auto absolute bottom-4 left-4 z-[900] w-[308px] overflow-hidden rounded-xl`}
      style={{
        fontFamily: "'Inter', sans-serif",
        backgroundColor: 'rgba(10, 29, 55, 0.94)',
        border: '1px solid rgba(255, 255, 255, 0.16)',
        boxShadow: '0 10px 28px rgba(10, 29, 55, 0.36)',
        color: '#FFFFFF',
      }}
    >
      {/* Compact Header Row */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2"
        style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.10)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${isLoading ? 'animate-ping' : ''}`}
            style={{
              backgroundColor: error ? '#EF4444' : '#34D399',
            }}
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span
                className="text-[9.5px] font-bold tracking-[0.12em] uppercase"
                style={{ color: BRAND_COLORS.flameOrange }}
              >
                Live Station
              </span>
              {obs?.stationId && (
                <span
                  className="font-mono-code rounded px-1 py-0.2 text-[9.5px] font-bold"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.12)',
                    color: '#FFFFFF',
                  }}
                >
                  {obs.stationId}
                </span>
              )}
              {obs?.timestamp && (
                <span className="text-[9.5px]" style={{ color: 'rgba(255, 255, 255, 0.58)' }}>
                  {formatRelativeTime(obs.timestamp)}
                </span>
              )}
            </div>
            <div
              className="truncate text-[11px] font-semibold"
              style={{ color: 'rgba(255, 255, 255, 0.90)' }}
              title={obs?.stationName || 'Loading local weather station...'}
            >
              {obs
                ? `${obs.stationName}${obs.distanceMiles > 0 ? ` · ${obs.distanceMiles} mi` : ''}`
                : isLoading
                ? 'Locating nearest station...'
                : error
                ? 'Weather unavailable'
                : 'No station data'}
            </div>
          </div>
        </div>

        {/* Interactive HUD Buttons (hidden during PNG export) */}
        <div className="no-export flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            title="Refresh live station observation"
            className="rounded p-1 transition hover:bg-white/15 disabled:opacity-50"
            style={{ color: 'rgba(255, 255, 255, 0.8)' }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'Collapse station controls' : 'Switch weather station & details'}
            className="rounded p-1 transition hover:bg-white/15"
            style={{ color: 'rgba(255, 255, 255, 0.8)' }}
          >
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {/* Primary Burn-Weather Telemetry Strip */}
      <div className="grid grid-cols-3 gap-1.5 px-3 py-2.5">
        {/* Temperature */}
        <div
          className="rounded-lg px-2 py-1.5"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.07)' }}
        >
          <div
            className="flex items-center gap-1 text-[9px] font-semibold tracking-wider uppercase"
            style={{ color: 'rgba(255, 255, 255, 0.58)' }}
          >
            <Thermometer className="h-2.5 w-2.5" style={{ color: BRAND_COLORS.warmTaupe }} />
            Temp
          </div>
          <div className="font-mono-code mt-0.5 text-[14px] font-bold text-white">
            {obs?.tempF !== null && obs?.tempF !== undefined ? `${obs.tempF}°F` : '—'}
          </div>
        </div>

        {/* Relative Humidity */}
        <div
          className="rounded-lg px-2 py-1.5"
          style={{
            backgroundColor: isLowRh
              ? 'rgba(242, 101, 34, 0.22)'
              : 'rgba(255, 255, 255, 0.07)',
            border: isLowRh ? '1px solid rgba(242, 101, 34, 0.55)' : '1px solid transparent',
          }}
        >
          <div
            className="flex items-center gap-1 text-[9px] font-semibold tracking-wider uppercase"
            style={{ color: isLowRh ? '#FDBA74' : 'rgba(255, 255, 255, 0.58)' }}
          >
            <Droplets className="h-2.5 w-2.5" style={{ color: isLowRh ? '#F26522' : '#60A5FA' }} />
            RH
          </div>
          <div
            className="font-mono-code mt-0.5 text-[14px] font-bold"
            style={{ color: isLowRh ? '#FDBA74' : '#FFFFFF' }}
          >
            {obs?.rh !== null && obs?.rh !== undefined ? `${obs.rh}%` : '—'}
          </div>
        </div>

        {/* Wind Speed + Direction */}
        <div
          className="rounded-lg px-2 py-1.5"
          style={{
            backgroundColor: isHighWind
              ? 'rgba(242, 101, 34, 0.22)'
              : 'rgba(255, 255, 255, 0.07)',
            border: isHighWind ? '1px solid rgba(242, 101, 34, 0.55)' : '1px solid transparent',
          }}
        >
          <div
            className="flex items-center gap-1 text-[9px] font-semibold tracking-wider uppercase"
            style={{ color: isHighWind ? '#FDBA74' : 'rgba(255, 255, 255, 0.58)' }}
          >
            <Wind className="h-2.5 w-2.5" style={{ color: BRAND_COLORS.flameOrange }} />
            Wind
          </div>
          <div
            className="font-mono-code mt-0.5 flex items-center gap-1 truncate text-[12px] leading-tight font-bold"
            style={{ color: isHighWind ? '#FDBA74' : '#FFFFFF' }}
            title={windDisplay}
          >
            {obs?.windDeg !== null && obs?.windDeg !== undefined && obs?.windMph > 0 && (
              <span
                className="inline-block text-[11px]"
                style={{
                  // Meteorological wind direction is where wind blows FROM; arrow points travel direction (+180deg)
                  transform: `rotate(${(obs.windDeg + 180) % 360}deg)`,
                  color: BRAND_COLORS.flameOrange,
                }}
              >
                ↑
              </span>
            )}
            <span className="truncate">{windDisplay}</span>
          </div>
        </div>
      </div>

      {/* Expandable Station Picker & Extra Fire-Weather Details */}
      {expanded && (
        <div
          className="no-export space-y-2.5 px-3 pb-3 pt-2"
          style={{ borderTop: '1px solid rgba(255, 255, 255, 0.10)' }}
        >
          {/* Secondary Metrics Row */}
          <div className="grid grid-cols-3 gap-1.5 text-center text-[10.5px]">
            <div
              className="rounded px-1.5 py-1"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.06)' }}
            >
              <div className="text-[9px] uppercase" style={{ color: 'rgba(255, 255, 255, 0.52)' }}>
                Dew Pt
              </div>
              <div className="font-mono-code font-semibold">
                {obs?.dewPointF !== null && obs?.dewPointF !== undefined
                  ? `${obs.dewPointF}°F`
                  : '—'}
              </div>
            </div>
            <div
              className="rounded px-1.5 py-1"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.06)' }}
            >
              <div className="text-[9px] uppercase" style={{ color: 'rgba(255, 255, 255, 0.52)' }}>
                Pressure
              </div>
              <div className="font-mono-code font-semibold">
                {obs?.pressureInHg ? `${obs.pressureInHg}"` : '—'}
              </div>
            </div>
            <div
              className="rounded px-1.5 py-1"
              style={{ backgroundColor: 'rgba(255, 255, 255, 0.06)' }}
            >
              <div className="text-[9px] uppercase" style={{ color: 'rgba(255, 255, 255, 0.52)' }}>
                Elev
              </div>
              <div className="font-mono-code font-semibold">
                {obs?.elevationFt ? `${obs.elevationFt.toLocaleString()} ft` : '—'}
              </div>
            </div>
          </div>

          {/* Local Station Selector (RAWS + Airport ASOS) */}
          {stations.length > 0 && (
            <div>
              <label
                className="mb-1 flex items-center gap-1 text-[9.5px] font-semibold tracking-wider uppercase"
                style={{ color: 'rgba(255, 255, 255, 0.62)' }}
              >
                <Radio className="h-3 w-3" style={{ color: BRAND_COLORS.flameOrange }} />
                Nearby Local Weather Stations
              </label>
              <select
                value={selectedStationId || obs?.stationId || ''}
                onChange={(e) => onSelectStation(e.target.value)}
                className="w-full rounded-lg px-2 py-1.5 text-[11px] font-medium focus:outline-none"
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.12)',
                  color: '#FFFFFF',
                  border: '1px solid rgba(255, 255, 255, 0.20)',
                }}
              >
                {stations.map((st) => (
                  <option key={st.id} value={st.id} style={{ color: '#0A1D37' }}>
                    {st.id} — {st.name} ({st.distanceMiles} mi
                    {st.elevationFt ? `, ${st.elevationFt.toLocaleString()} ft` : ''})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Action Row: Sync to Map Center + Include in PNG Export */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <button
              type="button"
              onClick={onSyncToMapCenter}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition hover:bg-white/15"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.09)',
                color: '#FFFFFF',
              }}
            >
              <LocateFixed className="h-3 w-3" style={{ color: BRAND_COLORS.warmTaupe }} />
              Sync to Map
            </button>

            <button
              type="button"
              onClick={() => onToggleIncludeInExport(!includeInExport)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[10.5px] font-semibold transition"
              style={{
                backgroundColor: includeInExport
                  ? BRAND_COLORS.flameOrange
                  : 'rgba(255, 255, 255, 0.09)',
                color: '#FFFFFF',
              }}
              title="Include this live weather readout on exported PNG maps"
            >
              <Camera className="h-3 w-3" />
              {includeInExport ? 'Shown on PNG' : 'Hide on PNG'}
            </button>
          </div>

          {error && (
            <p className="text-[10px]" style={{ color: '#FCA5A5' }}>
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
