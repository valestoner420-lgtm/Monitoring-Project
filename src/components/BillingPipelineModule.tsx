import { useMemo, useState } from 'react';
import { CheckCircle2, Clock, Plus } from 'lucide-react';
import type {
  BillingMilestoneItem,
  BillingStatus,
  CurrencyCode,
  ProjectKPIs,
  WorkPackageItem,
} from '../types/project';
import { formatCurrency } from '../utils/projectMetrics';
import { StatusIndicator } from './StatusIndicator';

interface BillingPipelineModuleProps {
  billings: BillingMilestoneItem[];
  workPackages: WorkPackageItem[];
  kpis: ProjectKPIs;
  currency: CurrencyCode;
  globalSearch: string;
  onChangeBillingStatus: (billingId: string, status: BillingStatus) => void;
  onSelectBilling: (billing: BillingMilestoneItem) => void;
  onOpenAddBillingModal: () => void;
}

const BILLING_STATUSES: BillingStatus[] = [
  'Draft',
  'Submitted',
  'Approved',
  'Paid',
  'Overdue',
];

export function BillingPipelineModule({
  billings,
  workPackages,
  kpis,
  currency,
  globalSearch,
  onChangeBillingStatus,
  onSelectBilling,
  onOpenAddBillingModal,
}: BillingPipelineModuleProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | BillingStatus>('ALL');

  const workPackageMap = useMemo(() => {
    const map = new Map<string, WorkPackageItem>();
    workPackages.forEach((wp) => map.set(wp.id, wp));
    return map;
  }, [workPackages]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return billings.filter((b) => {
      if (statusFilter !== 'ALL' && b.billingStatus !== statusFilter) return false;
      if (!q) return true;
      const wp = workPackageMap.get(b.workPackageId);
      return (
        b.invoiceNo.toLowerCase().includes(q) ||
        b.title.toLowerCase().includes(q) ||
        b.billingStatus.toLowerCase().includes(q) ||
        (wp?.name.toLowerCase().includes(q) ?? false)
      );
    });
  }, [billings, statusFilter, globalSearch, workPackageMap]);

  return (
    <div className="space-y-6">
      {/* Billing Pipeline Summary Strip */}
      <section aria-label="Billing Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Total Invoiced (Billed)</div>
          <div className="mt-1.5 text-lg font-semibold text-slate-900 font-mono tabular-nums">
            {formatCurrency(kpis.totalBilledIdr, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {kpis.billedPctOfContract.toFixed(1)}% of revised contract
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Cash Collected (Paid)</div>
          <div className="mt-1.5 text-lg font-semibold text-emerald-700 font-mono tabular-nums">
            {formatCurrency(kpis.cashCollectedIdr, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Settled to project account</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Pending Approval / In Process</div>
          <div className="mt-1.5 text-lg font-semibold text-amber-700 font-mono tabular-nums">
            {formatCurrency(kpis.pendingApprovalAmountIdr, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Submitted &amp; client approved</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-xs font-medium text-slate-500">Overdue &amp; Unbilled Drafts</div>
          <div className="mt-1.5 text-lg font-semibold text-rose-700 font-mono tabular-nums">
            {formatCurrency(kpis.overdueAmountIdr, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            Draft pipeline: {formatCurrency(kpis.draftPipelineIdr, currency, { compact: true })}
          </div>
        </div>
      </section>

      {/* Billing Table */}
      <section aria-label="Billing & Collection Ledger" className="bg-white border border-slate-200 rounded-lg">
        <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Billing &amp; Collection Pipeline ({billings.length})
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Links physical milestone completion &amp; BAST/tax readiness to invoice lifecycle
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
              {(['ALL', ...BILLING_STATUSES] as const).map((st) => (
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
                  {st === 'ALL' ? 'All Invoices' : st}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenAddBillingModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Invoice</span>
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">No billing milestones match this filter.</p>
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="mt-3 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Show All Invoices
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4 whitespace-nowrap">Invoice No.</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Milestone &amp; Linked WBS</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Admin Gate</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Submitted / Due</th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">Amount</th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Update Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map((b) => {
                  const wp = workPackageMap.get(b.workPackageId);
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                        {b.invoiceNo}
                      </td>
                      <td className="py-3 px-3 min-w-56">
                        <div className="flex items-start gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectBilling(b)}
                            className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors"
                          >
                            {b.title}
                          </button>
                          {b.isMosMilestone && (
                            <span className="mt-0.5 rounded border border-blue-200 bg-blue-50/80 px-1.5 py-0.5 text-[11px] font-mono font-medium text-blue-700 whitespace-nowrap shrink-0">
                              MOS
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {wp ? `${wp.code} · ${wp.actualProgressPct}% done` : 'General Contract'}
                          {b.isMosMilestone ? ' · Material-on-Site' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {b.adminReady ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                          )}
                          <span className={b.adminReady ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'}>
                            {b.adminReady ? 'Ready' : 'Pending Docs'}
                          </span>
                        </div>
                        <div className="text-slate-500 mt-0.5">{b.requiredDoc}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                        <div>Sub: {b.submittedDate}</div>
                        <div className="text-slate-400">Due: {b.dueDate}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                        {formatCurrency(b.amountIdr, currency)}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <StatusIndicator status={b.billingStatus} compact />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <select
                          aria-label={`Change billing status for ${b.invoiceNo}`}
                          value={b.billingStatus}
                          onChange={(e) =>
                            onChangeBillingStatus(b.id, e.target.value as BillingStatus)
                          }
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                        >
                          {BILLING_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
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
