import type {
  ActivityBucketMetrics,
  ActivityBucketSummary,
  AdminDocStatus,
  CurrencyCode,
  MaterialProcurementItem,
  ProcurementPipelineStage,
  ProcurementPipelineSummary,
  ProjectHealthStatus,
  ProjectKPIs,
  ProjectRecord,
  ReportingPeriod,
  WorkItemStatus,
  WorkPackageItem,
} from '../types/project';

export const IDR_PER_USD = 15850;

export const PROCUREMENT_STAGES: ProcurementPipelineStage[] = [
  'PR',
  'PO Issued',
  'In Production/Transit',
  'Delivered On-Site',
  'QC/GRN Accepted',
];

export function convertFromIdr(amountIdr: number, currency: CurrencyCode): number {
  if (currency === 'IDR') return amountIdr;
  return amountIdr / IDR_PER_USD;
}

export function formatCurrency(
  amountIdr: number,
  currency: CurrencyCode,
  options: { compact?: boolean } = {}
): string {
  const { compact = false } = options;
  const value = convertFromIdr(amountIdr, currency);

  if (currency === 'IDR') {
    if (compact) {
      const abs = Math.abs(value);
      const sign = value < 0 ? '-' : '';
      if (abs >= 1_000_000_000_000) {
        return `${sign}Rp ${(abs / 1_000_000_000_000).toLocaleString('id-ID', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} T`;
      }
      if (abs >= 1_000_000_000) {
        return `${sign}Rp ${(abs / 1_000_000_000).toLocaleString('id-ID', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })} M`;
      }
      if (abs >= 1_000_000) {
        return `${sign}Rp ${(abs / 1_000_000).toLocaleString('id-ID', {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        })} Jt`;
      }
    }
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Math.round(value));
  }

  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000) {
      return `${sign}$${(abs / 1_000_000).toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}M`;
    }
    if (abs >= 1_000) {
      return `${sign}$${(abs / 1_000).toLocaleString('en-US', {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      })}K`;
    }
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Math.round(value));
}

export function deriveWorkItemStatus(
  plannedPct: number,
  actualPct: number
): WorkItemStatus {
  if (actualPct >= 100) return 'Completed';
  if (actualPct <= 0 && plannedPct <= 0) return 'Not Started';
  const variance = actualPct - plannedPct;
  if (variance >= -2.5) return 'On Track';
  if (variance >= -10) return 'At Risk';
  return 'Delayed';
}

export function adminStatusToCompletion(status: AdminDocStatus): number {
  switch (status) {
    case 'Approved':
      return 100;
    case 'In Review':
      return 60;
    case 'Pending':
      return 20;
    case 'Missing':
      return 0;
  }
}

export function deriveProjectHealth(
  variancePct: number,
  overdueCount: number
): ProjectHealthStatus {
  if (variancePct <= -10 || overdueCount >= 2) return 'Delayed';
  if (variancePct < -2.5 || overdueCount >= 1) return 'At Risk';
  return 'On Track';
}

export function buildProcurementPipelineSummary(
  items: MaterialProcurementItem[]
): ProcurementPipelineSummary {
  const stages = PROCUREMENT_STAGES.map((stage) => {
    const matching = items.filter((i) => i.pipelineStage === stage);
    return {
      stage,
      count: matching.length,
      totalValueIdr: matching.reduce((sum, i) => sum + i.poValueIdr, 0),
    };
  });

  const delayedCount = items.filter((i) => i.deliveryStatus === 'Delayed').length;
  const onTimeCount = Math.max(0, items.length - delayedCount);
  const totalPoValueIdr = items
    .filter((i) => i.deliveryStatus !== 'Pending PO')
    .reduce((sum, i) => sum + i.poValueIdr, 0);

  return {
    stages,
    totalItems: items.length,
    totalPoValueIdr,
    onTimeCount,
    delayedCount,
  };
}

export function calculateProjectKPIs(project: ProjectRecord): ProjectKPIs {
  const approvedAddendumsIdr = project.addendums
    .filter((a) => a.status === 'Approved')
    .reduce((sum, a) => sum + a.amountIdr, 0);

  const pendingAddendumsIdr = project.addendums
    .filter((a) => a.status === 'Pending')
    .reduce((sum, a) => sum + a.amountIdr, 0);

  const revisedContractIdr = project.baseContractIdr + approvedAddendumsIdr;

  const totalWeightPct = project.workPackages.reduce(
    (sum, wp) => sum + wp.weightPct,
    0
  );

  const weightDivisor = totalWeightPct > 0 ? totalWeightPct : 1;

  const plannedProgressPct =
    project.workPackages.reduce(
      (sum, wp) => sum + wp.weightPct * wp.plannedProgressPct,
      0
    ) / weightDivisor;

  const actualProgressPct =
    project.workPackages.reduce(
      (sum, wp) => sum + wp.weightPct * wp.actualProgressPct,
      0
    ) / weightDivisor;

  const scheduleVariancePct = actualProgressPct - plannedProgressPct;

  const earnedValueIdr = Math.round(revisedContractIdr * (actualProgressPct / 100));
  const remainingContractIdr = Math.max(0, revisedContractIdr - earnedValueIdr);

  const invoicedStatuses = new Set(['Submitted', 'Approved', 'Paid', 'Overdue']);
  const totalBilledIdr = project.billings
    .filter((b) => invoicedStatuses.has(b.billingStatus))
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const billedPctOfContract =
    revisedContractIdr > 0 ? (totalBilledIdr / revisedContractIdr) * 100 : 0;

  const cashCollectedIdr = project.billings
    .filter((b) => b.billingStatus === 'Paid')
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const overdueAmountIdr = project.billings
    .filter((b) => b.billingStatus === 'Overdue')
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const pendingApprovalAmountIdr = project.billings
    .filter((b) => b.billingStatus === 'Submitted' || b.billingStatus === 'Approved')
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const outstandingReceivablesIdr = pendingApprovalAmountIdr + overdueAmountIdr;

  const draftPipelineIdr = project.billings
    .filter((b) => b.billingStatus === 'Draft')
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const unbilledEarnedValueIdr = Math.max(0, earnedValueIdr - totalBilledIdr);

  const totalDocsCount = project.adminDocs.length;
  const approvedDocsCount = project.adminDocs.filter(
    (d) => d.status === 'Approved'
  ).length;
  const adminReadinessPct =
    totalDocsCount > 0
      ? project.adminDocs.reduce((sum, d) => sum + d.completionPct, 0) / totalDocsCount
      : 0;

  // Material Procurement KPIs
  const procurements = project.procurements ?? [];
  const totalProcurementCount = procurements.length;
  const poIssuedCount = procurements.filter(
    (p) => p.deliveryStatus !== 'Pending PO' && p.pipelineStage !== 'PR'
  ).length;
  const poIssuedPct =
    totalProcurementCount > 0 ? (poIssuedCount / totalProcurementCount) * 100 : 0;

  const deliveredOnSitePct =
    totalProcurementCount > 0
      ? procurements.reduce((sum, p) => {
          const pct =
            p.orderedQty > 0
              ? Math.min(100, (p.deliveredQty / p.orderedQty) * 100)
              : 0;
          return sum + pct;
        }, 0) / totalProcurementCount
      : 0;

  const delayedDeliveriesCount = procurements.filter(
    (p) => p.deliveryStatus === 'Delayed'
  ).length;

  const committedPoCostIdr = procurements
    .filter((p) => p.deliveryStatus !== 'Pending PO' && p.pipelineStage !== 'PR')
    .reduce((sum, p) => sum + p.poValueIdr, 0);

  const overdueCount = project.billings.filter(
    (b) => b.billingStatus === 'Overdue'
  ).length;

  const derivedHealth = deriveProjectHealth(scheduleVariancePct, overdueCount);

  return {
    baseContractIdr: project.baseContractIdr,
    approvedAddendumsIdr,
    pendingAddendumsIdr,
    revisedContractIdr,
    totalWeightPct: Number(totalWeightPct.toFixed(1)),
    plannedProgressPct: Number(plannedProgressPct.toFixed(1)),
    actualProgressPct: Number(actualProgressPct.toFixed(1)),
    scheduleVariancePct: Number(scheduleVariancePct.toFixed(1)),
    earnedValueIdr,
    remainingContractIdr,
    totalBilledIdr,
    billedPctOfContract: Number(billedPctOfContract.toFixed(1)),
    cashCollectedIdr,
    outstandingReceivablesIdr,
    overdueAmountIdr,
    pendingApprovalAmountIdr,
    draftPipelineIdr,
    unbilledEarnedValueIdr,
    adminReadinessPct: Number(adminReadinessPct.toFixed(1)),
    approvedDocsCount,
    totalDocsCount,
    totalProcurementCount,
    poIssuedPct: Number(poIssuedPct.toFixed(0)),
    deliveredOnSitePct: Number(deliveredOnSitePct.toFixed(0)),
    delayedDeliveriesCount,
    committedPoCostIdr,
    derivedHealth,
  };
}

function summarizeBucket(
  label: string,
  contractValueIdr: number,
  items: WorkPackageItem[],
  project: ProjectRecord
): ActivityBucketMetrics {
  const itemIds = new Set(items.map((w) => w.id));
  const proposedCtrWaitingIdr = items
    .filter((w) => !w.roPoNo && (w.proposedCtrCeIdr ?? 0) > 0)
    .reduce((sum, w) => sum + (w.proposedCtrCeIdr ?? 0), 0);

  const roValueIdr = items.reduce(
    (sum, w) => sum + (w.roValueIdr ?? 0),
    0
  );

  const bastSaReleasedIdr = items
    .filter((w) => Boolean(w.bastSubmitDate) || Boolean(w.saNo) || w.status === 'Completed')
    .reduce((sum, w) => sum + (w.actualCostIdr ?? 0), 0);

  const invoicedStatuses = new Set(['Submitted', 'Approved', 'Paid', 'Overdue']);
  const linkedInvoiceSum = project.billings
    .filter((b) => itemIds.has(b.workPackageId) && invoicedStatuses.has(b.billingStatus))
    .reduce((sum, b) => sum + b.amountIdr, 0);

  const itemInvoiceSum = items
    .filter((w) => Boolean(w.invoiceNo))
    .reduce((sum, w) => sum + (w.actualCostIdr ?? 0), 0);

  const invoicedClosedIdr = Math.max(linkedInvoiceSum, itemInvoiceSum);

  return {
    label,
    contractValueIdr,
    proposedCtrWaitingIdr,
    roValueIdr,
    bastSaReleasedIdr,
    invoicedClosedIdr,
    remainingAfterBastIdr: Math.max(0, contractValueIdr - bastSaReleasedIdr),
    remainingAfterInvoicedIdr: Math.max(0, contractValueIdr - invoicedClosedIdr),
  };
}

export function calculateActivityBucketSummary(
  project: ProjectRecord
): ActivityBucketSummary {
  const kpis = calculateProjectKPIs(project);

  const additionalItems = project.workPackages.filter(
    (w) => w.jobType === 'Additional Activity'
  );
  const rutinItems = project.workPackages.filter(
    (w) => w.jobType !== 'Additional Activity'
  );

  const additionalContractIdr =
    project.additionalContractIdr ?? kpis.approvedAddendumsIdr;
  const rutinContractIdr =
    project.rutinContractIdr ??
    Math.max(0, kpis.revisedContractIdr - additionalContractIdr);

  const rutinNonRutin = summarizeBucket(
    'Rutin & Non Rutin Activity',
    rutinContractIdr,
    rutinItems,
    project
  );
  const additionalActivity = summarizeBucket(
    'Additional Activity',
    additionalContractIdr,
    additionalItems,
    project
  );

  const totalContract = rutinNonRutin.contractValueIdr + additionalActivity.contractValueIdr;
  const totalProposed =
    rutinNonRutin.proposedCtrWaitingIdr + additionalActivity.proposedCtrWaitingIdr;
  const totalRo = rutinNonRutin.roValueIdr + additionalActivity.roValueIdr;
  const totalBast =
    rutinNonRutin.bastSaReleasedIdr + additionalActivity.bastSaReleasedIdr;
  const totalInvoiced = Math.max(
    kpis.totalBilledIdr,
    rutinNonRutin.invoicedClosedIdr + additionalActivity.invoicedClosedIdr
  );

  return {
    total: {
      label: 'Summary (Total)',
      contractValueIdr: totalContract,
      proposedCtrWaitingIdr: totalProposed,
      roValueIdr: totalRo,
      bastSaReleasedIdr: totalBast,
      invoicedClosedIdr: totalInvoiced,
      remainingAfterBastIdr: Math.max(0, totalContract - totalBast),
      remainingAfterInvoicedIdr: Math.max(0, totalContract - totalInvoiced),
    },
    rutinNonRutin,
    additionalActivity,
  };
}

export interface ComputedSCurvePoint {
  period: string;
  quarter: string;
  plannedCumulative: number;
  actualCumulative: number | null;
  variance: number | null;
  note?: string;
}

export function buildSCurveData(
  project: ProjectRecord,
  periodFilter: ReportingPeriod = 'ALL'
): ComputedSCurvePoint[] {
  const kpis = calculateProjectKPIs(project);

  let lastActualIdx = -1;
  project.sCurve.forEach((pt, idx) => {
    if (pt.actualCumulative !== null) {
      lastActualIdx = idx;
    }
  });

  const points = project.sCurve.map((pt, idx) => {
    let actual = pt.actualCumulative;
    if (idx === lastActualIdx && lastActualIdx >= 0) {
      actual = kpis.actualProgressPct;
    }
    const variance =
      actual !== null ? Number((actual - pt.plannedCumulative).toFixed(1)) : null;

    return {
      period: pt.period,
      quarter: pt.quarter,
      plannedCumulative: pt.plannedCumulative,
      actualCumulative: actual,
      variance,
      note: pt.note,
    };
  });

  if (periodFilter === 'ALL') return points;
  return points.filter((p) => p.quarter === periodFilter);
}

export interface ContractComparisonRow {
  code: string;
  name: string;
  contractAllocation: number;
  earnedValue: number;
  billedAmount: number;
  paidAmount: number;
}

export function buildContractComparisonData(
  project: ProjectRecord,
  currency: CurrencyCode
): ContractComparisonRow[] {
  const kpis = calculateProjectKPIs(project);
  const weightDivisor = kpis.totalWeightPct > 0 ? kpis.totalWeightPct : 100;
  const wpIds = new Set(project.workPackages.map((wp) => wp.id));

  const unlinkedBillings = project.billings.filter(
    (b) => b.billingStatus !== 'Draft' && !wpIds.has(b.workPackageId)
  );
  const unlinkedBilledIdr = unlinkedBillings.reduce((sum, b) => sum + b.amountIdr, 0);
  const unlinkedPaidIdr = unlinkedBillings
    .filter((b) => b.billingStatus === 'Paid')
    .reduce((sum, b) => sum + b.amountIdr, 0);

  return project.workPackages.map((wp) => {
    const weightShare = wp.weightPct / weightDivisor;
    const allocationIdr = kpis.revisedContractIdr * weightShare;
    const earnedIdr = allocationIdr * (wp.actualProgressPct / 100);

    const linkedBillings = project.billings.filter(
      (b) => b.workPackageId === wp.id && b.billingStatus !== 'Draft'
    );
    const billedIdr =
      linkedBillings.reduce((sum, b) => sum + b.amountIdr, 0) +
      unlinkedBilledIdr * weightShare;
    const paidIdr =
      linkedBillings
        .filter((b) => b.billingStatus === 'Paid')
        .reduce((sum, b) => sum + b.amountIdr, 0) +
      unlinkedPaidIdr * weightShare;

    return {
      code: wp.code,
      name: wp.name,
      contractAllocation: Math.round(convertFromIdr(allocationIdr, currency)),
      earnedValue: Math.round(convertFromIdr(earnedIdr, currency)),
      billedAmount: Math.round(convertFromIdr(billedIdr, currency)),
      paidAmount: Math.round(convertFromIdr(paidIdr, currency)),
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateProjectCSV(
  project: ProjectRecord,
  currency: CurrencyCode
): string {
  const kpis = calculateProjectKPIs(project);
  const lines: string[] = [];

  lines.push(['Contract Monitoring System', project.code, project.name].map(escapeCsvCell).join(','));
  lines.push(['Contract No', project.contractNo ?? '-', 'Vendor', project.contractor, 'Client', project.client].map(escapeCsvCell).join(','));
  lines.push(['Currency', currency, 'Reporting Date', project.reportingDate].map(escapeCsvCell).join(','));
  lines.push('');

  lines.push(['KPI Metric', 'Value'].map(escapeCsvCell).join(','));
  lines.push(['Base Contract Value', formatCurrency(kpis.baseContractIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['Approved Addendums', formatCurrency(kpis.approvedAddendumsIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['Revised Contract Value', formatCurrency(kpis.revisedContractIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['Committed PO Cost', formatCurrency(kpis.committedPoCostIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['PO Issued (%)', `${kpis.poIssuedPct}%`].map(escapeCsvCell).join(','));
  lines.push(['Material Delivered On-Site (%)', `${kpis.deliveredOnSitePct}%`].map(escapeCsvCell).join(','));
  lines.push(['Planned Work Progress (%)', `${kpis.plannedProgressPct}%`].map(escapeCsvCell).join(','));
  lines.push(['Actual Work Progress (%)', `${kpis.actualProgressPct}%`].map(escapeCsvCell).join(','));
  lines.push(['Total Billed to Date', formatCurrency(kpis.totalBilledIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['Cash Collected / Paid', formatCurrency(kpis.cashCollectedIdr, currency)].map(escapeCsvCell).join(','));
  lines.push(['Administration Readiness (%)', `${kpis.adminReadinessPct}%`].map(escapeCsvCell).join(','));
  lines.push('');

  lines.push([
    'WBS Code',
    'CTR/WO No',
    'RO/PO',
    'Job Description',
    'Job Type',
    'Equipment',
    'Location/Platform',
    'Cost Element',
    'Start',
    'End',
    'Weight (%)',
    'Planned (%)',
    'Actual (%)',
    'Variance (%)',
    'Status',
    'PIC',
  ].map(escapeCsvCell).join(','));
  project.workPackages.forEach((wp) => {
    const variance = (wp.actualProgressPct - wp.plannedProgressPct).toFixed(1);
    lines.push([
      wp.code,
      wp.ctrWoNo ?? '-',
      wp.roPoNo ?? '-',
      wp.name,
      wp.jobType ?? 'Rutin',
      wp.equipment ?? '-',
      wp.locationPlatform ?? project.location,
      wp.costElement ?? '-',
      wp.plannedStart,
      wp.plannedEnd,
      wp.weightPct,
      wp.plannedProgressPct,
      wp.actualProgressPct,
      variance,
      wp.status,
      wp.pic,
    ].map(escapeCsvCell).join(','));
  });
  lines.push('');

  lines.push([
    'Material / Item',
    'Supplier',
    'PO Number',
    'PO Date',
    'PO Value',
    'Ordered Qty',
    'Delivered Qty',
    'ETA Date',
    'Actual Delivery',
    'Delivery Status',
    'Receiving Doc',
  ].map(escapeCsvCell).join(','));
  (project.procurements ?? []).forEach((p) => {
    lines.push([
      p.materialName,
      p.supplier,
      p.poNumber || 'Pending',
      p.poDate,
      formatCurrency(p.poValueIdr, currency),
      `${p.orderedQty} ${p.unit}`,
      `${p.deliveredQty} ${p.unit}`,
      p.etaDate,
      p.actualDeliveryDate ?? '-',
      p.deliveryStatus,
      p.receivingDocStatus,
    ].map(escapeCsvCell).join(','));
  });
  lines.push('');

  lines.push(['Invoice No', 'SA No', 'Milestone', 'Amount', 'Status', 'Submitted', 'Due Date', 'Paid Date', 'Admin Ready'].map(escapeCsvCell).join(','));
  project.billings.forEach((b) => {
    lines.push([
      b.invoiceNo,
      b.saNo ?? '-',
      b.title,
      formatCurrency(b.amountIdr, currency),
      b.billingStatus,
      b.submittedDate,
      b.dueDate,
      b.paidDate ?? '-',
      b.adminReady ? 'Yes' : 'No',
    ].map(escapeCsvCell).join(','));
  });

  return lines.join('\n');
}
