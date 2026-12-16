import { useMemo, useState } from 'react';
import { Plus, SlidersHorizontal } from 'lucide-react';
import type {
  CurrencyCode,
  JobActivityType,
  MaterialProcurementItem,
  WorkItemStatus,
  WorkPackageItem,
} from '../types/project';
import { formatCurrency } from '../utils/projectMetrics';
import { StatusIndicator } from './StatusIndicator';

interface WorkBreakdownModuleProps {
  workPackages: WorkPackageItem[];
  procurements?: MaterialProcurementItem[];
  currency: CurrencyCode;
  globalSearch: string;
  onSelectWorkItem: (item: WorkPackageItem) => void;
  onQuickProgressChange: (id: string, nextActual: number) => void;
  onOpenAddWorkModal: () => void;
  onClearGlobalSearch?: () => void;
}

const STATUS_FILTERS: Array<'ALL' | WorkItemStatus> = [
  'ALL',
  'Completed',
  'On Track',
  'At Risk',
  'Delayed',
  'Not Started',
];

const JOB_TYPE_FILTERS: Array<'ALL' | JobActivityType> = [
  'ALL',
  'Rutin',
  'Non Rutin',
  'Additional Activity',
];

export function WorkBreakdownModule({
  workPackages,
  procurements = [],
  currency,
  globalSearch,
  onSelectWorkItem,
  onQuickProgressChange,
  onOpenAddWorkModal,
  onClearGlobalSearch,
}: WorkBreakdownModuleProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | WorkItemStatus>('ALL');
  const [jobTypeFilter, setJobTypeFilter] = useState<'ALL' | JobActivityType>('ALL');

  const poStatsByWbs = useMemo(() => {
    const map = new Map<string, { total: number; delayed: number }>();
    procurements.forEach((p) => {
      const prev = map.get(p.workPackageId) ?? { total: 0, delayed: 0 };
      map.set(p.workPackageId, {
        total: prev.total + 1,
        delayed: prev.delayed + (p.deliveryStatus === 'Delayed' ? 1 : 0),
      });
    });
    return map;
  }, [procurements]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return workPackages.filter((wp) => {
      if (statusFilter !== 'ALL' && wp.status !== statusFilter) return false;
      if (jobTypeFilter !== 'ALL' && (wp.jobType ?? 'Rutin') !== jobTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        wp.code.toLowerCase().includes(q) ||
        wp.name.toLowerCase().includes(q) ||
        wp.pic.toLowerCase().includes(q) ||
        wp.vendor.toLowerCase().includes(q) ||
        (wp.ctrWoNo?.toLowerCase().includes(q) ?? false) ||
        (wp.roPoNo?.toLowerCase().includes(q) ?? false) ||
        (wp.equipment?.toLowerCase().includes(q) ?? false) ||
        (wp.locationPlatform?.toLowerCase().includes(q) ?? false) ||
        (wp.costElement?.toLowerCase().includes(q) ?? false) ||
        (wp.saNo?.toLowerCase().includes(q) ?? false) ||
        (wp.invoiceNo?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [workPackages, statusFilter, jobTypeFilter, globalSearch]);

  const totalWeight = useMemo(
    () => workPackages.reduce((sum, wp) => sum + wp.weightPct, 0),
    [workPackages]
  );

  return (
    <section aria-label="Work Breakdown Structure" className="bg-white border border-slate-200 rounded-lg">
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Work Breakdown Structure (WBS) &amp; Contract Activity Database
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {workPackages.length} activities · Total Weight {totalWeight.toFixed(1)}% · Adjust actual % or click a row to inspect CTR/WO, RO/PO, Cost Element &amp; SA/Invoice
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div>
            <label htmlFor="job-type-filter" className="sr-only">
              Filter by Job Type
            </label>
            <select
              id="job-type-filter"
              value={jobTypeFilter}
              onChange={(e) => setJobTypeFilter(e.target.value as 'ALL' | JobActivityType)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
            >
              {JOB_TYPE_FILTERS.map((jt) => (
                <option key={jt} value={jt}>
                  {jt === 'ALL' ? 'All Job Types' : jt}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Status' : st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenAddWorkModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Work Item</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No work packages match your active filter.</p>
          <p className="mt-1 text-xs text-slate-500">
            Try clearing the search query or switching status / job type filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('ALL');
              setJobTypeFilter('ALL');
              onClearGlobalSearch?.();
            }}
            className="mt-4 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 whitespace-nowrap">CTR/WO &amp; Job Description</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Type / Equipment / Location</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Planned Dates</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Weight</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Planned %</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Actual %</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Variance</th>
                <th className="py-2.5 px-3 whitespace-nowrap">RO / Actual Cost</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-3 whitespace-nowrap">PIC / SA &amp; Inv</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((wp) => {
                const variance = Number((wp.actualProgressPct - wp.plannedProgressPct).toFixed(1));
                const poStats = poStatsByWbs.get(wp.id);
                return (
                  <tr
                    key={wp.id}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 min-w-60">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs font-mono text-slate-500">
                        <span className="whitespace-nowrap">{wp.ctrWoNo || wp.code}</span>
                        {wp.roPoNo && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-slate-600 whitespace-nowrap">{wp.roPoNo}</span>
                          </>
                        )}
                        {poStats && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`whitespace-nowrap ${
                                poStats.delayed > 0
                                  ? 'text-rose-700 font-semibold'
                                  : 'text-slate-600'
                              }`}
                            >
                              {poStats.delayed > 0
                                ? `Material Delay (${poStats.delayed})`
                                : `${poStats.total} PO`}
                            </span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectWorkItem(wp)}
                        className="mt-0.5 text-left text-sm font-medium text-slate-900 hover:text-blue-700 transition-colors"
                      >
                        {wp.name}
                      </button>
                      {wp.costElement && (
                        <div className="text-xs text-slate-400 mt-0.5 font-mono">
                          {wp.costElement}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 min-w-48">
                      <div className="font-medium text-slate-800">
                        {wp.jobType ?? 'Rutin'}
                        {wp.equipment ? ` · ${wp.equipment}` : ''}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {wp.locationPlatform ?? wp.vendor}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                      <div>{wp.plannedStart}</div>
                      <div className="text-slate-400">to {wp.plannedEnd}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-medium text-slate-700 whitespace-nowrap">
                      {wp.weightPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                      {wp.plannedProgressPct.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step={1}
                          aria-label={`Actual progress for ${wp.name}`}
                          value={wp.actualProgressPct}
                          onChange={(e) => {
                            const val = Math.min(100, Math.max(0, Number(e.target.value) || 0));
                            onQuickProgressChange(wp.id, val);
                          }}
                          className="w-16 rounded border border-slate-200 bg-white px-2 py-1 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <span className="text-xs text-slate-400 font-mono">%</span>
                      </div>
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums text-xs font-medium whitespace-nowrap ${
                        variance >= 0
                          ? 'text-emerald-700'
                          : variance >= -5
                          ? 'text-amber-700'
                          : 'text-rose-700'
                      }`}
                    >
                      {variance >= 0 ? '+' : ''}
                      {variance.toFixed(1)}%
                    </td>
                    <td className="py-3 px-3 text-xs font-mono tabular-nums whitespace-nowrap">
                      <div className="text-slate-800 font-medium">
                        {wp.roValueIdr && wp.roValueIdr > 0
                          ? `RO ${formatCurrency(wp.roValueIdr, currency, { compact: true })}`
                          : wp.proposedCtrCeIdr
                          ? `Prop ${formatCurrency(wp.proposedCtrCeIdr, currency, { compact: true })}`
                          : '—'}
                      </div>
                      <div className="text-slate-500 mt-0.5">
                        {wp.actualCostIdr && wp.actualCostIdr > 0
                          ? `Act ${formatCurrency(wp.actualCostIdr, currency, { compact: true })}`
                          : 'Act —'}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusIndicator status={wp.status} compact />
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 min-w-36">
                      <div className="font-medium text-slate-900">{wp.pic}</div>
                      <div className="text-slate-500 font-mono mt-0.5 truncate max-w-40">
                        {wp.saNo || wp.invoiceNo || wp.statusDoc || wp.vendor}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectWorkItem(wp)}
                        aria-label={`Edit details for ${wp.name}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                      >
                        <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
