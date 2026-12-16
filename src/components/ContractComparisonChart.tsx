import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyCode } from '../types/project';
import type { ContractComparisonRow } from '../utils/projectMetrics';
import { IDR_PER_USD } from '../utils/projectMetrics';

interface ContractComparisonChartProps {
  data: ContractComparisonRow[];
  currency: CurrencyCode;
}

function formatAxisValue(val: number, currency: CurrencyCode): string {
  if (currency === 'IDR') {
    if (val >= 1_000_000_000) return `${(val / 1_000_000_000).toFixed(0)}M`;
    if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(0)}Jt`;
    return String(val);
  }
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(0)}K`;
  return `$${val}`;
}

function formatTooltipMoney(val: number, currency: CurrencyCode): string {
  return new Intl.NumberFormat(currency === 'IDR' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(val);
}

export function ContractComparisonChart({
  data,
  currency,
}: ContractComparisonChartProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Contract Value vs. Billed &amp; Paid by Work Package
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Revised contract vs. billed &amp; paid ({currency === 'IDR' ? 'IDR · M = Miliar' : `USD @ Rp ${IDR_PER_USD.toLocaleString('id-ID')}`})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-300" aria-hidden="true" />
            <span>Contract</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-700" aria-hidden="true" />
            <span>Billed</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
            <span>Paid</span>
          </div>
        </div>
      </div>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }} barGap={3}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="code"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tickFormatter={(v) => formatAxisValue(Number(v), currency)}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: '#f8fafc' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0]?.payload as ContractComparisonRow;
                return (
                  <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2.5 text-xs max-w-xs">
                    <div className="font-semibold text-slate-900">
                      {row.code} · {row.name}
                    </div>
                    <div className="mt-2 space-y-1 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Contract Allocation:</span>
                        <span className="font-medium text-slate-800">
                          {formatTooltipMoney(row.contractAllocation, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Earned Value (Work Done):</span>
                        <span className="font-medium text-slate-700">
                          {formatTooltipMoney(row.earnedValue, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Billed Amount:</span>
                        <span className="font-semibold text-blue-700">
                          {formatTooltipMoney(row.billedAmount, currency)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Paid / Collected:</span>
                        <span className="font-semibold text-emerald-700">
                          {formatTooltipMoney(row.paidAmount, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="contractAllocation" name="Contract Allocation" fill="#cbd5e1" radius={[3, 3, 0, 0]} />
            <Bar dataKey="billedAmount" name="Billed Amount" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
            <Bar dataKey="paidAmount" name="Paid Amount" fill="#059669" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
