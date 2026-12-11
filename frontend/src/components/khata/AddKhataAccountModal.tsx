import React, { useState } from 'react';
import {
  X,
  UserPlus,
  Users,
  Truck,
  Phone,
  MapPin,
  IndianRupee,
  Calendar,
  FileText,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { api } from '../../services/api';
import { useFocusTrap } from '../../utils/useFocusTrap';

interface AddKhataAccountModalProps {
  isOpen: boolean;
  defaultPartyType?: 'CUSTOMER' | 'SUPPLIER';
  onClose: () => void;
  onSuccess: (created: { partyType: 'CUSTOMER' | 'SUPPLIER'; id: number; name: string }) => void;
}

export const AddKhataAccountModal: React.FC<AddKhataAccountModalProps> = ({
  isOpen,
  defaultPartyType = 'CUSTOMER',
  onClose,
  onSuccess,
}) => {
  const modalRef = useFocusTrap<HTMLDivElement>({ isOpen, onClose });

  const [partyType, setPartyType] = useState<'CUSTOMER' | 'SUPPLIER'>(defaultPartyType);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [openingBalance, setOpeningBalance] = useState<string>('0');
  const [creditLimit, setCreditLimit] = useState<string>(defaultPartyType === 'SUPPLIER' ? '100000' : '25000');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handlePartyTypeChange = (type: 'CUSTOMER' | 'SUPPLIER') => {
    setPartyType(type);
    if (type === 'SUPPLIER' && creditLimit === '25000') {
      setCreditLimit('100000');
    } else if (type === 'CUSTOMER' && creditLimit === '100000') {
      setCreditLimit('25000');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanPhone = phone.replace(/\D/g, '');
    if (!name.trim()) {
      setError('Please enter Party / Firm Name.');
      return;
    }
    if (cleanPhone.length !== 10) {
      setError('Please enter a valid 10-digit WhatsApp mobile number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.createKhataAccount({
        partyType,
        name: name.trim(),
        phone: cleanPhone,
        city: city.trim(),
        openingBalance: Math.max(0, Number(openingBalance) || 0),
        creditLimit: Math.max(0, Number(creditLimit) || 0),
        dueDate: dueDate || undefined,
        notes: notes.trim(),
      });

      onSuccess({
        partyType: result.partyType,
        id: result.record.id,
        name: result.record.name,
      });
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to create Khata account.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        ref={modalRef}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">Add Khata Account</h2>
              <p className="text-[11px] text-slate-500">
                Create manual Customer (Udhaar) or Supplier (Mill/Wholesaler) ledger
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Party Type Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Party Type *</label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handlePartyTypeChange('CUSTOMER')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                  partyType === 'CUSTOMER'
                    ? 'bg-blue-50 border-blue-500 ring-2 ring-blue-100 text-blue-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Users className={`w-4 h-4 ${partyType === 'CUSTOMER' ? 'text-blue-600' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold text-xs">Customer Khata</div>
                  <div className="text-[10px] opacity-75">Receivable / Udhaar</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handlePartyTypeChange('SUPPLIER')}
                className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition ${
                  partyType === 'SUPPLIER'
                    ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-100 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Truck className={`w-4 h-4 ${partyType === 'SUPPLIER' ? 'text-amber-600' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold text-xs">Supplier Khata</div>
                  <div className="text-[10px] opacity-75">Payable / Mill &amp; Wholesaler</div>
                </div>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Party / Firm Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={partyType === 'CUSTOMER' ? 'e.g. Anand Vastra Kendra' : 'e.g. Surat Silk Mills Pvt Ltd'}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">WhatsApp Mobile (10-digit) *</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="98XXXXXXXX"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">City / Market</label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Ring Road Market, Surat"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Due Date</label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Opening Due Balance (₹)</label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="number"
                  min={0}
                  value={openingBalance}
                  onChange={(e) => setOpeningBalance(e.target.value)}
                  placeholder="0"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">
                Auto-creates opening ledger entry if &gt; ₹0
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Credit Limit (₹)</label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="number"
                  min={0}
                  value={creditLimit}
                  onChange={(e) => setCreditLimit(e.target.value)}
                  placeholder="25000"
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Notes</label>
            <div className="relative">
              <FileText className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Old Khata transfer / Saree lot terms"
                className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 shadow-xs disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Saving...' : 'Create Khata Account'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
