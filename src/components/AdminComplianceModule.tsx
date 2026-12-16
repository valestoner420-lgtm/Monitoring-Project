import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type { AdminDocStatus, AdminDocumentItem } from '../types/project';
import { StatusIndicator } from './StatusIndicator';

interface AdminComplianceModuleProps {
  docs: AdminDocumentItem[];
  readinessPct: number;
  globalSearch: string;
  onChangeDocStatus: (docId: string, status: AdminDocStatus) => void;
  onSelectDoc: (doc: AdminDocumentItem) => void;
  onOpenAddDocModal: () => void;
}

const DOC_STATUSES: AdminDocStatus[] = ['Approved', 'In Review', 'Pending', 'Missing'];

export function AdminComplianceModule({
  docs,
  readinessPct,
  globalSearch,
  onChangeDocStatus,
  onSelectDoc,
  onOpenAddDocModal,
}: AdminComplianceModuleProps) {
  const [filterStatus, setFilterStatus] = useState<'ALL' | AdminDocStatus>('ALL');

  const counts = useMemo(() => {
    return {
      Approved: docs.filter((d) => d.status === 'Approved').length,
      'In Review': docs.filter((d) => d.status === 'In Review').length,
      Pending: docs.filter((d) => d.status === 'Pending').length,
      Missing: docs.filter((d) => d.status === 'Missing').length,
    };
  }, [docs]);

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return docs.filter((doc) => {
      if (filterStatus !== 'ALL' && doc.status !== filterStatus) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        doc.owner.toLowerCase().includes(q)
      );
    });
  }, [docs, filterStatus, globalSearch]);

  return (
    <section aria-label="Administration & Compliance Progress" className="bg-white border border-slate-200 rounded-lg">
      <div className="p-5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Administration &amp; Compliance Readiness
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Overall Readiness <span className="font-mono font-semibold text-slate-800">{readinessPct.toFixed(0)}%</span> · {counts.Approved} Approved · {counts['In Review']} In Review · {counts.Pending} Pending · {counts.Missing} Missing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
            {(['ALL', ...DOC_STATUSES] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filterStatus === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st === 'ALL' ? 'All Docs' : st}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenAddDocModal}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Document</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-sm font-medium text-slate-700">No administration documents match this filter.</p>
          <button
            type="button"
            onClick={() => setFilterStatus('ALL')}
            className="mt-3 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Show All Documents
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Document / Approval Gate</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Owner / PIC</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Due Date</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Completion</th>
                <th className="py-2.5 px-3 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Update Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-4 text-xs font-medium text-slate-500 whitespace-nowrap">
                    {doc.category}
                  </td>
                  <td className="py-3 px-3 min-w-60">
                    <button
                      type="button"
                      onClick={() => onSelectDoc(doc)}
                      className="text-left font-medium text-slate-900 hover:text-blue-700 transition-colors"
                    >
                      {doc.title}
                    </button>
                    {doc.linkedMilestone && (
                      <div className="text-xs text-slate-500 mt-0.5">
                        Required for: {doc.linkedMilestone}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-700 whitespace-nowrap">
                    {doc.owner}
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                    {doc.dueDate}
                  </td>
                  <td className="py-3 px-3 min-w-32">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-20 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            doc.completionPct === 100
                              ? 'bg-emerald-600'
                              : doc.completionPct >= 50
                              ? 'bg-amber-500'
                              : 'bg-rose-600'
                          }`}
                          style={{ width: `${doc.completionPct}%` }}
                        />
                      </div>
                      <span className="font-mono text-xs tabular-nums text-slate-700">
                        {doc.completionPct}%
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <StatusIndicator status={doc.status} compact />
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <select
                      aria-label={`Change status for ${doc.title}`}
                      value={doc.status}
                      onChange={(e) =>
                        onChangeDocStatus(doc.id, e.target.value as AdminDocStatus)
                      }
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                    >
                      {DOC_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
