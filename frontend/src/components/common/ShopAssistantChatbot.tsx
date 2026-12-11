import React, { useState, useRef, useEffect } from 'react';
import {
  Bot,
  X,
  Send,
  BookOpen,
  PanelRight,
  Minimize2,
  HelpCircle,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';

interface ChatMessage {
  id: number;
  sender: 'USER' | 'ASSISTANT';
  text: string;
  timestamp: string;
}

export const ShopAssistantChatbot: React.FC = () => {
  const { activeStore, user } = useAuthStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isDocked, setIsDocked] = useState(false);
  const [guideLang, setGuideLang] = useState<'EN' | 'HINGLISH'>('EN');

  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      sender: 'ASSISTANT',
      text: `Namaste! I am your ${activeStore.name} ERP Training Assistant. Ask me anything about POS Billing (Meter/Pcs), Customer & Supplier Khata, Staff PINs, or WhatsApp Payment Reminders.`,
      timestamp: 'Now',
    },
  ]);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const generateGuideAnswer = (question: string, lang: 'EN' | 'HINGLISH'): string => {
    const q = question.toLowerCase();
    const storeName = activeStore.name || 'your shop';
    const upi = activeStore.upiId || 'your UPI ID in Settings';

    if (q.includes('pos') || q.includes('bill') || q.includes('meter') || q.includes('split') || q.includes('gst')) {
      return lang === 'HINGLISH'
        ? `POS Billing Guide (${storeName}):\n1. F2 ya "POS Billing" par click karein.\n2. Barcode scan karein ya item search karein. Cut-piece kapde (METER) ke liye decimal qty (jaise 1.25 ya 2.40 mtr) dal sakte hain.\n3. Apparel GST (₹1,000 se kam par 5%, ₹1,000+ par 12%) auto calculate hota hai.\n4. F5 (Cash), F6 (UPI), ya F8 (Split Cash+UPI+Credit) dabakar bill finalize karein. F10 se bill Hold hota hai.`
        : `POS Billing Workflow (${storeName}):\n1. Press F2 or open "POS Billing".\n2. Scan barcode or search item. Cut-piece fabrics (METER) accept decimal quantities like 1.25 or 2.40 mtr, while garments use PCS.\n3. GST slabs (< ₹1,000 at 5%, ≥ ₹1,000 at 12%) apply automatically.\n4. Use F5 (Cash), F6 (UPI), or F8 (Split Payment) to settle via Cash + UPI + Khata Credit, or F10 to Hold Bill.`;
    }

    if (q.includes('khata') || q.includes('customer') || q.includes('supplier') || q.includes('udhaar')) {
      return lang === 'HINGLISH'
        ? `Manual Khata Kaise Banayein:\n1. Left sidebar me "Customers / Khata" kholein.\n2. Upar "+ Add Khata Account" button dabaye.\n3. Party Type chunein: Customer (Udhaar lena hai) ya Supplier (Mill/Wholesaler ko dena hai).\n4. Name, 10-digit WhatsApp mobile, City, Opening Due Balance (₹), aur Due Date bharein.\n5. Agar Opening Balance ₹0 se zyada hai to ledger entry automatic ban jayegi.`
        : `Manual Customer & Supplier Khata Setup:\n1. Open "Customers / Khata" from the left sidebar.\n2. Click "+ Add Khata Account" in the top bar.\n3. Choose Party Type (Customer Khata or Supplier Khata).\n4. Enter Firm/Party Name, 10-digit WhatsApp Mobile, City, Opening Due Balance (₹), Credit Limit, and Due Date.\n5. An opening ledger entry is created automatically if Opening Balance > ₹0.`;
    }

    if (q.includes('pin') || q.includes('staff') || q.includes('cashier') || q.includes('manager') || q.includes('role')) {
      return lang === 'HINGLISH'
        ? `Staff PINs & Roles Management:\n1. Top header me Shop Name button ya "Settings & Shortcuts" -> "Staff PINs & Session Lock" tab par jayein.\n2. Wahan se aap naye Counter Cashier ya Manager add kar sakte hain aur har kisi ka alag 4-digit PIN set kar sakte hain.\n3. Owner Master PIN bhi wahin se change hota hai.\n4. Permissions customize karne ke liye "Employees & Roles" page use karein.`
        : `Managing Staff PINs & Permissions:\n1. Click your Shop Name in the top header or go to Settings -> "Staff PINs & Session Lock".\n2. Add Counter Cashiers or Managers with individual 4-digit PINs, update PINs inline, or change the Owner Master PIN.\n3. To restrict or allow specific modules per role, open "Employees & Roles" and toggle permissions in the matrix.`;
    }

    if (q.includes('whatsapp') || q.includes('alert') || q.includes('reminder') || q.includes('upi')) {
      return lang === 'HINGLISH'
        ? `WhatsApp Payment Reminders:\n• Bulk/Queue ke liye "WhatsApp / Alerts" kholein — Left side par sirf pending due (> ₹0) wale Customers/Suppliers dikhenge aur Right side par live Communication Logs.\n• "Send All Filtered" se ek saath filtered dues par alerts log & dispatch karein.\n• Khata Ledger ke andar bhi har party row par aur Ledger Statement header me "Send WhatsApp Alert" button milta hai (Shop UPI: ${upi}).`
        : `Sending WhatsApp Payment Reminders:\n• Open "WhatsApp / Alerts": The left 50% lists only pending Customer/Supplier dues (balance > ₹0) with English, Hinglish, Overdue, and Supplier templates using UPI (${upi}).\n• Click "Send WhatsApp Alert" for single dispatch or "Send All Filtered" for bulk logging.\n• You can also click "Send WhatsApp Alert" directly inside Customers / Khata rows or the Ledger Statement header.`;
    }

    if (q.includes('cash') || q.includes('drawer') || q.includes('shift') || q.includes('expense')) {
      return lang === 'HINGLISH'
        ? `Cash Drawer & Shift Reconciliation:\n1. Shop banate waqt Opening Cash Drawer float set hota hai.\n2. "Cash Shift & Expenses" page par aaj ki Cash Sales, Khata Cash Received, Refunds, aur Cash Expenses track hote hain.\n3. Din ke end par Actual Cash count daal kar Shift Close/Reconcile karein.`
        : `Cash Drawer & Shift Management:\n1. Your opening cash float is initialized during shop creation.\n2. Open "Cash Shift & Expenses" to monitor live Cash Sales, Khata Cash Received, Refunds, and Cash Expenses.\n3. At closing, enter physical cash in drawer to reconcile any variance.`;
    }

    return lang === 'HINGLISH'
      ? `Namaste ${user?.fullName || 'Owner'}! Aap mujhse in topics par sawaal pooch sakte hain:\n• "POS bill aur meter stock kaise karein?"\n• "Customer ya Supplier Khata kaise add karein?"\n• "Cashier ka 4-digit PIN kaise set karein?"\n• "WhatsApp payment reminder kaise bhejein?"\n• "Cash drawer shift close kaise karein?"`
      : `Here is what I can help you with for ${storeName}:\n• POS Billing (barcode scan, meter/piece stock, GST slabs, split payment)\n• Manual Customer & Supplier Khata creation\n• Staff 4-digit PINs & Owner Master PIN setup\n• WhatsApp Khata Alert Center & Direct Ledger Composer\n• Cash drawer opening float & shift reconciliation`;
  };

  const handleSendQuestion = (customQuestion?: string) => {
    const qText = (customQuestion ?? chatInput).trim();
    if (!qText) return;

    const nowTime = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    const userMsg: ChatMessage = {
      id: Date.now(),
      sender: 'USER',
      text: qText,
      timestamp: nowTime,
    };

    const replyText = generateGuideAnswer(qText, guideLang);
    const botMsg: ChatMessage = {
      id: Date.now() + 1,
      sender: 'ASSISTANT',
      text: replyText,
      timestamp: nowTime,
    };

    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (!customQuestion) setChatInput('');
  };

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="fixed bottom-11 right-5 z-40 px-4 py-2.5 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 border border-blue-500 flex items-center gap-2 text-xs font-bold transition active:scale-95"
        title="Open Shop Owner AI Assistant (System Guide)"
      >
        <Bot className="w-4 h-4" />
        <span>AI Shop Guide</span>
      </button>
    );
  }

  return (
    <div
      className={`fixed z-40 bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden transition-all ${
        isDocked
          ? 'top-14 right-0 bottom-8 w-full sm:w-[400px] rounded-none border-l'
          : 'bottom-11 right-5 w-[calc(100vw-2.5rem)] sm:w-[410px] h-[520px] max-h-[80vh] rounded-2xl'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
            <Bot className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="text-xs font-extrabold leading-tight">Shop Owner AI Guide</div>
            <div className="text-[10px] text-slate-300 font-mono truncate max-w-[190px]">
              {activeStore.name}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setIsDocked(!isDocked)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
            title={isDocked ? 'Switch to Floating Window' : 'Dock to Right Side'}
          >
            {isDocked ? <Minimize2 className="w-3.5 h-3.5" /> : <PanelRight className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition"
            title="Minimize Assistant"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* System Guide & Training Subheader */}
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] flex-shrink-0">
        <span className="text-slate-600 font-bold flex items-center gap-1.5">
          <BookOpen className="w-3.5 h-3.5 text-blue-600" />
          <span>System Guide &amp; Training</span>
        </span>
        <div className="flex items-center gap-2">
          <HelpCircle className="w-3 h-3 text-slate-400 hidden sm:inline" />
          <div className="flex rounded-lg bg-slate-200 p-0.5 font-bold">
            <button
              type="button"
              onClick={() => setGuideLang('EN')}
              className={`px-2 py-0.5 rounded-md text-[10px] transition ${
                guideLang === 'EN' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setGuideLang('HINGLISH')}
              className={`px-2 py-0.5 rounded-md text-[10px] transition ${
                guideLang === 'HINGLISH' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
              }`}
            >
              Hinglish
            </button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50/50 text-xs">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex flex-col ${m.sender === 'USER' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[88%] px-3 py-2.5 rounded-2xl whitespace-pre-line leading-relaxed ${
                m.sender === 'USER'
                  ? 'bg-blue-600 text-white rounded-br-xs'
                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs shadow-2xs'
              }`}
            >
              {m.text}
            </div>
            <span className="text-[9px] text-slate-400 mt-1 px-1">{m.timestamp}</span>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>

      {/* Quick Training Chips */}
      <div className="px-3 py-2 border-t border-slate-100 bg-white flex gap-1.5 overflow-x-auto flex-shrink-0">
        {[
          { label: 'POS Billing & Meter', q: 'How to do POS billing with meter stock and split payment?' },
          { label: 'Add Khata', q: 'How to add manual Customer and Supplier Khata?' },
          { label: 'Staff PINs', q: 'How to add cashier and manage staff PINs?' },
          { label: 'WhatsApp Alerts', q: 'How to send WhatsApp payment reminders?' },
          { label: 'Cash Shift', q: 'How does cash drawer and shift closing work?' },
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => handleSendQuestion(chip.q)}
            className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 font-semibold text-[10px] whitespace-nowrap border border-slate-200 transition"
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendQuestion();
        }}
        className="p-2.5 border-t border-slate-200 bg-white flex items-center gap-2 flex-shrink-0"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={
            guideLang === 'HINGLISH'
              ? 'Apna sawaal poochein (POS, Khata, PIN)...'
              : 'Ask about POS, Khata, PINs, WhatsApp...'
          }
          className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
        />
        <button
          type="submit"
          className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition"
          title="Ask Assistant"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
