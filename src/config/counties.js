export const BRAND_COLORS = {
  flameOrange: '#F26522',
  deepNavy: '#0A1D37',
  warmTaupe: '#AD957A',
};

export const UNIT_COLOR_OPTIONS = [
  {
    id: 'flame',
    label: 'Flame Orange',
    role: 'Active Treatment Unit',
    hex: '#F26522',
    fillOpacity: 0.28,
  },
  {
    id: 'navy',
    label: 'Deep Navy',
    role: 'Priority / Control Line',
    hex: '#0A1D37',
    fillOpacity: 0.24,
  },
  {
    id: 'taupe',
    label: 'Warm Taupe',
    role: 'Buffer / Secondary Unit',
    hex: '#AD957A',
    fillOpacity: 0.34,
  },
];

export const COUNTY_PRESETS = [
  {
    id: 'nevada-ca',
    name: 'Nevada County, CA',
    state: 'CA',
    defaultCenter: [39.2616, -121.0161],
    defaultZoom: 11,
    featureServerUrl:
      'https://maps.nevadacountyca.gov/arcgis/rest/services/web_public/parcel_mail_situs_external/MapServer/0',
    apnFields: ['APN', 'APN_FORMATTED'],
    sampleApn: '032-540-018-000',
    sampleAddress: '13418 McKitrick Ranch Rd, Nevada City, CA',
    searchBounds: {
      viewbox: '-121.35,39.55,-120.00,39.00',
    },
    notes: 'Official Nevada County ArcGIS REST Parcel & Situs layer (CORS-enabled).',
  },
  {
    id: 'placer-ca',
    name: 'Placer County, CA',
    state: 'CA',
    defaultCenter: [39.0916, -120.8039],
    defaultZoom: 11,
    featureServerUrl:
      'https://gis.placer.ca.gov/server/rest/services/Parcels/MapServer/0',
    apnFields: ['APN', 'ASSESSOR_PARCEL_NUMBER'],
    sampleApn: '051-120-010-000',
    sampleAddress: 'Auburn, CA',
    searchBounds: {
      viewbox: '-121.50,39.35,-120.00,38.70',
    },
    notes: 'Placer County GIS Parcel endpoint (editable in settings if endpoint changes).',
  },
  {
    id: 'el-dorado-ca',
    name: 'El Dorado County, CA',
    state: 'CA',
    defaultCenter: [38.7296, -120.7985],
    defaultZoom: 11,
    featureServerUrl:
      'https://see-eldorado.edcgov.us/arcgis/rest/services/Parcels/MapServer/0',
    apnFields: ['APN', 'PARCEL_ID'],
    sampleApn: '089-010-001',
    sampleAddress: 'Placerville, CA',
    searchBounds: {
      viewbox: '-121.15,39.05,-119.90,38.50',
    },
    notes: 'El Dorado County GIS Parcel endpoint (editable in settings).',
  },
  {
    id: 'yuba-ca',
    name: 'Yuba County, CA',
    state: 'CA',
    defaultCenter: [39.269, -121.3513],
    defaultZoom: 11,
    featureServerUrl:
      'https://gis.co.yuba.ca.us/arcgis/rest/services/Public/Parcels/MapServer/0',
    apnFields: ['APN', 'PARCEL_APN'],
    sampleApn: '048-110-012',
    sampleAddress: 'Nevada City Hwy, Marysville, CA',
    searchBounds: {
      viewbox: '-121.65,39.65,-121.00,39.00',
    },
    notes: 'Yuba County GIS Parcel endpoint (editable in settings).',
  },
  {
    id: 'custom',
    name: 'Custom CA County (ArcGIS REST)',
    state: 'CA',
    defaultCenter: [38.5816, -121.4944],
    defaultZoom: 8,
    featureServerUrl: '',
    apnFields: ['APN', 'APN_FORMATTED', 'PARCEL_ID', 'ASSESSOR_PARCEL_NUMBER'],
    sampleApn: '',
    sampleAddress: '',
    notes: 'Enter any county ArcGIS REST FeatureServer or MapServer layer URL below.',
  },
];
