/**
 * Default schema and helpers for the California Standardized Prescribed Fire Plan.
 */

export function formatToDMM(decimalDegrees, isLat) {
  if (decimalDegrees === null || decimalDegrees === undefined || Number.isNaN(decimalDegrees)) {
    return '';
  }
  const abs = Math.abs(decimalDegrees);
  const deg = Math.floor(abs);
  const mins = ((abs - deg) * 60).toFixed(3);
  const hemi = isLat ? (decimalDegrees >= 0 ? 'N' : 'S') : decimalDegrees >= 0 ? 'E' : 'W';
  return `${deg}° ${mins}' ${hemi} (${decimalDegrees.toFixed(5)})`;
}

export function getTodayFormatted() {
  const now = new Date();
  return `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}`;
}

export function createDefaultBurnPlan(countyId = 'nevada-ca') {
  const isNevada = countyId === 'nevada-ca';

  return {
    // Header block
    projectTitle: '',
    burnBoss: '',
    authorOfPlan: '',
    ahj: isNevada ? 'CAL FIRE - NEU' : 'CAL FIRE',
    propertyOwner: '',
    dateCreated: getTodayFormatted(),
    dateReEvaluated: '',

    // 1. Project Area Description
    locationDescription: '',
    latitude: '',
    longitude: '',
    propertyOwnership: 'Private',
    unitSizeAcres: '',
    unitDescription: {
      fuelWithin: 'Mixed Oak/Conifer Woodland',
      fuelAdjacent: 'Same',
      slopeWithin: '',
      slopeAdjacent: 'Same',
      aspectWithin: '',
      aspectAdjacent: 'Same',
      specialWithin: 'None',
      specialAdjacent: 'None',
    },
    goalsAndObjectives:
      'Wildfire resilience, ecosystem health, fuels reduction and infrastructure protection.',

    // 2. Pre-burn Considerations
    unitPreparation: '',
    waterSupply: '',
    unitAccess: '',
    valuesAtRisk: '',

    // 3. Prescription
    prescriptionRows: [
      { element: 'Temperature (F)', min: 'none', desired: '80F', max: '90F' },
      { element: 'Relative Humidity (%)', min: '30', desired: '45', max: 'none' },
      { element: 'Mid-Flame Wind Speed (mph)', min: '0', desired: '5', max: '10' },
      { element: 'Fine Dead Fuel Moisture (%)', min: '0', desired: '10', max: 'none' },
      { element: 'Probability of Ignition (%)', min: '0', desired: '0', max: '20' },
    ],
    windDirection: 'Any direction acceptable, 0-10mph (including gusts) optimal.',
    seasonality: 'Implementation will be appropriate at any time we are within prescription.',

    // 4. Smoke Management Plan
    smokePlan: {
      pfirs: false,
      hardCopy: false,
      notRequired: true,
    },

    // 5. Ignition Plan
    firingPlan: '',
    holdingPlan:
      'Water resources will be staged upwind of the smoke for maximum unit visibility. Any activity outside of the designated unit will be immediately stopped.',
    fireBehavior: {
      withinFl: "2'",
      withinRos: '1 chain/hour',
      adjacentFl: 'N/A',
      adjacentRos: 'N/A',
    },
    resources:
      'Kestrel data will be gathered for at least 24 hours prior to ignition and throughout the burn/through mop-up until the entire unit is cool.',

    // 6. Post-Burn Activities
    mopUpAndPatrol:
      "Upon completion of active fire, the perimeter will be walked repeatedly to ensure that there are no smolders anywhere near our control lines. Any smolder within 10' of the line will be extinguished promptly. Patrols will continue until the unit is determined cool.",

    // 7. Notifications
    adjacentLandowners: [
      { checked: false, name: '', phone: '' },
    ],
    otherPreBurnContacts: isNevada
      ? [{ checked: true, name: 'YubaNet', phone: '530-409-9888' }]
      : [],
    fireAgencyContact: {
      checked: true,
      nameTitle: isNevada ? 'Local Fire District Captain' : '',
      phone: '',
    },
    calFireEccContact: {
      checked: true,
      nameTitle: 'Duty Officer',
      phone: isNevada ? '530-477-0641' : '',
    },

    // 8. Wildfire Conversion Plan
    declarationPerson: '',
    designatedIC: '',
    conversionContacts: [
      { namePosition: '', phone: '' },
      { namePosition: '', phone: '' },
    ],

    // 9. Risk Management Activities
    riskManagement: {
      contingencyPlan: true,
      medicalPlan: false,
      communicationsPlan: false,
      map: false,
      briefingChecklist: false,
      safetyPlan: false,
      other: false,
      otherText: '',
    },

    // 10. Other Attachments
    attachments: {
      projectMaps: true,
      goNoGoChecklist: false,
      other: false,
      otherText: '',
    },

    // CARX Review (usually left blank for signature, but editable if known)
    carxReview: {
      reviewerName: '',
      qualification: '',
      dateSigned: '',
    },
  };
}
