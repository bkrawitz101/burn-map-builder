import { sanitizeFilename, triggerDownload } from './fileService.js';

function esc(val) {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function nl2br(val) {
  return esc(val).replace(/\n/g, '<br/>');
}

function chk(checked) {
  return checked ? '<strong>&#9745;</strong>' : '&#9744;';
}

/**
 * Generates the complete California Standardized Prescribed Fire Plan HTML document,
 * matching the official 10-section county/CARX format plus attached Project & Area Map.
 */
export function buildBurnPlanHtml(plan, { mapImageDataUrl, parcel, treatmentUnits = [] }) {
  const prescriptionRowsHtml = (plan.prescriptionRows || [])
    .map(
      (r) => `
      <tr>
        <td>${esc(r.element)}</td>
        <td>${esc(r.min)}</td>
        <td>${esc(r.desired)}</td>
        <td>${esc(r.max)}</td>
      </tr>`
    )
    .join('');

  // Keep 2 extra blank rows like the official template for field notes
  const blankPrescriptionRows = `
    <tr><td style="height:22px;"></td><td></td><td></td><td></td></tr>
    <tr><td style="height:22px;"></td><td></td><td></td><td></td></tr>
  `;

  const landownersHtml = (plan.adjacentLandowners || [])
    .filter((l) => l.name || l.phone)
    .map(
      (l) => `
      <div class="contact-row">
        <span class="contact-left">${chk(l.checked)} Name: ${esc(l.name) || '____________________________'}</span>
        <span class="contact-right">Phone: ${esc(l.phone) || '____________________'}</span>
      </div>`
    )
    .join('') || `
      <div class="contact-row">
        <span class="contact-left">&#9744; Name: ____________________________</span>
        <span class="contact-right">Phone: ____________________</span>
      </div>`;

  const otherPreBurnHtml = (plan.otherPreBurnContacts || [])
    .filter((c) => c.name || c.phone)
    .map(
      (c) => `
      <div class="contact-row">
        <span class="contact-left">${chk(c.checked)} Name: ${esc(c.name)}</span>
        <span class="contact-right">Phone: ${esc(c.phone)}</span>
      </div>`
    )
    .join('');

  const conversionContactsHtml = (plan.conversionContacts || [])
    .map(
      (c) => `
      <div class="contact-row">
        <span class="contact-left">Name/Position: ${esc(c.namePosition) || '________________________________'}</span>
        <span class="contact-right">Phone: ${esc(c.phone) || '____________________'}</span>
      </div>`
    )
    .join('');

  const unitsSummaryHtml =
    treatmentUnits.length > 0
      ? `<p class="units-note"><strong>Mapped Treatment Units:</strong> ${treatmentUnits
          .map((u) => `${esc(u.name)} (${u.acres.toFixed(2)} ac${u.active ? '' : ', inactive'})`)
          .join(' &middot; ')}</p>`
      : '';

  const mapPageHtml = mapImageDataUrl
    ? `
    <div class="page-break"></div>
    <div class="map-attachment-page">
      <h2 class="section-title" style="margin-top:0;text-align:center;">Project and Area Map</h2>
      <p class="map-caption">
        <strong>${esc(plan.projectTitle || 'Prescribed Fire Project')}</strong>
        ${parcel?.apn ? ` &mdash; APN: ${esc(parcel.apn)}` : ''}
        ${plan.unitSizeAcres ? ` &mdash; Treatment Size: ${esc(plan.unitSizeAcres)} ac` : ''}
      </p>
      <div class="map-frame">
        <img src="${mapImageDataUrl}" alt="Project and Area Map" />
      </div>
      ${unitsSummaryHtml}
    </div>`
    : '';

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>California Standardized Prescribed Fire Plan — ${esc(plan.projectTitle || 'Burn Plan')}</title>
  <style>
    @page {
      size: letter portrait;
      margin: 0.75in 0.85in;
    }
    * {
      box-sizing: border-box;
    }
    body {
      font-family: Georgia, "Times New Roman", Times, serif;
      font-size: 11pt;
      line-height: 1.42;
      color: #111111;
      background: #ffffff;
      margin: 0;
      padding: 0;
    }
    .doc-container {
      max-width: 7.0in;
      margin: 0 auto;
    }
    h1.doc-title {
      text-align: center;
      font-size: 22pt;
      font-weight: 400;
      line-height: 1.25;
      margin: 0 0 24pt 0;
    }
    h2.section-title {
      text-align: center;
      font-size: 12pt;
      font-weight: 400;
      margin: 18pt 0 10pt 0;
    }
    .meta-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 10pt;
    }
    .meta-table td {
      padding: 3.5pt 4pt 3.5pt 0;
      vertical-align: top;
      border: none;
    }
    .meta-label {
      width: 42%;
    }
    .meta-value {
      width: 58%;
    }
    .footnote {
      font-size: 10pt;
      margin: 4pt 0 12pt 0;
    }
    .field-block {
      margin: 8pt 0;
    }
    .field-prompt {
      margin: 10pt 0 4pt 0;
    }
    .field-prompt em {
      font-style: italic;
    }
    .field-answer {
      margin: 0 0 10pt 0;
      min-height: 16pt;
    }
    .coord-row {
      display: flex;
      justify-content: space-between;
      gap: 16pt;
      margin: 4pt 0 8pt 0;
    }
    .coord-row span {
      flex: 1;
    }
    table.plan-table {
      width: 100%;
      border-collapse: collapse;
      margin: 8pt 0 12pt 0;
      page-break-inside: avoid;
    }
    table.plan-table th,
    table.plan-table td {
      border: 1px solid #222222;
      padding: 6pt 8pt;
      text-align: left;
      vertical-align: top;
      font-size: 10.5pt;
    }
    table.plan-table th {
      background-color: #d9d9d9;
      font-weight: 400;
      text-align: center;
    }
    .checkbox-list {
      margin: 6pt 0 12pt 0;
    }
    .checkbox-item {
      margin: 4pt 0;
    }
    .contact-row {
      display: flex;
      justify-content: space-between;
      gap: 12pt;
      margin: 5pt 0;
    }
    .contact-left {
      flex: 1.4;
    }
    .contact-right {
      flex: 1;
    }
    .sub-heading {
      margin: 10pt 0 4pt 0;
      font-weight: 400;
    }
    .carx-box {
      margin-top: 24pt;
      page-break-inside: avoid;
    }
    .carx-title {
      font-weight: 700;
      font-size: 11pt;
      margin: 0 0 8pt 0;
    }
    .carx-attest {
      font-style: italic;
      font-size: 10pt;
      margin: 0 0 14pt 0;
    }
    .sig-line {
      margin: 11pt 0;
      font-size: 10.5pt;
    }
    .sig-rule {
      display: inline-block;
      border-bottom: 1px solid #111111;
      min-width: 240pt;
      padding: 0 4pt;
    }
    .page-break {
      page-break-before: always;
      break-before: page;
    }
    .map-attachment-page {
      text-align: center;
    }
    .map-caption {
      font-size: 10.5pt;
      margin: 0 0 10pt 0;
    }
    .map-frame {
      border: 1px solid #222222;
      padding: 4pt;
      background: #ffffff;
    }
    .map-frame img {
      max-width: 100%;
      max-height: 8.2in;
      height: auto;
      display: block;
      margin: 0 auto;
    }
    .units-note {
      font-size: 9.5pt;
      margin-top: 8pt;
      color: #333333;
      text-align: left;
    }
    @media screen {
      body {
        background: #eceae4;
        padding: 24px 0;
      }
      .doc-container {
        background: #ffffff;
        padding: 0.75in 0.85in;
        box-shadow: 0 8px 30px rgba(0, 0, 0, 0.14);
      }
    }
  </style>
</head>
<body>
  <div class="doc-container">
    <h1 class="doc-title">California Standardized<br/>Prescribed Fire Plan</h1>

    <table class="meta-table">
      <tr>
        <td class="meta-label">Project Title:</td>
        <td class="meta-value">${esc(plan.projectTitle)}</td>
      </tr>
      <tr>
        <td class="meta-label">Prescribed Fire Burn Boss (CARX):</td>
        <td class="meta-value">${esc(plan.burnBoss)}</td>
      </tr>
      <tr>
        <td class="meta-label">Author of Plan:</td>
        <td class="meta-value">${esc(plan.authorOfPlan)}</td>
      </tr>
      <tr>
        <td class="meta-label">Agency Having Jurisdiction (AHJ):</td>
        <td class="meta-value">${esc(plan.ahj)}</td>
      </tr>
      <tr>
        <td class="meta-label">Property Owner:</td>
        <td class="meta-value">${esc(plan.propertyOwner)}</td>
      </tr>
      <tr>
        <td class="meta-label">Date Created: &nbsp; ${esc(plan.dateCreated)}</td>
        <td class="meta-value">Date Re-Evaluated* (if applicable): &nbsp; ${esc(plan.dateReEvaluated)}</td>
      </tr>
    </table>

    <p class="footnote">
      *Burn plans should be re-evaluated as needed to account for changes in fuel/site conditions or project objectives.
    </p>

    <!-- 1. Project Area Description -->
    <h2 class="section-title">1. Project Area Description</h2>

    <div class="field-block">
      <strong>Location Description:</strong> &nbsp; ${esc(plan.locationDescription)}
    </div>

    <div class="field-prompt">
      <em>Latitude and longitude</em> (in Degrees Decimal Minutes (DMM)):
    </div>
    <div class="coord-row">
      <span>Latitude: &nbsp; ${esc(plan.latitude) || '__________________'}</span>
      <span>Longitude: &nbsp; ${esc(plan.longitude) || '__________________'}</span>
    </div>

    <div class="field-block">
      Property Ownership (private, state, etc.): &nbsp; ${esc(plan.propertyOwnership)}
    </div>
    <div class="field-block">
      Unit Size (acres): &nbsp; ${esc(plan.unitSizeAcres)}
    </div>
    ${unitsSummaryHtml}

    <div class="field-prompt"><em>Unit Description:</em></div>
    <table class="plan-table">
      <thead>
        <tr>
          <th style="width:26%;"></th>
          <th style="width:37%;">Within the Unit</th>
          <th style="width:37%;">Adjacent to Unit</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Fuel type/model</td>
          <td>${esc(plan.unitDescription?.fuelWithin)}</td>
          <td>${esc(plan.unitDescription?.fuelAdjacent)}</td>
        </tr>
        <tr>
          <td>Slope</td>
          <td>${esc(plan.unitDescription?.slopeWithin)}</td>
          <td>${esc(plan.unitDescription?.slopeAdjacent)}</td>
        </tr>
        <tr>
          <td>Aspect</td>
          <td>${esc(plan.unitDescription?.aspectWithin)}</td>
          <td>${esc(plan.unitDescription?.aspectAdjacent)}</td>
        </tr>
        <tr>
          <td>Special features</td>
          <td>${esc(plan.unitDescription?.specialWithin)}</td>
          <td>${esc(plan.unitDescription?.specialAdjacent)}</td>
        </tr>
      </tbody>
    </table>

    <div class="field-prompt">
      Prescribed fire goals and objectives (include overarching project goals as well as specific project objectives. Objectives should be S.M.A.R.T. (specific, measurable, attainable, relevant, time-bound)):
    </div>
    <div class="field-answer">${nl2br(plan.goalsAndObjectives)}</div>

    <!-- 2. Pre-burn Considerations -->
    <h2 class="section-title">2. Pre-burn Considerations</h2>

    <div class="field-prompt">
      <em>Plan for unit preparation</em> (describe line type/construction, pre-treatment of fuels, pre-burn land management considerations (e.g., grazing deferment), etc.):
    </div>
    <div class="field-answer">${nl2br(plan.unitPreparation)}</div>

    <div class="field-prompt">
      <em>Water supply</em> (describe quantity, location, and other considerations):
    </div>
    <div class="field-answer">${nl2br(plan.waterSupply)}</div>

    <div class="field-prompt">
      <em>Unit access</em> (describe roads, signage needs, etc.):
    </div>
    <div class="field-answer">${nl2br(plan.unitAccess)}</div>

    <div class="field-prompt">
      <em>Plan to protect values at risk</em> (if applicable; e.g., structures, water lines, sensitive species, cultural sites, etc.):
    </div>
    <div class="field-answer">${nl2br(plan.valuesAtRisk)}</div>

    <!-- 3. Prescription -->
    <h2 class="section-title">3. Prescription</h2>

    <table class="plan-table">
      <thead>
        <tr>
          <th style="width:40%;background:#ffffff;text-align:left;">Element</th>
          <th style="width:20%;background:#ffffff;">Minimum</th>
          <th style="width:20%;background:#ffffff;">Desired</th>
          <th style="width:20%;background:#ffffff;">Maximum</th>
        </tr>
      </thead>
      <tbody>
        ${prescriptionRowsHtml}
        ${blankPrescriptionRows}
      </tbody>
    </table>

    <p class="footnote">*Include other prescription elements as appropriate</p>

    <div class="field-block">
      <em>Wind direction</em> (acceptable range and optimal): &nbsp; ${esc(plan.windDirection)}
    </div>

    <div class="field-prompt">
      <em>Seasonality of burn</em> (if applicable; in many cases, implementation will be appropriate at any time that prescription parameters are met):
    </div>
    <div class="field-answer" style="padding-left:18pt;">${nl2br(plan.seasonality)}</div>

    <!-- 4. Smoke Management Plan -->
    <h2 class="section-title">4. Smoke Management Plan</h2>
    <p style="text-align:center;margin-top:-6pt;font-size:10.5pt;">
      (to be prepared according to local air district rules; refer to SMP for detailed plan):
    </p>

    <div class="checkbox-list">
      <div class="checkbox-item">${chk(plan.smokePlan?.pfirs)} Submitted through PFIRS</div>
      <div class="checkbox-item">${chk(plan.smokePlan?.hardCopy)} Submitted in hard copy to air district</div>
      <div class="checkbox-item">${chk(plan.smokePlan?.notRequired)} Not required by air district based on project size/emissions</div>
    </div>

    <!-- 5. Ignition Plan -->
    <h2 class="section-title">5. Ignition Plan</h2>
    <p>
      A test fire will be conducted in a location that is representative of the burn unit. Location to be determined by Burn Boss on the day of burn based on environmental conditions.
    </p>

    <div class="field-prompt">
      <em>Firing plan</em> (describe sequence, patterns, techniques, and devices needed to meet objectives):
    </div>
    <div class="field-answer">${nl2br(plan.firingPlan)}</div>

    <div class="field-prompt"><em>Holding plan</em></div>
    <div class="field-answer">${nl2br(plan.holdingPlan)}</div>

    <table class="plan-table">
      <thead>
        <tr>
          <th style="width:36%;background:#ffffff;text-align:left;">Anticipated Fire Behavior</th>
          <th style="width:32%;background:#ffffff;">Flame length (FL)<br/>(feet)</th>
          <th style="width:32%;background:#ffffff;">Rate of spread (ROS)<br/>(chains/hour)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Within the unit</td>
          <td>${esc(plan.fireBehavior?.withinFl)}</td>
          <td>${esc(plan.fireBehavior?.withinRos)}</td>
        </tr>
        <tr>
          <td>Adjacent to unit</td>
          <td>${esc(plan.fireBehavior?.adjacentFl)}</td>
          <td>${esc(plan.fireBehavior?.adjacentRos)}</td>
        </tr>
      </tbody>
    </table>

    <div class="field-prompt">
      <em>Resources</em> (describe total number and type of resources needed to implement burn safely, based on production rates outlined above. Include description of plan for on-site weather observations and weather forecasting):
    </div>
    <div class="field-answer">${nl2br(plan.resources)}</div>

    <!-- 6. Post-Burn Activities -->
    <h2 class="section-title">6. Post-Burn Activities</h2>
    <div class="field-prompt">
      Mop-up and patrol plan (describe activities, timeframes, and standards):
    </div>
    <div class="field-answer">${nl2br(plan.mopUpAndPatrol)}</div>

    <!-- 7. Notifications -->
    <h2 class="section-title">7. Notifications</h2>
    <div class="sub-heading">Pre-Burn Notifications:</div>
    <div class="sub-heading">Adjacent Landowners</div>
    ${landownersHtml}
    ${otherPreBurnHtml}

    <div class="sub-heading" style="margin-top:12pt;">Fire Agency Having Jurisdiction</div>
    <div class="contact-row">
      <span class="contact-left">${chk(plan.fireAgencyContact?.checked)} Name/Title: ${esc(plan.fireAgencyContact?.nameTitle)}</span>
      <span class="contact-right">Phone: ${esc(plan.fireAgencyContact?.phone)}</span>
    </div>

    <div class="sub-heading" style="margin-top:12pt;">Day-of-Burn Notifications:</div>
    <div class="sub-heading">CAL FIRE Emergency Command Center (ECC):</div>
    <div class="contact-row">
      <span class="contact-left">${chk(plan.calFireEccContact?.checked)} Name/Title: ${esc(plan.calFireEccContact?.nameTitle)}</span>
      <span class="contact-right">Phone: ${esc(plan.calFireEccContact?.phone)}</span>
    </div>

    <!-- 8. Wildfire Conversion Plan -->
    <h2 class="section-title">8. Wildfire Conversion Plan</h2>
    <table class="meta-table">
      <tr>
        <td class="meta-label">Person designated to make declaration:</td>
        <td class="meta-value">${esc(plan.declarationPerson)}</td>
      </tr>
      <tr>
        <td class="meta-label">Designated Incident Commander in case of wildfire:</td>
        <td class="meta-value">${esc(plan.designatedIC)}</td>
      </tr>
    </table>
    <div class="sub-heading">Person(s) to contact for declaration:</div>
    ${conversionContactsHtml}

    <!-- 9. Risk Management Activities -->
    <h2 class="section-title">9. Risk Management Activities</h2>
    <div class="field-prompt">
      <em>Check boxes for risk management activities/plans attached to the prescribed fire plan:</em>
    </div>
    <div class="checkbox-list">
      <div class="checkbox-item">${chk(plan.riskManagement?.contingencyPlan)} Contingency plan (required)</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.medicalPlan)} Medical plan</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.communicationsPlan)} Communications plan</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.map)} Management Action Points (M.A.P.)</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.briefingChecklist)} Briefing checklist</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.safetyPlan)} Safety plan (e.g., safety review, onsite assessment, 215A, etc.)</div>
      <div class="checkbox-item">${chk(plan.riskManagement?.other)} Other (describe): ${esc(plan.riskManagement?.otherText)}</div>
    </div>

    <!-- 10. Other Attachments -->
    <h2 class="section-title">10. Other Attachments</h2>
    <div class="field-prompt">
      <em>Check boxes for other pertinent attachments included with the prescribed fire plan:</em>
    </div>
    <div class="checkbox-list">
      <div class="checkbox-item">${chk(plan.attachments?.projectMaps)} Project and area maps (required)</div>
      <div class="checkbox-item">${chk(plan.attachments?.goNoGoChecklist)} Go-no-go checklist (recommended)</div>
      <div class="checkbox-item">${chk(plan.attachments?.other)} Other (describe): ${esc(plan.attachments?.otherText)}</div>
    </div>

    <!-- CARX Review Block -->
    <div class="carx-box">
      <div class="carx-title">STATE-CERTIFIED PRESCRIBED FIRE BURN BOSS (CARX) REVIEW:</div>
      <p class="carx-attest">
        Pursuant to California Civil Code 3333.8, I have reviewed, and I approve the written prescription for this prescribed burn and I find that it includes adequate risk mitigation measures.
      </p>
      <div class="sig-line">
        Technical Reviewer Name: <span class="sig-rule">${esc(plan.carxReview?.reviewerName)}</span>
      </div>
      <div class="sig-line">
        Technical Reviewer Signature: <span class="sig-rule">&nbsp;</span>
      </div>
      <div class="sig-line">
        Qualification and Currency: <span class="sig-rule">${esc(plan.carxReview?.qualification)}</span>
      </div>
      <div class="sig-line">
        Date Signed: <span class="sig-rule">${esc(plan.carxReview?.dateSigned)}</span>
      </div>
    </div>

    ${mapPageHtml}
  </div>
</body>
</html>`;
}

/**
 * Open the formatted Burn Plan in a clean print window for Print / Save as PDF.
 */
export function openBurnPlanPrintView(plan, context) {
  const html = buildBurnPlanHtml(plan, context);
  const printWin = window.open('', '_blank', 'width=900,height=1050');
  if (!printWin) {
    throw new Error('Pop-up blocked — please allow pop-ups for this site to print/save PDF.');
  }
  printWin.document.open();
  printWin.document.write(html);
  printWin.document.close();

  // Trigger print dialog once embedded map image finishes loading
  printWin.onload = () => {
    setTimeout(() => {
      printWin.focus();
      printWin.print();
    }, 250);
  };
}

/**
 * Download the Burn Plan as a Microsoft Word / Google Docs compatible .doc file
 * (preserves tables, checkboxes, CARX review block, and embedded map image for tracked changes).
 */
export function downloadBurnPlanWordDoc(plan, context) {
  const html = buildBurnPlanHtml(plan, context);
  const wordHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">${html.replace(
    /^<!doctype html>\s*<html[^>]*>/i,
    ''
  )}`;
  const blob = new Blob(['\ufeff', wordHtml], {
    type: 'application/msword;charset=utf-8',
  });
  const slug = sanitizeFilename(plan.projectTitle || context.parcel?.apn || 'burn-plan');
  triggerDownload(blob, `${slug}-prescribed-fire-plan.doc`);
}
