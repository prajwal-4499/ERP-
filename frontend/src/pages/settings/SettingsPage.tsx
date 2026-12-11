import React, { useState, useEffect } from 'react';
import {
  Settings,
  Keyboard,
  Store,
  Receipt,
  Percent,
  CheckCircle,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Printer,
  Save,
  Check,
  Plus,
  Building2,
  MapPin,
  Phone,
  Mail,
  Hash,
  FileText,
  CheckCircle2,
  QrCode,
  X,
  AlertCircle,
  ArrowRight,
  KeyRound,
  UserPlus,
  Trash2,
  LogOut,
  Users,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { useShortcutStore } from '../../stores/shortcutStore';
import { api } from '../../services/api';
import { StoreProfile, UserRole } from '../../types';
import { useFocusTrap } from '../../utils/useFocusTrap';

export const SettingsPage: React.FC = () => {
  const {
    user,
    activeStore,
    registeredStores,
    availableUsers,
    updateActiveStore,
    registerNewStore,
    switchActiveStore,
    addStaffUser,
    removeStaffUser,
    updateUserPin,
    updateOwnerMasterPin,
    logout,
  } = useAuthStore();
  const { shortcuts, updateShortcut, resetDefaults } = useShortcutStore();

  const [activeSubTab, setActiveSubTab] = useState<'SHORTCUTS' | 'STORE' | 'STAFF_ACCOUNT' | 'TAX' | 'POLICIES'>('STORE');

  // Listen to header shortcut event to open Shop Account / Staff PIN console
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.subTab) {
        setActiveSubTab(detail.subTab);
      }
    };
    window.addEventListener('erp:settings-subtab', handler);
    return () => window.removeEventListener('erp:settings-subtab', handler);
  }, []);
  const [editingShortcutId, setEditingShortcutId] = useState<string | null>(null);

  // Active Store Profile Form State
  const [storeName, setStoreName] = useState(activeStore.name);
  const [branch, setBranch] = useState(activeStore.branch || '');
  const [tagline, setTagline] = useState(activeStore.tagline || '');
  const [gstin, setGstin] = useState(activeStore.gstin);
  const [phone, setPhone] = useState(activeStore.phone);
  const [email, setEmail] = useState(activeStore.email || '');
  const [address, setAddress] = useState(activeStore.address);
  const [stateCode, setStateCode] = useState(activeStore.stateCode || '27');
  const [stateName, setStateName] = useState(activeStore.stateName || 'Maharashtra');
  const [pincode, setPincode] = useState(activeStore.pincode || '');
  const [upiId, setUpiId] = useState(activeStore.upiId || '');
  const [thermalFooter, setThermalFooter] = useState(activeStore.thermalFooter || '');
  const [storeSaveSuccess, setStoreSaveSuccess] = useState<string | null>(null);
  const [storeErrorMsg, setStoreErrorMsg] = useState<string | null>(null);
  const [newShopError, setNewShopError] = useState<string | null>(null);

  // Modal State for Registering Whole New Shop
  const [showRegisterShopModal, setShowRegisterShopModal] = useState(false);
  const registerShopModalRef = useFocusTrap<HTMLDivElement>({
    isOpen: showRegisterShopModal,
    onClose: () => {
      setShowRegisterShopModal(false);
      setNewShopError(null);
    },
  });
  const [newShopForm, setNewShopForm] = useState({
    name: '',
    branch: '',
    tagline: '',
    gstin: '',
    phone: '',
    email: '',
    address: '',
    stateCode: '27',
    stateName: 'Maharashtra',
    pincode: '',
    upiId: '',
    thermalFooter: 'Goods once sold can be exchanged within 7 days with bill. Thank you! Visit again.',
  });

  // System Policies & Hardware Printing
  const [blockNegativeStock, setBlockNegativeStock] = useState<boolean>(true);
  const [enableSplitPayment, setEnableSplitPayment] = useState<boolean>(true);
  const [thermalPrinterName, setThermalPrinterName] = useState<string>('');
  const [silentPrinting, setSilentPrinting] = useState<boolean>(true);
  const [storeStateCode, setStoreStateCode] = useState<string>('27');
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Tax rates
  const [gstRate, setGstRate] = useState<number>(5.0);
  const [cgstRate, setCgstRate] = useState<number>(2.5);
  const [sgstRate, setSgstRate] = useState<number>(2.5);

  // Staff PIN & Owner Master PIN Console state
  const [newOwnerPin, setNewOwnerPin] = useState<string>(activeStore.ownerPin || '1234');
  const [staffFullName, setStaffFullName] = useState('');
  const [staffMobile, setStaffMobile] = useState('');
  const [staffRole, setStaffRole] = useState<UserRole>('CASHIER');
  const [staffPin, setStaffPin] = useState('');
  const [editingPinUserId, setEditingPinUserId] = useState<number | null>(null);
  const [editingPinValue, setEditingPinValue] = useState<string>('');

  const storeStaffList = availableUsers.filter(
    (u) => u.storeId === activeStore.id || (!u.storeId && activeStore.id === 1)
  );

  // Sync state whenever active store changes
  useEffect(() => {
    setStoreName(activeStore.name);
    setBranch(activeStore.branch || '');
    setTagline(activeStore.tagline || '');
    setGstin(activeStore.gstin);
    setPhone(activeStore.phone);
    setEmail(activeStore.email || '');
    setAddress(activeStore.address);
    setStateCode(activeStore.stateCode || '27');
    setStateName(activeStore.stateName || 'Maharashtra');
    setPincode(activeStore.pincode || '');
    setUpiId(activeStore.upiId || '');
    setThermalFooter(activeStore.thermalFooter || '');
    setNewOwnerPin(activeStore.ownerPin || '1234');
  }, [activeStore]);

  useEffect(() => {
    api.getSettings().then((s) => {
      if (s) {
        if (s.blockNegativeStock !== undefined) setBlockNegativeStock(s.blockNegativeStock);
        setEnableSplitPayment(s.enableSplitPayment !== false);
        if (s.thermalPrinterName) setThermalPrinterName(s.thermalPrinterName);
        if (s.silentPrinting !== undefined) setSilentPrinting(s.silentPrinting);
        if (s.storeStateCode) setStoreStateCode(s.storeStateCode);
      }
    });
  }, []);

  const handleToggleSplitPayment = async (enabled: boolean) => {
    setEnableSplitPayment(enabled);
    await api.updateSettings({ enableSplitPayment: enabled });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSavePolicies = async () => {
    await api.updateSettings({
      blockNegativeStock,
      enableSplitPayment,
      thermalPrinterName,
      silentPrinting,
      storeStateCode,
    });
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2500);
  };

  const handleSaveStoreProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName.trim()) {
      setStoreErrorMsg('Store name cannot be empty.');
      return;
    }
    setStoreErrorMsg(null);

    updateActiveStore({
      name: storeName.trim(),
      branch: branch.trim(),
      tagline: tagline.trim(),
      gstin: gstin.trim().toUpperCase(),
      phone: phone.trim(),
      email: email.trim(),
      address: address.trim(),
      stateCode: stateCode.trim(),
      stateName: stateName.trim(),
      pincode: pincode.trim(),
      upiId: upiId.trim(),
      thermalFooter: thermalFooter.trim(),
    });

    api.addAuditLog(
      'SHOP_PROFILE_UPDATE',
      'SETTINGS',
      String(activeStore.id),
      `Updated active shop identity: ${storeName} (${branch})`,
      'SETTINGS_PAGE'
    );

    setStoreSaveSuccess('Store identity and receipt header updated successfully!');
    setTimeout(() => setStoreSaveSuccess(null), 3000);
  };

  const handleRegisterNewShop = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShopForm.name.trim()) {
      setNewShopError('Please enter a business or shop trade name.');
      return;
    }
    setNewShopError(null);

    // Auto extract state code from GSTIN if 15 chars provided
    let extractedStateCode = newShopForm.stateCode || '27';
    if (newShopForm.gstin.trim().length >= 2) {
      const prefix = newShopForm.gstin.trim().slice(0, 2);
      if (/^\d{2}$/.test(prefix)) extractedStateCode = prefix;
    }

    const registered = registerNewStore({
      name: newShopForm.name.trim(),
      branch: newShopForm.branch.trim() || 'Main Branch',
      tagline: newShopForm.tagline.trim(),
      gstin: newShopForm.gstin.trim().toUpperCase() || '27AABCU9603R1ZM',
      phone: newShopForm.phone.trim(),
      email: newShopForm.email.trim(),
      address: newShopForm.address.trim(),
      stateCode: extractedStateCode,
      stateName: newShopForm.stateName.trim() || 'Maharashtra',
      pincode: newShopForm.pincode.trim(),
      upiId: newShopForm.upiId.trim() || (newShopForm.phone.trim() ? `${newShopForm.phone.trim()}@upi` : ''),
      thermalFooter: newShopForm.thermalFooter.trim(),
    });

    api.addAuditLog(
      'SHOP_REGISTRATION',
      'SETTINGS',
      String(registered.id),
      `Registered whole new shop: ${registered.name} (${registered.branch})`,
      'SHOP_ONBOARDING'
    );

    setShowRegisterShopModal(false);
    setNewShopForm({
      name: '',
      branch: '',
      tagline: '',
      gstin: '',
      phone: '',
      email: '',
      address: '',
      stateCode: '27',
      stateName: 'Maharashtra',
      pincode: '',
      upiId: '',
      thermalFooter: 'Goods once sold can be exchanged within 7 days with bill. Thank you! Visit again.',
    });

    setStoreSaveSuccess(`New shop "${registered.name}" registered and activated as the primary billing store!`);
    setTimeout(() => setStoreSaveSuccess(null), 4000);
  };

  const handleAddStaffMember = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = staffPin.replace(/\D/g, '');
    if (!staffFullName.trim() || !staffMobile.trim()) {
      setStoreErrorMsg('Please enter staff name and mobile number.');
      return;
    }
    if (cleanPin.length !== 4) {
      setStoreErrorMsg('Staff login PIN must be 4 digits.');
      return;
    }
    setStoreErrorMsg(null);
    const created = addStaffUser({
      fullName: staffFullName.trim(),
      mobile: staffMobile.trim(),
      role: staffRole,
      pin: cleanPin,
      storeId: activeStore.id,
    });
    api.addAuditLog(
      'STAFF_ADDED',
      'SECURITY',
      String(created.id),
      `Added ${created.role} "${created.fullName}" with 4-digit PIN to ${activeStore.name}`,
      'SETTINGS_CONSOLE'
    );
    setStaffFullName('');
    setStaffMobile('');
    setStaffPin('');
    setStoreSaveSuccess(`Added ${created.fullName} (${created.role}) to ${activeStore.name}!`);
    setTimeout(() => setStoreSaveSuccess(null), 3500);
  };

  const handleUpdateMasterPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = newOwnerPin.replace(/\D/g, '');
    if (cleanPin.length !== 4) {
      setStoreErrorMsg('Owner Master PIN must be exactly 4 digits.');
      return;
    }
    setStoreErrorMsg(null);
    updateOwnerMasterPin(cleanPin);
    api.addAuditLog(
      'OWNER_PIN_CHANGED',
      'SECURITY',
      String(activeStore.id),
      `Updated Owner Master PIN for ${activeStore.name}`,
      'MASTER_PIN_CHANGE'
    );
    setStoreSaveSuccess('Owner Master PIN updated successfully!');
    setTimeout(() => setStoreSaveSuccess(null), 3500);
  };

  const handleKeyCapture = (id: string, e: React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (['Control', 'Alt', 'Shift', 'Meta'].includes(e.key)) {
      return;
    }
    let combo = '';
    if (e.ctrlKey) combo += 'Ctrl+';
    if (e.altKey) combo += 'Alt+';
    if (e.shiftKey) combo += 'Shift+';
    const normalizedKey =
      e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toUpperCase() : e.key;
    combo += normalizedKey;
    updateShortcut(id, combo);
    setEditingShortcutId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            System &amp; Keyboard Shortcut Settings
          </h2>
          <p className="text-xs text-gray-500 font-medium">
            Configure store identity, shop registration, POS keyboard shortcuts, GST taxes and invoice numbering
          </p>
        </div>

        {activeSubTab === 'STORE' && (
          <button
            type="button"
            onClick={() => setShowRegisterShopModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20 transition active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Register Whole New Shop / Branch</span>
          </button>
        )}
      </div>

      {storeErrorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" strokeWidth={1.75} />
            <span>{storeErrorMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setStoreErrorMsg(null)}
            className="p-0.5 text-rose-500 hover:text-rose-700"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {storeSaveSuccess && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{storeSaveSuccess}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200 pb-2 text-xs">
        <button
          onClick={() => setActiveSubTab('SHORTCUTS')}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold transition ${
            activeSubTab === 'SHORTCUTS'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <Keyboard className="w-4 h-4" />
          <span>Keyboard Shortcuts (F2–F10)</span>
        </button>
        <button
          onClick={() => setActiveSubTab('STORE')}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold transition ${
            activeSubTab === 'STORE'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <Store className="w-4 h-4" />
          <span>Shop Registration &amp; Receipt Profile</span>
        </button>
        <button
          onClick={() => setActiveSubTab('STAFF_ACCOUNT')}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold transition ${
            activeSubTab === 'STAFF_ACCOUNT'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <KeyRound className="w-4 h-4" />
          <span>Staff PINs &amp; Session Lock</span>
        </button>
        <button
          onClick={() => setActiveSubTab('TAX')}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold transition ${
            activeSubTab === 'TAX'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <Percent className="w-4 h-4" />
          <span>Apparel GST Tax Engine</span>
        </button>
        <button
          onClick={() => setActiveSubTab('POLICIES')}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-bold transition ${
            activeSubTab === 'POLICIES'
              ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
              : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Guardrails &amp; Thermal Printing</span>
        </button>
      </div>

      {/* KEYBOARD SHORTCUTS TAB */}
      {activeSubTab === 'SHORTCUTS' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4 max-w-3xl">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-bold text-sm text-gray-900">Configurable Function Key Bindings</h3>
              <p className="text-[11px] text-gray-500">
                Click any key combination to rebind a hotkey on your physical keyboard
              </p>
            </div>
            <button
              onClick={() => resetDefaults()}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-800 font-bold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
          </div>

          <div className="space-y-2">
            {shortcuts.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between p-3 rounded-xl bg-gray-50 border border-gray-100 hover:border-gray-300 transition"
              >
                <div>
                  <div className="font-bold text-xs text-gray-900">{s.label}</div>
                  <div className="text-[10px] text-gray-400 font-mono">{s.description}</div>
                </div>

                {editingShortcutId === s.id ? (
                  <input
                    type="text"
                    autoFocus
                    readOnly
                    data-shortcut-recorder="true"
                    placeholder="Press keys..."
                    onKeyDown={(e) => handleKeyCapture(s.id, e)}
                    onBlur={() => setEditingShortcutId(null)}
                    className="px-3 py-1 rounded-lg bg-blue-50 border border-blue-400 text-blue-700 font-mono font-bold text-xs text-center w-32 focus:outline-none ring-2 ring-blue-200 animate-pulse"
                  />
                ) : (
                  <button
                    onClick={() => setEditingShortcutId(s.id)}
                    className="px-3 py-1 rounded-lg bg-white border border-gray-300 hover:border-blue-400 text-gray-800 font-mono font-extrabold text-xs shadow-2xs transition"
                  >
                    {s.keyCombo}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* STORE IDENTITY & SHOP REGISTRATION TAB */}
      {activeSubTab === 'STORE' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Active Store Edit Form (8 cols) */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Active Shop Identity &amp; Receipt Header</h3>
                  <p className="text-[11px] text-gray-500">
                    Live details printed on 80mm ESC/POS thermal slips, A4 invoices, and WhatsApp messages
                  </p>
                </div>
              </div>

              <span className="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                Active Store ID: #{activeStore.id}
              </span>
            </div>

            <form onSubmit={handleSaveStoreProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Store / Business Name *</label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="e.g. Shravani Collection"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-bold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Branch / Location Name *</label>
                  <input
                    type="text"
                    required
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    placeholder="e.g. Pargaon (Mangrul)"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Business Tagline / Subtitle (Optional)</label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. &amp; New SK Telors • Complete Garments &amp; Tailoring"
                  className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">GSTIN Number (15 Digits) *</label>
                  <input
                    type="text"
                    required
                    value={gstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      setGstin(val);
                      if (val.length >= 2 && /^\d{2}$/.test(val.slice(0, 2))) {
                        setStateCode(val.slice(0, 2));
                      }
                    }}
                    placeholder="27AABCU9603R1ZM"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-bold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Contact Phone / Mobile *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="8999308582"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Support Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="shop@example.com"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-gray-700 font-bold mb-1">Store Address (Printed on Bills) *</label>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Pargaon (Mangrul), Taluka Kavathe Mahankal, Sangli"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Pincode</label>
                  <input
                    type="text"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="416410"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">State Code (GST Tax Split) *</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      placeholder="27"
                      className="w-20 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-bold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                    />
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Maharashtra"
                      className="flex-1 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">UPI ID for POS QR Payments</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="8999308582@ybl"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Thermal Receipt Policy &amp; Terms</label>
                <textarea
                  rows={2}
                  value={thermalFooter}
                  onChange={(e) => setThermalFooter(e.target.value)}
                  placeholder="Goods once sold can be exchanged within 7 days with bill. Thank you! Visit again."
                  className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="pt-2 flex items-center justify-between">
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20 transition active:scale-95"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Active Store Profile</span>
                </button>

                <p className="text-[11px] text-gray-400 font-medium">
                  Persists to local database, bill layouts &amp; sidebar instantly.
                </p>
              </div>
            </form>
          </div>

          {/* Right Column: Registered Outlets & Branches (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Store className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-gray-900">Registered Shops</h3>
                    <p className="text-[11px] text-gray-500">Multi-branch network</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRegisterShopModal(true)}
                  className="p-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-600 transition"
                  title="Register another shop"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {registeredStores.map((st) => {
                  const isActive = activeStore.id === st.id;
                  return (
                    <div
                      key={st.id}
                      className={`p-3.5 rounded-xl border space-y-2 transition ${
                        isActive
                          ? 'bg-blue-50/70 border-blue-300 ring-2 ring-blue-100 shadow-2xs'
                          : 'bg-gray-50 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="font-bold text-sm text-gray-900 leading-snug">
                          {st.name}
                        </div>
                        {isActive ? (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-extrabold font-mono">
                            ACTIVE NOW
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              switchActiveStore(st.id);
                              setStoreSaveSuccess(`Switched active terminal shop to ${st.name}!`);
                              setTimeout(() => setStoreSaveSuccess(null), 3000);
                            }}
                            className="text-[10px] px-2 py-0.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 font-bold text-blue-600 shadow-2xs transition"
                          >
                            Switch ↵
                          </button>
                        )}
                      </div>

                      <div className="text-xs text-gray-600 font-medium flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span className="truncate">{st.branch} • {st.address}</span>
                      </div>

                      <div className="text-[11px] text-gray-500 font-mono flex items-center justify-between pt-1 border-t border-gray-100">
                        <span>GSTIN: {st.gstin}</span>
                        <span>Ph: {st.phone}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setShowRegisterShopModal(true)}
                className="w-full py-2.5 rounded-xl bg-gray-50 hover:bg-gray-100 border border-dashed border-gray-300 text-xs font-bold text-gray-700 transition flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4 text-blue-600" />
                <span>+ Register New Shop / Outlet</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STAFF ACCOUNTS, PINs & SHOP SESSION MANAGEMENT TAB */}
      {activeSubTab === 'STAFF_ACCOUNT' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Add Staff & List Cashiers/Managers (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">
                    Add Counter Cashier / Manager ({activeStore.name})
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Provision individual 4-digit terminal login PINs for store staff
                  </p>
                </div>
              </div>

              <form onSubmit={handleAddStaffMember} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Staff Full Name *</label>
                  <input
                    type="text"
                    required
                    value={staffFullName}
                    onChange={(e) => setStaffFullName(e.target.value)}
                    placeholder="e.g. Rohan Deshpande"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={staffMobile}
                    onChange={(e) => setStaffMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="98XXXXXXXX"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 font-mono text-gray-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Staff Role</label>
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value as UserRole)}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none"
                  >
                    <option value="CASHIER">Counter Cashier</option>
                    <option value="MANAGER">Store Manager</option>
                    <option value="ACCOUNTANT">Accountant</option>
                    <option value="TAILOR">Tailor Master</option>
                    <option value="INVENTORY_MANAGER">Inventory Manager</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-gray-700 mb-1">4-Digit Login PIN *</label>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    maxLength={4}
                    value={staffPin}
                    onChange={(e) => setStaffPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="4 digits (e.g. 2580)"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 font-mono font-bold text-gray-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2 flex justify-end pt-1">
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Add Staff Terminal Account</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-sm text-gray-900">
                    Active Staff &amp; Login PINs ({storeStaffList.length})
                  </h3>
                </div>
              </div>

              <div className="space-y-2.5">
                {storeStaffList.map((staff) => {
                  const isSelf = user?.id === staff.id;
                  const isEditing = editingPinUserId === staff.id;
                  return (
                    <div
                      key={staff.id}
                      className="p-3.5 rounded-xl bg-gray-50 border border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <div className="font-bold text-gray-900 flex items-center gap-2">
                          <span>{staff.fullName}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            {staff.role}
                          </span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono mt-0.5">
                          @{staff.username} • Mobile: {staff.mobile} • PIN:{' '}
                          <span className="text-gray-800 font-bold">
                            {staff.pin ? '••••' : '1234'}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={4}
                              value={editingPinValue}
                              onChange={(e) =>
                                setEditingPinValue(e.target.value.replace(/\D/g, '').slice(0, 4))
                              }
                              placeholder="New PIN"
                              className="w-20 px-2 py-1 rounded-lg bg-white border border-blue-400 font-mono font-bold text-xs text-center"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                if (editingPinValue.length === 4) {
                                  updateUserPin(staff.id, editingPinValue);
                                  setEditingPinUserId(null);
                                  setEditingPinValue('');
                                  setStoreSaveSuccess(`Updated 4-digit PIN for ${staff.fullName}.`);
                                  setTimeout(() => setStoreSaveSuccess(null), 3000);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPinUserId(null)}
                              className="px-2 py-1 rounded-lg bg-gray-200 text-gray-700 font-bold text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPinUserId(staff.id);
                              setEditingPinValue(staff.pin || '1234');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 font-bold text-[11px]"
                          >
                            Change PIN
                          </button>
                        )}

                        {!isSelf && staff.role !== 'OWNER' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Remove staff account "${staff.fullName}"?`)) {
                                removeStaffUser(staff.id);
                                setStoreSaveSuccess(`Removed ${staff.fullName} from store terminals.`);
                                setTimeout(() => setStoreSaveSuccess(null), 3000);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition"
                            title="Remove staff member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Owner Master PIN & Shop Session Controls (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Owner Master PIN</h3>
                  <p className="text-[11px] text-gray-500">
                    Controls Owner login and sensitive invoice/stock override approvals
                  </p>
                </div>
              </div>

              <form onSubmit={handleUpdateMasterPin} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    4-Digit Owner Master PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={newOwnerPin}
                    onChange={(e) => setNewOwnerPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 font-mono font-bold text-sm tracking-[0.35em] text-gray-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-xs transition"
                >
                  Update Owner Master PIN
                </button>
              </form>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-4 text-xs">
              <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Store className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-gray-900">Shop Session &amp; Workspace Switch</h3>
                  <p className="text-[11px] text-gray-500">
                    Switch active registered shop or lock the terminal gate
                  </p>
                </div>
              </div>

              <div>
                <label className="block font-bold text-gray-700 mb-1">Active Shop Workspace</label>
                <select
                  value={activeStore.id}
                  onChange={(e) => {
                    switchActiveStore(Number(e.target.value));
                    setStoreSaveSuccess('Switched active shop workspace!');
                    setTimeout(() => setStoreSaveSuccess(null), 3000);
                  }}
                  className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 font-semibold text-gray-900"
                >
                  {registeredStores.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} ({st.city || st.branch})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Lock shop session and return to Single-Shop Login Gate?')) {
                    logout();
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" />
                <span>Lock Terminal / Switch Shop Session</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAX CONFIGURATION TAB */}
      {activeSubTab === 'TAX' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-5 max-w-2xl">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <Percent className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">GST Tax Behavior Configuration</h3>
              <p className="text-[11px] text-gray-500">Default tax splits applied across retail invoices</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-xs">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Standard GST Rate (%)</label>
              <input
                type="number"
                value={gstRate}
                onChange={(e) => setGstRate(Number(e.target.value) || 0)}
                className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-extrabold text-sm focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1">CGST Share (%)</label>
              <input
                type="number"
                value={cgstRate}
                onChange={(e) => setCgstRate(Number(e.target.value) || 0)}
                className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>
            <div>
              <label className="block text-gray-700 font-semibold mb-1">SGST Share (%)</label>
              <input
                type="number"
                value={sgstRate}
                onChange={(e) => setSgstRate(Number(e.target.value) || 0)}
                className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-semibold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
              />
            </div>
          </div>

          <p className="text-xs text-gray-500 leading-relaxed">
            All prices computed in POS billing automatically apply this tax breakdown on retail invoices and GST reports.
          </p>
        </div>
      )}

      {/* POLICIES & HARDWARE PRINTING TAB */}
      {activeSubTab === 'POLICIES' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm space-y-6 max-w-2xl">
          <div className="flex items-center gap-2 pb-3 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-gray-900">Inventory Guardrails &amp; Thermal Printing</h3>
              <p className="text-[11px] text-gray-500">Configure POS checkout constraints, ESC/POS hardware &amp; GST origin</p>
            </div>
          </div>

          <div className="space-y-5 text-xs">
            {/* Guardrail 1: Block Negative Stock */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-bold text-gray-900 flex items-center gap-2">
                  <span>Block Negative Stock in POS Checkout</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      blockNegativeStock ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {blockNegativeStock ? 'ENFORCED' : 'DISABLED'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  When enabled, cashier cannot add out-of-stock garments to the cart or checkout with negative inventory.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={blockNegativeStock}
                  onChange={(e) => setBlockNegativeStock(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
            </div>

            {/* Guardrail 2: Enable / Disable Split Payment Mode */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="font-bold text-gray-900 flex items-center gap-2">
                  <span>POS Split Payment Feature (F8)</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      enableSplitPayment ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {enableSplitPayment ? 'ENABLED' : 'DISABLED'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Allow cashiers to split an invoice across Cash, UPI, Card, Cheque, and Khata Credit. Turn off to hide the Split button and disable F8.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleToggleSplitPayment(!enableSplitPayment)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    enableSplitPayment
                      ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                  }`}
                >
                  {enableSplitPayment ? 'Disable Split' : 'Enable Split'}
                </button>
              </div>
            </div>

            {/* Hardware: Silent Thermal Printing */}
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="font-bold text-gray-900 flex items-center gap-2">
                  <span>Silent ESC/POS Direct Receipt Printing</span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold ${
                      silentPrinting ? 'bg-blue-100 text-blue-800' : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    {silentPrinting ? 'SILENT' : 'PREVIEW'}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">
                  Directly dispatch 80mm ESC/POS thermal receipts to receipt printer without opening system print dialog.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={silentPrinting}
                  onChange={(e) => setSilentPrinting(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
              </label>
            </div>

            {/* Printer Device Name */}
            <div>
              <label className="block text-gray-700 font-semibold mb-1">
                Designated Thermal Receipt Printer Device Name
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. POS-80C, EPSON TM-T82, or leave blank for default system printer"
                  value={thermalPrinterName}
                  onChange={(e) => setThermalPrinterName(e.target.value)}
                  className="flex-1 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono focus:bg-white focus:border-blue-600 focus:outline-none"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                Electron desktop shell will silently target this device name via contextBridge IPC.
              </p>
            </div>

            {/* GST Store State Code */}
            <div>
              <label className="block text-gray-700 font-semibold mb-1">
                Store GST State Code (for Intra/Inter-state Apparel Tax Split)
              </label>
              <input
                type="text"
                placeholder="27 (Maharashtra)"
                value={storeStateCode}
                onChange={(e) => setStoreStateCode(e.target.value)}
                className="w-32 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-bold focus:bg-white focus:border-blue-600 focus:outline-none"
              />
              <p className="text-[10px] text-gray-400 mt-1">
                State Code 27 splits apparel GST into 2.5% CGST + 2.5% SGST (&lt;₹1000) or 6% CGST + 6% SGST (&gt;=₹1000). Other states apply IGST.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={handleSavePolicies}
                className="flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm shadow-blue-600/20 transition active:scale-95"
              >
                <Save className="w-4 h-4" />
                <span>Save Guardrails &amp; Policies</span>
              </button>
              {saveSuccess && (
                <span className="text-emerald-700 font-bold text-xs flex items-center gap-1 animate-in fade-in">
                  <Check className="w-4 h-4" /> Preferences saved successfully!
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: REGISTER WHOLE NEW SHOP / OUTLET */}
      {showRegisterShopModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div ref={registerShopModalRef} className="bg-white rounded-3xl border border-gray-200 shadow-2xl w-full max-w-xl overflow-hidden p-6 space-y-5">
            {newShopError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" strokeWidth={1.75} />
                  <span>{newShopError}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setNewShopError(null)}
                  className="p-0.5 text-rose-500 hover:text-rose-700"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-base text-gray-900">Register Whole New Shop / Outlet</h2>
                  <p className="text-xs text-gray-500">
                    Create a new store profile for thermal receipts, GST billing, and terminal branding
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowRegisterShopModal(false)}
                className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRegisterNewShop} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">Business / Shop Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mahalaxmi Silk &amp; Cloth Stores"
                    value={newShopForm.name}
                    onChange={(e) => setNewShopForm({ ...newShopForm, name: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-bold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Branch / Market Location *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kolhapur Main Market"
                    value={newShopForm.branch}
                    onChange={(e) => setNewShopForm({ ...newShopForm, branch: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Specialization / Tagline</label>
                <input
                  type="text"
                  placeholder="e.g. The Complete Family Clothing &amp; Tailoring Hub"
                  value={newShopForm.tagline}
                  onChange={(e) => setNewShopForm({ ...newShopForm, tagline: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">GSTIN Number (15 Digits) *</label>
                  <input
                    type="text"
                    required
                    placeholder="27AABCU9603R1ZM"
                    value={newShopForm.gstin}
                    onChange={(e) => {
                      const val = e.target.value.toUpperCase();
                      let detectedCode = newShopForm.stateCode;
                      if (val.length >= 2 && /^\d{2}$/.test(val.slice(0, 2))) {
                        detectedCode = val.slice(0, 2);
                      }
                      setNewShopForm({ ...newShopForm, gstin: val, stateCode: detectedCode });
                    }}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-bold focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-bold mb-1">Contact Phone / Mobile *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 9822012345"
                    value={newShopForm.phone}
                    onChange={(e) => setNewShopForm({ ...newShopForm, phone: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Store Email</label>
                  <input
                    type="email"
                    placeholder="branch@clothshop.com"
                    value={newShopForm.email}
                    onChange={(e) => setNewShopForm({ ...newShopForm, email: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-gray-700 font-bold mb-1">Full Shop Address *</label>
                  <input
                    type="text"
                    required
                    placeholder="Shop No. 4, Textile Market, Kolhapur"
                    value={newShopForm.address}
                    onChange={(e) => setNewShopForm({ ...newShopForm, address: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">Pincode</label>
                  <input
                    type="text"
                    placeholder="416002"
                    value={newShopForm.pincode}
                    onChange={(e) => setNewShopForm({ ...newShopForm, pincode: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-700 font-bold mb-1">State Code (For GST Split)</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newShopForm.stateCode}
                      onChange={(e) => setNewShopForm({ ...newShopForm, stateCode: e.target.value })}
                      placeholder="27"
                      className="w-20 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono font-bold focus:bg-white"
                    />
                    <input
                      type="text"
                      value={newShopForm.stateName}
                      onChange={(e) => setNewShopForm({ ...newShopForm, stateName: e.target.value })}
                      placeholder="Maharashtra"
                      className="flex-1 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-medium focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-700 font-semibold mb-1">UPI ID for POS QR Payments</label>
                  <input
                    type="text"
                    placeholder="shopname@upi"
                    value={newShopForm.upiId}
                    onChange={(e) => setNewShopForm({ ...newShopForm, upiId: e.target.value })}
                    className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 font-mono focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-1">Thermal Receipt Footer Policy Note</label>
                <textarea
                  rows={2}
                  value={newShopForm.thermalFooter}
                  onChange={(e) => setNewShopForm({ ...newShopForm, thermalFooter: e.target.value })}
                  className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-blue-600"
                />
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setShowRegisterShopModal(false)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-gray-100 text-xs font-bold text-gray-700 border border-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20 transition active:scale-95"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Complete Registration &amp; Activate Shop</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SettingsPage;
