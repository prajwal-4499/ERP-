import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Send, Phone, IndianRupee, QrCode, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';
import {
  KHATA_MESSAGE_TEMPLATES,
  KhataTemplateKey,
  resolveKhataTemplate,
  buildWhatsAppUrl,
  normalizeIndianPhone,
} from '../../utils/whatsappShare';
import { useFocusTrap } from '../../utils/useFocusTrap';

export interface WhatsAppComposerParty {
  name: string;
  phone: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  balance: number;
  isOverdue?: boolean;
}

interface WhatsAppReminderModalProps {
  party: WhatsAppComposerParty | null;
  source?: 'Khata Ledger' | 'WhatsApp Alert Center';
  onClose: () => void;
  onSent?: () => void;
}

export const WhatsAppReminderModal: React.FC<WhatsAppReminderModalProps> = ({
  party,
  source = 'Khata Ledger',
  onClose,
  onSent,
}) => {
  const { activeStore } = useAuthStore();
  const isOpen = Boolean(party);
  const modalRef = useFocusTrap<HTMLDivElement>({ isOpen, onClose });

  const defaultTemplate: KhataTemplateKey =
    party?.partyType === 'SUPPLIER'
      ? 'SUPPLIER_UPDATE'
      : party?.isOverdue
      ? 'OVERDUE'
      : 'ENGLISH';

  const [phone, setPhone] = useState('');
  const [amount, setAmount] = useState<number>(0);
  const [upiId, setUpiId] = useState(activeStore.upiId || '');
  const [templateKey, setTemplateKey] = useState<KhataTemplateKey>(defaultTemplate);
  const [messageText, setMessageText] = useState('');
  const [sentNotice, setSentNotice] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (!party) return;
    const initialTpl: KhataTemplateKey =
      party.partyType === 'SUPPLIER'
        ? 'SUPPLIER_UPDATE'
        : party.isOverdue
        ? 'OVERDUE'
        : 'ENGLISH';

    const storeUpi = activeStore.upiId || '';
    setPhone(normalizeIndianPhone(party.phone || ''));
    setAmount(party.balance || 0);
    setUpiId(storeUpi);
    setTemplateKey(initialTpl);
    setMessageText(
      resolveKhataTemplate(KHATA_MESSAGE_TEMPLATES[initialTpl].template, {
        name: party.name,
        amount: party.balance || 0,
        shopName: activeStore.name,
        upiId: storeUpi,
      })
    );
    setSentNotice(false);
    setValidationError(null);
  }, [party, activeStore]);

  if (!party) return null;

  const handleSelectTemplate = (key: KhataTemplateKey) => {
    setTemplateKey(key);
    setMessageText(
      resolveKhataTemplate(KHATA_MESSAGE_TEMPLATES[key].template, {
        name: party.name,
        amount,
        shopName: activeStore.name,
        upiId,
      })
    );
  };

  const handleAmountOrUpiRefresh = (newAmt: number, newUpi: string) => {
    setAmount(newAmt);
    setUpiId(newUpi);
    setMessageText(
      resolveKhataTemplate(KHATA_MESSAGE_TEMPLATES[templateKey].template, {
        name: party.name,
        amount: newAmt,
        shopName: activeStore.name,
        upiId: newUpi,
      })
    );
  };

  const handleDispatch = async () => {
    const cleanPhone = normalizeIndianPhone(phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      setValidationError('Please enter a valid 10-digit WhatsApp mobile number.');
      return;
    }
    setValidationError(null);

    const url = buildWhatsAppUrl(cleanPhone, messageText);
    window.open(url, '_blank');

    await api.addCommunicationLog({
      recipientName: party.name,
      phone: cleanPhone,
      partyType: party.partyType,
      amountReminded: amount,
      messagePreview: messageText.replace(/\n+/g, ' ').slice(0, 140),
      source,
      status: 'SENT',
    });

    setSentNotice(true);
    onSent?.();
    setTimeout(() => {
      onClose();
    }, 650);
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
        <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">WhatsApp Reminder Composer</h2>
              <p className="text-[11px] text-slate-600">
                {party.name} •{' '}
                <span className="font-bold">
                  {party.partyType === 'CUSTOMER' ? 'Customer Khata' : 'Supplier Khata'}
                </span>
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

        <div className="p-6 space-y-4 text-xs">
          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-center justify-between">
              <span>{validationError}</span>
              <button
                type="button"
                onClick={() => setValidationError(null)}
                className="p-0.5 text-rose-500 hover:text-rose-700"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          )}
          {sentNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>WhatsApp opened &amp; logged in Recent Communication Logs!</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">WhatsApp Mobile *</label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="tel"
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-semibold text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Pending Due (₹)</label>
              <div className="relative">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="number"
                  min={0}
                  value={amount}
                  onChange={(e) => handleAmountOrUpiRefresh(Number(e.target.value) || 0, upiId)}
                  className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Shop UPI ID</label>
              <div className="relative">
                <QrCode className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => handleAmountOrUpiRefresh(amount, e.target.value)}
                  className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 focus:bg-white focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Template Selector */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Select Template</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(KHATA_MESSAGE_TEMPLATES) as KhataTemplateKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectTemplate(key)}
                  className={`py-2 px-2.5 rounded-lg border font-bold text-[11px] transition ${
                    templateKey === key
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {KHATA_MESSAGE_TEMPLATES[key].label}
                </button>
              ))}
            </div>
          </div>

          {/* Message Editor */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Message Content</label>
            <textarea
              rows={5}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-300 text-xs font-mono text-slate-800 focus:bg-white focus:border-emerald-600 focus:outline-none leading-relaxed"
            />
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
              type="button"
              onClick={handleDispatch}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-2 shadow-xs transition"
            >
              <Send className="w-4 h-4" />
              <span>Send WhatsApp Alert</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
