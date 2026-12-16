import test from 'node:test';
import assert from 'node:assert/strict';
import {
  adminStatusToCompletion,
  buildContractComparisonData,
  buildProcurementPipelineSummary,
  buildSCurveData,
  calculateActivityBucketSummary,
  calculateProjectKPIs,
  deriveWorkItemStatus,
  formatCurrency,
  generateProjectCSV,
} from './projectMetrics';
import type { ProjectRecord } from '../types/project';

const mockProject: ProjectRecord = {
  id: 'p1',
  code: 'PRJ-001',
  name: 'Tower Office Test',
  client: 'PT Klien',
  contractor: 'PT Kontraktor',
  location: 'Jakarta',
  healthStatus: 'On Track',
  reportingDate: '2026-12-15',
  baseContractIdr: 10_000_000_000,
  sCurve: [
    { period: 'Jan 26', quarter: 'Q1_2026', plannedCumulative: 10, actualCumulative: 10 },
    { period: 'Apr 26', quarter: 'Q2_2026', plannedCumulative: 50, actualCumulative: 45 },
    { period: 'Jul 26', quarter: 'Q3_2026', plannedCumulative: 80, actualCumulative: null },
  ],
  workPackages: [
    {
      id: 'w1',
      code: 'WBS-01',
      name: 'Foundation',
      plannedStart: '2026-01-01',
      plannedEnd: '2026-03-31',
      weightPct: 40,
      plannedProgressPct: 100,
      actualProgressPct: 100,
      status: 'Completed',
      pic: 'Budi',
      vendor: 'PT Fondasi',
    },
    {
      id: 'w2',
      code: 'WBS-02',
      name: 'Structure',
      plannedStart: '2026-04-01',
      plannedEnd: '2026-08-31',
      weightPct: 60,
      plannedProgressPct: 50,
      actualProgressPct: 25,
      status: 'Delayed',
      pic: 'Siti',
      vendor: 'PT Baja',
    },
  ],
  procurements: [
    {
      id: 'm1',
      materialName: 'Rebar & Pile Steel',
      category: 'Structural',
      workPackageId: 'w1',
      supplier: 'PT Krakatau',
      poNumber: 'PO-001',
      poDate: '2026-01-05',
      poValueIdr: 2_000_000_000,
      unit: 'Ton',
      orderedQty: 100,
      deliveredQty: 100,
      etaDate: '2026-02-01',
      actualDeliveryDate: '2026-01-28',
      pipelineStage: 'QC/GRN Accepted',
      deliveryStatus: 'Delivered',
      receivingDocStatus: 'GRN / BAPB Accepted',
    },
    {
      id: 'm2',
      materialName: 'H-Beam Girder',
      category: 'Structural',
      workPackageId: 'w2',
      supplier: 'PT Baja',
      poNumber: 'PO-002',
      poDate: '2026-03-10',
      poValueIdr: 3_000_000_000,
      unit: 'Ton',
      orderedQty: 200,
      deliveredQty: 100,
      etaDate: '2026-05-01',
      pipelineStage: 'In Production/Transit',
      deliveryStatus: 'Delayed',
      receivingDocStatus: 'Pending',
    },
  ],
  addendums: [
    {
      id: 'a1',
      code: 'ADD-01',
      title: 'Extra Piles',
      amountIdr: 2_000_000_000,
      approvedDate: '2026-02-15',
      status: 'Approved',
    },
    {
      id: 'a2',
      code: 'ADD-02',
      title: 'Facade Upgrade',
      amountIdr: 1_000_000_000,
      approvedDate: '-',
      status: 'Pending',
    },
  ],
  adminDocs: [
    {
      id: 'd1',
      category: 'Contract',
      title: 'SPK',
      owner: 'Legal',
      dueDate: '2026-01-10',
      status: 'Approved',
      completionPct: 100,
    },
    {
      id: 'd2',
      category: 'Tax',
      title: 'Faktur Pajak',
      owner: 'Finance',
      dueDate: '2026-06-15',
      status: 'In Review',
      completionPct: 60,
    },
  ],
  billings: [
    {
      id: 'b1',
      invoiceNo: 'INV-001',
      title: 'DP',
      workPackageId: 'w1',
      amountIdr: 3_000_000_000,
      billingStatus: 'Paid',
      submittedDate: '2026-01-15',
      dueDate: '2026-02-15',
      paidDate: '2026-02-10',
      requiredDoc: 'SPK',
      adminReady: true,
    },
    {
      id: 'b2',
      invoiceNo: 'INV-002',
      title: 'Termin 1',
      workPackageId: 'w2',
      amountIdr: 1_800_000_000,
      billingStatus: 'Overdue',
      submittedDate: '2026-05-01',
      dueDate: '2026-05-30',
      requiredDoc: 'BAST',
      adminReady: true,
    },
    {
      id: 'b3',
      invoiceNo: 'INV-003',
      title: 'Termin 2 Draft',
      workPackageId: 'w2',
      amountIdr: 1_200_000_000,
      billingStatus: 'Draft',
      submittedDate: '-',
      dueDate: '2026-07-15',
      requiredDoc: 'BAST',
      adminReady: false,
    },
  ],
};

test('calculateProjectKPIs computes contract, weighted progress, billing, and admin readiness accurately', () => {
  const kpis = calculateProjectKPIs(mockProject);

  assert.equal(kpis.revisedContractIdr, 12_000_000_000);
  assert.equal(kpis.approvedAddendumsIdr, 2_000_000_000);
  assert.equal(kpis.pendingAddendumsIdr, 1_000_000_000);

  // Planned: (40*100 + 60*50)/100 = 70%
  assert.equal(kpis.plannedProgressPct, 70);
  // Actual: (40*100 + 60*25)/100 = 55%
  assert.equal(kpis.actualProgressPct, 55);
  assert.equal(kpis.scheduleVariancePct, -15);

  // Earned Value: 12B * 0.55 = 6.6B
  assert.equal(kpis.earnedValueIdr, 6_600_000_000);
  assert.equal(kpis.remainingContractIdr, 5_400_000_000);

  // Total Billed excludes Draft: 3B + 1.8B = 4.8B (40% of 12B)
  assert.equal(kpis.totalBilledIdr, 4_800_000_000);
  assert.equal(kpis.billedPctOfContract, 40);
  assert.equal(kpis.cashCollectedIdr, 3_000_000_000);
  assert.equal(kpis.outstandingReceivablesIdr, 1_800_000_000);
  assert.equal(kpis.overdueAmountIdr, 1_800_000_000);
  assert.equal(kpis.draftPipelineIdr, 1_200_000_000);

  // Admin readiness: (100 + 60)/2 = 80%
  assert.equal(kpis.adminReadinessPct, 80);
  assert.equal(kpis.derivedHealth, 'Delayed');
});

test('buildSCurveData updates latest actual cumulative point from live WBS progress and supports quarter filter', () => {
  const allPoints = buildSCurveData(mockProject, 'ALL');
  assert.equal(allPoints.length, 3);
  assert.equal(allPoints[1].actualCumulative, 55);
  assert.equal(allPoints[1].variance, 5);
  assert.equal(allPoints[2].actualCumulative, null);

  const q2Points = buildSCurveData(mockProject, 'Q2_2026');
  assert.equal(q2Points.length, 1);
  assert.equal(q2Points[0].period, 'Apr 26');
});

test('buildContractComparisonData allocates revised contract and maps billed/paid per WBS', () => {
  const rows = buildContractComparisonData(mockProject, 'IDR');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].contractAllocation, 4_800_000_000);
  assert.equal(rows[0].billedAmount, 3_000_000_000);
  assert.equal(rows[0].paidAmount, 3_000_000_000);
  // Draft invoice b3 should not be in billedAmount for w2
  assert.equal(rows[1].billedAmount, 1_800_000_000);
  assert.equal(rows[1].paidAmount, 0);

  // Unlinked DP invoice distributes proportionally by weight (40% / 60%)
  const withDp: ProjectRecord = {
    ...mockProject,
    billings: [
      ...mockProject.billings,
      {
        id: 'b4',
        invoiceNo: 'INV-DP',
        title: 'DP',
        workPackageId: 'contract-dp',
        amountIdr: 1_000_000_000,
        billingStatus: 'Paid',
        submittedDate: '2026-01-01',
        dueDate: '2026-01-15',
        paidDate: '2026-01-10',
        requiredDoc: 'SPK',
        adminReady: true,
      },
    ],
  };
  const dpRows = buildContractComparisonData(withDp, 'IDR');
  assert.equal(dpRows[0].billedAmount, 3_400_000_000);
  assert.equal(dpRows[1].billedAmount, 2_400_000_000);
});

test('status helpers and formatters return expected outputs', () => {
  assert.equal(deriveWorkItemStatus(80, 100), 'Completed');
  assert.equal(deriveWorkItemStatus(50, 49), 'On Track');
  assert.equal(deriveWorkItemStatus(50, 44), 'At Risk');
  assert.equal(deriveWorkItemStatus(50, 35), 'Delayed');
  assert.equal(adminStatusToCompletion('Approved'), 100);
  assert.equal(adminStatusToCompletion('Missing'), 0);
  assert.match(formatCurrency(15_850_000_000, 'USD', { compact: true }), /^\$1\.00M$/);
  const csv = generateProjectCSV(mockProject, 'IDR');
  assert.ok(csv.includes('PRJ-001'));
  assert.ok(csv.includes('WBS-01'));
  assert.ok(csv.includes('INV-001'));
});

test('calculateActivityBucketSummary splits Rutin & Non Rutin vs Additional Activity metrics cleanly', () => {
  const bucketProject: ProjectRecord = {
    ...mockProject,
    rutinContractIdr: 10_000_000_000,
    additionalContractIdr: 2_000_000_000,
    workPackages: [
      {
        ...mockProject.workPackages[0],
        jobType: 'Rutin',
        roPoNo: 'RO-101',
        roValueIdr: 4_000_000_000,
        actualCostIdr: 3_500_000_000,
        bastSubmitDate: '2026-03-31',
        saNo: 'SA-101',
        invoiceNo: 'INV-001',
      },
      {
        ...mockProject.workPackages[1],
        jobType: 'Additional Activity',
        proposedCtrCeIdr: 1_500_000_000,
        actualCostIdr: 0,
      },
    ],
  };

  const summary = calculateActivityBucketSummary(bucketProject);
  assert.equal(summary.rutinNonRutin.contractValueIdr, 10_000_000_000);
  assert.equal(summary.rutinNonRutin.roValueIdr, 4_000_000_000);
  assert.equal(summary.rutinNonRutin.bastSaReleasedIdr, 3_500_000_000);
  assert.equal(summary.additionalActivity.contractValueIdr, 2_000_000_000);
  assert.equal(summary.additionalActivity.proposedCtrWaitingIdr, 1_500_000_000);
  assert.equal(summary.total.contractValueIdr, 12_000_000_000);
  assert.equal(summary.total.remainingAfterBastIdr, 8_500_000_000);
});

test('procurement KPIs and pipeline summary compute PO issued, delivery %, delayed count, and committed PO cost', () => {
  const kpis = calculateProjectKPIs(mockProject);
  assert.equal(kpis.totalProcurementCount, 2);
  assert.equal(kpis.poIssuedPct, 100);
  assert.equal(kpis.deliveredOnSitePct, 75); // (100% + 50%) / 2
  assert.equal(kpis.delayedDeliveriesCount, 1);
  assert.equal(kpis.committedPoCostIdr, 5_000_000_000);

  const pipeline = buildProcurementPipelineSummary(mockProject.procurements);
  assert.equal(pipeline.totalItems, 2);
  assert.equal(pipeline.totalPoValueIdr, 5_000_000_000);
  assert.equal(pipeline.onTimeCount, 1);
  assert.equal(pipeline.delayedCount, 1);
  assert.equal(pipeline.stages.find((s) => s.stage === 'QC/GRN Accepted')?.count, 1);
  assert.equal(pipeline.stages.find((s) => s.stage === 'In Production/Transit')?.count, 1);
});
