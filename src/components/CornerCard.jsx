import { BRAND_COLORS } from '../config/counties';

/**
 * Printable agency-ready corner cartouche.
 * Uses standard hex/rgba colors (no Tailwind v4 oklab/color-mix opacity modifiers)
 * so html2canvas exports cleanly at 2x resolution in all browsers.
 */
export default function CornerCard({
  propertyName,
  onPropertyNameChange,
  parcel,
  countyName,
  totalActiveAcres,
  activeUnitCount,
  parcelBorderColor,
  redactionMode,
  scaleInfo,
  isExporting,
}) {
  const grossAcresDisplay =
    parcel && parcel.grossAcres > 0 ? `${parcel.grossAcres.toFixed(2)} ac` : '—';
  const activeAcresDisplay =
    totalActiveAcres > 0 ? `${totalActiveAcres.toFixed(2)} ac` : '0.00 ac';

  return (
    <div
      className="pointer-events-auto absolute right-4 bottom-4 z-[900] w-[328px] overflow-hidden rounded-xl"
      style={{
        fontFamily: "'Inter', sans-serif",
        backgroundColor: 'rgba(255, 255, 255, 0.96)',
        border: '1px solid rgba(10, 29, 55, 0.22)',
        boxShadow: '0 12px 32px rgba(10, 29, 55, 0.28)',
      }}
    >
      {/* Return California Top Accent Bar */}
      <div className="flex h-1.5 w-full">
        <div className="w-1/2" style={{ backgroundColor: BRAND_COLORS.flameOrange }} />
        <div className="w-1/3" style={{ backgroundColor: BRAND_COLORS.deepNavy }} />
        <div className="w-1/6" style={{ backgroundColor: BRAND_COLORS.warmTaupe }} />
      </div>

      <div className="p-3.5">
        {/* Header Row: Property Name + North Arrow */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className="text-[9.5px] font-bold tracking-[0.14em] uppercase"
                style={{ color: BRAND_COLORS.flameOrange }}
              >
                Burn Project Map
              </span>
              {redactionMode && (
                <span
                  className="rounded px-1.5 py-0.5 text-[8.5px] font-semibold tracking-wider uppercase"
                  style={{ backgroundColor: '#0A1D37', color: '#FFFFFF' }}
                >
                  Redacted
                </span>
              )}
            </div>

            {isExporting ? (
              <h2
                className="mt-0.5 truncate text-[15px] leading-tight font-extrabold"
                style={{ color: '#0A1D37' }}
              >
                {propertyName || 'Untitled Project Property'}
              </h2>
            ) : (
              <input
                type="text"
                value={propertyName}
                onChange={(e) => onPropertyNameChange(e.target.value)}
                placeholder="Click to name property..."
                aria-label="Property Name"
                className="mt-0.5 w-full truncate rounded border border-transparent bg-transparent px-0.5 py-0 text-[15px] leading-tight font-extrabold transition focus:bg-white focus:outline-none"
                style={{ color: '#0A1D37' }}
              />
            )}

            <p
              className="mt-0.5 truncate text-[11px] font-medium"
              style={{ color: 'rgba(10, 29, 55, 0.75)' }}
            >
              {parcel?.address || 'Search an address or APN to load parcel'}
            </p>
          </div>

          {/* Crisp SVG North Arrow */}
          <div
            className="flex shrink-0 flex-col items-center rounded-lg px-2 py-1.5"
            style={{
              backgroundColor: '#F6F5F2',
              border: '1px solid rgba(10, 29, 55, 0.14)',
            }}
          >
            <span
              className="text-[9px] leading-none font-extrabold tracking-widest"
              style={{ color: '#0A1D37' }}
            >
              N
            </span>
            <svg
              width="20"
              height="26"
              viewBox="0 0 24 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="mt-0.5"
              aria-label="North Arrow"
            >
              <path d="M12 2L20 26L12 21.5V2Z" fill="#0A1D37" />
              <path d="M12 2L4 26L12 21.5V2Z" fill="#F26522" />
              <path
                d="M12 2L20 26L12 21.5L4 26L12 2Z"
                stroke="#0A1D37"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Parcel Metadata Grid */}
        <div
          className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-lg p-2"
          style={{
            backgroundColor: '#F6F5F2',
            border: '1px solid rgba(10, 29, 55, 0.12)',
          }}
        >
          <div>
            <div
              className="text-[9px] font-semibold tracking-wider uppercase"
              style={{ color: 'rgba(10, 29, 55, 0.55)' }}
            >
              APN
            </div>
            <div
              className="font-mono-code truncate text-[11.5px] font-semibold"
              style={{ color: '#0A1D37' }}
            >
              {parcel?.apn || '—'}
            </div>
          </div>
          <div>
            <div
              className="text-[9px] font-semibold tracking-wider uppercase"
              style={{ color: 'rgba(10, 29, 55, 0.55)' }}
            >
              Zoning / County
            </div>
            <div
              className="truncate text-[11px] font-semibold"
              style={{ color: '#0A1D37' }}
            >
              {parcel?.zoning && parcel.zoning !== 'N/A'
                ? `${parcel.zoning} · ${countyName.replace(', CA', '')}`
                : countyName}
            </div>
          </div>
          <div className="pt-1.5" style={{ borderTop: '1px solid rgba(10, 29, 55, 0.10)' }}>
            <div
              className="text-[9px] font-semibold tracking-wider uppercase"
              style={{ color: 'rgba(10, 29, 55, 0.55)' }}
            >
              Gross Parcel
            </div>
            <div className="text-[13px] font-extrabold" style={{ color: '#0A1D37' }}>
              {grossAcresDisplay}
            </div>
          </div>
          <div className="pt-1.5" style={{ borderTop: '1px solid rgba(10, 29, 55, 0.10)' }}>
            <div
              className="text-[9px] font-semibold tracking-wider uppercase"
              style={{ color: '#F26522' }}
            >
              Active Treatment ({activeUnitCount})
            </div>
            <div className="text-[13px] font-extrabold" style={{ color: '#F26522' }}>
              {activeAcresDisplay}
            </div>
          </div>
        </div>

        {/* Return California Color Legend */}
        <div className="mt-2.5 pt-2" style={{ borderTop: '1px solid rgba(10, 29, 55, 0.10)' }}>
          <div className="mb-1.5 flex items-center justify-between">
            <span
              className="text-[9px] font-bold tracking-[0.12em] uppercase"
              style={{ color: 'rgba(10, 29, 55, 0.60)' }}
            >
              Return California Legend
            </span>
            <span
              className="text-[9px] font-medium"
              style={{ color: 'rgba(10, 29, 55, 0.50)' }}
            >
              NAD83 / WGS84
            </span>
          </div>
          <div
            className="grid grid-cols-1 gap-1 text-[10.5px] font-medium"
            style={{ color: 'rgba(10, 29, 55, 0.88)' }}
          >
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-4 shrink-0 rounded-[2px]"
                style={{
                  border: `2px solid ${parcelBorderColor}`,
                  backgroundColor: 'transparent',
                }}
              />
              <span>
                Parcel Boundary (
                {parcelBorderColor === BRAND_COLORS.deepNavy ? 'Deep Navy' : 'Flame Orange'})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-4 shrink-0 rounded-[2px]"
                style={{
                  border: `1px solid ${BRAND_COLORS.flameOrange}`,
                  backgroundColor: 'rgba(242, 101, 34, 0.30)',
                }}
              />
              <span>Active Treatment Unit (#F26522)</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-4 shrink-0 rounded-[2px]"
                style={{
                  border: `1px solid ${BRAND_COLORS.deepNavy}`,
                  backgroundColor: 'rgba(10, 29, 55, 0.25)',
                }}
              />
              <span>Priority / Control Zone (#0A1D37)</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block h-3 w-4 shrink-0 rounded-[2px]"
                style={{
                  border: `1px solid ${BRAND_COLORS.warmTaupe}`,
                  backgroundColor: 'rgba(173, 149, 122, 0.38)',
                }}
              />
              <span>Buffer / Secondary Unit (#AD957A)</span>
            </div>
          </div>
        </div>

        {/* Dynamic Graphic Scale Bar */}
        <div
          className="mt-2.5 flex items-end justify-between pt-2"
          style={{ borderTop: '1px solid rgba(10, 29, 55, 0.10)' }}
        >
          <div>
            <div
              className="mb-1 flex items-center justify-between text-[9px] font-bold"
              style={{ color: 'rgba(10, 29, 55, 0.78)' }}
            >
              <span>0</span>
              <span>{scaleInfo.label}</span>
            </div>
            <div
              className="flex h-2 overflow-hidden rounded-[2px]"
              style={{
                width: `${scaleInfo.widthPx}px`,
                border: '1px solid #0A1D37',
              }}
            >
              <div className="h-full w-1/2" style={{ backgroundColor: '#0A1D37' }} />
              <div className="h-full w-1/2" style={{ backgroundColor: '#FFFFFF' }} />
            </div>
          </div>
          <div
            className="text-right text-[9px] leading-tight"
            style={{ color: 'rgba(10, 29, 55, 0.52)' }}
          >
            <div>Approx. Scale</div>
            <div
              className="font-mono-code font-semibold"
              style={{ color: 'rgba(10, 29, 55, 0.75)' }}
            >
              {scaleInfo.metricLabel}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
