import React, { useState, useMemo } from 'react';
import {
  Shirt,
  Lock,
  KeyRound,
  Store,
  AlertCircle,
  Play,
  PlusCircle,
  UserCheck,
  Building2,
  Phone,
  MapPin,
  Wallet,
  QrCode,
  ShieldCheck,
} from 'lucide-react';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';
import { User } from '../../types';

interface LoginPageProps {
  onLoginSuccess?: (user: User) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const {
    availableUsers,
    login,
    activeStore,
    registeredStores,
    switchActiveStore,
    registerNewStore,
    launchDemoShop,
  } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'LOGIN' | 'CREATE_SHOP'>('LOGIN');

  // Tab 1: Shop Login State
  const [selectedStoreId, setSelectedStoreId] = useState<number>(activeStore.id);
  const [identifierInput, setIdentifierInput] = useState<string>('');
  const [pinInput, setPinInput] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Tab 2: Create New Shop State
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [upiId, setUpiId] = useState('');
  const [masterPin, setMasterPin] = useState('');
  const [openingCash, setOpeningCash] = useState<string>('5000');

  const selectedStore = useMemo(
    () => registeredStores.find((s) => s.id === selectedStoreId) || activeStore,
    [registeredStores, selectedStoreId, activeStore]
  );

  // Users belonging to selected shop workspace (storeId matches or default storeId=1)
  const storeStaff = useMemo(() => {
    const matched = availableUsers.filter(
      (u) => u.storeId === selectedStore.id || (!u.storeId && selectedStore.id === 1)
    );
    return matched.length > 0 ? matched : availableUsers;
  }, [availableUsers, selectedStore.id]);

  const handleSelectWorkspace = (storeId: number) => {
    setSelectedStoreId(storeId);
    switchActiveStore(storeId);
    setErrorMessage(null);
    setIdentifierInput('');
    setPinInput('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanIdentifier = identifierInput.trim();
    const cleanPin = pinInput.replace(/\D/g, '');

    if (!cleanIdentifier) {
      setErrorMessage('Enter Owner Mobile Number or Staff Username.');
      return;
    }
    if (cleanPin.length !== 4) {
      setErrorMessage('Enter your 4-digit Access PIN.');
      return;
    }

    setIsSubmitting(true);
    try {
      const normalizedQuery = cleanIdentifier.toLowerCase();
      const digitsQuery = cleanIdentifier.replace(/\D/g, '');

      const matchedUser = storeStaff.find((u) => {
        const uMobile = (u.mobile || '').replace(/\D/g, '');
        return (
          u.username.toLowerCase() === normalizedQuery ||
          u.fullName.toLowerCase() === normalizedQuery ||
          (digitsQuery.length >= 6 && uMobile.endsWith(digitsQuery.slice(-10)))
        );
      });

      if (!matchedUser) {
        setErrorMessage(
          `No staff or owner account matched "${cleanIdentifier}" in ${selectedStore.name}. Check mobile/username or select quick staff chip below.`
        );
        setIsSubmitting(false);
        return;
      }

      const expectedPin =
        matchedUser.pin ||
        (matchedUser.role === 'OWNER' ? selectedStore.ownerPin || '1234' : '1234');

      if (cleanPin !== expectedPin) {
        setErrorMessage('Incorrect 4-digit Access PIN. Please verify and try again.');
        setIsSubmitting(false);
        return;
      }

      switchActiveStore(selectedStore.id);
      const token = `jwt-${selectedStore.id}-${matchedUser.username}-${Date.now()}`;
      login(matchedUser, token);

      api.addAuditLog(
        'USER_LOGIN',
        'SECURITY',
        String(matchedUser.id),
        `${matchedUser.fullName} (${matchedUser.role}) logged into ${selectedStore.name}`,
        'PIN_LOGIN',
        undefined,
        `Store: ${selectedStore.name}`
      );

      onLoginSuccess?.(matchedUser);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateShopSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanPhone = mobileNumber.replace(/\D/g, '').slice(-10);
    const cleanPin = masterPin.replace(/\D/g, '');

    if (!shopName.trim() || !ownerName.trim() || cleanPhone.length < 10 || !city.trim()) {
      setErrorMessage('Please fill Shop Name, Owner Name, 10-digit Mobile Number, and City.');
      return;
    }
    if (cleanPin.length !== 4) {
      setErrorMessage('Owner Master PIN must be exactly 4 digits.');
      return;
    }

    setIsSubmitting(true);
    try {
      const cleanGstin = gstin.trim().toUpperCase();
      const stateCode =
        cleanGstin.length >= 2 && /^\d{2}$/.test(cleanGstin.slice(0, 2))
          ? cleanGstin.slice(0, 2)
          : '27';

      const createdStore = registerNewStore({
        name: shopName.trim(),
        ownerName: ownerName.trim(),
        branch: `${city.trim()} Main`,
        city: city.trim(),
        tagline: 'Textile & Garment Store',
        gstin: cleanGstin || 'UNREGISTERED',
        phone: cleanPhone,
        email: '',
        address: `${city.trim()} Market`,
        stateCode,
        stateName: stateCode === '24' ? 'Gujarat' : 'Maharashtra',
        upiId: upiId.trim() || `${cleanPhone}@upi`,
        ownerPin: cleanPin,
        openingCash: Number(openingCash) || 0,
        thermalFooter: 'Thank you for shopping with us! Goods once sold can be exchanged within 7 days.',
      });

      await api.resetCashShiftOpeningFloat(
        Number(openingCash) || 0,
        ownerName.trim(),
        `${city.trim()} Main`
      );

      const newOwner = useAuthStore
        .getState()
        .availableUsers.find((u) => u.storeId === createdStore.id && u.role === 'OWNER');

      if (newOwner) {
        login(newOwner, `jwt-new-shop-${createdStore.id}-${Date.now()}`);
        api.addAuditLog(
          'SHOP_REGISTRATION',
          'SETTINGS',
          String(createdStore.id),
          `Registered new shop "${createdStore.name}" (${createdStore.city}) with opening cash float ₹${(Number(openingCash) || 0).toLocaleString('en-IN')}`,
          'ONBOARDING_GATE'
        );
        onLoginSuccess?.(newOwner);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to register new shop.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLaunchDemoShop = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const { owner } = launchDemoShop();
      await api.loadDemoShreejiData();
      onLoginSuccess?.(owner);
    } catch (err: any) {
      setErrorMessage(err?.message || 'Failed to launch Shreeji Textiles demo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-slate-900 flex items-center justify-center p-4 sm:p-6 font-sans select-none">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Panel: Store Identity & 1-Click Demo Action */}
        <div className="md:col-span-5 bg-slate-800 text-slate-100 p-7 flex flex-col justify-between border-r border-slate-700">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm">
                <Shirt className="w-6 h-6" />
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-blue-300">
                  Cloth Shop ERP &amp; POS
                </div>
                <h1 className="text-lg font-extrabold text-white leading-tight">
                  Single-Shop Terminal Gate
                </h1>
              </div>
            </div>

            {/* Active Workspace Card */}
            <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-700 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Selected Workspace
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                  READY
                </span>
              </div>
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Store className="w-4 h-4 text-blue-400 flex-shrink-0" />
                <span className="truncate">{selectedStore.name}</span>
              </div>
              <div className="text-[11px] text-slate-300 space-y-1 pt-1 border-t border-slate-800">
                <div>
                  Location: <span className="font-medium text-white">{selectedStore.city || selectedStore.branch}</span>
                </div>
                <div className="font-mono">
                  GSTIN: <span className="text-slate-200">{selectedStore.gstin || 'Unregistered'}</span>
                </div>
                <div className="font-mono">
                  UPI: <span className="text-emerald-300">{selectedStore.upiId || 'Not Configured'}</span>
                </div>
              </div>
            </div>

            {/* Quick Staff Credentials Helper for Selected Shop */}
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Staff Terminals in {selectedStore.name} (Click to Prefill)
              </div>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                {storeStaff.slice(0, 5).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setActiveTab('LOGIN');
                      setIdentifierInput(u.mobile || u.username);
                      setErrorMessage(null);
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-900/50 hover:bg-slate-700/80 border border-slate-700/80 text-left flex items-center justify-between transition text-xs"
                  >
                    <div className="truncate pr-2">
                      <span className="font-semibold text-white">{u.fullName}</span>
                      <span className="text-slate-400 font-mono ml-1.5 text-[10px]">
                        ({u.mobile || u.username})
                      </span>
                    </div>
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-blue-300 font-mono text-[9px] font-bold border border-slate-700 flex-shrink-0">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-slate-400">
                Default demo PIN: <span className="font-mono text-slate-200 font-bold">1234</span> (or configured staff PIN)
              </p>
            </div>
          </div>

          {/* 1-Click Demo Shop Button */}
          <div className="pt-5 mt-5 border-t border-slate-700 space-y-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleLaunchDemoShop}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition active:scale-[0.99] disabled:opacity-60"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Launch Demo Shop (Shreeji Textiles)</span>
            </button>
            <p className="text-[10px] text-slate-400 text-center">
              Loads Shreeji Textiles with sample Customer &amp; Supplier Khata dues and WhatsApp logs.
            </p>
          </div>
        </div>

        {/* Right Panel: Direct Login & Create New Shop Tabs */}
        <div className="md:col-span-7 p-6 sm:p-8 bg-white flex flex-col justify-between">
          <div>
            {/* Mode Switcher Tabs */}
            <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('LOGIN');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'LOGIN'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Lock className="w-3.5 h-3.5 text-blue-600" />
                <span>Shop Login</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('CREATE_SHOP');
                  setErrorMessage(null);
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition ${
                  activeTab === 'CREATE_SHOP'
                    ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PlusCircle className="w-3.5 h-3.5 text-blue-600" />
                <span>Create New Shop</span>
              </button>
            </div>

            {errorMessage && (
              <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* TAB 1: SHOP LOGIN */}
            {activeTab === 'LOGIN' && (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Sign In to Shop Terminal</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Select registered shop workspace and authenticate with Owner/Staff Mobile &amp; 4-digit PIN.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Registered Shop Workspace
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <select
                      value={selectedStore.id}
                      onChange={(e) => handleSelectWorkspace(Number(e.target.value))}
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-semibold text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    >
                      {registeredStores.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} — {st.city || st.branch}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Owner Mobile / Username
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={identifierInput}
                      onChange={(e) => setIdentifierInput(e.target.value)}
                      placeholder="e.g. 8999308582 or admin / cashier1"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm text-slate-900 font-medium focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                      autoFocus
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    4-Digit Access PIN (Owner / Manager / Cashier)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-sm font-mono tracking-[0.35em] font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isSubmitting ? 'Signing In...' : 'Sign In & Open Terminal'}</span>
                </button>
              </form>
            )}

            {/* TAB 2: CREATE NEW SHOP */}
            {activeTab === 'CREATE_SHOP' && (
              <form onSubmit={handleCreateShopSubmit} className="space-y-3.5 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">Register New Shop Workspace</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Configure shop details, UPI payment ID, owner PIN, and opening cash drawer float.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Shop Name *</label>
                    <div className="relative">
                      <Store className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        required
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="e.g. Ambika Vastra Bhandar"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Owner Name *</label>
                    <input
                      type="text"
                      required
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="e.g. Suresh Kulkarni"
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Mobile Number (10-digit) *</label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="tel"
                        required
                        maxLength={10}
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="98XXXXXXXX"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 font-semibold focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">City *</label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="e.g. Pune / Surat / Sangli"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 text-slate-900 font-medium focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">GSTIN (Optional)</label>
                    <input
                      type="text"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      placeholder="27AABCU9603R1ZM"
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Merchant UPI ID (For Reminders)</label>
                    <div className="relative">
                      <QrCode className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="shopname@ybl"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">4-Digit Owner Master PIN *</label>
                    <div className="relative">
                      <KeyRound className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="password"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={masterPin}
                        onChange={(e) => setMasterPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="4-digit PIN (e.g. 4321)"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Opening Cash Drawer Float (₹)</label>
                    <div className="relative">
                      <Wallet className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                      <input
                        type="number"
                        min={0}
                        value={openingCash}
                        onChange={(e) => setOpeningCash(e.target.value)}
                        placeholder="5000"
                        className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-slate-50 border border-slate-300 font-mono font-bold text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs flex items-center justify-center gap-2 transition disabled:opacity-60"
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>{isSubmitting ? 'Creating Shop...' : 'Create Shop & Enter Dashboard'}</span>
                </button>
              </form>
            )}
          </div>

          <div className="pt-4 mt-6 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
            <span>Role-Based Terminal Access (Owner • Manager • Cashier)</span>
            <span className="font-mono">Offline-Ready Local Persistence</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
