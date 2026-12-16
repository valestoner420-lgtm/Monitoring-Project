import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComputedSCurvePoint } from '../utils/projectMetrics';
import type { ReportingPeriod } from '../types/project';

interface SCurveChartProps {
  data: ComputedSCurvePoint[];
  periodFilter: ReportingPeriod;
  plannedProgressPct: number;
  actualProgressPct: number;
  scheduleVariancePct: number;
}

const PERIOD_LABELS: Record<ReportingPeriod, string> = {
  ALL: 'Full Year 2026',
  Q1_2026: 'Q1 2026 (Jan–Mar)',
  Q2_2026: 'Q2 2026 (Apr–Jun)',
  Q3_2026: 'Q3 2026 (Jul–Sep)',
  Q4_2026: 'Q4 2026 (Oct–Dec)',
};

export function SCurveChart({
  data,
  periodFilter,
  plannedProgressPct,
  actualProgressPct,
  scheduleVariancePct,
}: SCurveChartProps) {
  const isAhead = scheduleVariancePct >= 0;

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Cumulative S-Curve Progress
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {PERIOD_LABELS[periodFilter]} · Baseline planned vs. actual physical progress
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs tabular-nums">
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-400" aria-hidden="true" />
            <span className="text-slate-600">Planned ({plannedProgressPct.toFixed(1)}%)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-700" aria-hidden="true" />
            <span className="text-slate-900 font-medium">Actual ({actualProgressPct.toFixed(1)}%)</span>
          </div>
          <span
            className={`font-mono font-medium px-2 py-0.5 rounded border ${
              isAhead
                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                : scheduleVariancePct >= -5
                ? 'text-amber-700 bg-amber-50 border-amber-200'
                : 'text-rose-700 bg-rose-50 border-rose-200'
            }`}
          >
            {isAhead ? 'Ahead' : 'Behind'} {isAhead ? '+' : ''}
            {scheduleVariancePct.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="mt-4 h-72 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.16} />
                <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0.01} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={{ stroke: '#cbd5e1' }}
            />
            <YAxis
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fontSize: 11, fill: '#64748b' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              content={({ active, payload, label }) => {
                if (!active || !payload || payload.length === 0) return null;
                const point = payload[0]?.payload as ComputedSCurvePoint;
                return (
                  <div className="bg-white border border-slate-200 rounded-md shadow-sm px-3 py-2.5 text-xs">
                    <div className="font-semibold text-slate-900">{label}</div>
                    <div className="mt-1.5 space-y-1 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Planned Cumulative:</span>
                        <span className="font-medium text-slate-800">
                          {point.plannedCumulative.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-slate-500 font-sans">Actual Cumulative:</span>
                        <span className="font-semibold text-blue-700">
                          {point.actualCumulative !== null
                            ? `${point.actualCumulative.toFixed(1)}%`
                            : 'Forecast'}
                        </span>
                      </div>
                      {point.variance !== null && (
                        <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-100">
                          <span className="text-slate-500 font-sans">Schedule Variance:</span>
                          <span
                            className={`font-semibold ${
                              point.variance >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                          >
                            {point.variance >= 0 ? '+' : ''}
                            {point.variance.toFixed(1)}%
                          </span>
                        </div>
                      )}
                    </div>
                    {point.note && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-100 text-slate-500 max-w-56">
                        {point.note}
                      </div>
                    )}
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="actualCumulative"
              name="Actual Cumulative"
              stroke="#1d4ed8"
              strokeWidth={2.5}
              fill="url(#actualGradient)"
              connectNulls={false}
              dot={{ r: 3.5, fill: '#1d4ed8', strokeWidth: 0 }}
              activeDot={{ r: 5, fill: '#1e3a8a', stroke: '#ffffff', strokeWidth: 2 }}
            />
            <Line
              type="monotone"
              dataKey="plannedCumulative"
              name="Planned Baseline"
              stroke="#64748b"
              strokeWidth={2}
              strokeDasharray="5 4"
              dot={{ r: 2.5, fill: '#64748b', strokeWidth: 0 }}
              activeDot={{ r: 4.5, fill: '#334155' }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
