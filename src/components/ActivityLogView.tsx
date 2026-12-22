import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  ACTIVITY_FACTORS,
  BLUEPRINT_LIMITS,
  CATEGORY_META,
  QUICK_PRESETS,
  calculateEmission,
  formatDateISO,
  getActivitiesByCategory,
  getActivityByKey,
  type EmissionCategory,
} from '../lib/emissions';
import type { CarbonLogDoc } from '../lib/types';

export interface SaveLogInput {
  category: EmissionCategory;
  activityKey: string;
  activityLabel: string;
  quantity: number;
  unit: string;
  factorUsed: number;
  co2Kg: number;
  dateStr: string;
  notes: string;
  source: string;
}

interface ActivityLogViewProps {
  logs: CarbonLogDoc[];
  onSaveLog: (payload: SaveLogInput, editId?: string) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
  onExportCsv: () => void;
}

export const ActivityLogView: React.FC<ActivityLogViewProps> = ({
  logs,
  onSaveLog,
  onDeleteLog,
  onExportCsv,
}) => {
  const [category, setCategory] = useState<EmissionCategory>('transport');
  const [activityKey, setActivityKey] = useState<string>('car_petrol');
  const [quantity, setQuantity] = useState<string>('18');
  const [dateStr, setDateStr] = useState<string>(formatDateISO());
  const [notes, setNotes] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const [filterCat, setFilterCat] = useState<EmissionCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const availableActivities = useMemo(() => getActivitiesByCategory(category), [category]);
  const selectedFactor = useMemo(() => getActivityByKey(activityKey), [activityKey]);

  const preview = useMemo(() => {
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) return null;
    try {
      return calculateEmission(activityKey, qtyNum);
    } catch {
      return null;
    }
  }, [activityKey, quantity]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (filterCat !== 'all' && l.category !== filterCat) return false;
      if (!q) return true;
      return (
        l.activityLabel.toLowerCase().includes(q) ||
        l.notes.toLowerCase().includes(q) ||
        l.dateStr.includes(q)
      );
    });
  }, [logs, filterCat, searchQuery]);

  const handleCategorySwitch = (nextCat: EmissionCategory) => {
    setCategory(nextCat);
    const first = getActivitiesByCategory(nextCat)[0];
    if (first) {
      setActivityKey(first.key);
      setQuantity(String(first.defaultQuantity));
    }
  };

  const applyPreset = (presetKey: string, presetQty: number) => {
    const factor = getActivityByKey(presetKey);
    if (!factor) return;
    setEditingId(null);
    setCategory(factor.category);
    setActivityKey(factor.key);
    setQuantity(String(presetQty));
    setFormError(null);
  };

  const startEdit = (log: CarbonLogDoc) => {
    setEditingId(log.id);
    setCategory(log.category);
    setActivityKey(log.activityKey);
    setQuantity(String(log.quantity));
    setDateStr(log.dateStr);
    setNotes(log.notes);
    setFormError(null);
    setStatusNote(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setNotes('');
    setDateStr(formatDateISO());
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setStatusNote(null);

    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0 || qtyNum > BLUEPRINT_LIMITS.QUANTITY_MAX) {
      setFormError(`Quantity must be between 0.01 and ${BLUEPRINT_LIMITS.QUANTITY_MAX}.`);
      return;
    }
    if (!BLUEPRINT_LIMITS.DATE_PATTERN.test(dateStr)) {
      setFormError('Please select a valid date (YYYY-MM-DD).');
      return;
    }

    setSubmitting(true);
    try {
      // Calculate authoritatively via Express backend API (supports Carbon Interface API when configured)
      let calcResult = calculateEmission(activityKey, qtyNum);
      try {
        const resp = await fetch('/api/emissions/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ activityKey, quantity: qtyNum }),
        });
        if (resp.ok) {
          const serverCalc = await resp.json();
          if (typeof serverCalc?.co2Kg === 'number') {
            calcResult = serverCalc;
          }
        }
      } catch {
        // Fallback to identical calibrated local calculation if network hiccups
      }

      await onSaveLog(
        {
          category: calcResult.category,
          activityKey: calcResult.activityKey,
          activityLabel: calcResult.activityLabel.slice(0, BLUEPRINT_LIMITS.ACTIVITY_LABEL_MAX),
          quantity: calcResult.quantity,
          unit: calcResult.unit,
          factorUsed: calcResult.factorUsed,
          co2Kg: calcResult.co2Kg,
          dateStr,
          notes: notes.trim().slice(0, BLUEPRINT_LIMITS.NOTES_MAX),
          source: calcResult.source.slice(0, BLUEPRINT_LIMITS.SOURCE_MAX),
        },
        editingId ?? undefined,
      );

      setStatusNote(
        editingId
          ? `Updated ${calcResult.activityLabel} (${calcResult.co2Kg.toFixed(2)} kg CO₂e).`
          : `Saved ${calcResult.activityLabel} (${calcResult.co2Kg.toFixed(2)} kg CO₂e via ${calcResult.source}).`,
      );
      setEditingId(null);
      setNotes('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save activity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Logger Card */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E2E6DF] rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#E2E6DF]">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141A16]">
              {editingId ? 'Edit logged activity' : 'Log carbon activity'}
            </h2>
            <p className="text-xs text-[#6E7871] mt-0.5">
              Calculated server-side using EPA/DEFRA GHG factors (and Carbon Interface API when configured)
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#F0F2EE] rounded-lg self-start">
            {(['transport', 'food', 'energy'] as EmissionCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategorySwitch(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  category === cat
                    ? 'bg-white text-[#141A16] shadow-xs'
                    : 'text-[#4E5851] hover:text-[#141A16]'
                }`}
              >
                {CATEGORY_META[cat].label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick presets */}
        {!editingId && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#6E7871] mr-1">Quick fill:</span>
            {QUICK_PRESETS.map((p) => (
              <button
                key={`${p.activityKey}-${p.quantity}`}
                type="button"
                onClick={() => applyPreset(p.activityKey, p.quantity)}
                className="px-2.5 py-1 text-xs font-medium text-[#4E5851] bg-[#F7F8F6] border border-[#E2E6DF] rounded-md hover:bg-[#E9F2EE] hover:text-[#165A40] hover:border-[#C6DFD2] transition-colors cursor-pointer whitespace-nowrap"
              >
                {p.label}
              </button>
            ))}
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="log-activity" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                Activity type
              </label>
              <select
                id="log-activity"
                value={activityKey}
                onChange={(e) => {
                  const nextKey = e.target.value;
                  setActivityKey(nextKey);
                  const f = ACTIVITY_FACTORS.find((a) => a.key === nextKey);
                  if (f && !editingId) setQuantity(String(f.defaultQuantity));
                }}
                className="w-full h-10 px-3 text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
              >
                {availableActivities.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label} ({a.factorKgPerUnit} kg/{a.unit})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="log-quantity" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                Quantity ({selectedFactor?.unit ?? 'units'})
              </label>
              <input
                id="log-quantity"
                type="number"
                step="any"
                min="0.01"
                max={BLUEPRINT_LIMITS.QUANTITY_MAX}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
              />
            </div>

            <div>
              <label htmlFor="log-date" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                Date
              </label>
              <input
                id="log-date"
                type="date"
                value={dateStr}
                onChange={(e) => setDateStr(e.target.value)}
                required
                className="w-full h-10 px-3 font-mono text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
              />
            </div>

            <div>
              <label htmlFor="log-notes" className="block text-xs font-medium text-[#4E5851] mb-1.5">
                Notes (optional)
              </label>
              <input
                id="log-notes"
                type="text"
                maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Office commute, lunch with team"
                className="w-full h-10 px-3 text-sm bg-white border border-[#E2E6DF] rounded-lg text-[#141A16] placeholder:text-[#98A19A] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
              />
            </div>
          </div>

          {/* Live CO2 preview box */}
          <div className="lg:col-span-4 bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg p-5">
            <p className="text-xs font-medium text-[#4E5851]">Live CO₂e preview</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono text-3xl font-semibold text-[#141A16] tabular-nums">
                {preview ? preview.co2Kg.toFixed(2) : '0.00'}
              </span>
              <span className="text-xs text-[#6E7871]">kg CO₂e</span>
            </div>
            {preview && (
              <p className="mt-2 text-xs text-[#6E7871] leading-relaxed">
                {preview.quantity} {preview.unit} × {preview.factorUsed} kg/{preview.unit} · Equivalent to{' '}
                <span className="font-mono text-[#141A16]">{preview.equivalents.gasCarKm} km</span> driven or{' '}
                <span className="font-mono text-[#141A16]">{preview.equivalents.treeDaysToAbsorb}</span> tree-days.
              </p>
            )}
            <div className="mt-4 flex items-center gap-2">
              <button
                type="submit"
                disabled={submitting || !preview}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#165A40] rounded-lg hover:bg-[#114732] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {submitting ? 'Saving...' : editingId ? 'Save changes' : 'Save entry'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="p-2 text-[#4E5851] border border-[#E2E6DF] bg-white rounded-lg hover:bg-[#F0F2EE] transition-colors cursor-pointer"
                  aria-label="Cancel edit"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {formError && (
          <p className="mt-4 text-xs text-[#B9382C]" role="alert">
            {formError}
          </p>
        )}
        {statusNote && (
          <p className="mt-4 text-xs text-[#165A40] font-medium" role="status">
            {statusNote}
          </p>
        )}
      </form>

      {/* Full History Table */}
      <div className="bg-white border border-[#E2E6DF] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#E2E6DF] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F0F2EE] rounded-lg self-start">
            {(['all', 'transport', 'food', 'energy'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilterCat(f)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filterCat === f
                    ? 'bg-white text-[#141A16] shadow-xs'
                    : 'text-[#4E5851] hover:text-[#141A16]'
                }`}
              >
                {f === 'all' ? 'All entries' : CATEGORY_META[f].label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-60">
              <Search className="w-3.5 h-3.5 text-[#6E7871] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search activity or notes"
                className="w-full h-9 pl-8 pr-3 text-xs bg-[#F7F8F6] border border-[#E2E6DF] rounded-lg text-[#141A16] placeholder:text-[#98A19A] focus:outline-none focus:ring-2 focus:ring-[#165A40]/30"
              />
            </div>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium text-[#141A16] border border-[#E2E6DF] rounded-lg hover:bg-[#F0F2EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-[#6E7871]">
            {logs.length === 0
              ? 'No activities logged yet. Use the form above to record your first entry.'
              : 'No activities match your current search or category filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E2E6DF] bg-[#F7F8F6] text-left text-xs font-medium text-[#6E7871]">
                  <th className="py-2.5 px-6">Date</th>
                  <th className="py-2.5 px-4">Activity</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Quantity</th>
                  <th className="py-2.5 px-4 text-right">Factor</th>
                  <th className="py-2.5 px-4 text-right">CO₂e (kg)</th>
                  <th className="py-2.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DF]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F7F8F6]/70 transition-colors">
                    <td className="py-2.5 px-6 font-mono text-xs text-[#4E5851] whitespace-nowrap tabular-nums">
                      {log.dateStr}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#141A16]">
                      <div>{log.activityLabel}</div>
                      {log.notes && (
                        <div className="text-xs font-normal text-[#6E7871] truncate max-w-xs">
                          {log.notes}
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#4E5851] whitespace-nowrap">
                      {CATEGORY_META[log.category].label}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-[#4E5851] whitespace-nowrap tabular-nums">
                      {log.quantity} {log.unit}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-[11px] text-[#6E7871] whitespace-nowrap tabular-nums">
                      {log.factorUsed} · {log.source}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-[#141A16] whitespace-nowrap tabular-nums">
                      {log.co2Kg.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-6 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(log)}
                        aria-label={`Edit ${log.activityLabel}`}
                        className="p-1.5 text-[#6E7871] hover:text-[#165A40] transition-colors cursor-pointer rounded-md"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteLog(log.id)}
                        aria-label={`Delete ${log.activityLabel}`}
                        className="p-1.5 text-[#6E7871] hover:text-[#B9382C] transition-colors cursor-pointer rounded-md ml-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
