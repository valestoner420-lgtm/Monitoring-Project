import type { CurrencyCode, ProjectKPIs } from '../types/project';
import { formatCurrency } from '../utils/projectMetrics';
import { StatusIndicator } from './StatusIndicator';

interface KpiStripProps {
  kpis: ProjectKPIs;
  currency: CurrencyCode;
  onJumpTab?: (tab: 'work' | 'procurement' | 'contract' | 'admin' | 'billing') => void;
}

export function KpiStrip({ kpis, currency, onJumpTab }: KpiStripProps) {
  const variancePositive = kpis.scheduleVariancePct >= 0;
  const varianceLabel = `${variancePositive ? '+' : ''}${kpis.scheduleVariancePct.toFixed(1)}% vs plan`;

  return (
    <section aria-label="Executive KPI Summary" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {/* 1. Total Contract Value */}
      <button
        type="button"
        onClick={() => onJumpTab?.('contract')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Contract Value</span>
          <span className="text-xs font-mono tabular-nums text-slate-400 group-hover:text-blue-700 transition-colors whitespace-nowrap">
            Contract
          </span>
        </div>
        <div className="mt-2 text-xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
          {formatCurrency(kpis.revisedContractIdr, currency, { compact: true })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 tabular-nums">
          <span>Base {formatCurrency(kpis.baseContractIdr, currency, { compact: true })}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-700 font-medium">
            +{formatCurrency(kpis.approvedAddendumsIdr, currency, { compact: true })} VO
          </span>
        </div>
      </button>

      {/* 2. Overall Work Progress */}
      <button
        type="button"
        onClick={() => onJumpTab?.('work')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Work Progress</span>
          <StatusIndicator status={kpis.derivedHealth} compact />
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            {kpis.actualProgressPct.toFixed(1)}%
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            / {kpis.plannedProgressPct.toFixed(1)}% plan
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-2 text-xs tabular-nums">
          <span
            className={`font-medium whitespace-nowrap ${
              kpis.scheduleVariancePct >= 0
                ? 'text-emerald-700'
                : kpis.scheduleVariancePct >= -5
                ? 'text-amber-700'
                : 'text-rose-700'
            }`}
          >
            {varianceLabel}
          </span>
          <span className="text-slate-500 font-mono whitespace-nowrap">
            EV {formatCurrency(kpis.earnedValueIdr, currency, { compact: true })}
          </span>
        </div>
      </button>

      {/* 3. Total Billed to Date */}
      <button
        type="button"
        onClick={() => onJumpTab?.('billing')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Total Billed</span>
          <span className="text-xs font-mono tabular-nums text-blue-700 font-medium whitespace-nowrap">
            {kpis.billedPctOfContract.toFixed(1)}% billed
          </span>
        </div>
        <div className="mt-2 text-xl font-semibold tracking-tight text-slate-900 font-mono tabular-nums">
          {formatCurrency(kpis.totalBilledIdr, currency, { compact: true })}
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
          <span className="whitespace-nowrap">Unbilled EV:</span>
          <span className="font-mono font-medium text-slate-700 whitespace-nowrap">
            {formatCurrency(kpis.unbilledEarnedValueIdr, currency, { compact: true })}
          </span>
        </div>
      </button>

      {/* 4. Cash Collected vs Outstanding Receivables */}
      <button
        type="button"
        onClick={() => onJumpTab?.('billing')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Cash Collected</span>
          <span className="text-xs font-mono tabular-nums text-slate-400 group-hover:text-blue-700 transition-colors whitespace-nowrap">
            AR Ledger
          </span>
        </div>
        <div className="mt-2 text-xl font-semibold tracking-tight text-emerald-700 font-mono tabular-nums">
          {formatCurrency(kpis.cashCollectedIdr, currency, { compact: true })}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums">
          <span className="text-slate-500">Outstanding:</span>
          <span
            className={`font-mono font-medium ${
              kpis.overdueAmountIdr > 0 ? 'text-rose-700' : 'text-slate-700'
            }`}
          >
            {formatCurrency(kpis.outstandingReceivablesIdr, currency, { compact: true })}
          </span>
          {kpis.overdueAmountIdr > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-rose-700 font-medium">Overdue</span>
            </>
          )}
        </div>
      </button>

      {/* 5. Administration Readiness */}
      <button
        type="button"
        onClick={() => onJumpTab?.('admin')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Admin Readiness</span>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
            {kpis.approvedDocsCount}/{kpis.totalDocsCount} docs
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            {kpis.adminReadinessPct.toFixed(0)}%
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">compliance</span>
        </div>
        <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div
            className={`h-full transition-all duration-200 ${
              kpis.adminReadinessPct >= 80
                ? 'bg-emerald-600'
                : kpis.adminReadinessPct >= 55
                ? 'bg-amber-500'
                : 'bg-rose-600'
            }`}
            style={{ width: `${Math.min(100, Math.max(0, kpis.adminReadinessPct))}%` }}
          />
        </div>
      </button>

      {/* 6. Material Procurement & Delivery */}
      <button
        type="button"
        onClick={() => onJumpTab?.('procurement')}
        className="group text-left bg-white border border-slate-200 rounded-lg p-4 transition-colors hover:border-slate-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap">Material &amp; Delivery</span>
          <span className="text-xs font-mono tabular-nums text-slate-400 group-hover:text-blue-700 transition-colors whitespace-nowrap">
            {kpis.totalProcurementCount} POs
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2 font-mono tabular-nums">
          <span className="text-xl font-semibold tracking-tight text-slate-900">
            {kpis.deliveredOnSitePct.toFixed(0)}%
          </span>
          <span className="text-xs text-slate-500 whitespace-nowrap">
            on-site
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs tabular-nums">
          <span className="text-slate-600 font-mono">{kpis.poIssuedPct.toFixed(0)}% PO issued</span>
          {kpis.delayedDeliveriesCount > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-rose-700 font-medium whitespace-nowrap">
                {kpis.delayedDeliveriesCount} delayed
              </span>
            </>
          )}
        </div>
      </button>
    </section>
  );
}
