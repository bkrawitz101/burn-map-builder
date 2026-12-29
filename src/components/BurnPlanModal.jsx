import { useState } from 'react';
import {
  X,
  Printer,
  FileText,
  RefreshCw,
  Plus,
  Trash2,
  Map as MapIcon,
  CheckCircle2,
  Loader2,
} from 'lucide-react';

const TABS = [
  { id: 'area', label: 'Header & Area (§1)' },
  { id: 'preburn', label: 'Pre-Burn (§2)' },
  { id: 'prescription', label: 'Prescription & Smoke (§3–4)' },
  { id: 'ignition', label: 'Ignition & Post-Burn (§5–6)' },
  { id: 'notifications', label: 'Notifications & Conversion (§7–8)' },
  { id: 'risk', label: 'Risk, Attachments & CARX (§9–10)' },
];

export default function BurnPlanModal({
  isOpen,
  onClose,
  plan,
  onChangePlan,
  onSyncFromMap,
  mapPreviewUrl,
  isCapturingMap,
  onCaptureMap,
  onPrintPdf,
  onDownloadWord,
  parcel,
  treatmentUnits,
}) {
  const [activeTab, setActiveTab] = useState('area');

  if (!isOpen) return null;

  const updateField = (field, value) => {
    onChangePlan({ ...plan, [field]: value });
  };

  const updateNested = (section, key, value) => {
    onChangePlan({
      ...plan,
      [section]: {
        ...(plan[section] || {}),
        [key]: value,
      },
    });
  };

  const updateArrayItem = (field, index, key, value) => {
    const next = [...(plan[field] || [])];
    next[index] = { ...next[index], [key]: value };
    onChangePlan({ ...plan, [field]: next });
  };

  const addArrayItem = (field, template) => {
    onChangePlan({ ...plan, [field]: [...(plan[field] || []), template] });
  };

  const removeArrayItem = (field, index) => {
    const next = (plan[field] || []).filter((_, i) => i !== index);
    onChangePlan({ ...plan, [field]: next });
  };

  return (
    <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-[#0A1D37]/65 p-4 backdrop-blur-xs">
      <div className="flex h-[90vh] w-full max-w-[980px] flex-col overflow-hidden rounded-2xl border border-[#0A1D37]/20 bg-[#FAF9F6] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-[#0A1D37]/12 bg-[#0A1D37] px-5 py-3.5 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#F26522] text-white shadow-sm">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[15px] leading-tight font-bold">
                California Standardized Prescribed Fire Plan
              </h2>
              <p className="text-[11px] text-white/70">
                County &amp; CARX Format · Auto-populated from parcel, units &amp; live map
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSyncFromMap}
              className="flex items-center gap-1.5 rounded-lg bg-white/12 px-3 py-1.5 text-[11.5px] font-semibold text-white transition hover:bg-white/20"
              title="Pull latest Property Name, Address, Lat/Lng, Acreage, and Map Image"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Sync from Map
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-white/75 transition hover:bg-white/15 hover:text-white"
              aria-label="Close Burn Plan Editor"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body: Left Tab Nav + Right Form Content */}
        <div className="flex min-h-0 flex-1">
          {/* Section Navigation */}
          <nav className="flex w-[228px] shrink-0 flex-col justify-between border-r border-[#0A1D37]/10 bg-white p-3">
            <div className="space-y-1">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full rounded-lg px-3 py-2 text-left text-[12px] font-semibold transition ${
                    activeTab === tab.id
                      ? 'bg-[#0A1D37] text-white shadow-xs'
                      : 'text-[#0A1D37]/75 hover:bg-[#F6F5F2]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Map Attachment Status Card */}
            <div className="rounded-xl border border-[#0A1D37]/12 bg-[#F6F5F2] p-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1 text-[10.5px] font-bold text-[#0A1D37]">
                  <MapIcon className="h-3.5 w-3.5 text-[#F26522]" />
                  Attached Map (Pg 7)
                </span>
                {mapPreviewUrl && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
              </div>
              {mapPreviewUrl ? (
                <img
                  src={mapPreviewUrl}
                  alt="Captured Burn Map Preview"
                  className="mb-2 h-24 w-full rounded border border-[#0A1D37]/15 object-cover"
                />
              ) : (
                <div className="mb-2 flex h-20 items-center justify-center rounded border border-dashed border-[#0A1D37]/20 bg-white text-[10.5px] text-[#0A1D37]/50">
                  {isCapturingMap ? 'Capturing map...' : 'No snapshot yet'}
                </div>
              )}
              <button
                type="button"
                onClick={onCaptureMap}
                disabled={isCapturingMap}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0A1D37]/20 bg-white py-1.5 text-[11px] font-semibold text-[#0A1D37] transition hover:bg-[#ECEAE4] disabled:opacity-50"
              >
                {isCapturingMap ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <RefreshCw className="h-3 w-3" />
                )}
                {isCapturingMap ? 'Capturing...' : 'Recapture Map'}
              </button>
            </div>
          </nav>

          {/* Form Area */}
          <div className="studio-scroll flex-1 overflow-y-auto p-5">
            {activeTab === 'area' && (
              <div className="space-y-5">
                <SectionHeading title="Plan Header Information" />
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Project Title"
                    value={plan.projectTitle}
                    onChange={(v) => updateField('projectTitle', v)}
                    placeholder="e.g. Robbins - McKitrick Ranch Road"
                  />
                  <Field
                    label="Property Owner"
                    value={plan.propertyOwner}
                    onChange={(v) => updateField('propertyOwner', v)}
                    placeholder="e.g. Leslye Robbins"
                  />
                  <Field
                    label="Prescribed Fire Burn Boss (CARX)"
                    value={plan.burnBoss}
                    onChange={(v) => updateField('burnBoss', v)}
                    placeholder="e.g. John Pomeroy"
                  />
                  <Field
                    label="Author of Plan"
                    value={plan.authorOfPlan}
                    onChange={(v) => updateField('authorOfPlan', v)}
                    placeholder="e.g. John Pomeroy"
                  />
                  <Field
                    label="Agency Having Jurisdiction (AHJ)"
                    value={plan.ahj}
                    onChange={(v) => updateField('ahj', v)}
                    placeholder="e.g. CAL FIRE - NEU"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Field
                      label="Date Created"
                      value={plan.dateCreated}
                      onChange={(v) => updateField('dateCreated', v)}
                    />
                    <Field
                      label="Date Re-Evaluated"
                      value={plan.dateReEvaluated}
                      onChange={(v) => updateField('dateReEvaluated', v)}
                      placeholder="Optional"
                    />
                  </div>
                </div>

                <SectionHeading title="1. Project Area Description" />
                <Field
                  label="Location Description (auto-filled from parcel address & APN)"
                  value={plan.locationDescription}
                  onChange={(v) => updateField('locationDescription', v)}
                  placeholder="13418 McKitrick Ranch Rd, Nevada City, CA 95959"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Latitude (DMM / Decimal)"
                    value={plan.latitude}
                    onChange={(v) => updateField('latitude', v)}
                  />
                  <Field
                    label="Longitude (DMM / Decimal)"
                    value={plan.longitude}
                    onChange={(v) => updateField('longitude', v)}
                  />
                  <Field
                    label="Property Ownership"
                    value={plan.propertyOwnership}
                    onChange={(v) => updateField('propertyOwnership', v)}
                    placeholder="Private"
                  />
                  <Field
                    label="Unit Size (acres)"
                    value={plan.unitSizeAcres}
                    onChange={(v) => updateField('unitSizeAcres', v)}
                    placeholder={
                      treatmentUnits.length > 0
                        ? 'Auto-filled from active units'
                        : parcel
                        ? `${parcel.grossAcres.toFixed(2)}`
                        : '0.00'
                    }
                  />
                </div>

                {/* Unit Description Table */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#0A1D37]">
                    Unit Description
                  </label>
                  <div className="overflow-hidden rounded-lg border border-[#0A1D37]/15 bg-white">
                    <table className="w-full text-[12px]">
                      <thead className="bg-[#F6F5F2] text-[11px] font-bold text-[#0A1D37]">
                        <tr>
                          <th className="w-1/4 px-3 py-2 text-left">Attribute</th>
                          <th className="px-3 py-2 text-left">Within the Unit</th>
                          <th className="px-3 py-2 text-left">Adjacent to Unit</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A1D37]/10">
                        {[
                          ['Fuel type/model', 'fuelWithin', 'fuelAdjacent'],
                          ['Slope', 'slopeWithin', 'slopeAdjacent'],
                          ['Aspect', 'aspectWithin', 'aspectAdjacent'],
                          ['Special features', 'specialWithin', 'specialAdjacent'],
                        ].map(([label, k1, k2]) => (
                          <tr key={label}>
                            <td className="px-3 py-1.5 font-semibold text-[#0A1D37]/80">{label}</td>
                            <td className="px-2 py-1">
                              <input
                                type="text"
                                value={plan.unitDescription?.[k1] || ''}
                                onChange={(e) => updateNested('unitDescription', k1, e.target.value)}
                                className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                              />
                            </td>
                            <td className="px-2 py-1">
                              <input
                                type="text"
                                value={plan.unitDescription?.[k2] || ''}
                                onChange={(e) => updateNested('unitDescription', k2, e.target.value)}
                                className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <TextAreaField
                  label="Prescribed fire goals and objectives (S.M.A.R.T.)"
                  value={plan.goalsAndObjectives}
                  onChange={(v) => updateField('goalsAndObjectives', v)}
                  rows={3}
                />
              </div>
            )}

            {activeTab === 'preburn' && (
              <div className="space-y-4">
                <SectionHeading title="2. Pre-burn Considerations" />
                <TextAreaField
                  label="Plan for unit preparation (line type/construction, pre-treatment of fuels, grazing deferment, etc.)"
                  value={plan.unitPreparation}
                  onChange={(v) => updateField('unitPreparation', v)}
                  rows={4}
                  placeholder="Describe perimeter line prep, fuel removal, leaf-blower duff clearing, mastication, etc."
                />
                <TextAreaField
                  label="Water supply (describe quantity, location, and other considerations)"
                  value={plan.waterSupply}
                  onChange={(v) => updateField('waterSupply', v)}
                  rows={4}
                  placeholder="e.g. 1500 gallon dedicated tank with 100' lengths of 1.5&quot; truck line..."
                />
                <TextAreaField
                  label="Unit access (describe roads, signage needs, etc.)"
                  value={plan.unitAccess}
                  onChange={(v) => updateField('unitAccess', v)}
                  rows={3}
                  placeholder="Describe access roads, easements, and 'Prescribed Burn in Progress: Do Not Report' road signage."
                />
                <TextAreaField
                  label="Plan to protect values at risk (structures, water lines, sensitive species, cultural sites, etc.)"
                  value={plan.valuesAtRisk}
                  onChange={(v) => updateField('valuesAtRisk', v)}
                  rows={3}
                />
              </div>
            )}

            {activeTab === 'prescription' && (
              <div className="space-y-5">
                <SectionHeading title="3. Prescription" />
                <div className="overflow-hidden rounded-lg border border-[#0A1D37]/15 bg-white">
                  <table className="w-full text-[12px]">
                    <thead className="bg-[#F6F5F2] text-[11px] font-bold text-[#0A1D37]">
                      <tr>
                        <th className="px-3 py-2 text-left">Element</th>
                        <th className="w-24 px-2 py-2 text-left">Minimum</th>
                        <th className="w-24 px-2 py-2 text-left">Desired</th>
                        <th className="w-24 px-2 py-2 text-left">Maximum</th>
                        <th className="w-8" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A1D37]/10">
                      {(plan.prescriptionRows || []).map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={row.element}
                              onChange={(e) =>
                                updateArrayItem('prescriptionRows', idx, 'element', e.target.value)
                              }
                              className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                            />
                          </td>
                          {['min', 'desired', 'max'].map((k) => (
                            <td key={k} className="px-1.5 py-1">
                              <input
                                type="text"
                                value={row[k]}
                                onChange={(e) =>
                                  updateArrayItem('prescriptionRows', idx, k, e.target.value)
                                }
                                className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                              />
                            </td>
                          ))}
                          <td className="px-1 text-center">
                            <button
                              type="button"
                              onClick={() => removeArrayItem('prescriptionRows', idx)}
                              className="text-[#0A1D37]/40 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    addArrayItem('prescriptionRows', { element: '', min: '', desired: '', max: '' })
                  }
                  className="flex items-center gap-1 text-[11.5px] font-semibold text-[#F26522] hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Prescription Element
                </button>

                <Field
                  label="Wind direction (acceptable range and optimal)"
                  value={plan.windDirection}
                  onChange={(v) => updateField('windDirection', v)}
                />
                <TextAreaField
                  label="Seasonality of burn"
                  value={plan.seasonality}
                  onChange={(v) => updateField('seasonality', v)}
                  rows={2}
                />

                <SectionHeading title="4. Smoke Management Plan" />
                <div className="space-y-2 rounded-lg border border-[#0A1D37]/12 bg-white p-3">
                  {[
                    ['pfirs', 'Submitted through PFIRS'],
                    ['hardCopy', 'Submitted in hard copy to air district'],
                    ['notRequired', 'Not required by air district based on project size/emissions'],
                  ].map(([k, label]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 text-[12.5px]">
                      <input
                        type="checkbox"
                        checked={!!plan.smokePlan?.[k]}
                        onChange={(e) => updateNested('smokePlan', k, e.target.checked)}
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'ignition' && (
              <div className="space-y-5">
                <SectionHeading title="5. Ignition Plan" />
                <p className="rounded-lg bg-[#F6F5F2] p-2.5 text-[11.5px] text-[#0A1D37]/75 italic">
                  Standard clause included automatically: &ldquo;A test fire will be conducted in a
                  location that is representative of the burn unit. Location to be determined by
                  Burn Boss on the day of burn based on environmental conditions.&rdquo;
                </p>

                <TextAreaField
                  label="Firing plan (sequence, patterns, techniques, and devices)"
                  value={plan.firingPlan}
                  onChange={(v) => updateField('firingPlan', v)}
                  rows={4}
                  placeholder="Describe ignition pattern (e.g., spot firing from high corner, backing fire, no accelerants)..."
                />
                <TextAreaField
                  label="Holding plan"
                  value={plan.holdingPlan}
                  onChange={(v) => updateField('holdingPlan', v)}
                  rows={3}
                />

                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#0A1D37]">
                    Anticipated Fire Behavior
                  </label>
                  <div className="overflow-hidden rounded-lg border border-[#0A1D37]/15 bg-white">
                    <table className="w-full text-[12px]">
                      <thead className="bg-[#F6F5F2] text-[11px] font-bold text-[#0A1D37]">
                        <tr>
                          <th className="w-1/3 px-3 py-2 text-left">Anticipated Fire Behavior</th>
                          <th className="px-3 py-2 text-left">Flame Length (FL) (feet)</th>
                          <th className="px-3 py-2 text-left">Rate of Spread (ROS) (chains/hr)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#0A1D37]/10">
                        <tr>
                          <td className="px-3 py-1.5 font-semibold">Within the unit</td>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={plan.fireBehavior?.withinFl || ''}
                              onChange={(e) =>
                                updateNested('fireBehavior', 'withinFl', e.target.value)
                              }
                              className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 focus:border-[#F26522] focus:outline-none"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={plan.fireBehavior?.withinRos || ''}
                              onChange={(e) =>
                                updateNested('fireBehavior', 'withinRos', e.target.value)
                              }
                              className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 focus:border-[#F26522] focus:outline-none"
                            />
                          </td>
                        </tr>
                        <tr>
                          <td className="px-3 py-1.5 font-semibold">Adjacent to unit</td>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={plan.fireBehavior?.adjacentFl || ''}
                              onChange={(e) =>
                                updateNested('fireBehavior', 'adjacentFl', e.target.value)
                              }
                              className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 focus:border-[#F26522] focus:outline-none"
                            />
                          </td>
                          <td className="px-2 py-1">
                            <input
                              type="text"
                              value={plan.fireBehavior?.adjacentRos || ''}
                              onChange={(e) =>
                                updateNested('fireBehavior', 'adjacentRos', e.target.value)
                              }
                              className="w-full rounded border border-[#0A1D37]/15 px-2 py-1 focus:border-[#F26522] focus:outline-none"
                            />
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <TextAreaField
                  label="Resources (personnel, hoses, pumps, on-site weather observations & forecasting)"
                  value={plan.resources}
                  onChange={(v) => updateField('resources', v)}
                  rows={3}
                />

                <SectionHeading title="6. Post-Burn Activities" />
                <TextAreaField
                  label="Mop-up and patrol plan (activities, timeframes, and standards)"
                  value={plan.mopUpAndPatrol}
                  onChange={(v) => updateField('mopUpAndPatrol', v)}
                  rows={4}
                />
              </div>
            )}

            {activeTab === 'notifications' && (
              <div className="space-y-5">
                <SectionHeading title="7. Notifications — Pre-Burn & Day-of-Burn" />

                {/* Adjacent Landowners */}
                <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold text-[#0A1D37]">
                      Adjacent Landowners
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addArrayItem('adjacentLandowners', { checked: false, name: '', phone: '' })
                      }
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#F26522] hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add Neighbor
                    </button>
                  </div>
                  {(plan.adjacentLandowners || []).map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!row.checked}
                        onChange={(e) =>
                          updateArrayItem('adjacentLandowners', idx, 'checked', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      <input
                        type="text"
                        placeholder="Landowner Name"
                        value={row.name}
                        onChange={(e) =>
                          updateArrayItem('adjacentLandowners', idx, 'name', e.target.value)
                        }
                        className="flex-1 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="530-000-0000"
                        value={row.phone}
                        onChange={(e) =>
                          updateArrayItem('adjacentLandowners', idx, 'phone', e.target.value)
                        }
                        className="w-36 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('adjacentLandowners', idx)}
                        className="text-[#0A1D37]/40 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Other Pre-Burn Contacts (e.g., YubaNet) */}
                <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold text-[#0A1D37]">
                      Community / Media Notifications (e.g. YubaNet)
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addArrayItem('otherPreBurnContacts', { checked: true, name: '', phone: '' })
                      }
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#F26522] hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add Contact
                    </button>
                  </div>
                  {(plan.otherPreBurnContacts || []).map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={!!row.checked}
                        onChange={(e) =>
                          updateArrayItem('otherPreBurnContacts', idx, 'checked', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      <input
                        type="text"
                        placeholder="Organization / Name"
                        value={row.name}
                        onChange={(e) =>
                          updateArrayItem('otherPreBurnContacts', idx, 'name', e.target.value)
                        }
                        className="flex-1 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Phone"
                        value={row.phone}
                        onChange={(e) =>
                          updateArrayItem('otherPreBurnContacts', idx, 'phone', e.target.value)
                        }
                        className="w-36 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('otherPreBurnContacts', idx)}
                        className="text-[#0A1D37]/40 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Fire Agency & CAL FIRE ECC */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3">
                    <label className="flex items-center gap-2 text-[11.5px] font-bold text-[#0A1D37]">
                      <input
                        type="checkbox"
                        checked={!!plan.fireAgencyContact?.checked}
                        onChange={(e) =>
                          updateNested('fireAgencyContact', 'checked', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      Fire Agency Having Jurisdiction
                    </label>
                    <input
                      type="text"
                      placeholder="Name / Title (e.g. Penn Valley Fire Captain)"
                      value={plan.fireAgencyContact?.nameTitle || ''}
                      onChange={(e) =>
                        updateNested('fireAgencyContact', 'nameTitle', e.target.value)
                      }
                      className="w-full rounded border border-[#0A1D37]/15 px-2 py-1.5 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Phone"
                      value={plan.fireAgencyContact?.phone || ''}
                      onChange={(e) => updateNested('fireAgencyContact', 'phone', e.target.value)}
                      className="w-full rounded border border-[#0A1D37]/15 px-2 py-1.5 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3">
                    <label className="flex items-center gap-2 text-[11.5px] font-bold text-[#0A1D37]">
                      <input
                        type="checkbox"
                        checked={!!plan.calFireEccContact?.checked}
                        onChange={(e) =>
                          updateNested('calFireEccContact', 'checked', e.target.checked)
                        }
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      CAL FIRE Emergency Command Center (ECC)
                    </label>
                    <input
                      type="text"
                      placeholder="Duty Officer"
                      value={plan.calFireEccContact?.nameTitle || ''}
                      onChange={(e) =>
                        updateNested('calFireEccContact', 'nameTitle', e.target.value)
                      }
                      className="w-full rounded border border-[#0A1D37]/15 px-2 py-1.5 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="530-477-0641"
                      value={plan.calFireEccContact?.phone || ''}
                      onChange={(e) => updateNested('calFireEccContact', 'phone', e.target.value)}
                      className="w-full rounded border border-[#0A1D37]/15 px-2 py-1.5 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                  </div>
                </div>

                <SectionHeading title="8. Wildfire Conversion Plan" />
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Person designated to make declaration"
                    value={plan.declarationPerson}
                    onChange={(v) => updateField('declarationPerson', v)}
                  />
                  <Field
                    label="Designated Incident Commander in case of wildfire"
                    value={plan.designatedIC}
                    onChange={(v) => updateField('designatedIC', v)}
                  />
                </div>

                <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold text-[#0A1D37]">
                      Person(s) to contact for declaration
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        addArrayItem('conversionContacts', { namePosition: '', phone: '' })
                      }
                      className="flex items-center gap-1 text-[11px] font-semibold text-[#F26522] hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Add Contact
                    </button>
                  </div>
                  {(plan.conversionContacts || []).map((row, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Name / Position (e.g. BC Sean Entz)"
                        value={row.namePosition}
                        onChange={(e) =>
                          updateArrayItem('conversionContacts', idx, 'namePosition', e.target.value)
                        }
                        className="flex-1 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Phone"
                        value={row.phone}
                        onChange={(e) =>
                          updateArrayItem('conversionContacts', idx, 'phone', e.target.value)
                        }
                        className="w-36 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeArrayItem('conversionContacts', idx)}
                        className="text-[#0A1D37]/40 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'risk' && (
              <div className="space-y-5">
                <SectionHeading title="9. Risk Management Activities" />
                <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3.5">
                  {[
                    ['contingencyPlan', 'Contingency plan (required)'],
                    ['medicalPlan', 'Medical plan'],
                    ['communicationsPlan', 'Communications plan'],
                    ['map', 'Management Action Points (M.A.P.)'],
                    ['briefingChecklist', 'Briefing checklist'],
                    ['safetyPlan', 'Safety plan (e.g., safety review, onsite assessment, 215A, etc.)'],
                  ].map(([k, label]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 text-[12.5px]">
                      <input
                        type="checkbox"
                        checked={!!plan.riskManagement?.[k]}
                        onChange={(e) => updateNested('riskManagement', k, e.target.checked)}
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={!!plan.riskManagement?.other}
                      onChange={(e) => updateNested('riskManagement', 'other', e.target.checked)}
                      className="h-4 w-4 accent-[#F26522]"
                    />
                    <span className="text-[12.5px]">Other:</span>
                    <input
                      type="text"
                      value={plan.riskManagement?.otherText || ''}
                      onChange={(e) => updateNested('riskManagement', 'otherText', e.target.value)}
                      placeholder="Describe..."
                      className="flex-1 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                  </div>
                </div>

                <SectionHeading title="10. Other Attachments" />
                <div className="space-y-2 rounded-xl border border-[#0A1D37]/12 bg-white p-3.5">
                  {[
                    ['projectMaps', 'Project and area maps (required)'],
                    ['goNoGoChecklist', 'Go-no-go checklist (recommended)'],
                  ].map(([k, label]) => (
                    <label key={k} className="flex cursor-pointer items-center gap-2 text-[12.5px]">
                      <input
                        type="checkbox"
                        checked={!!plan.attachments?.[k]}
                        onChange={(e) => updateNested('attachments', k, e.target.checked)}
                        className="h-4 w-4 accent-[#F26522]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={!!plan.attachments?.other}
                      onChange={(e) => updateNested('attachments', 'other', e.target.checked)}
                      className="h-4 w-4 accent-[#F26522]"
                    />
                    <span className="text-[12.5px]">Other:</span>
                    <input
                      type="text"
                      value={plan.attachments?.otherText || ''}
                      onChange={(e) => updateNested('attachments', 'otherText', e.target.value)}
                      placeholder="Describe..."
                      className="flex-1 rounded border border-[#0A1D37]/15 px-2 py-1 text-[12px] focus:border-[#F26522] focus:outline-none"
                    />
                  </div>
                </div>

                <SectionHeading title="State-Certified Prescribed Fire Burn Boss (CARX) Review" />
                <div className="space-y-3 rounded-xl border border-[#0A1D37]/12 bg-white p-3.5">
                  <p className="text-[11.5px] text-[#0A1D37]/75 italic">
                    Pursuant to California Civil Code 3333.8, I have reviewed, and I approve the
                    written prescription for this prescribed burn and I find that it includes
                    adequate risk mitigation measures.
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <Field
                      label="Technical Reviewer Name (optional)"
                      value={plan.carxReview?.reviewerName || ''}
                      onChange={(v) => updateNested('carxReview', 'reviewerName', v)}
                      placeholder="Leave blank to sign"
                    />
                    <Field
                      label="Qualification and Currency"
                      value={plan.carxReview?.qualification || ''}
                      onChange={(v) => updateNested('carxReview', 'qualification', v)}
                      placeholder="e.g. CARX #..."
                    />
                    <Field
                      label="Date Signed"
                      value={plan.carxReview?.dateSigned || ''}
                      onChange={(v) => updateNested('carxReview', 'dateSigned', v)}
                      placeholder="Leave blank to sign"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-[#0A1D37]/12 bg-white px-5 py-3">
          <div className="text-[11.5px] text-[#0A1D37]/65">
            Exports include all 10 standardized sections, CARX signature block, and your captured
            Project &amp; Area Map.
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onDownloadWord}
              className="flex items-center gap-1.5 rounded-lg border border-[#0A1D37] bg-white px-4 py-2 text-[12px] font-bold text-[#0A1D37] transition hover:bg-[#0A1D37] hover:text-white"
            >
              <FileText className="h-4 w-4" />
              Download Word (.doc)
            </button>
            <button
              type="button"
              onClick={onPrintPdf}
              className="flex items-center gap-1.5 rounded-lg bg-[#F26522] px-4 py-2 text-[12px] font-bold text-white shadow-sm transition hover:bg-[#da5719]"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ title }) {
  return (
    <h3 className="border-b border-[#0A1D37]/12 pb-1.5 text-[12.5px] font-extrabold tracking-wide text-[#0A1D37] uppercase">
      {title}
    </h3>
  );
}

function Field({ label, value, onChange, placeholder = '' }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-[#0A1D37]/75">{label}</label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#0A1D37]/15 bg-white px-2.5 py-1.5 text-[12.5px] text-[#0A1D37] focus:border-[#F26522] focus:outline-none"
      />
    </div>
  );
}

function TextAreaField({ label, value, onChange, rows = 3, placeholder = '' }) {
  return (
    <div>
      <label className="mb-1 block text-[11px] font-semibold text-[#0A1D37]/75">{label}</label>
      <textarea
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        placeholder={placeholder}
        className="w-full rounded-lg border border-[#0A1D37]/15 bg-white px-2.5 py-1.5 text-[12.5px] leading-relaxed text-[#0A1D37] focus:border-[#F26522] focus:outline-none"
      />
    </div>
  );
}
