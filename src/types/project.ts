export type CurrencyCode = 'IDR' | 'USD';

export type ProjectHealthStatus = 'On Track' | 'At Risk' | 'Delayed';

export type WorkItemStatus = 'Completed' | 'On Track' | 'At Risk' | 'Delayed' | 'Not Started';

export type AdminDocStatus = 'Approved' | 'In Review' | 'Pending' | 'Missing';

export type BillingStatus = 'Draft' | 'Submitted' | 'Approved' | 'Paid' | 'Overdue';

export type JobActivityType = 'Rutin' | 'Non Rutin' | 'Additional Activity';

export type ProcurementPipelineStage =
  | 'PR'
  | 'PO Issued'
  | 'In Production/Transit'
  | 'Delivered On-Site'
  | 'QC/GRN Accepted';

export type DeliveryStatus =
  | 'Pending PO'
  | 'PO Issued'
  | 'In Transit'
  | 'Partial Delivery'
  | 'Delivered'
  | 'Delayed';

export type ReceivingDocStatus =
  | 'Pending'
  | 'Surat Jalan Received'
  | 'GRN / BAPB Accepted'
  | 'Rejected';

export type ReportingPeriod = 'ALL' | 'Q1_2026' | 'Q2_2026' | 'Q3_2026' | 'Q4_2026';

export type DashboardTab =
  | 'overview'
  | 'work'
  | 'procurement'
  | 'contract'
  | 'admin'
  | 'billing';

export interface SCurveBaselinePoint {
  period: string;
  quarter: Exclude<ReportingPeriod, 'ALL'>;
  plannedCumulative: number;
  actualCumulative: number | null;
  note?: string;
}

export interface MonthlyFinancialPoint {
  period: string;
  quarter: Exclude<ReportingPeriod, 'ALL'>;
  targetIdr: number;
  forecastIdr: number;
  actualIdr: number | null;
}

export interface WorkPackageItem {
  id: string;
  code: string;
  name: string;
  plannedStart: string;
  plannedEnd: string;
  weightPct: number;
  plannedProgressPct: number;
  actualProgressPct: number;
  status: WorkItemStatus;
  pic: string;
  vendor: string;
  notes?: string;
  ctrWoNo?: string;
  roPoNo?: string;
  jobType?: JobActivityType;
  equipment?: string;
  statusDoc?: AdminDocStatus;
  costElement?: string;
  locationPlatform?: string;
  proposedCtrCeIdr?: number;
  ctrSubmitDate?: string;
  roValueIdr?: number;
  roSubmitDate?: string;
  actualCostIdr?: number;
  bastSubmitDate?: string;
  saNo?: string;
  invoiceNo?: string;
  invoiceDate?: string;
}

export interface MaterialProcurementItem {
  id: string;
  materialName: string;
  category: string;
  workPackageId: string;
  supplier: string;
  poNumber: string;
  poDate: string;
  poValueIdr: number;
  unit: string;
  orderedQty: number;
  deliveredQty: number;
  etaDate: string;
  actualDeliveryDate?: string;
  pipelineStage: ProcurementPipelineStage;
  deliveryStatus: DeliveryStatus;
  receivingDocStatus: ReceivingDocStatus;
  notes?: string;
}

export interface ContractAddendum {
  id: string;
  code: string;
  title: string;
  amountIdr: number;
  approvedDate: string;
  status: 'Approved' | 'Pending';
  linkedWorkPackageId?: string;
  notes?: string;
}

export interface AdminDocumentItem {
  id: string;
  category: string;
  title: string;
  owner: string;
  dueDate: string;
  status: AdminDocStatus;
  completionPct: number;
  linkedMilestone?: string;
  notes?: string;
}

export interface BillingMilestoneItem {
  id: string;
  invoiceNo: string;
  saNo?: string;
  title: string;
  workPackageId: string;
  amountIdr: number;
  billingStatus: BillingStatus;
  submittedDate: string;
  dueDate: string;
  paidDate?: string;
  requiredDoc: string;
  adminReady: boolean;
  isMosMilestone?: boolean;
  notes?: string;
}

export interface ProjectRecord {
  id: string;
  code: string;
  contractNo?: string;
  name: string;
  client: string;
  contractor: string;
  location: string;
  startDate?: string;
  endDate?: string;
  healthStatus: ProjectHealthStatus;
  reportingDate: string;
  baseContractIdr: number;
  rutinContractIdr?: number;
  additionalContractIdr?: number;
  sCurve: SCurveBaselinePoint[];
  monthlyFinancials?: MonthlyFinancialPoint[];
  workPackages: WorkPackageItem[];
  procurements: MaterialProcurementItem[];
  addendums: ContractAddendum[];
  adminDocs: AdminDocumentItem[];
  billings: BillingMilestoneItem[];
}

export interface ActivityBucketMetrics {
  label: string;
  contractValueIdr: number;
  proposedCtrWaitingIdr: number;
  roValueIdr: number;
  bastSaReleasedIdr: number;
  invoicedClosedIdr: number;
  remainingAfterBastIdr: number;
  remainingAfterInvoicedIdr: number;
}

export interface ActivityBucketSummary {
  total: ActivityBucketMetrics;
  rutinNonRutin: ActivityBucketMetrics;
  additionalActivity: ActivityBucketMetrics;
}

export interface ProcurementStageSummary {
  stage: ProcurementPipelineStage;
  count: number;
  totalValueIdr: number;
}

export interface ProcurementPipelineSummary {
  stages: ProcurementStageSummary[];
  totalItems: number;
  totalPoValueIdr: number;
  onTimeCount: number;
  delayedCount: number;
}

export interface ProjectKPIs {
  baseContractIdr: number;
  approvedAddendumsIdr: number;
  pendingAddendumsIdr: number;
  revisedContractIdr: number;
  totalWeightPct: number;
  plannedProgressPct: number;
  actualProgressPct: number;
  scheduleVariancePct: number;
  earnedValueIdr: number;
  remainingContractIdr: number;
  totalBilledIdr: number;
  billedPctOfContract: number;
  cashCollectedIdr: number;
  outstandingReceivablesIdr: number;
  overdueAmountIdr: number;
  pendingApprovalAmountIdr: number;
  draftPipelineIdr: number;
  unbilledEarnedValueIdr: number;
  adminReadinessPct: number;
  approvedDocsCount: number;
  totalDocsCount: number;
  totalProcurementCount: number;
  poIssuedPct: number;
  deliveredOnSitePct: number;
  delayedDeliveriesCount: number;
  committedPoCostIdr: number;
  derivedHealth: ProjectHealthStatus;
}
