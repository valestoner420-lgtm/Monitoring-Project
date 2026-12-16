import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { AdminComplianceModule } from './components/AdminComplianceModule';
import { BillingPipelineModule } from './components/BillingPipelineModule';
import { ContractComparisonChart } from './components/ContractComparisonChart';
import { ContractValueModule } from './components/ContractValueModule';
import { CreateModals, type ActiveModalType } from './components/CreateModals';
import { DetailDrawer, type DrawerSelection } from './components/DetailDrawer';
import { KpiStrip } from './components/KpiStrip';
import { ProcurementModule } from './components/ProcurementModule';
import { SCurveChart } from './components/SCurveChart';
import { StatusIndicator } from './components/StatusIndicator';
import { WorkBreakdownModule } from './components/WorkBreakdownModule';
import { SAMPLE_PROJECTS } from './data/sampleProjects';
import type {
  AdminDocStatus,
  AdminDocumentItem,
  BillingMilestoneItem,
  BillingStatus,
  ContractAddendum,
  CurrencyCode,
  DashboardTab,
  DeliveryStatus,
  MaterialProcurementItem,
  ProjectRecord,
  ReceivingDocStatus,
  ReportingPeriod,
  WorkPackageItem,
} from './types/project';
import {
  adminStatusToCompletion,
  buildContractComparisonData,
  buildSCurveData,
  calculateProjectKPIs,
  deriveWorkItemStatus,
  formatCurrency,
  generateProjectCSV,
} from './utils/projectMetrics';

const STORAGE_KEY = 'kendalipro_state_v3';

interface PersistedState {
  projects: ProjectRecord[];
  selectedProjectId: string;
  currency: CurrencyCode;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
        const normalizedProjects = parsed.projects.map((p) => ({
          ...p,
          procurements: Array.isArray(p.procurements) ? p.procurements : [],
        }));
        return {
          projects: normalizedProjects,
          selectedProjectId: parsed.selectedProjectId || normalizedProjects[0].id,
          currency: parsed.currency === 'USD' ? 'USD' : 'IDR',
        };
      }
    }
  } catch {
    // Fallback to bundled sample projects
  }
  return {
    projects: SAMPLE_PROJECTS,
    selectedProjectId: SAMPLE_PROJECTS[0].id,
    currency: 'IDR',
  };
}

const NAV_TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'work', label: 'Work & S-Curve' },
  { id: 'procurement', label: 'Procurement & PO' },
  { id: 'contract', label: 'Contract Value' },
  { id: 'admin', label: 'Administration' },
  { id: 'billing', label: 'Billing & Collection' },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [projects, setProjects] = useState<ProjectRecord[]>(initial.projects);
  const [selectedProjectId, setSelectedProjectId] = useState<string>(initial.selectedProjectId);
  const [currency, setCurrency] = useState<CurrencyCode>(initial.currency);
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [periodFilter, setPeriodFilter] = useState<ReportingPeriod>('ALL');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [drawerSelection, setDrawerSelection] = useState<DrawerSelection>(null);
  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        projects,
        selectedProjectId,
        currency,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [projects, selectedProjectId, currency]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  };

  const currentProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0],
    [projects, selectedProjectId]
  );

  const kpis = useMemo(() => calculateProjectKPIs(currentProject), [currentProject]);
  const sCurveData = useMemo(
    () => buildSCurveData(currentProject, periodFilter),
    [currentProject, periodFilter]
  );
  const contractComparisonData = useMemo(
    () => buildContractComparisonData(currentProject, currency),
    [currentProject, currency]
  );

  const updateCurrentProject = (updater: (prev: ProjectRecord) => ProjectRecord) => {
    setProjects((prevList) =>
      prevList.map((proj) => (proj.id === currentProject.id ? updater(proj) : proj))
    );
  };

  // Work package handlers
  const handleQuickProgressChange = (workId: string, nextActual: number) => {
    updateCurrentProject((proj) => ({
      ...proj,
      workPackages: proj.workPackages.map((wp) => {
        if (wp.id !== workId) return wp;
        return {
          ...wp,
          actualProgressPct: nextActual,
          status: deriveWorkItemStatus(wp.plannedProgressPct, nextActual),
        };
      }),
    }));
    showToast(`Updated physical progress to ${nextActual}%`);
  };

  const handleSaveWorkItem = (updated: WorkPackageItem) => {
    const normalized: WorkPackageItem = {
      ...updated,
      status: deriveWorkItemStatus(updated.plannedProgressPct, updated.actualProgressPct),
    };
    updateCurrentProject((proj) => ({
      ...proj,
      workPackages: proj.workPackages.map((wp) => (wp.id === normalized.id ? normalized : wp)),
    }));
    setDrawerSelection(null);
    showToast(`Saved changes to ${normalized.code}`);
  };

  const handleAddWorkItem = (item: WorkPackageItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      workPackages: [...proj.workPackages, item],
    }));
    showToast(`Added work package ${item.code}`);
  };

  // Addendum handlers
  const handleToggleAddendumStatus = (addendumId: string) => {
    updateCurrentProject((proj) => ({
      ...proj,
      addendums: proj.addendums.map((add) => {
        if (add.id !== addendumId) return add;
        const nextStatus = add.status === 'Approved' ? 'Pending' : 'Approved';
        return {
          ...add,
          status: nextStatus,
          approvedDate: nextStatus === 'Approved' ? '2026-10-31' : '-',
        };
      }),
    }));
    showToast('Updated variation order status');
  };

  const handleSaveAddendum = (updated: ContractAddendum) => {
    updateCurrentProject((proj) => ({
      ...proj,
      addendums: proj.addendums.map((add) => (add.id === updated.id ? updated : add)),
    }));
    setDrawerSelection(null);
    showToast(`Saved ${updated.code}`);
  };

  const handleAddAddendum = (item: ContractAddendum) => {
    updateCurrentProject((proj) => ({
      ...proj,
      addendums: [...proj.addendums, item],
    }));
    showToast(`Added variation order ${item.code}`);
  };

  // Admin document handlers
  const handleChangeDocStatus = (docId: string, nextStatus: AdminDocStatus) => {
    updateCurrentProject((proj) => ({
      ...proj,
      adminDocs: proj.adminDocs.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              status: nextStatus,
              completionPct: adminStatusToCompletion(nextStatus),
            }
          : doc
      ),
    }));
    showToast(`Updated compliance status to ${nextStatus}`);
  };

  const handleSaveAdminDoc = (updated: AdminDocumentItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      adminDocs: proj.adminDocs.map((doc) => (doc.id === updated.id ? updated : doc)),
    }));
    setDrawerSelection(null);
    showToast(`Saved document "${updated.title}"`);
  };

  const handleAddAdminDoc = (item: AdminDocumentItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      adminDocs: [...proj.adminDocs, item],
    }));
    showToast(`Added document "${item.title}"`);
  };

  // Billing handlers
  const handleChangeBillingStatus = (billingId: string, nextStatus: BillingStatus) => {
    updateCurrentProject((proj) => ({
      ...proj,
      billings: proj.billings.map((b) => {
        if (b.id !== billingId) return b;
        return {
          ...b,
          billingStatus: nextStatus,
          submittedDate:
            nextStatus !== 'Draft' && b.submittedDate === '-' ? '2026-10-31' : b.submittedDate,
          paidDate: nextStatus === 'Paid' ? b.paidDate ?? '2026-10-31' : undefined,
        };
      }),
    }));
    showToast(`Invoice stage updated to ${nextStatus}`);
  };

  const handleSaveBilling = (updated: BillingMilestoneItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      billings: proj.billings.map((b) => (b.id === updated.id ? updated : b)),
    }));
    setDrawerSelection(null);
    showToast(`Saved invoice ${updated.invoiceNo}`);
  };

  const handleAddBilling = (item: BillingMilestoneItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      billings: [...proj.billings, item],
    }));
    showToast(`Created invoice ${item.invoiceNo}`);
  };

  // Procurement handlers
  const handleQuickDeliveryStatusChange = (procId: string, nextStatus: DeliveryStatus) => {
    updateCurrentProject((proj) => ({
      ...proj,
      procurements: (proj.procurements ?? []).map((p) => {
        if (p.id !== procId) return p;
        const nextStage =
          nextStatus === 'Delivered' &&
          p.pipelineStage !== 'QC/GRN Accepted'
            ? 'Delivered On-Site'
            : nextStatus === 'Pending PO'
            ? 'PR'
            : p.pipelineStage;
        const nextDelivered =
          nextStatus === 'Delivered' ? p.orderedQty : p.deliveredQty;
        return {
          ...p,
          deliveryStatus: nextStatus,
          pipelineStage: nextStage,
          deliveredQty: nextDelivered,
          actualDeliveryDate:
            nextStatus === 'Delivered'
              ? p.actualDeliveryDate ?? '2026-10-31'
              : p.actualDeliveryDate,
        };
      }),
    }));
    showToast(`Updated delivery status to ${nextStatus}`);
  };

  const handleQuickReceivingDocChange = (
    procId: string,
    nextDocStatus: ReceivingDocStatus
  ) => {
    updateCurrentProject((proj) => ({
      ...proj,
      procurements: (proj.procurements ?? []).map((p) => {
        if (p.id !== procId) return p;
        return {
          ...p,
          receivingDocStatus: nextDocStatus,
          pipelineStage:
            nextDocStatus === 'GRN / BAPB Accepted'
              ? 'QC/GRN Accepted'
              : p.pipelineStage,
        };
      }),
    }));
    showToast(`Updated receiving doc to ${nextDocStatus}`);
  };

  const handleSaveProcurement = (updated: MaterialProcurementItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      procurements: (proj.procurements ?? []).map((p) =>
        p.id === updated.id ? updated : p
      ),
    }));
    setDrawerSelection(null);
    showToast(`Saved PO ${updated.poNumber || updated.materialName}`);
  };

  const handleAddProcurement = (item: MaterialProcurementItem) => {
    updateCurrentProject((proj) => ({
      ...proj,
      procurements: [...(proj.procurements ?? []), item],
    }));
    showToast(`Added procurement item "${item.materialName}"`);
  };

  // CSV Export & Sample Reset / JSON Import
  const handleExportCSV = () => {
    const csv = generateProjectCSV(currentProject, currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentProject.code}_Project_Control_${currency}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Exported ${currentProject.code} summary CSV (${currency})`);
  };

  const handleResetSampleData = () => {
    setProjects(SAMPLE_PROJECTS);
    setSelectedProjectId(SAMPLE_PROJECTS[0].id);
    setPeriodFilter('ALL');
    setGlobalSearch('');
    showToast('Restored default Indonesian corporate sample data');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : [parsed];
      const valid = list
        .filter(
          (p) =>
            p &&
            typeof p.id === 'string' &&
            typeof p.name === 'string' &&
            Array.isArray(p.workPackages)
        )
        .map((p) => ({
          ...p,
          procurements: Array.isArray(p.procurements) ? p.procurements : [],
        })) as ProjectRecord[];
      if (valid.length === 0) {
        showToast('Invalid JSON structure: missing project fields');
        return;
      }
      setProjects(valid);
      setSelectedProjectId(valid[0].id);
      showToast(`Imported ${valid.length} project(s) from ${file.name}`);
    } catch {
      showToast('Failed to parse JSON file');
    }
  };

  // Overview snapshot subsets
  const attentionDocs = useMemo(
    () =>
      currentProject.adminDocs
        .filter((d) => d.status !== 'Approved')
        .slice(0, 4),
    [currentProject.adminDocs]
  );

  const activeInvoices = useMemo(
    () =>
      currentProject.billings
        .filter((b) => b.billingStatus !== 'Paid')
        .slice(0, 4),
    [currentProject.billings]
  );

  const priorityProcurements = useMemo(() => {
    const list = currentProject.procurements ?? [];
    const open = list.filter((p) => p.deliveryStatus !== 'Delivered');
    return (open.length > 0 ? open : list).slice(0, 4);
  }, [currentProject.procurements]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones (Wordmark — Nav Tabs — 1 Primary Action) */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('overview');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            KendaliPro
          </a>

          <nav aria-label="Dashboard Modules" className="hidden lg:flex items-center gap-6">
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-blue-700 text-blue-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportCSV}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Navigation Tabs */}
        <nav
          aria-label="Mobile Dashboard Modules"
          className="lg:hidden border-t border-slate-100 px-4 flex items-center gap-4 overflow-x-auto"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-blue-700 text-blue-700'
                    : 'border-transparent text-slate-600'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Workspace Control Toolbar */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-3">
          {/* Active Project Context Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-medium text-slate-700">{currentProject.code}</span>
                {currentProject.contractNo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Contract {currentProject.contractNo}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{currentProject.client}</span>
                <span aria-hidden="true">·</span>
                <span>Vendor: {currentProject.contractor}</span>
                {currentProject.startDate && currentProject.endDate && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {currentProject.startDate} – {currentProject.endDate}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>Sample Project Dataset</span>
              </div>
              <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-slate-900 text-balance">
                {currentProject.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <StatusIndicator status={kpis.derivedHealth} />
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                Cut-off: {currentProject.reportingDate}
              </span>
            </div>
          </div>

          {/* Global Controls Row */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
              <div className="min-w-64 flex-1 sm:flex-none sm:w-80">
                <label htmlFor="project-select" className="sr-only">
                  Select Project
                </label>
                <select
                  id="project-select"
                  value={currentProject.id}
                  onChange={(e) => setSelectedProjectId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  {projects.map((p) => {
                    const pKpi = calculateProjectKPIs(p);
                    return (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name} ({pKpi.derivedHealth})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label htmlFor="period-select" className="sr-only">
                  Reporting Period
                </label>
                <select
                  id="period-select"
                  value={periodFilter}
                  onChange={(e) => setPeriodFilter(e.target.value as ReportingPeriod)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:bg-white focus:outline-none"
                >
                  <option value="ALL">Period: Full Year 2026</option>
                  <option value="Q1_2026">Period: Q1 2026</option>
                  <option value="Q2_2026">Period: Q2 2026</option>
                  <option value="Q3_2026">Period: Q3 2026</option>
                  <option value="Q4_2026">Period: Q4 2026</option>
                </select>
              </div>

              <div className="relative flex-1 min-w-52 max-w-sm">
                <Search
                  className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  aria-label="Search work package, PIC, vendor, or billing status"
                  placeholder="Search WBS, PIC, vendor, invoice..."
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none"
                />
                {globalSearch && (
                  <button
                    type="button"
                    onClick={() => setGlobalSearch('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Currency Toggle */}
              <div
                role="group"
                aria-label="Currency Format"
                className="flex items-center p-0.5 bg-slate-100 rounded-lg border border-slate-200"
              >
                <button
                  type="button"
                  onClick={() => setCurrency('IDR')}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                    currency === 'IDR'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  IDR
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap ${
                    currency === 'USD'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USD
                </button>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportJson(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Import JSON</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal('reset')}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Sample</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Viewport */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Top KPI Strip */}
        <KpiStrip
          kpis={kpis}
          currency={currency}
          onJumpTab={(tab) => setActiveTab(tab)}
        />

        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Primary Charts Split */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
              <SCurveChart
                data={sCurveData}
                periodFilter={periodFilter}
                plannedProgressPct={kpis.plannedProgressPct}
                actualProgressPct={kpis.actualProgressPct}
                scheduleVariancePct={kpis.scheduleVariancePct}
              />
              <ContractComparisonChart
                data={contractComparisonData}
                currency={currency}
              />
            </div>

            {/* Procurement, Administration & Billing Quick Action Panels */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Material Procurement Snapshot */}
              <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Material Procurement &amp; PO
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {kpis.deliveredOnSitePct.toFixed(0)}% on-site · {kpis.delayedDeliveriesCount} delayed · PO {formatCurrency(kpis.committedPoCostIdr, currency, { compact: true })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('procurement')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                    >
                      <span>View POs</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {priorityProcurements.length === 0 ? (
                    <div className="py-6 text-xs text-slate-500">
                      No material purchase orders recorded yet.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 mt-1">
                      {priorityProcurements.map((item) => (
                        <li
                          key={item.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDrawerSelection({ type: 'procurement', item })
                              }
                              className="text-left text-sm font-medium text-slate-900 hover:text-blue-700 truncate block max-w-full"
                            >
                              {item.materialName}
                            </button>
                            <div className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
                              {item.poNumber || 'PR'} · {item.deliveredQty}/{item.orderedQty} {item.unit} · ETA {item.etaDate}
                            </div>
                          </div>
                          <div className="shrink-0">
                            <StatusIndicator status={item.deliveryStatus} compact />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              {/* Admin Readiness Snapshot */}
              <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Administration &amp; Compliance Gate
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {kpis.approvedDocsCount} of {kpis.totalDocsCount} documents approved ({kpis.adminReadinessPct.toFixed(0)}% readiness)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('admin')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                    >
                      <span>View All</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {attentionDocs.length === 0 ? (
                    <div className="py-6 text-xs text-emerald-700 font-medium">
                      All administration and compliance documents are fully approved.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 mt-1">
                      {attentionDocs.map((doc) => (
                        <li
                          key={doc.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDrawerSelection({ type: 'admin', item: doc })
                              }
                              className="text-left text-sm font-medium text-slate-900 hover:text-blue-700 truncate block max-w-full"
                            >
                              {doc.title}
                            </button>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {doc.category} · Due {doc.dueDate} · {doc.owner}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <StatusIndicator status={doc.status} compact />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              {/* Billing Pipeline Snapshot */}
              <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">
                        Open Billing &amp; Collection Queue
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Outstanding: {formatCurrency(kpis.outstandingReceivablesIdr, currency)} · Drafts: {formatCurrency(kpis.draftPipelineIdr, currency, { compact: true })}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('billing')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                    >
                      <span>View Pipeline</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {activeInvoices.length === 0 ? (
                    <div className="py-6 text-xs text-emerald-700 font-medium">
                      All billing milestones have been collected and settled.
                    </div>
                  ) : (
                    <ul className="divide-y divide-slate-100 mt-1">
                      {activeInvoices.map((inv) => (
                        <li
                          key={inv.id}
                          className="py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDrawerSelection({ type: 'billing', item: inv })
                              }
                              className="text-left text-sm font-medium text-slate-900 hover:text-blue-700 truncate block max-w-full"
                            >
                              {inv.title}
                            </button>
                            <div className="text-xs text-slate-500 font-mono mt-0.5 tabular-nums">
                              {inv.invoiceNo} · {formatCurrency(inv.amountIdr, currency)} · Due {inv.dueDate}
                            </div>
                          </div>
                          <div className="shrink-0">
                            <StatusIndicator status={inv.billingStatus} compact />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>

            {/* Interactive WBS Table on Overview */}
            <WorkBreakdownModule
              workPackages={currentProject.workPackages}
              procurements={currentProject.procurements}
              currency={currency}
              globalSearch={globalSearch}
              onSelectWorkItem={(item) => setDrawerSelection({ type: 'work', item })}
              onQuickProgressChange={handleQuickProgressChange}
              onOpenAddWorkModal={() => setActiveModal('work')}
              onClearGlobalSearch={() => setGlobalSearch('')}
            />
          </div>
        )}

        {activeTab === 'work' && (
          <div className="space-y-6">
            <SCurveChart
              data={sCurveData}
              periodFilter={periodFilter}
              plannedProgressPct={kpis.plannedProgressPct}
              actualProgressPct={kpis.actualProgressPct}
              scheduleVariancePct={kpis.scheduleVariancePct}
            />
            <WorkBreakdownModule
              workPackages={currentProject.workPackages}
              procurements={currentProject.procurements}
              currency={currency}
              globalSearch={globalSearch}
              onSelectWorkItem={(item) => setDrawerSelection({ type: 'work', item })}
              onQuickProgressChange={handleQuickProgressChange}
              onOpenAddWorkModal={() => setActiveModal('work')}
              onClearGlobalSearch={() => setGlobalSearch('')}
            />
          </div>
        )}

        {activeTab === 'procurement' && (
          <ProcurementModule
            procurements={currentProject.procurements ?? []}
            workPackages={currentProject.workPackages}
            currency={currency}
            globalSearch={globalSearch}
            onSelectProcurement={(item) => setDrawerSelection({ type: 'procurement', item })}
            onQuickDeliveryStatusChange={handleQuickDeliveryStatusChange}
            onQuickReceivingDocChange={handleQuickReceivingDocChange}
            onOpenAddProcurementModal={() => setActiveModal('procurement')}
            onClearGlobalSearch={() => setGlobalSearch('')}
          />
        )}

        {activeTab === 'contract' && (
          <ContractValueModule
            project={currentProject}
            kpis={kpis}
            currency={currency}
            periodFilter={periodFilter}
            onToggleAddendumStatus={handleToggleAddendumStatus}
            onSelectAddendum={(item) => setDrawerSelection({ type: 'addendum', item })}
            onOpenAddAddendumModal={() => setActiveModal('addendum')}
          />
        )}

        {activeTab === 'admin' && (
          <AdminComplianceModule
            docs={currentProject.adminDocs}
            readinessPct={kpis.adminReadinessPct}
            globalSearch={globalSearch}
            onChangeDocStatus={handleChangeDocStatus}
            onSelectDoc={(item) => setDrawerSelection({ type: 'admin', item })}
            onOpenAddDocModal={() => setActiveModal('admin')}
          />
        )}

        {activeTab === 'billing' && (
          <BillingPipelineModule
            billings={currentProject.billings}
            workPackages={currentProject.workPackages}
            kpis={kpis}
            currency={currency}
            globalSearch={globalSearch}
            onChangeBillingStatus={handleChangeBillingStatus}
            onSelectBilling={(item) => setDrawerSelection({ type: 'billing', item })}
            onOpenAddBillingModal={() => setActiveModal('billing')}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>KendaliPro · Executive Project Control &amp; Financial Monitoring</span>
          <span>Sample corporate dataset loaded · Changes saved locally in browser</span>
        </div>
      </footer>

      {/* Slide-over Detail Drawer */}
      <DetailDrawer
        selection={drawerSelection}
        workPackages={currentProject.workPackages}
        currency={currency}
        onClose={() => setDrawerSelection(null)}
        onSaveWork={handleSaveWorkItem}
        onSaveProcurement={handleSaveProcurement}
        onSaveAddendum={handleSaveAddendum}
        onSaveAdminDoc={handleSaveAdminDoc}
        onSaveBilling={handleSaveBilling}
      />

      {/* Creation & Reset Modals */}
      <CreateModals
        modal={activeModal}
        workPackages={currentProject.workPackages}
        onClose={() => setActiveModal(null)}
        onAddWorkItem={handleAddWorkItem}
        onAddProcurement={handleAddProcurement}
        onAddAddendum={handleAddAddendum}
        onAddAdminDoc={handleAddAdminDoc}
        onAddBilling={handleAddBilling}
        onConfirmReset={handleResetSampleData}
      />

      {/* Live Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-3 rounded-lg shadow-lg border border-slate-800 flex items-center gap-3"
        >
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
