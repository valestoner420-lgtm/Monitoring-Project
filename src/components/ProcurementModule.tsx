import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Package,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CurrencyCode,
  DeliveryStatus,
  MaterialProcurementItem,
  ReceivingDocStatus,
  WorkPackageItem,
} from '../types/project';
import {
  buildProcurementPipelineSummary,
  formatCurrency,
} from '../utils/projectMetrics';
import { StatusIndicator } from './StatusIndicator';

interface ProcurementModuleProps {
  procurements: MaterialProcurementItem[];
  workPackages: WorkPackageItem[];
  currency: CurrencyCode;
  globalSearch: string;
  onSelectProcurement: (item: MaterialProcurementItem) => void;
  onQuickDeliveryStatusChange: (id: string, status: DeliveryStatus) => void;
  onQuickReceivingDocChange: (id: string, docStatus: ReceivingDocStatus) => void;
  onOpenAddProcurementModal: () => void;
  onClearGlobalSearch?: () => void;
}

const DELIVERY_STATUSES: Array<'ALL' | DeliveryStatus> = [
  'ALL',
  'Pending PO',
  'PO Issued',
  'In Transit',
  'Partial Delivery',
  'Delivered',
  'Delayed',
];

const RECEIVING_DOC_OPTIONS: ReceivingDocStatus[] = [
  'Pending',
  'Surat Jalan Received',
  'GRN / BAPB Accepted',
  'Rejected',
];

export function ProcurementModule({
  procurements,
  workPackages,
  currency,
  globalSearch,
  onSelectProcurement,
  onQuickDeliveryStatusChange,
  onQuickReceivingDocChange,
  onOpenAddProcurementModal,
  onClearGlobalSearch,
}: ProcurementModuleProps) {
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | DeliveryStatus>('ALL');
  const [delayedOnly, setDelayedOnly] = useState<boolean>(false);

  const workPackageMap = useMemo(() => {
    const map = new Map<string, WorkPackageItem>();
    workPackages.forEach((wp) => map.set(wp.id, wp));
    return map;
  }, [workPackages]);

  const suppliers = useMemo(() => {
    const unique = Array.from(new Set(procurements.map((p) => p.supplier))).sort();
    return unique;
  }, [procurements]);

  const pipelineSummary = useMemo(
    () => buildProcurementPipelineSummary(procurements),
    [procurements]
  );

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return procurements.filter((p) => {
      if (supplierFilter !== 'ALL' && p.supplier !== supplierFilter) return false;
      if (statusFilter !== 'ALL' && p.deliveryStatus !== statusFilter) return false;
      if (delayedOnly && p.deliveryStatus !== 'Delayed') return false;
      if (!q) return true;
      const wp = workPackageMap.get(p.workPackageId);
      return (
        p.materialName.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.poNumber.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.deliveryStatus.toLowerCase().includes(q) ||
        p.receivingDocStatus.toLowerCase().includes(q) ||
        (wp?.code.toLowerCase().includes(q) ?? false) ||
        (wp?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [procurements, supplierFilter, statusFilter, delayedOnly, globalSearch, workPackageMap]);

  return (
    <div className="space-y-6">
      {/* Visual Procurement Pipeline Summary */}
      <section aria-label="Material Procurement Pipeline" className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Material Procurement &amp; Delivery Pipeline
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
              {pipelineSummary.totalItems} material line items · Committed PO Value{' '}
              <span className="font-semibold text-slate-800">
                {formatCurrency(pipelineSummary.totalPoValueIdr, currency)}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-medium tabular-nums">
            <span className="inline-flex items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50/80 px-2.5 py-1 text-emerald-700 whitespace-nowrap">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>On-Time / Active: {pipelineSummary.onTimeCount}</span>
            </span>
            <button
              type="button"
              onClick={() => setDelayedOnly((prev) => !prev)}
              aria-pressed={delayedOnly}
              className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 transition-colors whitespace-nowrap ${
                pipelineSummary.delayedCount > 0
                  ? delayedOnly
                    ? 'border-rose-600 bg-rose-700 text-white'
                    : 'border-rose-200 bg-rose-50/80 text-rose-700 hover:bg-rose-100'
                  : 'border-slate-200 bg-slate-50 text-slate-600'
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Delayed: {pipelineSummary.delayedCount}</span>
            </button>
          </div>
        </div>

        {/* 5-Stage Horizontal Flow */}
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {pipelineSummary.stages.map((st, idx) => (
            <div
              key={st.stage}
              className="relative rounded-lg border border-slate-200 bg-slate-50/70 p-3.5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                  {idx + 1}. {st.stage}
                </span>
                {idx < pipelineSummary.stages.length - 1 && (
                  <ArrowRight
                    className="hidden lg:block h-3.5 w-3.5 text-slate-400 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </div>
              <div className="mt-2.5 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                <span className="text-lg font-semibold text-slate-900">
                  {st.count} {st.count === 1 ? 'item' : 'items'}
                </span>
                <span className="text-xs font-medium text-slate-600">
                  {formatCurrency(st.totalValueIdr, currency, { compact: true })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Material & PO Tracking Table */}
      <section aria-label="Material and PO Tracking Ledger" className="bg-white border border-slate-200 rounded-lg">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Package className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Material &amp; Purchase Order Tracking ({procurements.length})</span>
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Linked to WBS work packages, Contract Committed Cost, Administration GRN/BAPB &amp; MOS Billing milestones
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label htmlFor="supplier-filter" className="sr-only">
                Filter by Supplier
              </label>
              <select
                id="supplier-filter"
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                <option value="ALL">All Suppliers ({suppliers.length})</option>
                {suppliers.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="delivery-status-filter" className="sr-only">
                Filter by Delivery Status
              </label>
              <select
                id="delivery-status-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | DeliveryStatus)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
              >
                {DELIVERY_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st === 'ALL' ? 'All Delivery Status' : st}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setDelayedOnly((prev) => !prev)}
              aria-pressed={delayedOnly}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                delayedOnly
                  ? 'bg-rose-700 text-white border-rose-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              Delayed Only
            </button>

            <button
              type="button"
              onClick={onOpenAddProcurementModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add PO / Material</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">
              No procurement or PO items match your active filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSupplierFilter('ALL');
                setStatusFilter('ALL');
                setDelayedOnly(false);
                onClearGlobalSearch?.();
              }}
              className="mt-3 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Reset Procurement Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-3 whitespace-nowrap">Material / Item</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Linked WBS</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Supplier</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">PO No. &amp; Date</th>
                  <th className="py-2.5 px-2.5 text-right whitespace-nowrap">PO Value</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Qty Delivered</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">ETA vs. Actual</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">Delivery Status</th>
                  <th className="py-2.5 px-2.5 whitespace-nowrap">SJ / GRN Doc</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((item) => {
                  const wp = workPackageMap.get(item.workPackageId);
                  const deliveredPct =
                    item.orderedQty > 0
                      ? Math.min(100, Math.round((item.deliveredQty / item.orderedQty) * 100))
                      : 0;
                  const impactsSchedule =
                    item.deliveryStatus === 'Delayed' &&
                    wp &&
                    (wp.status === 'At Risk' || wp.status === 'Delayed');

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3 min-w-44 max-w-56">
                        <button
                          type="button"
                          onClick={() => onSelectProcurement(item)}
                          className="text-left text-xs font-semibold text-slate-900 hover:text-blue-700 transition-colors leading-snug"
                        >
                          {item.materialName}
                        </button>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {item.category} · <span className="font-medium text-slate-700">{item.pipelineStage}</span>
                        </div>
                      </td>

                      <td className="py-3 px-2.5 text-xs min-w-32 max-w-40">
                        {wp ? (
                          <div>
                            <div className="font-mono font-medium text-slate-800 whitespace-nowrap">
                              {wp.ctrWoNo || wp.code}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{wp.name}</div>
                            {impactsSchedule && (
                              <div className="mt-0.5 text-[11px] text-rose-700 font-medium whitespace-nowrap">
                                Impacts {wp.status} WBS
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">Project Stock</span>
                        )}
                      </td>

                      <td className="py-3 px-2.5 text-xs text-slate-700 max-w-36 truncate" title={item.supplier}>
                        {item.supplier}
                      </td>

                      <td className="py-3 px-2.5 font-mono text-xs tabular-nums whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {item.poNumber || 'Pending PR'}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.poDate}</div>
                      </td>

                      <td className="py-3 px-2.5 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(item.poValueIdr, currency, { compact: true })}
                      </td>

                      <td className="py-3 px-2.5 min-w-28">
                        <div className="flex items-center justify-between gap-1.5 font-mono text-xs tabular-nums">
                          <span className="text-slate-800 font-medium whitespace-nowrap">
                            {item.deliveredQty.toLocaleString('id-ID')}/{item.orderedQty.toLocaleString('id-ID')} {item.unit}
                          </span>
                          <span className="text-slate-500">{deliveredPct}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-200 ${
                              item.deliveryStatus === 'Delayed'
                                ? 'bg-rose-600'
                                : deliveredPct >= 100
                                ? 'bg-emerald-600'
                                : deliveredPct > 0
                                ? 'bg-amber-500'
                                : 'bg-slate-300'
                            }`}
                            style={{ width: `${deliveredPct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3 px-2.5 font-mono text-[11px] tabular-nums whitespace-nowrap">
                        <div className="text-slate-700">ETA {item.etaDate}</div>
                        <div
                          className={
                            item.actualDeliveryDate
                              ? 'text-emerald-700'
                              : item.deliveryStatus === 'Delayed'
                              ? 'text-rose-700 font-medium'
                              : 'text-slate-400'
                          }
                        >
                          {item.actualDeliveryDate ? `Act ${item.actualDeliveryDate}` : 'Pending'}
                        </div>
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <StatusIndicator status={item.deliveryStatus} compact />
                          <select
                            aria-label={`Change delivery status for ${item.materialName}`}
                            value={item.deliveryStatus}
                            onChange={(e) =>
                              onQuickDeliveryStatusChange(
                                item.id,
                                e.target.value as DeliveryStatus
                              )
                            }
                            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-700 focus:border-blue-600 focus:outline-none"
                          >
                            {DELIVERY_STATUSES.filter((s) => s !== 'ALL').map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <StatusIndicator status={item.receivingDocStatus} compact />
                          <select
                            aria-label={`Change receiving document status for ${item.materialName}`}
                            value={item.receivingDocStatus}
                            onChange={(e) =>
                              onQuickReceivingDocChange(
                                item.id,
                                e.target.value as ReceivingDocStatus
                              )
                            }
                            className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-700 focus:border-blue-600 focus:outline-none"
                          >
                            {RECEIVING_DOC_OPTIONS.map((docSt) => (
                              <option key={docSt} value={docSt}>
                                {docSt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectProcurement(item)}
                          aria-label={`Edit PO details for ${item.materialName}`}
                          className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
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
    </div>
  );
}
