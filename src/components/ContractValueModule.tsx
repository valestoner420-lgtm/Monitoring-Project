import { Plus } from 'lucide-react';
import type {
  ContractAddendum,
  CurrencyCode,
  ProjectKPIs,
  ProjectRecord,
  ReportingPeriod,
} from '../types/project';
import {
  buildContractComparisonData,
  calculateActivityBucketSummary,
  formatCurrency,
} from '../utils/projectMetrics';
import { ContractComparisonChart } from './ContractComparisonChart';
import { MonthlyForecastChart } from './MonthlyForecastChart';
import { StatusIndicator } from './StatusIndicator';

interface ContractValueModuleProps {
  project: ProjectRecord;
  kpis: ProjectKPIs;
  currency: CurrencyCode;
  periodFilter: ReportingPeriod;
  onToggleAddendumStatus: (addendumId: string) => void;
  onSelectAddendum: (addendum: ContractAddendum) => void;
  onOpenAddAddendumModal: () => void;
}

export function ContractValueModule({
  project,
  kpis,
  currency,
  periodFilter,
  onToggleAddendumStatus,
  onSelectAddendum,
  onOpenAddAddendumModal,
}: ContractValueModuleProps) {
  const comparisonData = buildContractComparisonData(project, currency);
  const bucketSummary = calculateActivityBucketSummary(project);
  const realizedPct =
    kpis.revisedContractIdr > 0
      ? (kpis.earnedValueIdr / kpis.revisedContractIdr) * 100
      : 0;

  const matrixRows = [
    {
      label: 'Contract Value',
      total: bucketSummary.total.contractValueIdr,
      rutin: bucketSummary.rutinNonRutin.contractValueIdr,
      additional: bucketSummary.additionalActivity.contractValueIdr,
      emphasis: true,
    },
    {
      label: 'Proposed CTR (Waiting App)',
      total: bucketSummary.total.proposedCtrWaitingIdr,
      rutin: bucketSummary.rutinNonRutin.proposedCtrWaitingIdr,
      additional: bucketSummary.additionalActivity.proposedCtrWaitingIdr,
      emphasis: false,
    },
    {
      label: 'RO Value (Released Order)',
      total: bucketSummary.total.roValueIdr,
      rutin: bucketSummary.rutinNonRutin.roValueIdr,
      additional: bucketSummary.additionalActivity.roValueIdr,
      emphasis: false,
    },
    {
      label: 'BAST / SA Released',
      total: bucketSummary.total.bastSaReleasedIdr,
      rutin: bucketSummary.rutinNonRutin.bastSaReleasedIdr,
      additional: bucketSummary.additionalActivity.bastSaReleasedIdr,
      emphasis: false,
    },
    {
      label: 'Invoiced (Closed / Billed)',
      total: bucketSummary.total.invoicedClosedIdr,
      rutin: bucketSummary.rutinNonRutin.invoicedClosedIdr,
      additional: bucketSummary.additionalActivity.invoicedClosedIdr,
      emphasis: false,
    },
    {
      label: 'Remaining Contract After BAST/SA',
      total: bucketSummary.total.remainingAfterBastIdr,
      rutin: bucketSummary.rutinNonRutin.remainingAfterBastIdr,
      additional: bucketSummary.additionalActivity.remainingAfterBastIdr,
      emphasis: true,
    },
    {
      label: 'Remaining Contract After Invoiced',
      total: bucketSummary.total.remainingAfterInvoicedIdr,
      rutin: bucketSummary.rutinNonRutin.remainingAfterInvoicedIdr,
      additional: bucketSummary.additionalActivity.remainingAfterInvoicedIdr,
      emphasis: true,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Contract Valuation Waterfall Summary */}
      <section aria-label="Contract Valuation Breakdown" className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Contract Valuation &amp; Earned Value Summary
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Base contract, approved variation orders (addendums), realized earned value, and remaining contract balance
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddAddendumModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Change Order</span>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Base Contract Value</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {formatCurrency(kpis.baseContractIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500">Original signed agreement</div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Approved Addendums (VO)</div>
            <div className="mt-1.5 text-base font-semibold text-blue-700 font-mono tabular-nums">
              +{formatCurrency(kpis.approvedAddendumsIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Pending VO: {formatCurrency(kpis.pendingAddendumsIdr, currency, { compact: true })}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-900 text-white border border-slate-900">
            <div className="text-xs text-slate-300">Revised Contract Value</div>
            <div className="mt-1.5 text-base font-semibold font-mono tabular-nums">
              {formatCurrency(kpis.revisedContractIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-300">Current active ceiling</div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Committed PO Cost</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {formatCurrency(kpis.committedPoCostIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {kpis.revisedContractIdr > 0
                ? `${((kpis.committedPoCostIdr / kpis.revisedContractIdr) * 100).toFixed(1)}% of contract`
                : '0.0% of contract'}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Realized Earned Value</div>
            <div className="mt-1.5 text-base font-semibold text-emerald-700 font-mono tabular-nums">
              {formatCurrency(kpis.earnedValueIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {realizedPct.toFixed(1)}% of revised contract
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <div className="text-xs text-slate-500">Remaining Contract Value</div>
            <div className="mt-1.5 text-base font-semibold text-slate-900 font-mono tabular-nums">
              {formatCurrency(kpis.remainingContractIdr, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              {(100 - realizedPct).toFixed(1)}% backlog remaining
            </div>
          </div>
        </div>
      </section>

      {/* Contract Monitoring Activity Bucket Matrix */}
      <section aria-label="Contract Activity Monitoring Matrix" className="bg-white border border-slate-200 rounded-lg">
        <div className="p-5 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-900">
            Contract Monitoring Summary: Rutin &amp; Non Rutin vs. Additional Activity
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Commitment pipeline from Proposed CTR/CE, Released Order (RO), BAST/SA release, to Invoiced &amp; Remaining Contract
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 whitespace-nowrap">Financial Stage</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Summary (Total)</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Rutin &amp; Non Rutin Activity</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Additional Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {matrixRows.map((row) => (
                <tr
                  key={row.label}
                  className={row.emphasis ? 'bg-slate-50/60 font-semibold text-slate-900' : 'text-slate-700 hover:bg-slate-50/60'}
                >
                  <td className="py-2.5 px-4 whitespace-nowrap">{row.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatCurrency(row.total, currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatCurrency(row.rutin, currency)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    {formatCurrency(row.additional, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Visual Charts */}
      <div className={`grid grid-cols-1 ${project.monthlyFinancials ? 'xl:grid-cols-2' : ''} gap-6`}>
        <ContractComparisonChart data={comparisonData} currency={currency} />
        {project.monthlyFinancials && (
          <MonthlyForecastChart
            data={project.monthlyFinancials}
            currency={currency}
            periodFilter={periodFilter}
          />
        )}
      </div>

      {/* Change Orders & Addendums Ledger */}
      <section aria-label="Change Orders and Addendums" className="bg-white border border-slate-200 rounded-lg">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Change Orders &amp; Contract Addendums ({project.addendums.length})
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Toggle status between Pending and Approved to evaluate revised contract impact immediately
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 whitespace-nowrap">Addendum Code</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Scope / Variation Description</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Approval Date</th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">Variation Value</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {project.addendums.map((add) => (
                <tr key={add.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {add.code}
                  </td>
                  <td className="py-3 px-3 min-w-60">
                    <button
                      type="button"
                      onClick={() => onSelectAddendum(add)}
                      className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors"
                    >
                      {add.title}
                    </button>
                    {add.notes && (
                      <div className="text-xs text-slate-500 mt-0.5">{add.notes}</div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {add.approvedDate}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                    +{formatCurrency(add.amountIdr, currency)}
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusIndicator status={add.status} compact />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleAddendumStatus(add.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
                    >
                      {add.status === 'Approved' ? 'Set Pending' : 'Approve VO'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
