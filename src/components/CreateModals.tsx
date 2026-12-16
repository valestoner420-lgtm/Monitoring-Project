import { useState } from 'react';
import { X } from 'lucide-react';
import type {
  AdminDocStatus,
  AdminDocumentItem,
  BillingMilestoneItem,
  BillingStatus,
  ContractAddendum,
  DeliveryStatus,
  MaterialProcurementItem,
  ProcurementPipelineStage,
  ReceivingDocStatus,
  WorkPackageItem,
} from '../types/project';
import { adminStatusToCompletion, deriveWorkItemStatus } from '../utils/projectMetrics';

export type ActiveModalType =
  | 'work'
  | 'procurement'
  | 'addendum'
  | 'admin'
  | 'billing'
  | 'reset'
  | null;

interface CreateModalsProps {
  modal: ActiveModalType;
  workPackages: WorkPackageItem[];
  onClose: () => void;
  onAddWorkItem: (item: WorkPackageItem) => void;
  onAddProcurement: (item: MaterialProcurementItem) => void;
  onAddAddendum: (item: ContractAddendum) => void;
  onAddAdminDoc: (item: AdminDocumentItem) => void;
  onAddBilling: (item: BillingMilestoneItem) => void;
  onConfirmReset: () => void;
}

export function CreateModals({
  modal,
  workPackages,
  onClose,
  onAddWorkItem,
  onAddProcurement,
  onAddAddendum,
  onAddAdminDoc,
  onAddBilling,
  onConfirmReset,
}: CreateModalsProps) {
  const [workCode, setWorkCode] = useState(`WBS-${workPackages.length + 1}.0`);
  const [workName, setWorkName] = useState('');
  const [workStart, setWorkStart] = useState('2026-10-01');
  const [workEnd, setWorkEnd] = useState('2026-12-15');
  const [workWeight, setWorkWeight] = useState(5);
  const [workPlanned, setWorkPlanned] = useState(40);
  const [workActual, setWorkActual] = useState(35);
  const [workPic, setWorkPic] = useState('');
  const [workVendor, setWorkVendor] = useState('');
  const [workJobType, setWorkJobType] = useState<'Rutin' | 'Non Rutin' | 'Additional Activity'>('Rutin');
  const [workLocation, setWorkLocation] = useState('');
  const [workRoValue, setWorkRoValue] = useState(1_500_000_000);

  const [addCode, setAddCode] = useState('ADD-NEW/2026');
  const [addTitle, setAddTitle] = useState('');
  const [addAmount, setAddAmount] = useState(500_000_000);
  const [addStatus, setAddStatus] = useState<'Approved' | 'Pending'>('Approved');

  const [docCategory, setDocCategory] = useState('Serah Terima');
  const [docTitle, setDocTitle] = useState('');
  const [docOwner, setDocOwner] = useState('');
  const [docDue, setDocDue] = useState('2026-11-30');
  const [docStatus, setDocStatus] = useState<AdminDocStatus>('In Review');

  const [invNo, setInvNo] = useState(`INV/2026/${Math.floor(100 + Math.random() * 899)}`);
  const [invTitle, setInvTitle] = useState('');
  const [invWbsId, setInvWbsId] = useState(workPackages[0]?.id ?? '');
  const [invAmount, setInvAmount] = useState(1_500_000_000);
  const [invStatus, setInvStatus] = useState<BillingStatus>('Draft');
  const [invDue, setInvDue] = useState('2026-12-15');
  const [invDoc, setInvDoc] = useState('BAST Parsial & Faktur Pajak');
  const [invAdminReady, setInvAdminReady] = useState(true);
  const [invIsMos, setInvIsMos] = useState(false);

  const [procName, setProcName] = useState('');
  const [procCategory, setProcCategory] = useState('Mechanical & Piping');
  const [procWbsId, setProcWbsId] = useState(workPackages[0]?.id ?? '');
  const [procSupplier, setProcSupplier] = useState('');
  const [procPoNumber, setProcPoNumber] = useState('PO-2026-NEW');
  const [procPoDate, setProcPoDate] = useState('2026-10-31');
  const [procValue, setProcValue] = useState(1_250_000_000);
  const [procUnit, setProcUnit] = useState('Unit');
  const [procOrderedQty, setProcOrderedQty] = useState(10);
  const [procDeliveredQty, setProcDeliveredQty] = useState(0);
  const [procEtaDate, setProcEtaDate] = useState('2026-11-30');
  const [procStage, setProcStage] = useState<ProcurementPipelineStage>('PO Issued');
  const [procStatus, setProcStatus] = useState<DeliveryStatus>('PO Issued');
  const [procDocStatus, setProcDocStatus] = useState<ReceivingDocStatus>('Pending');

  if (!modal) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Create or Confirm Action"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            {modal === 'work' && 'Add Work Package Item'}
            {modal === 'procurement' && 'Add Material / Purchase Order'}
            {modal === 'addendum' && 'Add Contract Change Order / Addendum'}
            {modal === 'admin' && 'Add Administration & Compliance Document'}
            {modal === 'billing' && 'Create Billing Milestone / Invoice'}
            {modal === 'reset' && 'Reset Sample Project Data'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {modal === 'reset' && (
          <div className="p-5 space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              This will restore all sample projects, work packages, change orders, administration documents, and billing records back to their original baseline values.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirmReset();
                  onClose();
                }}
                className="px-4 py-2 text-xs font-medium text-white bg-rose-700 rounded-lg hover:bg-rose-800"
              >
                Reset Sample Data
              </button>
            </div>
          </div>
        )}

        {modal === 'work' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!workName.trim() || !workPic.trim()) return;
              onAddWorkItem({
                id: `wp-${Date.now()}`,
                code: workCode.trim() || `WBS-${workPackages.length + 1}.0`,
                ctrWoNo: workCode.trim() || `WO-${workPackages.length + 1}`,
                name: workName.trim(),
                jobType: workJobType,
                locationPlatform: workLocation.trim() || undefined,
                roValueIdr: workRoValue,
                plannedStart: workStart,
                plannedEnd: workEnd,
                weightPct: workWeight,
                plannedProgressPct: workPlanned,
                actualProgressPct: workActual,
                status: deriveWorkItemStatus(workPlanned, workActual),
                pic: workPic.trim(),
                vendor: workVendor.trim() || 'Internal Team',
              });
              onClose();
            }}
            className="p-5 space-y-4"
          >
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="nw-code" className="block text-xs font-medium text-slate-700 mb-1">
                  WBS / CTR Code
                </label>
                <input
                  id="nw-code"
                  required
                  value={workCode}
                  onChange={(e) => setWorkCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div className="col-span-2">
                <label htmlFor="nw-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Work Package / Job Description
                </label>
                <input
                  id="nw-name"
                  required
                  placeholder="e.g., Pekerjaan Lanskap & Drainase Luar"
                  value={workName}
                  onChange={(e) => setWorkName(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="nw-jobtype" className="block text-xs font-medium text-slate-700 mb-1">
                  Job Type
                </label>
                <select
                  id="nw-jobtype"
                  value={workJobType}
                  onChange={(e) =>
                    setWorkJobType(e.target.value as 'Rutin' | 'Non Rutin' | 'Additional Activity')
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Rutin">Rutin</option>
                  <option value="Non Rutin">Non Rutin</option>
                  <option value="Additional Activity">Additional Activity</option>
                </select>
              </div>
              <div>
                <label htmlFor="nw-location" className="block text-xs font-medium text-slate-700 mb-1">
                  Location / Platform
                </label>
                <input
                  id="nw-location"
                  placeholder="e.g., Poleng Platform"
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nw-roval" className="block text-xs font-medium text-slate-700 mb-1">
                  RO Value (IDR)
                </label>
                <input
                  id="nw-roval"
                  type="number"
                  min={0}
                  step={1000000}
                  value={workRoValue}
                  onChange={(e) => setWorkRoValue(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nw-start" className="block text-xs font-medium text-slate-700 mb-1">
                  Planned Start
                </label>
                <input
                  id="nw-start"
                  type="date"
                  required
                  value={workStart}
                  onChange={(e) => setWorkStart(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nw-end" className="block text-xs font-medium text-slate-700 mb-1">
                  Planned End
                </label>
                <input
                  id="nw-end"
                  type="date"
                  required
                  value={workEnd}
                  onChange={(e) => setWorkEnd(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="nw-weight" className="block text-xs font-medium text-slate-700 mb-1">
                  Weight (%)
                </label>
                <input
                  id="nw-weight"
                  type="number"
                  min={0.5}
                  max={100}
                  step={0.5}
                  required
                  value={workWeight}
                  onChange={(e) => setWorkWeight(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nw-planned" className="block text-xs font-medium text-slate-700 mb-1">
                  Planned (%)
                </label>
                <input
                  id="nw-planned"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={workPlanned}
                  onChange={(e) => setWorkPlanned(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nw-actual" className="block text-xs font-medium text-slate-700 mb-1">
                  Actual (%)
                </label>
                <input
                  id="nw-actual"
                  type="number"
                  min={0}
                  max={100}
                  required
                  value={workActual}
                  onChange={(e) => setWorkActual(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nw-pic" className="block text-xs font-medium text-slate-700 mb-1">
                  PIC / Owner
                </label>
                <input
                  id="nw-pic"
                  required
                  placeholder="e.g., Budi Santoso"
                  value={workPic}
                  onChange={(e) => setWorkPic(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nw-vendor" className="block text-xs font-medium text-slate-700 mb-1">
                  Vendor / Subcontractor
                </label>
                <input
                  id="nw-vendor"
                  placeholder="e.g., PT Karya Sejahtera"
                  value={workVendor}
                  onChange={(e) => setWorkVendor(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Save Work Item
              </button>
            </div>
          </form>
        )}

        {modal === 'procurement' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!procName.trim() || !procSupplier.trim()) return;
              onAddProcurement({
                id: `proc-${Date.now()}`,
                materialName: procName.trim(),
                category: procCategory.trim() || 'Project Material',
                workPackageId: procWbsId || workPackages[0]?.id || '',
                supplier: procSupplier.trim(),
                poNumber: procStatus === 'Pending PO' ? '' : procPoNumber.trim(),
                poDate: procStatus === 'Pending PO' ? '-' : procPoDate,
                poValueIdr: procValue,
                unit: procUnit.trim() || 'Unit',
                orderedQty: procOrderedQty,
                deliveredQty: procDeliveredQty,
                etaDate: procEtaDate,
                actualDeliveryDate: procStatus === 'Delivered' ? '2026-10-31' : undefined,
                pipelineStage: procStage,
                deliveryStatus: procStatus,
                receivingDocStatus: procDocStatus,
              });
              onClose();
            }}
            className="p-5 space-y-4"
          >
            <div>
              <label htmlFor="np-name" className="block text-xs font-medium text-slate-700 mb-1">
                Material / Equipment Description
              </label>
              <input
                id="np-name"
                required
                placeholder="e.g., API 6D Ball Valve 10 inch Class 600"
                value={procName}
                onChange={(e) => setProcName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="np-supplier" className="block text-xs font-medium text-slate-700 mb-1">
                  Supplier / Vendor
                </label>
                <input
                  id="np-supplier"
                  required
                  placeholder="e.g., PT Valveindo Teknik"
                  value={procSupplier}
                  onChange={(e) => setProcSupplier(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-wbs" className="block text-xs font-medium text-slate-700 mb-1">
                  Linked WBS Package
                </label>
                <select
                  id="np-wbs"
                  value={procWbsId}
                  onChange={(e) => setProcWbsId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  {workPackages.map((wp) => (
                    <option key={wp.id} value={wp.id}>
                      {wp.code} · {wp.name.slice(0, 26)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="np-po" className="block text-xs font-medium text-slate-700 mb-1">
                  PO Number
                </label>
                <input
                  id="np-po"
                  value={procPoNumber}
                  onChange={(e) => setProcPoNumber(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-podate" className="block text-xs font-medium text-slate-700 mb-1">
                  PO Date
                </label>
                <input
                  id="np-podate"
                  type="date"
                  value={procPoDate}
                  onChange={(e) => setProcPoDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-cat" className="block text-xs font-medium text-slate-700 mb-1">
                  Category
                </label>
                <input
                  id="np-cat"
                  value={procCategory}
                  onChange={(e) => setProcCategory(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div className="col-span-2">
                <label htmlFor="np-val" className="block text-xs font-medium text-slate-700 mb-1">
                  PO Value (IDR)
                </label>
                <input
                  id="np-val"
                  type="number"
                  min={0}
                  step={1000000}
                  required
                  value={procValue}
                  onChange={(e) => setProcValue(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-ord" className="block text-xs font-medium text-slate-700 mb-1">
                  Ordered Qty
                </label>
                <input
                  id="np-ord"
                  type="number"
                  min={1}
                  required
                  value={procOrderedQty}
                  onChange={(e) => setProcOrderedQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-del" className="block text-xs font-medium text-slate-700 mb-1">
                  Delivered
                </label>
                <input
                  id="np-del"
                  type="number"
                  min={0}
                  max={procOrderedQty}
                  required
                  value={procDeliveredQty}
                  onChange={(e) =>
                    setProcDeliveredQty(Math.min(procOrderedQty, Math.max(0, Number(e.target.value) || 0)))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="np-unit" className="block text-xs font-medium text-slate-700 mb-1">
                  Unit
                </label>
                <input
                  id="np-unit"
                  required
                  value={procUnit}
                  onChange={(e) => setProcUnit(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-eta" className="block text-xs font-medium text-slate-700 mb-1">
                  ETA Date
                </label>
                <input
                  id="np-eta"
                  type="date"
                  required
                  value={procEtaDate}
                  onChange={(e) => setProcEtaDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="np-stage" className="block text-xs font-medium text-slate-700 mb-1">
                  Pipeline Stage
                </label>
                <select
                  id="np-stage"
                  value={procStage}
                  onChange={(e) => setProcStage(e.target.value as ProcurementPipelineStage)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="PR">PR</option>
                  <option value="PO Issued">PO Issued</option>
                  <option value="In Production/Transit">In Production/Transit</option>
                  <option value="Delivered On-Site">Delivered On-Site</option>
                  <option value="QC/GRN Accepted">QC/GRN Accepted</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="np-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Delivery Status
                </label>
                <select
                  id="np-status"
                  value={procStatus}
                  onChange={(e) => setProcStatus(e.target.value as DeliveryStatus)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Pending PO">Pending PO</option>
                  <option value="PO Issued">PO Issued</option>
                  <option value="In Transit">In Transit</option>
                  <option value="Partial Delivery">Partial Delivery</option>
                  <option value="Delivered">Delivered</option>
                  <option value="Delayed">Delayed</option>
                </select>
              </div>
              <div>
                <label htmlFor="np-doc" className="block text-xs font-medium text-slate-700 mb-1">
                  Receiving Doc Status
                </label>
                <select
                  id="np-doc"
                  value={procDocStatus}
                  onChange={(e) => setProcDocStatus(e.target.value as ReceivingDocStatus)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Pending">Pending</option>
                  <option value="Surat Jalan Received">Surat Jalan Received</option>
                  <option value="GRN / BAPB Accepted">GRN / BAPB Accepted</option>
                  <option value="Rejected">Rejected</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Save Purchase Order
              </button>
            </div>
          </form>
        )}

        {modal === 'addendum' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!addTitle.trim()) return;
              onAddAddendum({
                id: `add-${Date.now()}`,
                code: addCode.trim(),
                title: addTitle.trim(),
                amountIdr: addAmount,
                approvedDate: addStatus === 'Approved' ? '2026-10-31' : '-',
                status: addStatus,
              });
              onClose();
            }}
            className="p-5 space-y-4"
          >
            <div>
              <label htmlFor="na-code" className="block text-xs font-medium text-slate-700 mb-1">
                Addendum Reference Code
              </label>
              <input
                id="na-code"
                required
                value={addCode}
                onChange={(e) => setAddCode(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="na-title" className="block text-xs font-medium text-slate-700 mb-1">
                Variation Scope Title
              </label>
              <input
                id="na-title"
                required
                placeholder="e.g., Penambahan Panel Surya Rooftop 120 kWp"
                value={addTitle}
                onChange={(e) => setAddTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="na-amt" className="block text-xs font-medium text-slate-700 mb-1">
                  Amount (IDR)
                </label>
                <input
                  id="na-amt"
                  type="number"
                  min={1000000}
                  step={1000000}
                  required
                  value={addAmount}
                  onChange={(e) => setAddAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="na-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Status
                </label>
                <select
                  id="na-status"
                  value={addStatus}
                  onChange={(e) => setAddStatus(e.target.value as 'Approved' | 'Pending')}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Approved">Approved</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Add Change Order
              </button>
            </div>
          </form>
        )}

        {modal === 'admin' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!docTitle.trim() || !docOwner.trim()) return;
              onAddAdminDoc({
                id: `doc-${Date.now()}`,
                category: docCategory,
                title: docTitle.trim(),
                owner: docOwner.trim(),
                dueDate: docDue,
                status: docStatus,
                completionPct: adminStatusToCompletion(docStatus),
              });
              onClose();
            }}
            className="p-5 space-y-4"
          >
            <div>
              <label htmlFor="nd-cat" className="block text-xs font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                id="nd-cat"
                value={docCategory}
                onChange={(e) => setDocCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              >
                <option value="Kontrak & Legal">Kontrak &amp; Legal</option>
                <option value="Perizinan & K3">Perizinan &amp; K3</option>
                <option value="Teknis & Engineering">Teknis &amp; Engineering</option>
                <option value="Material & GRN">Material &amp; GRN (BAPB)</option>
                <option value="Serah Terima">Serah Terima (BAST)</option>
                <option value="Pajak & Penagihan">Pajak &amp; Penagihan</option>
              </select>
            </div>
            <div>
              <label htmlFor="nd-title" className="block text-xs font-medium text-slate-700 mb-1">
                Document Title
              </label>
              <input
                id="nd-title"
                required
                placeholder="e.g., BAST Parsial Tahap Akhir & e-Faktur"
                value={docTitle}
                onChange={(e) => setDocTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nd-owner" className="block text-xs font-medium text-slate-700 mb-1">
                  Owner / PIC
                </label>
                <input
                  id="nd-owner"
                  required
                  placeholder="e.g., Finance & Tax"
                  value={docOwner}
                  onChange={(e) => setDocOwner(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nd-due" className="block text-xs font-medium text-slate-700 mb-1">
                  Due Date
                </label>
                <input
                  id="nd-due"
                  type="date"
                  required
                  value={docDue}
                  onChange={(e) => setDocDue(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
            </div>
            <div>
              <label htmlFor="nd-status" className="block text-xs font-medium text-slate-700 mb-1">
                Initial Status
              </label>
              <select
                id="nd-status"
                value={docStatus}
                onChange={(e) => setDocStatus(e.target.value as AdminDocStatus)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              >
                <option value="Approved">Approved</option>
                <option value="In Review">In Review</option>
                <option value="Pending">Pending</option>
                <option value="Missing">Missing</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Add Document
              </button>
            </div>
          </form>
        )}

        {modal === 'billing' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!invTitle.trim()) return;
              onAddBilling({
                id: `bil-${Date.now()}`,
                invoiceNo: invNo.trim(),
                title: invTitle.trim(),
                workPackageId: invWbsId,
                amountIdr: invAmount,
                billingStatus: invStatus,
                submittedDate: invStatus === 'Draft' ? '-' : '2026-10-31',
                dueDate: invDue,
                paidDate: invStatus === 'Paid' ? '2026-10-31' : undefined,
                requiredDoc: invDoc.trim() || 'BAST & Faktur Pajak',
                adminReady: invAdminReady,
                isMosMilestone: invIsMos,
              });
              onClose();
            }}
            className="p-5 space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="nb-no" className="block text-xs font-medium text-slate-700 mb-1">
                  Invoice No.
                </label>
                <input
                  id="nb-no"
                  required
                  value={invNo}
                  onChange={(e) => setInvNo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nb-wbs" className="block text-xs font-medium text-slate-700 mb-1">
                  Linked Milestone / WBS
                </label>
                <select
                  id="nb-wbs"
                  value={invWbsId}
                  onChange={(e) => setInvWbsId(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  {workPackages.map((wp) => (
                    <option key={wp.id} value={wp.id}>
                      {wp.code} · {wp.name.slice(0, 28)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="nb-title" className="block text-xs font-medium text-slate-700 mb-1">
                Billing Milestone Title
              </label>
              <input
                id="nb-title"
                required
                placeholder="e.g., Termin 5 — Commissioning & Handover"
                value={invTitle}
                onChange={(e) => setInvTitle(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="nb-amt" className="block text-xs font-medium text-slate-700 mb-1">
                  Amount (IDR)
                </label>
                <input
                  id="nb-amt"
                  type="number"
                  min={1000000}
                  step={1000000}
                  required
                  value={invAmount}
                  onChange={(e) => setInvAmount(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="nb-status" className="block text-xs font-medium text-slate-700 mb-1">
                  Status
                </label>
                <select
                  id="nb-status"
                  value={invStatus}
                  onChange={(e) => setInvStatus(e.target.value as BillingStatus)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Draft">Draft</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Approved">Approved</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </div>
              <div>
                <label htmlFor="nb-due" className="block text-xs font-medium text-slate-700 mb-1">
                  Due Date
                </label>
                <input
                  id="nb-due"
                  type="date"
                  required
                  value={invDue}
                  onChange={(e) => setInvDue(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="nb-doc" className="block text-xs font-medium text-slate-700 mb-1">
                Required Supporting Document
              </label>
              <input
                id="nb-doc"
                value={invDoc}
                onChange={(e) => setInvDoc(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <input
                  id="nb-ready"
                  type="checkbox"
                  checked={invAdminReady}
                  onChange={(e) => setInvAdminReady(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                />
                <label htmlFor="nb-ready" className="text-xs font-medium text-slate-700">
                  Supporting Administration Documents Ready
                </label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="nb-mos"
                  type="checkbox"
                  checked={invIsMos}
                  onChange={(e) => setInvIsMos(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-blue-700"
                />
                <label htmlFor="nb-mos" className="text-xs font-medium text-slate-700">
                  Material-on-Site (MOS) Milestone (linked to GRN / BAPB)
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
              >
                Create Invoice
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
