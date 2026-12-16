import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyCode, MonthlyFinancialPoint, ReportingPeriod } from '../types/project';
import { convertFromIdr, formatCurrency } from '../utils/projectMetrics';

interface MonthlyForecastChartProps {
  data: MonthlyFinancialPoint[];
  currency: CurrencyCode;
  periodFilter: ReportingPeriod;
}

export function MonthlyForecastChart({
  data,
  currency,
  periodFilter,
}: MonthlyForecastChartProps) {
  const filtered =
    periodFilter === 'ALL' ? data : data.filter((d) => d.quarter === periodFilter);

  const chartData = filtered.map((d) => ({
    period: d.period,
    target: Math.round(convertFromIdr(d.targetIdr, currency)),
    forecast: Math.round(convertFromIdr(d.forecastIdr, currency)),
    actual: d.actualIdr !== null ? Math.round(convertFromIdr(d.actualIdr, currency)) : null,
    raw: d,
  }));

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Annual Monthly Spend: Actual, Forecast &amp; Target
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Monthly realization tracking against operational target and forecast ceiling
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-700" aria-hidden="true" />
            <span>Actual</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-amber-500" aria-hidden="true" />
            <span>Forecast</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-500" aria-hidden="true" />
            <span>Target</span>
          </div>
        </div>
      </div>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              tickFormatter={(v) => {
                const n = Number(v);
                if (currency === 'IDR') {
                  return n >= 1_000_000_000 ? `${(n / 1_000_000_000).toFixed(1)}M` : `${(n / 1_000_000).toFixed(0)}Jt`;
                }
                return n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : `$${(n / 1_000).toFixed(0)}K`;
              }}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: '#f8fafc' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0]?.payload as (typeof chartData)[number];
                return (
                  <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2.5 text-xs">
                    <div className="font-semibold text-slate-900">{row.period}</div>
                    <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500 font-sans">Actual:</span>
                        <span className="font-semibold text-blue-700">
                          {row.raw.actualIdr !== null
                            ? formatCurrency(row.raw.actualIdr, currency)
                            : 'Pending'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500 font-sans">Forecast:</span>
                        <span className="font-medium text-amber-700">
                          {formatCurrency(row.raw.forecastIdr, currency)}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-slate-500 font-sans">Target:</span>
                        <span className="font-medium text-slate-700">
                          {formatCurrency(row.raw.targetIdr, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar dataKey="actual" name="Actual" fill="#1d4ed8" radius={[3, 3, 0, 0]} />
            <Line
              type="monotone"
              dataKey="forecast"
              name="Forecast"
              stroke="#d97706"
              strokeWidth={2}
              dot={{ r: 2.5, fill: '#d97706' }}
            />
            <Line
              type="monotone"
              dataKey="target"
              name="Target"
              stroke="#475569"
              strokeWidth={2}
              strokeDasharray="4 4"
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
