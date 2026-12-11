import React, { useState, useEffect } from 'react';
import {
  Banknote,
  QrCode,
  CreditCard,
  Layers,
  Users,
  CheckCircle2,
  AlertTriangle,
  X,
} from 'lucide-react';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';
import { Invoice, PaymentMode, SplitPayment, Customer, SystemSettingsConfig } from '../../types';
import { useFocusTrap } from '../../utils/useFocusTrap';
import { generateUpiQrDataUrl } from '../../utils/billGenerator';

interface PaymentModalProps {
  initialMode?: 'CASH' | 'DIGITAL' | 'SPLIT' | 'CREDIT';
  overrideGrandTotal?: number;
  customerNameFallback?: string;
  customerPhoneFallback?: string;
  onClose: () => void;
  onInvoiceCreated: (invoice: Invoice) => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  initialMode = 'CASH',
  overrideGrandTotal,
  customerNameFallback,
  customerPhoneFallback,
  onClose,
  onInvoiceCreated,
}) => {
  const {
    items,
    customer,
    setCustomer,
    discountType,
    getTotals,
    clearCart,
    salesmanName,
    returnRefInvoiceNumber,
  } = useCartStore();
  const { user, activeStore } = useAuthStore();
  const totals = getTotals();
  const payableTotal =
    overrideGrandTotal !== undefined && Number.isFinite(overrideGrandTotal) && overrideGrandTotal >= 0
      ? Number(overrideGrandTotal.toFixed(2))
      : totals.grandTotal;
  const negotiatedExtraDiscount = Number(Math.max(0, totals.grandTotal - payableTotal).toFixed(2));

  const modalRef = useFocusTrap<HTMLDivElement>({
    isOpen: true,
    onClose,
    returnFocusSelector: '#pos-barcode-search',
  });

  const [paymentMode, setPaymentMode] = useState<PaymentMode>(
    initialMode === 'DIGITAL' ? 'UPI' : initialMode === 'SPLIT' ? 'SPLIT' : initialMode === 'CREDIT' ? 'CREDIT' : 'CASH'
  );

  const [cashTendered, setCashTendered] = useState<number>(payableTotal);
  const [digitalRef, setDigitalRef] = useState<string>('');

  const [splitDetails, setSplitDetails] = useState<SplitPayment>({
    cash: payableTotal,
    upi: 0,
    card: 0,
    credit: 0,
    cheque: 0,
    bankTransfer: 0,
  });
  const [availableCustomers, setAvailableCustomers] = useState<Customer[]>([]);

  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string>('');
  const [splitEnabled, setSplitEnabled] = useState<boolean>(true);

  useEffect(() => {
    api.getCustomers().then((list) => setAvailableCustomers(list)).catch(() => {});
    api.getSettings().then((s) => {
      const enabled = s.enableSplitPayment !== false;
      setSplitEnabled(enabled);
      if (!enabled && initialMode === 'SPLIT') {
        setPaymentMode('CASH');
      }
    });
    const handler = (evt: Event) => {
      const detail = (evt as CustomEvent<SystemSettingsConfig>).detail;
      if (detail) {
        const enabled = detail.enableSplitPayment !== false;
        setSplitEnabled(enabled);
        if (!enabled) {
          setPaymentMode((prev) => (prev === 'SPLIT' ? 'CASH' : prev));
        }
      }
    };
    window.addEventListener('erp:settings-updated', handler);
    return () => window.removeEventListener('erp:settings-updated', handler);
  }, [initialMode]);

  const merchantUpiId = (activeStore?.upiId || '').trim();
  const merchantPayeeName = (activeStore?.name || 'Merchant').trim();
  const upiPayAmount =
    paymentMode === 'UPI'
      ? payableTotal
      : paymentMode === 'SPLIT'
      ? Math.max(0, Number(splitDetails.upi) || 0)
      : 0;

  useEffect(() => {
    let isMounted = true;
    if ((paymentMode !== 'UPI' && paymentMode !== 'SPLIT') || !merchantUpiId || upiPayAmount <= 0) {
      setUpiQrDataUrl('');
      return () => {
        isMounted = false;
      };
    }

    generateUpiQrDataUrl(merchantUpiId, merchantPayeeName, upiPayAmount, 'POS Bill Payment')
      .then((url) => {
        if (isMounted) setUpiQrDataUrl(url);
      })
      .catch((err) => {
        console.warn('UPI QR generation error:', err);
        if (isMounted) setUpiQrDataUrl('');
      });

    return () => {
      isMounted = false;
    };
  }, [paymentMode, merchantUpiId, merchantPayeeName, upiPayAmount]);

  useEffect(() => {
    setCashTendered(payableTotal);
    setSplitDetails({
      cash: payableTotal,
      upi: 0,
      card: 0,
      credit: 0,
      cheque: 0,
      bankTransfer: 0,
    });
  }, [payableTotal]);

  const cashChange = Math.max(0, Number((cashTendered - payableTotal).toFixed(2)));

  const handleSplitFieldChange = (field: keyof SplitPayment, raw: string) => {
    const parsed = raw === '' ? 0 : Math.max(0, Number(raw));
    const safeVal = Number.isFinite(parsed) ? Number(parsed.toFixed(2)) : 0;
    setSplitDetails((prev) => ({ ...prev, [field]: safeVal }));
    setError(null);
  };

  const handleFillRemainingSplit = (field: keyof SplitPayment) => {
    setSplitDetails((prev) => {
      const currentVal = Number(prev[field]) || 0;
      const othersSum =
        (field === 'cash' ? 0 : Number(prev.cash) || 0) +
        (field === 'upi' ? 0 : Number(prev.upi) || 0) +
        (field === 'card' ? 0 : Number(prev.card) || 0) +
        (field === 'credit' ? 0 : Number(prev.credit) || 0) +
        (field === 'cheque' ? 0 : Number(prev.cheque) || 0) +
        (field === 'bankTransfer' ? 0 : Number(prev.bankTransfer) || 0);
      const nextVal = Math.max(0, Number((payableTotal - othersSum).toFixed(2)));
      if (nextVal === currentVal) return prev;
      return { ...prev, [field]: nextVal };
    });
    setError(null);
  };

  const handleSplitHalfCashUpi = () => {
    const halfCash = Number((payableTotal / 2).toFixed(2));
    const remUpi = Number((payableTotal - halfCash).toFixed(2));
    setSplitDetails({
      cash: halfCash,
      upi: remUpi,
      card: 0,
      credit: 0,
      cheque: 0,
      bankTransfer: 0,
    });
    setError(null);
  };

  const handleClearSplit = () => {
    setSplitDetails({
      cash: 0,
      upi: 0,
      card: 0,
      credit: 0,
      cheque: 0,
      bankTransfer: 0,
    });
    setError(null);
  };

  const splitTotal = Number(
    (
      (Number(splitDetails.cash) || 0) +
      (Number(splitDetails.upi) || 0) +
      (Number(splitDetails.card) || 0) +
      (Number(splitDetails.credit) || 0) +
      (Number(splitDetails.cheque) || 0) +
      (Number(splitDetails.bankTransfer) || 0)
    ).toFixed(2)
  );

  const splitDiff = Number((payableTotal - splitTotal).toFixed(2));

  const handleCompleteSale = async () => {
    // 1. Double-submission prevention guard
    if (isProcessing) return;

    try {
      setError(null);
      setIsProcessing(true);

      if (paymentMode === 'SPLIT') {
        const hasNegativeTender = Object.values(splitDetails).some((val) => (Number(val) || 0) < 0);
        if (hasNegativeTender) {
          setError('Split payment tender amounts cannot be negative.');
          setIsProcessing(false);
          return;
        }
      }

      const creditPortion =
        paymentMode === 'CREDIT' ? payableTotal : paymentMode === 'SPLIT' ? Number(splitDetails.credit) || 0 : 0;

      if (creditPortion > 0) {
        if (!customer) {
          setError('Select a registered Customer for Credit / Split-Khata sales.');
          setIsProcessing(false);
          return;
        }
        if (customer.outstandingBalance + creditPortion > customer.creditLimit) {
          setError(
            `Credit limit exceeded! Limit: ₹${customer.creditLimit.toLocaleString('en-IN')}, Current Due: ₹${customer.outstandingBalance.toLocaleString('en-IN')}, New Credit: ₹${creditPortion.toLocaleString('en-IN')}`
          );
          setIsProcessing(false);
          return;
        }
      }

      if (paymentMode === 'SPLIT' && Math.abs(splitDiff) > 0.01) {
        setError(
          splitDiff > 0
            ? `Split payments are short by ₹${splitDiff.toLocaleString('en-IN')}. Allocate the remaining amount.`
            : `Split payments exceed Grand Total by ₹${Math.abs(splitDiff).toLocaleString('en-IN')}. Adjust the amounts.`
        );
        setIsProcessing(false);
        return;
      }

      if (paymentMode === 'CASH' && cashTendered + 0.01 < payableTotal) {
        setError('Cash received cannot be less than Grand Total. Use Split or Khata for partial payments.');
        setIsProcessing(false);
        return;
      }

      // Check if returns exceed purchases => Credit Note to be issued
      const netPayable = totals.taxableAmount + totals.taxAmount - totals.returnTotal - totals.creditNoteRedeemed;
      const creditNoteToIssue = netPayable < 0 ? Number(Math.abs(netPayable).toFixed(2)) : 0;

      const effectivePaid =
        paymentMode === 'CREDIT'
          ? 0
          : paymentMode === 'SPLIT'
          ? Number(Math.max(0, payableTotal - (Number(splitDetails.credit) || 0)).toFixed(2))
          : payableTotal;

      const effectiveBalance =
        paymentMode === 'CREDIT'
          ? payableTotal
          : paymentMode === 'SPLIT'
          ? Number((Number(splitDetails.credit) || 0).toFixed(2))
          : 0;

      const resolvedName = customer
        ? customer.name
        : customerNameFallback?.trim() || 'Walk-in Customer';
      const resolvedPhone = customer?.phone || customerPhoneFallback?.trim() || undefined;

      const invoicePayload: Partial<Invoice> = {
        invoiceType: 'RETAIL',
        customerId: customer?.id,
        customerName: resolvedName,
        customerPhone: resolvedPhone,
        cashierId: user?.id || 1,
        cashierName: user?.fullName || 'Cashier',
        salesmanName: salesmanName || user?.fullName || 'Counter Staff',
        branchName: activeStore?.branch || activeStore?.name || 'Pargaon (Mangrul)',
        subtotal: totals.subtotal,
        itemDiscountTotal: totals.itemDiscountTotal,
        billDiscount: Number((totals.billDiscountAmount + negotiatedExtraDiscount).toFixed(2)),
        discountType: discountType,
        taxAmount: totals.taxAmount,
        cgstAmount: totals.cgstAmount,
        sgstAmount: totals.sgstAmount,
        igstAmount: totals.igstAmount,
        isInterState: totals.isInterState,
        grandTotal: payableTotal,
        paidAmount: effectivePaid,
        balanceAmount: effectiveBalance,
        paymentMode: paymentMode,
        splitDetails: paymentMode === 'SPLIT' ? splitDetails : undefined,
        status: effectiveBalance > 0 ? 'CREDIT' : 'COMPLETED',
        returnRefInvoiceNumber: returnRefInvoiceNumber || undefined,
        creditNoteIssued: creditNoteToIssue > 0 ? creditNoteToIssue : undefined,
        creditNoteRedeemed: totals.creditNoteRedeemed > 0 ? totals.creditNoteRedeemed : undefined,
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
        items: items.map((i, idx) => ({
          id: idx + 1,
          variantId: i.variantId,
          articleName: i.articleName,
          sku: i.sku,
          barcode: i.barcode,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.discount,
          discountType: i.discountType,
          totalAmount: i.isReturn ? -i.total : i.total,
          unitType: i.unitType || 'PCS',
          hsnCode: i.hsnCode || '6205',
          salesmanName: i.salesmanName || salesmanName,
          isReturn: i.isReturn || false,
        })),
      };

      const createdInvoice = await api.createInvoice(invoicePayload);
      clearCart();
      onInvoiceCreated(createdInvoice);
    } catch (err: any) {
      setError(err?.message || 'Error processing payment and creating invoice.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Keyboard shortcut listener within modal (Escape to cancel, Enter to submit)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Enter' && !e.shiftKey) {
        const activeTag = (document.activeElement as HTMLElement)?.tagName;
        if (activeTag === 'SELECT' || activeTag === 'TEXTAREA') return;

        if (!isProcessing) {
          e.preventDefault();
          handleCompleteSale();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isProcessing, payableTotal, paymentMode, splitDetails, splitDiff, cashTendered, customer]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-in fade-in duration-100">
      <div
        ref={modalRef}
        className="bg-white border border-gray-200 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="p-4 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center font-bold text-base border border-emerald-100">
              ₹
            </div>
            <div>
              <h2 className="font-extrabold text-base text-[#1F2937]">POS Payment Settlement</h2>
              <p className="text-xs text-gray-500">
                Total payable amount: <span className="text-[#10B981] font-bold font-mono tabular-nums text-sm">₹{payableTotal.toLocaleString('en-IN')}</span>
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className={`grid ${splitEnabled ? 'grid-cols-5' : 'grid-cols-4'} gap-1.5 p-3 bg-gray-50/60 border-b border-gray-200`}>
          {[
            { id: 'CASH', label: 'Cash (F5)', icon: Banknote },
            { id: 'UPI', label: 'UPI / QR (F6)', icon: QrCode },
            { id: 'CARD', label: 'Card Swiped', icon: CreditCard },
            ...(splitEnabled ? [{ id: 'SPLIT', label: 'Split (F8)', icon: Layers }] : []),
            { id: 'CREDIT', label: 'Khata Credit', icon: Users },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSelected = paymentMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPaymentMode(tab.id as PaymentMode);
                  setError(null);
                }}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl text-xs font-bold transition ${
                  isSelected
                    ? 'bg-[#10B981] text-white shadow-sm'
                    : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200/60'
                }`}
              >
                <Icon className="w-4 h-4 mb-1" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[60vh] space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 text-rose-500" />
              <span>{error}</span>
            </div>
          )}

          {/* CASH MODE */}
          {paymentMode === 'CASH' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Cash Amount Received (₹)
                </label>
                <input
                  type="number"
                  value={cashTendered || ''}
                  onChange={(e) => setCashTendered(Number(e.target.value) || 0)}
                  placeholder="Enter cash received"
                  className="w-full text-2xl font-mono font-bold p-3 rounded-xl bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-[#1F2937]"
                  autoFocus
                />
              </div>

              {/* Quick Cash Suggestions */}
              <div className="flex gap-2">
                {[payableTotal, Math.ceil(payableTotal / 100) * 100, Math.ceil(payableTotal / 500) * 500, Math.ceil(payableTotal / 1000) * 1000]
                  .filter((v, i, a) => a.indexOf(v) === i && v >= payableTotal)
                  .map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCashTendered(val)}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-mono font-bold text-gray-700 transition"
                    >
                      ₹{val.toLocaleString()}
                    </button>
                  ))}
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Change Due to Customer:</span>
                <span className="font-mono text-xl font-black text-[#10B981]">
                  ₹{cashChange.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          {/* UPI / QR MODE */}
          {paymentMode === 'UPI' && (
            <div className="space-y-4">
              <div className="p-5 rounded-xl bg-gray-50 border border-gray-200 flex flex-col items-center justify-center text-center space-y-2.5">
                {merchantUpiId && merchantUpiId.includes('@') && upiQrDataUrl ? (
                  <div className="w-44 h-44 bg-white p-2.5 rounded-xl border border-gray-200 shadow-xs flex items-center justify-center">
                    <img
                      src={upiQrDataUrl}
                      alt={`UPI Payment QR for ${merchantUpiId}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-44 h-44 bg-amber-50 p-3 rounded-xl border border-amber-200 flex flex-col items-center justify-center gap-1.5 text-amber-800">
                    <QrCode className="w-10 h-10 text-amber-600" strokeWidth={1.75} />
                    <span className="text-[11px] font-semibold leading-snug">
                      {!merchantUpiId
                        ? 'Set your Merchant UPI ID in Settings to enable live QR.'
                        : totals.grandTotal <= 0 && payableTotal <= 0
                        ? 'No positive UPI balance due on this exchange bill.'
                        : 'Generating live UPI QR code...'}
                    </span>
                  </div>
                )}
                <div>
                  <div className="text-xs font-bold text-gray-800">Scan to Pay via PhonePe, GPay, Paytm</div>
                  <div className="text-[11px] text-gray-600 font-mono mt-0.5">
                    {merchantUpiId ? `UPI ID: ${merchantUpiId}` : 'UPI ID: Not configured'}
                  </div>
                  <div className="text-sm font-mono tabular-nums font-bold text-[#10B981] mt-1">
                    ₹{payableTotal.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  UPI / Bank Reference / UTR (Optional)
                </label>
                <input
                  type="text"
                  value={digitalRef}
                  onChange={(e) => setDigitalRef(e.target.value)}
                  placeholder="e.g. 403819283721"
                  className="w-full text-sm font-mono p-2.5 rounded-xl bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-[#1F2937]"
                />
              </div>
            </div>
          )}

          {/* CARD MODE */}
          {paymentMode === 'CARD' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-2 text-center">
                <CreditCard className="w-10 h-10 text-[#2563EB] mx-auto" />
                <div className="text-xs font-bold text-blue-900">Swipe or Tap Card on EDC POS Machine</div>
                <div className="text-sm font-mono tabular-nums font-bold text-[#2563EB]">Charge Amount: ₹{payableTotal.toLocaleString('en-IN')}</div>
              </div>
            </div>
          )}

          {/* SPLIT PAYMENT MODE */}
          {paymentMode === 'SPLIT' && (
            <div className="space-y-3">
              {/* Quick Split Helpers */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-gray-500">
                  Allocate <strong className="text-gray-800 font-mono tabular-nums">₹{payableTotal.toLocaleString('en-IN')}</strong> across tenders:
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSplitHalfCashUpi}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition"
                  >
                    50/50 Cash + UPI
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSplit}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-semibold transition"
                  >
                    Reset to 0
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                {(
                  [
                    { key: 'cash', label: 'Cash (₹)' },
                    { key: 'upi', label: 'UPI / QR (₹)' },
                    { key: 'card', label: 'Card (₹)' },
                    { key: 'credit', label: 'Khata Credit (₹)' },
                    { key: 'cheque', label: 'Cheque (₹)' },
                    { key: 'bankTransfer', label: 'Bank Wire (₹)' },
                  ] as const
                ).map(({ key, label }) => {
                  const val = splitDetails[key];
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-gray-600 font-semibold">{label}</label>
                        {splitDiff > 0.01 && (
                          <button
                            type="button"
                            onClick={() => handleFillRemainingSplit(key)}
                            className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline"
                          >
                            +Fill ₹{splitDiff.toLocaleString('en-IN')}
                          </button>
                        )}
                      </div>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        value={val === 0 ? '' : val}
                        onChange={(e) => handleSplitFieldChange(key, e.target.value)}
                        className="w-full p-2 rounded-lg bg-gray-50 border border-gray-300 font-mono tabular-nums text-[#1F2937] font-bold focus:bg-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex justify-between text-xs font-mono tabular-nums">
                <span>Sum Tendered: <strong>₹{splitTotal.toLocaleString('en-IN')}</strong></span>
                <span className={`inline-flex items-center gap-1 ${Math.abs(splitDiff) <= 0.01 ? 'text-[#10B981] font-bold' : 'text-[#EF4444] font-bold'}`}>
                  {Math.abs(splitDiff) <= 0.01 ? (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Balanced</span>
                    </>
                  ) : splitDiff > 0 ? (
                    `Remaining: ₹${splitDiff.toLocaleString('en-IN')}`
                  ) : (
                    `Excess: ₹${Math.abs(splitDiff).toLocaleString('en-IN')}`
                  )}
                </span>
              </div>

              {(Number(splitDetails.credit) || 0) > 0 && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2 text-xs">
                  {customer ? (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between font-bold text-gray-800">
                        <span>Khata Customer: {customer.name}</span>
                        <span className="font-mono tabular-nums text-emerald-700">
                          Avail. Limit: ₹{Math.max(0, customer.creditLimit - customer.outstandingBalance).toLocaleString('en-IN')}
                        </span>
                      </div>
                      {customer.outstandingBalance + (Number(splitDetails.credit) || 0) > customer.creditLimit && (
                        <div className="text-[11px] font-bold text-rose-700">
                          Exceeds credit limit (Due ₹{customer.outstandingBalance.toLocaleString('en-IN')} + ₹{(Number(splitDetails.credit) || 0).toLocaleString('en-IN')} &gt; ₹{customer.creditLimit.toLocaleString('en-IN')})
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="font-semibold text-amber-900">
                        Select a Customer to assign ₹{Number(splitDetails.credit).toLocaleString('en-IN')} to Khata:
                      </div>
                      <select
                        value=""
                        onChange={(e) => {
                          const found = availableCustomers.find((c) => c.id === Number(e.target.value));
                          if (found) setCustomer(found);
                        }}
                        className="w-full p-2 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-gray-800"
                      >
                        <option value="">-- Choose Registered Customer --</option>
                        {availableCustomers.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.phone}) — Due: ₹{c.outstandingBalance.toLocaleString('en-IN')} / Limit: ₹{c.creditLimit.toLocaleString('en-IN')}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {Number(splitDetails.upi) > 0 && merchantUpiId && merchantUpiId.includes('@') && upiQrDataUrl && (
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center gap-3.5">
                  <div className="w-20 h-20 bg-white p-1.5 rounded-lg border border-emerald-200 shrink-0">
                    <img
                      src={upiQrDataUrl}
                      alt={`Split UPI QR for ${merchantUpiId}`}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="text-xs space-y-0.5">
                    <div className="font-bold text-emerald-900">Split UPI Payment QR</div>
                    <div className="text-[11px] text-emerald-800 font-mono">{merchantUpiId}</div>
                    <div className="text-xs font-mono tabular-nums font-extrabold text-emerald-700">
                      Scan for ₹{Number(splitDetails.upi).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CREDIT MODE */}
          {paymentMode === 'CREDIT' && (
            <div className="space-y-3">
              {customer ? (
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-gray-500">Customer Name:</span>
                    <span className="font-bold text-[#1F2937] text-sm">{customer.name}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Current Outstanding Due:</span>
                    <span className="font-mono text-amber-600 font-bold">₹{customer.outstandingBalance.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Allowed Credit Limit:</span>
                    <span className="font-mono text-[#10B981] font-bold">₹{customer.creditLimit.toLocaleString()}</span>
                  </div>
                  <div className="pt-2 border-t border-gray-200 flex justify-between text-xs font-bold">
                    <span className="text-[#2563EB]">Total After This Bill:</span>
                    <span className="font-mono tabular-nums text-[#1F2937]">₹{(customer.outstandingBalance + payableTotal).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs space-y-2">
                  <div className="font-semibold text-center">Select a registered Customer for Khata Credit sale:</div>
                  <select
                    value=""
                    onChange={(e) => {
                      const found = availableCustomers.find((c) => c.id === Number(e.target.value));
                      if (found) setCustomer(found);
                    }}
                    className="w-full p-2 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-gray-800"
                  >
                    <option value="">-- Choose Registered Customer --</option>
                    {availableCustomers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) — Due: ₹{c.outstandingBalance.toLocaleString('en-IN')} / Limit: ₹{c.creditLimit.toLocaleString('en-IN')}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white hover:bg-gray-100 text-xs font-bold text-gray-700 border border-gray-200 transition"
          >
            Cancel (Esc)
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleCompleteSale}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-500/20 transition disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isProcessing ? 'Recording...' : 'Complete & Print Invoice (Enter)'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
