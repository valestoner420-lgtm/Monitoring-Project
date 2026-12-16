import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileEdit,
  MinusCircle,
  XCircle,
} from 'lucide-react';
import type {
  AdminDocStatus,
  BillingStatus,
  DeliveryStatus,
  ProjectHealthStatus,
  ReceivingDocStatus,
  WorkItemStatus,
} from '../types/project';

type AnyStatus =
  | ProjectHealthStatus
  | WorkItemStatus
  | AdminDocStatus
  | BillingStatus
  | DeliveryStatus
  | ReceivingDocStatus
  | 'Pending';

interface StatusIndicatorProps {
  status: AnyStatus;
  compact?: boolean;
}

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  const config = (() => {
    switch (status) {
      case 'On Track':
      case 'Completed':
      case 'Approved':
      case 'Paid':
      case 'Delivered':
      case 'GRN / BAPB Accepted':
        return {
          textClass: 'text-emerald-700',
          bgClass: 'bg-emerald-50/80 border-emerald-200',
          Icon: CheckCircle2,
        };
      case 'At Risk':
      case 'In Review':
      case 'Submitted':
      case 'Partial Delivery':
      case 'Surat Jalan Received':
        return {
          textClass: 'text-amber-700',
          bgClass: 'bg-amber-50/80 border-amber-200',
          Icon: AlertTriangle,
        };
      case 'In Transit':
      case 'PO Issued':
        return {
          textClass: 'text-blue-700',
          bgClass: 'bg-blue-50/80 border-blue-200',
          Icon: Clock,
        };
      case 'Delayed':
      case 'Overdue':
      case 'Missing':
      case 'Rejected':
        return {
          textClass: 'text-rose-700',
          bgClass: 'bg-rose-50/80 border-rose-200',
          Icon: XCircle,
        };
      case 'Pending':
      case 'Pending PO':
        return {
          textClass: 'text-slate-700',
          bgClass: 'bg-slate-100 border-slate-200',
          Icon: Clock,
        };
      case 'Draft':
        return {
          textClass: 'text-slate-600',
          bgClass: 'bg-slate-50 border-slate-200',
          Icon: FileEdit,
        };
      case 'Not Started':
      default:
        return {
          textClass: 'text-slate-500',
          bgClass: 'bg-slate-50 border-slate-200',
          Icon: MinusCircle,
        };
    }
  })();

  const { textClass, bgClass, Icon } = config;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${bgClass} ${textClass}`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
