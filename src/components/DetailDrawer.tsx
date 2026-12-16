import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  AdminDocStatus,
  AdminDocumentItem,
  BillingMilestoneItem,
  BillingStatus,
  ContractAddendum,
  CurrencyCode,
  DeliveryStatus,
  MaterialProcurementItem,
  ProcurementPipelineStage,
  ReceivingDocStatus,
  WorkPackageItem,
} from '../types/project';
import { formatCurrency } from '../utils/projectMetrics';
import { StatusIndicator } from './StatusIndicator';

export type DrawerSelection =
  | { type: 'work'; item: WorkPackageItem }
  | { type: 'procurement'; item: MaterialProcurementItem }
  | { type: 'addendum'; item: ContractAddendum }
  | { type: 'admin'; item: AdminDocumentItem }
  | { type: 'billing'; item: BillingMilestoneItem }
  | null;

interface DetailDrawerProps {
  selection: DrawerSelection;
  workPackages: WorkPackageItem[];
  currency: CurrencyCode;
  onClose: () => void;
  onSaveWork: (updated: WorkPackageItem) => void;
  onSaveProcurement: (updated: MaterialProcurementItem) => void;
  onSaveAddendum: (updated: ContractAddendum) => void;
  onSaveAdminDoc: (updated: AdminDocumentItem) => void;
  onSaveBilling: (updated: BillingMilestoneItem) => void;
}

export function DetailDrawer({
  selection,
  workPackages,
  currency,
  onClose,
  onSaveWork,
  onSaveProcurement,
  onSaveAddendum,
  onSaveAdminDoc,
  onSaveBilling,
}: DetailDrawerProps) {
  const [workForm, setWorkForm] = useState<WorkPackageItem | null>(null);
  const [procForm, setProcForm] = useState<MaterialProcurementItem | null>(null);
  const [addForm, setAddForm] = useState<ContractAddendum | null>(null);
  const [adminForm, setAdminForm] = useState<AdminDocumentItem | null>(null);
  const [billingForm, setBillingForm] = useState<BillingMilestoneItem | null>(null);

  useEffect(() => {
    if (!selection) {
      setWorkForm(null);
      setProcForm(null);
      setAddForm(null);
      setAdminForm(null);
      setBillingForm(null);
      return;
    }
    if (selection.type === 'work') setWorkForm({ ...selection.item });
    if (selection.type === 'procurement') setProcForm({ ...selection.item });
    if (selection.type === 'addendum') setAddForm({ ...selection.item });
    if (selection.type === 'admin') setAdminForm({ ...selection.item });
    if (selection.type === 'billing') setBillingForm({ ...selection.item });
  }, [selection]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (selection) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selection, onClose]);

  if (!selection) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Item Detail Editor"
    >
      <div className="w-full max-w-md bg-white h-full border-l border-slate-200 shadow-xl flex flex-col">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-slate-500">
              {selection.type === 'work' && selection.item.code}
              {selection.type === 'procurement' && (selection.item.poNumber || 'PR / Pending PO')}
              {selection.type === 'addendum' && selection.item.code}
              {selection.type === 'admin' && selection.item.category}
              {selection.type === 'billing' && selection.item.invoiceNo}
            </div>
            <h3 className="text-base font-semibold text-slate-900">
              {selection.type === 'work' && 'Work Package Details'}
              {selection.type === 'procurement' && 'Material & PO Delivery Details'}
              {selection.type === 'addendum' && 'Contract Addendum Details'}
              {selection.type === 'admin' && 'Administration Document'}
              {selection.type === 'billing' && 'Billing & Invoice Record'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close detail drawer"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {selection.type === 'work' && workForm && (
            <form
              id="drawer-work-form"
              onSubmit={(e) => {
                e.preventDefault();
                onSaveWork(workForm);
              }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Current Status</span>
                <StatusIndicator status={workForm.status} />
              </div>

              <div>
                <label htmlFor="w-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Work Package Name
                </label>
                <input
                  id="w-name"
                  required
                  value={workForm.name}
                  onChange={(e) => setWorkForm({ ...workForm, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="w-weight" className="block text-xs font-medium text-slate-700 mb-1">
                    Weight (%)
                  </label>
                  <input
                    id="w-weight"
                    type="number"
                    min={0.5}
                    max={100}
                    step={0.5}
                    required
                    value={workForm.weightPct}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, weightPct: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="w-planned" className="block text-xs font-medium text-slate-700 mb-1">
                    Planned (%)
                  </label>
                  <input
                    id="w-planned"
                    type="number"
                    min={0}
                    max={100}
                    required
                    value={workForm.plannedProgressPct}
                    onChange={(e) =>
                      setWorkForm({
                        ...workForm,
                        plannedProgressPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="w-actual" className="text-xs font-medium text-slate-700">
                    Actual Progress (%)
                  </label>
                  <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                    {workForm.actualProgressPct}%
                  </span>
                </div>
                <input
                  id="w-actual"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={workForm.actualProgressPct}
                  onChange={(e) =>
                    setWorkForm({
                      ...workForm,
                      actualProgressPct: Number(e.target.value),
                    })
                  }
                  className="w-full accent-blue-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="w-pic" className="block text-xs font-medium text-slate-700 mb-1">
                    PIC / Owner
                  </label>
                  <input
                    id="w-pic"
                    required
                    value={workForm.pic}
                    onChange={(e) => setWorkForm({ ...workForm, pic: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="w-vendor" className="block text-xs font-medium text-slate-700 mb-1">
                    Vendor / Subcon
                  </label>
                  <input
                    id="w-vendor"
                    required
                    value={workForm.vendor}
                    onChange={(e) => setWorkForm({ ...workForm, vendor: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="w-ctrwo" className="block text-xs font-medium text-slate-700 mb-1">
                    CTR / WO No.
                  </label>
                  <input
                    id="w-ctrwo"
                    value={workForm.ctrWoNo ?? ''}
                    onChange={(e) => setWorkForm({ ...workForm, ctrWoNo: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="w-ropo" className="block text-xs font-medium text-slate-700 mb-1">
                    RO / PO No.
                  </label>
                  <input
                    id="w-ropo"
                    value={workForm.roPoNo ?? ''}
                    onChange={(e) => setWorkForm({ ...workForm, roPoNo: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="w-jobtype" className="block text-xs font-medium text-slate-700 mb-1">
                    Job Type
                  </label>
                  <select
                    id="w-jobtype"
                    value={workForm.jobType ?? 'Rutin'}
                    onChange={(e) =>
                      setWorkForm({
                        ...workForm,
                        jobType: e.target.value as 'Rutin' | 'Non Rutin' | 'Additional Activity',
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Rutin">Rutin</option>
                    <option value="Non Rutin">Non Rutin</option>
                    <option value="Additional Activity">Additional Activity</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="w-location" className="block text-xs font-medium text-slate-700 mb-1">
                    Location / Platform
                  </label>
                  <input
                    id="w-location"
                    value={workForm.locationPlatform ?? ''}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, locationPlatform: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="w-roval" className="block text-xs font-medium text-slate-700 mb-1">
                    RO Value (IDR)
                  </label>
                  <input
                    id="w-roval"
                    type="number"
                    min={0}
                    step={1000000}
                    value={workForm.roValueIdr ?? 0}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, roValueIdr: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="w-actcost" className="block text-xs font-medium text-slate-700 mb-1">
                    Actual Cost (IDR)
                  </label>
                  <input
                    id="w-actcost"
                    type="number"
                    min={0}
                    step={1000000}
                    value={workForm.actualCostIdr ?? 0}
                    onChange={(e) =>
                      setWorkForm({ ...workForm, actualCostIdr: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="w-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Field Notes / Remarks
                </label>
                <textarea
                  id="w-notes"
                  rows={3}
                  value={workForm.notes ?? ''}
                  onChange={(e) => setWorkForm({ ...workForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          )}

          {selection.type === 'procurement' && procForm && (
            <form
              id="drawer-proc-form"
              onSubmit={(e) => {
                e.preventDefault();
                onSaveProcurement(procForm);
              }}
              className="space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Delivery Status</span>
                <StatusIndicator status={procForm.deliveryStatus} />
              </div>

              <div>
                <label htmlFor="p-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Material / Item Name
                </label>
                <input
                  id="p-name"
                  required
                  value={procForm.materialName}
                  onChange={(e) => setProcForm({ ...procForm, materialName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-supplier" className="block text-xs font-medium text-slate-700 mb-1">
                    Supplier / Vendor
                  </label>
                  <input
                    id="p-supplier"
                    required
                    value={procForm.supplier}
                    onChange={(e) => setProcForm({ ...procForm, supplier: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="p-wbs" className="block text-xs font-medium text-slate-700 mb-1">
                    Linked WBS Package
                  </label>
                  <select
                    id="p-wbs"
                    value={procForm.workPackageId}
                    onChange={(e) => setProcForm({ ...procForm, workPackageId: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    {workPackages.map((wp) => (
                      <option key={wp.id} value={wp.id}>
                        {wp.code} · {wp.name.slice(0, 26)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-po" className="block text-xs font-medium text-slate-700 mb-1">
                    PO Number
                  </label>
                  <input
                    id="p-po"
                    value={procForm.poNumber}
                    onChange={(e) => setProcForm({ ...procForm, poNumber: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="p-podate" className="block text-xs font-medium text-slate-700 mb-1">
                    PO Date
                  </label>
                  <input
                    id="p-podate"
                    value={procForm.poDate}
                    onChange={(e) => setProcForm({ ...procForm, poDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="p-val" className="block text-xs font-medium text-slate-700 mb-1">
                  PO Value (IDR) — {formatCurrency(procForm.poValueIdr, currency)}
                </label>
                <input
                  id="p-val"
                  type="number"
                  min={0}
                  step={1000000}
                  required
                  value={procForm.poValueIdr}
                  onChange={(e) =>
                    setProcForm({ ...procForm, poValueIdr: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="p-ord" className="block text-xs font-medium text-slate-700 mb-1">
                    Ordered Qty
                  </label>
                  <input
                    id="p-ord"
                    type="number"
                    min={1}
                    required
                    value={procForm.orderedQty}
                    onChange={(e) =>
                      setProcForm({ ...procForm, orderedQty: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="p-del" className="block text-xs font-medium text-slate-700 mb-1">
                    Delivered Qty
                  </label>
                  <input
                    id="p-del"
                    type="number"
                    min={0}
                    max={procForm.orderedQty}
                    required
                    value={procForm.deliveredQty}
                    onChange={(e) =>
                      setProcForm({
                        ...procForm,
                        deliveredQty: Math.min(procForm.orderedQty, Math.max(0, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="p-unit" className="block text-xs font-medium text-slate-700 mb-1">
                    Unit
                  </label>
                  <input
                    id="p-unit"
                    required
                    value={procForm.unit}
                    onChange={(e) => setProcForm({ ...procForm, unit: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-eta" className="block text-xs font-medium text-slate-700 mb-1">
                    ETA Date
                  </label>
                  <input
                    id="p-eta"
                    type="date"
                    required
                    value={procForm.etaDate}
                    onChange={(e) => setProcForm({ ...procForm, etaDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="p-actualdate" className="block text-xs font-medium text-slate-700 mb-1">
                    Actual Delivery Date
                  </label>
                  <input
                    id="p-actualdate"
                    type="date"
                    value={procForm.actualDeliveryDate ?? ''}
                    onChange={(e) =>
                      setProcForm({
                        ...procForm,
                        actualDeliveryDate: e.target.value || undefined,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="p-stage" className="block text-xs font-medium text-slate-700 mb-1">
                    Pipeline Stage
                  </label>
                  <select
                    id="p-stage"
                    value={procForm.pipelineStage}
                    onChange={(e) =>
                      setProcForm({
                        ...procForm,
                        pipelineStage: e.target.value as ProcurementPipelineStage,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="PR">PR</option>
                    <option value="PO Issued">PO Issued</option>
                    <option value="In Production/Transit">In Production/Transit</option>
                    <option value="Delivered On-Site">Delivered On-Site</option>
                    <option value="QC/GRN Accepted">QC/GRN Accepted</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="p-status" className="block text-xs font-medium text-slate-700 mb-1">
                    Delivery Status
                  </label>
                  <select
                    id="p-status"
                    value={procForm.deliveryStatus}
                    onChange={(e) =>
                      setProcForm({
                        ...procForm,
                        deliveryStatus: e.target.value as DeliveryStatus,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Pending PO">Pending PO</option>
                    <option value="PO Issued">PO Issued</option>
                    <option value="In Transit">In Transit</option>
                    <option value="Partial Delivery">Partial Delivery</option>
                    <option value="Delivered">Delivered</option>
                    <option value="Delayed">Delayed</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="p-doc" className="block text-xs font-medium text-slate-700 mb-1">
                  Receiving Doc Status (Surat Jalan / GRN)
                </label>
                <select
                  id="p-doc"
                  value={procForm.receivingDocStatus}
                  onChange={(e) =>
                    setProcForm({
                      ...procForm,
                      receivingDocStatus: e.target.value as ReceivingDocStatus,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Pending">Pending</option>
                  <option value="Surat Jalan Received">Surat Jalan Received</option>
                  <option value="GRN / BAPB Accepted">GRN / BAPB Accepted</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>

              <div>
                <label htmlFor="p-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Logistics &amp; QC Notes
                </label>
                <textarea
                  id="p-notes"
                  rows={3}
                  value={procForm.notes ?? ''}
                  onChange={(e) => setProcForm({ ...procForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          )}

          {selection.type === 'addendum' && addForm && (
            <form
              id="drawer-add-form"
              onSubmit={(e) => {
                e.preventDefault();
                onSaveAddendum(addForm);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="a-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Addendum Title
                </label>
                <input
                  id="a-title"
                  required
                  value={addForm.title}
                  onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="a-amt" className="block text-xs font-medium text-slate-700 mb-1">
                  Amount (IDR) — Preview: {formatCurrency(addForm.amountIdr, currency)}
                </label>
                <input
                  id="a-amt"
                  type="number"
                  min={0}
                  step={1000000}
                  required
                  value={addForm.amountIdr}
                  onChange={(e) =>
                    setAddForm({ ...addForm, amountIdr: Number(e.target.value) || 0 })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="a-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Approval Status
                </label>
                <select
                  id="a-status"
                  value={addForm.status}
                  onChange={(e) =>
                    setAddForm({ ...addForm, status: e.target.value as 'Approved' | 'Pending' })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
              <div>
                <label htmlFor="a-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Justification / Notes
                </label>
                <textarea
                  id="a-notes"
                  rows={3}
                  value={addForm.notes ?? ''}
                  onChange={(e) => setAddForm({ ...addForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          )}

          {selection.type === 'admin' && adminForm && (
            <form
              id="drawer-admin-form"
              onSubmit={(e) => {
                e.preventDefault();
                onSaveAdminDoc(adminForm);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="d-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Document Title
                </label>
                <input
                  id="d-title"
                  required
                  value={adminForm.title}
                  onChange={(e) => setAdminForm({ ...adminForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="d-owner" className="block text-xs font-medium text-slate-700 mb-1">
                    Owner
                  </label>
                  <input
                    id="d-owner"
                    required
                    value={adminForm.owner}
                    onChange={(e) => setAdminForm({ ...adminForm, owner: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="d-due" className="block text-xs font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    id="d-due"
                    type="date"
                    required
                    value={adminForm.dueDate}
                    onChange={(e) => setAdminForm({ ...adminForm, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="d-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Document Status
                </label>
                <select
                  id="d-status"
                  value={adminForm.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value as AdminDocStatus;
                    const comp =
                      nextStatus === 'Approved'
                        ? 100
                        : nextStatus === 'In Review'
                        ? 60
                        : nextStatus === 'Pending'
                        ? 20
                        : 0;
                    setAdminForm({
                      ...adminForm,
                      status: nextStatus,
                      completionPct: comp,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="Approved">Approved (100%)</option>
                  <option value="In Review">In Review (60%)</option>
                  <option value="Pending">Pending (20%)</option>
                  <option value="Missing">Missing (0%)</option>
                </select>
              </div>
              <div>
                <label htmlFor="d-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Compliance Notes
                </label>
                <textarea
                  id="d-notes"
                  rows={3}
                  value={adminForm.notes ?? ''}
                  onChange={(e) => setAdminForm({ ...adminForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          )}

          {selection.type === 'billing' && billingForm && (
            <form
              id="drawer-billing-form"
              onSubmit={(e) => {
                e.preventDefault();
                onSaveBilling(billingForm);
              }}
              className="space-y-4"
            >
              <div>
                <label htmlFor="b-title" className="block text-xs font-medium text-slate-700 mb-1">
                  Milestone / Billing Description
                </label>
                <input
                  id="b-title"
                  required
                  value={billingForm.title}
                  onChange={(e) => setBillingForm({ ...billingForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="b-amt" className="block text-xs font-medium text-slate-700 mb-1">
                  Invoice Amount (IDR) — {formatCurrency(billingForm.amountIdr, currency)}
                </label>
                <input
                  id="b-amt"
                  type="number"
                  min={1000000}
                  step={1000000}
                  required
                  value={billingForm.amountIdr}
                  onChange={(e) =>
                    setBillingForm({
                      ...billingForm,
                      amountIdr: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="b-status" className="block text-xs font-medium text-slate-700 mb-1">
                    Billing Status
                  </label>
                  <select
                    id="b-status"
                    value={billingForm.billingStatus}
                    onChange={(e) =>
                      setBillingForm({
                        ...billingForm,
                        billingStatus: e.target.value as BillingStatus,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="Draft">Draft</option>
                    <option value="Submitted">Submitted</option>
                    <option value="Approved">Approved</option>
                    <option value="Paid">Paid</option>
                    <option value="Overdue">Overdue</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="b-due" className="block text-xs font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    id="b-due"
                    type="date"
                    required
                    value={billingForm.dueDate}
                    onChange={(e) => setBillingForm({ ...billingForm, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  id="b-ready"
                  type="checkbox"
                  checked={billingForm.adminReady}
                  onChange={(e) =>
                    setBillingForm({ ...billingForm, adminReady: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                />
                <label htmlFor="b-ready" className="text-xs font-medium text-slate-700">
                  Administration &amp; BAST Documents Verified Ready
                </label>
              </div>
              <div>
                <label htmlFor="b-notes" className="block text-xs font-medium text-slate-700 mb-1">
                  Collection Remarks
                </label>
                <textarea
                  id="b-notes"
                  rows={3}
                  value={billingForm.notes ?? ''}
                  onChange={(e) => setBillingForm({ ...billingForm, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </form>
          )}
        </div>

        <div className="px-5 py-4 border-t border-slate-200 flex items-center justify-end gap-3 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={
              selection.type === 'work'
                ? 'drawer-work-form'
                : selection.type === 'procurement'
                ? 'drawer-proc-form'
                : selection.type === 'addendum'
                ? 'drawer-add-form'
                : selection.type === 'admin'
                ? 'drawer-admin-form'
                : 'drawer-billing-form'
            }
            className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
