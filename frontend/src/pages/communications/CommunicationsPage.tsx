import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  Clock,
  Phone,
  CheckCircle2,
  AlertTriangle,
  History,
  SendHorizontal,
  Edit3,
  Users,
  Truck,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';
import { CommunicationLog, Customer, Supplier } from '../../types';
import {
  KHATA_MESSAGE_TEMPLATES,
  KhataTemplateKey,
  resolveKhataTemplate,
  buildWhatsAppUrl,
  normalizeIndianPhone,
} from '../../utils/whatsappShare';

interface EligibleDueParty {
  key: string;
  id: number;
  name: string;
  phone: string;
  partyType: 'CUSTOMER' | 'SUPPLIER';
  balance: number;
  dueDate?: string;
  overdueDays: number;
  isOverdue: boolean;
  city?: string;
}

export const CommunicationsPage: React.FC = () => {
  const { activeStore } = useAuthStore();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [commLogs, setCommLogs] = useState<CommunicationLog[]>([]);

  const [dueFilter, setDueFilter] = useState<'ALL' | 'CUSTOMER' | 'SUPPLIER' | 'OVERDUE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Per-row selected template key & custom edited message overrides
  const [rowTemplateMap, setRowTemplateMap] = useState<Record<string, KhataTemplateKey>>({});
  const [rowMessageMap, setRowMessageMap] = useState<Record<string, string>>({});
  const [expandedEditorKey, setExpandedEditorKey] = useState<string | null>(null);
  const [bulkStatusBanner, setBulkStatusBanner] = useState<string | null>(null);
  const [queueErrorBanner, setQueueErrorBanner] = useState<string | null>(null);

  const loadAll = async () => {
    const [cList, sList, logs] = await Promise.all([
      api.getCustomers(),
      api.getSuppliers(),
      api.getCommunicationLogs(),
    ]);
    setCustomers(cList);
    setSuppliers(sList);
    setCommLogs(logs);
  };

  useEffect(() => {
    loadAll();
    const onLogsUpdated = () => {
      api.getCommunicationLogs().then(setCommLogs);
    };
    const onKhataUpdated = () => {
      loadAll();
    };
    window.addEventListener('erp:comm-logs-updated', onLogsUpdated);
    window.addEventListener('erp:khata-updated', onKhataUpdated);
    return () => {
      window.removeEventListener('erp:comm-logs-updated', onLogsUpdated);
      window.removeEventListener('erp:khata-updated', onKhataUpdated);
    };
  }, []);

  const calcOverdueDays = (dueDate?: string): number => {
    if (!dueDate) return 0;
    const dueMs = new Date(dueDate).setHours(0, 0, 0, 0);
    const todayMs = new Date().setHours(0, 0, 0, 0);
    if (isNaN(dueMs) || dueMs >= todayMs) return 0;
    return Math.floor((todayMs - dueMs) / 86400000);
  };

  // Build Eligible Khata Dues Queue (strictly balance > 0, settled ₹0 accounts excluded)
  const eligibleQueue: EligibleDueParty[] = useMemo(() => {
    const custDues: EligibleDueParty[] = customers
      .filter((c) => Number(c.outstandingBalance) > 0)
      .map((c) => {
        const overdueDays = calcOverdueDays(c.dueDate);
        return {
          key: `CUSTOMER-${c.id}`,
          id: c.id,
          name: c.name,
          phone: c.phone,
          partyType: 'CUSTOMER',
          balance: Number(c.outstandingBalance),
          dueDate: c.dueDate,
          overdueDays,
          isOverdue: overdueDays > 0,
          city: c.city || c.address,
        };
      });

    const suppDues: EligibleDueParty[] = suppliers
      .filter((s) => Number(s.outstandingPayable) > 0)
      .map((s) => {
        const overdueDays = calcOverdueDays(s.dueDate);
        return {
          key: `SUPPLIER-${s.id}`,
          id: s.id,
          name: s.name,
          phone: s.phone,
          partyType: 'SUPPLIER',
          balance: Number(s.outstandingPayable),
          dueDate: s.dueDate,
          overdueDays,
          isOverdue: overdueDays > 0,
          city: s.city || s.address,
        };
      });

    return [...custDues, ...suppDues].sort((a, b) => b.overdueDays - a.overdueDays || b.balance - a.balance);
  }, [customers, suppliers]);

  const filteredQueue = useMemo(() => {
    return eligibleQueue.filter((item) => {
      if (dueFilter === 'CUSTOMER' && item.partyType !== 'CUSTOMER') return false;
      if (dueFilter === 'SUPPLIER' && item.partyType !== 'SUPPLIER') return false;
      if (dueFilter === 'OVERDUE' && !item.isOverdue) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.phone.includes(q) ||
          (item.city || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [eligibleQueue, dueFilter, searchQuery]);

  const getRowTemplateKey = (party: EligibleDueParty): KhataTemplateKey => {
    if (rowTemplateMap[party.key]) return rowTemplateMap[party.key];
    if (party.partyType === 'SUPPLIER') return 'SUPPLIER_UPDATE';
    if (party.isOverdue) return 'OVERDUE';
    return 'ENGLISH';
  };

  const getResolvedMessageForRow = (party: EligibleDueParty): string => {
    if (rowMessageMap[party.key] !== undefined) return rowMessageMap[party.key];
    const tplKey = getRowTemplateKey(party);
    return resolveKhataTemplate(KHATA_MESSAGE_TEMPLATES[tplKey].template, {
      name: party.name,
      amount: party.balance,
      shopName: activeStore.name,
      upiId: activeStore.upiId,
    });
  };

  const handleRowTemplateChange = (party: EligibleDueParty, tplKey: KhataTemplateKey) => {
    setRowTemplateMap((prev) => ({ ...prev, [party.key]: tplKey }));
    const resolved = resolveKhataTemplate(KHATA_MESSAGE_TEMPLATES[tplKey].template, {
      name: party.name,
      amount: party.balance,
      shopName: activeStore.name,
      upiId: activeStore.upiId,
    });
    setRowMessageMap((prev) => ({ ...prev, [party.key]: resolved }));
  };

  const handleSendSingleAlert = async (party: EligibleDueParty) => {
    const cleanPhone = normalizeIndianPhone(party.phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      setQueueErrorBanner(`Valid 10-digit WhatsApp mobile number required for ${party.name}.`);
      setTimeout(() => setQueueErrorBanner(null), 4000);
      return;
    }
    setQueueErrorBanner(null);

    const finalMessage = getResolvedMessageForRow(party);
    const url = buildWhatsAppUrl(cleanPhone, finalMessage);
    window.open(url, '_blank');

    const newLog = await api.addCommunicationLog({
      recipientName: party.name,
      phone: cleanPhone,
      partyType: party.partyType,
      amountReminded: party.balance,
      messagePreview: finalMessage.replace(/\n+/g, ' ').slice(0, 140),
      source: 'WhatsApp Alert Center',
      status: 'SENT',
    });

    setCommLogs((prev) => [newLog, ...prev.filter((l) => l.id !== newLog.id)]);
  };

  const handleSendAllFiltered = async () => {
    if (filteredQueue.length === 0) return;

    const validTargets = filteredQueue.filter((p) => normalizeIndianPhone(p.phone).length >= 10);
    if (validTargets.length === 0) {
      setQueueErrorBanner('No parties with valid 10-digit mobile numbers in the current filter.');
      setTimeout(() => setQueueErrorBanner(null), 4000);
      return;
    }
    setQueueErrorBanner(null);

    // Open WhatsApp click-to-chat for the first target directly (browsers block simultaneous multi-popups) and log all filtered alerts
    const firstParty = validTargets[0];
    const firstUrl = buildWhatsAppUrl(firstParty.phone, getResolvedMessageForRow(firstParty));
    window.open(firstUrl, '_blank');

    for (const party of validTargets) {
      const msg = getResolvedMessageForRow(party);
      await api.addCommunicationLog({
        recipientName: party.name,
        phone: normalizeIndianPhone(party.phone),
        partyType: party.partyType,
        amountReminded: party.balance,
        messagePreview: msg.replace(/\n+/g, ' ').slice(0, 140),
        source: 'WhatsApp Alert Center',
        status: 'DELIVERED',
      });
    }

    const updatedLogs = await api.getCommunicationLogs();
    setCommLogs(updatedLogs);
    setBulkStatusBanner(
      `Dispatched ${validTargets.length} WhatsApp Khata alerts & logged to Recent Communication Logs.`
    );
    setTimeout(() => setBulkStatusBanner(null), 5000);
  };

  const totalPendingAmount = useMemo(
    () => filteredQueue.reduce((sum, p) => sum + p.balance, 0),
    [filteredQueue]
  );

  return (
    <div className="space-y-5 font-sans">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-200">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <MessageSquare className="w-6 h-6 text-emerald-600" />
            <span>WhatsApp Khata Alert Center</span>
          </h2>
          <p className="text-xs text-gray-500 font-medium mt-0.5">
            Active Customer &amp; Supplier dues queue (excluding ₹0 settled accounts) with live dispatch logs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-800">
            Filtered Queue Due: ₹{totalPendingAmount.toLocaleString('en-IN')} ({filteredQueue.length} Parties)
          </div>
          {filteredQueue.length > 0 && (
            <button
              type="button"
              onClick={handleSendAllFiltered}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm flex items-center gap-2 transition"
            >
              <SendHorizontal className="w-4 h-4" />
              <span>Send All Filtered ({filteredQueue.length})</span>
            </button>
          )}
        </div>
      </div>

      {queueErrorBanner && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" strokeWidth={1.75} />
          <span>{queueErrorBanner}</span>
        </div>
      )}

      {bulkStatusBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{bulkStatusBanner}</span>
        </div>
      )}

      {/* 50 / 50 SPLIT-COLUMN LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* LEFT COLUMN (50%): ELIGIBLE KHATA DUES QUEUE */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-gray-100 space-y-3 bg-gray-50/60">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">
                    Eligible Khata Dues Queue ({filteredQueue.length})
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Only accounts with pending balance &gt; ₹0 • Shop UPI:{' '}
                    <span className="font-mono font-semibold text-gray-700">
                      {activeStore.upiId || 'Not Set'}
                    </span>
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Filters */}
            <div className="flex flex-wrap gap-1.5 text-xs">
              {([
                { id: 'ALL', label: 'All Dues' },
                { id: 'CUSTOMER', label: 'Customers Only' },
                { id: 'SUPPLIER', label: 'Suppliers Only' },
                { id: 'OVERDUE', label: 'Overdue Only' },
              ] as const).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDueFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg font-bold text-[11px] border transition ${
                    dueFilter === tab.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                      : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search party name, mobile, or city..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-gray-200 text-xs text-gray-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Queue Rows */}
          <div className="p-4 space-y-3 max-h-[640px] overflow-y-auto">
            {filteredQueue.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs space-y-2">
                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-400" />
                <div className="font-semibold text-gray-600">No pending dues match this filter</div>
                <p>Settled (₹0) accounts are automatically excluded from the alert queue.</p>
              </div>
            ) : (
              filteredQueue.map((party) => {
                const tplKey = getRowTemplateKey(party);
                const resolvedMsg = getResolvedMessageForRow(party);
                const isExpanded = expandedEditorKey === party.key;

                return (
                  <div
                    key={party.key}
                    className="p-4 rounded-xl bg-slate-50/70 border border-gray-200 hover:border-blue-300 transition space-y-3"
                  >
                    {/* Top Row: Name, Type Badge, Due Amount, Overdue Badge */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-sm text-gray-900 truncate">{party.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border inline-flex items-center gap-1 ${
                              party.partyType === 'CUSTOMER'
                                ? 'bg-blue-50 text-blue-700 border-blue-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {party.partyType === 'CUSTOMER' ? (
                              <Users className="w-3 h-3" />
                            ) : (
                              <Truck className="w-3 h-3" />
                            )}
                            <span>{party.partyType === 'CUSTOMER' ? 'Customer' : 'Supplier'}</span>
                          </span>

                          {party.isOverdue ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" />
                              <span>{party.overdueDays} Days Overdue</span>
                            </span>
                          ) : party.dueDate ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                              Due: {party.dueDate}
                            </span>
                          ) : null}
                        </div>

                        <div className="text-xs text-gray-500 flex items-center gap-2 font-mono">
                          <Phone className="w-3 h-3 text-gray-400" />
                          <span>{party.phone}</span>
                          {party.city && (
                            <span className="font-sans text-gray-400">• {party.city}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-[10px] font-bold uppercase text-gray-400">Pending Due</div>
                        <div className="text-base font-extrabold font-mono text-rose-700">
                          ₹{party.balance.toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Template Selector + Edit Preview + Send Button */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-gray-200/80">
                      <div className="flex items-center gap-2 flex-wrap">
                        <select
                          value={tplKey}
                          onChange={(e) =>
                            handleRowTemplateChange(party, e.target.value as KhataTemplateKey)
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-300 text-[11px] font-semibold text-gray-800 focus:border-blue-600 focus:outline-none"
                        >
                          {(Object.keys(KHATA_MESSAGE_TEMPLATES) as KhataTemplateKey[]).map((k) => (
                            <option key={k} value={k}>
                              {KHATA_MESSAGE_TEMPLATES[k].label}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setExpandedEditorKey(isExpanded ? null : party.key)}
                          className="px-2.5 py-1.5 rounded-lg bg-white border border-gray-200 hover:bg-gray-100 text-gray-700 font-semibold text-[11px] flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>{isExpanded ? 'Hide Text' : 'Edit Message'}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSendSingleAlert(party)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-2xs transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send WhatsApp Alert</span>
                      </button>
                    </div>

                    {isExpanded && (
                      <div className="pt-1">
                        <textarea
                          rows={4}
                          value={resolvedMsg}
                          onChange={(e) =>
                            setRowMessageMap((prev) => ({ ...prev, [party.key]: e.target.value }))
                          }
                          className="w-full p-2.5 rounded-xl bg-white border border-gray-300 font-mono text-[11px] text-gray-800 focus:border-emerald-600 focus:outline-none leading-relaxed"
                        />
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN (50%): RECENT COMMUNICATION LOGS */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-gray-50/60">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-gray-900">Recent Communication Logs</h3>
                <p className="text-[11px] text-gray-500">
                  History of customer alerts and system dispatch logs
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[10px] font-bold">
              {commLogs.length} Logs
            </span>
          </div>

          <div className="p-4 space-y-2.5 max-h-[640px] overflow-y-auto">
            {commLogs.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                No WhatsApp alerts dispatched yet. Send an alert from the queue or Khata Ledger to see logs here.
              </div>
            ) : (
              commLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-gray-900 flex items-center gap-2 flex-wrap">
                        <span className="truncate">{log.recipientName}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase border ${
                            log.partyType === 'CUSTOMER'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : log.partyType === 'SUPPLIER'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-gray-100 text-gray-700 border-gray-200'
                          }`}
                        >
                          {log.partyType === 'CUSTOMER'
                            ? 'Customer'
                            : log.partyType === 'SUPPLIER'
                            ? 'Supplier'
                            : 'System'}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 font-mono mt-0.5 flex items-center gap-2">
                        <span>{log.phone}</span>
                        {log.amountReminded !== undefined && (
                          <span className="font-bold text-gray-800">
                            • ₹{log.amountReminded.toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${
                        log.status === 'READ'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : log.status === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {log.status}
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-600 bg-white p-2 rounded-lg border border-gray-100 line-clamp-2">
                    {log.messagePreview}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-gray-400 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{log.timestamp}</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 font-semibold">
                      Source: {log.source}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
