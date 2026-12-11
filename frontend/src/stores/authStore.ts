import { create } from 'zustand';
import { User, UserRole, StoreProfile } from '../types';

const BACKEND_API = 'http://localhost:8080/api';

function syncAuthBackend(path: string, method: 'POST' | 'PUT' | 'DELETE', body?: unknown) {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1800);
  const token = localStorage.getItem('auth_token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  fetch(`${BACKEND_API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: controller.signal,
  })
    .catch(() => {})
    .finally(() => clearTimeout(timer));
}

export const defaultStoreProfile: StoreProfile = {
  id: 1,
  name: 'Shravani Collection & New SK Telors',
  ownerName: 'Rajesh Sharma',
  branch: 'Pargaon (Mangrul)',
  city: 'Sangli',
  tagline: '& New SK Telors',
  gstin: '27AABCU9603R1ZM',
  phone: '8999308582',
  email: 'contact@shravanicollection.com',
  address: 'Pargaon (Mangrul), Taluka Kavathe Mahankal, Sangli',
  stateCode: '27',
  stateName: 'Maharashtra',
  pincode: '416410',
  upiId: '8999308582@ybl',
  ownerPin: '1234',
  openingCash: 5000,
  thermalFooter: 'Goods once sold can be exchanged within 7 days with bill. Thank you! Visit again.',
  createdAt: '2026-01-01',
};

export interface RolePermissionsMap {
  [moduleOrAction: string]: boolean;
}

export type SystemPermissionsMatrix = Record<UserRole, RolePermissionsMap>;

export const defaultRolePermissions: SystemPermissionsMatrix = {
  OWNER: {
    dashboard: true,
    pos: true,
    products: true,
    inventory: true,
    purchases: true,
    customers: true,
    accounting: true,
    alterations: true,
    communications: true,
    reports: true,
    employees: true,
    backup: true,
    settings: true,
    admin: true,
    invoice_edit: true,
    invoice_cancel: true,
    stock_adjust: true,
    price_edit: true,
    credit_override: true,
  },
  MANAGER: {
    dashboard: true,
    pos: true,
    products: true,
    inventory: true,
    purchases: true,
    customers: true,
    accounting: true,
    alterations: true,
    communications: true,
    reports: true,
    employees: true,
    backup: false, // Owner only
    settings: true,
    admin: false, // Owner only
    invoice_edit: true,
    invoice_cancel: true,
    stock_adjust: true,
    price_edit: true,
    credit_override: true,
  },
  CASHIER: {
    dashboard: true,
    pos: true,
    products: false,
    inventory: false,
    purchases: false,
    customers: true, // Khata lookups and credit sales
    accounting: false,
    alterations: true, // Receive alteration orders at counter
    communications: true, // WhatsApp receipts
    reports: false,
    employees: false,
    backup: false,
    settings: false,
    admin: false,
    invoice_edit: false, // Requires manager PIN
    invoice_cancel: false,
    stock_adjust: false,
    price_edit: false,
    credit_override: false,
  },
  ACCOUNTANT: {
    dashboard: true,
    pos: false,
    products: false,
    inventory: false,
    purchases: true, // Vendor bills & payments
    customers: true, // Khata credit reconciliations
    accounting: true, // Cash shifts & expenses
    alterations: false,
    communications: false,
    reports: true, // P&L and GST summary
    employees: false,
    backup: false,
    settings: false,
    admin: false,
    invoice_edit: false,
    invoice_cancel: false,
    stock_adjust: false,
    price_edit: false,
    credit_override: true,
  },
  TAILOR: {
    dashboard: true,
    pos: false,
    products: false,
    inventory: false,
    purchases: false,
    customers: false,
    accounting: false,
    alterations: true, // Dedicated tailoring workspace
    communications: false,
    reports: false,
    employees: false,
    backup: false,
    settings: false,
    admin: false,
    invoice_edit: false,
    invoice_cancel: false,
    stock_adjust: false,
    price_edit: false,
    credit_override: false,
  },
  INVENTORY_MANAGER: {
    dashboard: true,
    pos: false,
    products: true, // Style master
    inventory: true, // Stock movements & dead stock
    purchases: true, // GRN inward bills
    customers: false,
    accounting: false,
    alterations: false,
    communications: false,
    reports: false,
    employees: false,
    backup: false,
    settings: false,
    admin: false,
    invoice_edit: false,
    invoice_cancel: false,
    stock_adjust: true,
    price_edit: true,
    credit_override: false,
  },
};

export const defaultUsers: User[] = [
  {
    id: 1,
    username: 'admin',
    fullName: 'Rajesh Sharma',
    mobile: '8999308582',
    email: 'admin@shravanicollection.com',
    role: 'OWNER',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
  {
    id: 2,
    username: 'manager_priya',
    fullName: 'Priya Nair',
    mobile: '9845011223',
    email: 'priya@shravanicollection.com',
    role: 'MANAGER',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
  {
    id: 3,
    username: 'cashier1',
    fullName: 'Vijay Kumar',
    mobile: '9741234567',
    email: 'vijay@shravanicollection.com',
    role: 'CASHIER',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
  {
    id: 4,
    username: 'tailor_master',
    fullName: 'Master Rafiq',
    mobile: '9880055443',
    email: 'rafiq@shravanicollection.com',
    role: 'TAILOR',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
  {
    id: 5,
    username: 'accountant_sunil',
    fullName: 'Sunil Kulkarni',
    mobile: '9822033445',
    email: 'sunil@shravanicollection.com',
    role: 'ACCOUNTANT',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
  {
    id: 6,
    username: 'inventory_anand',
    fullName: 'Anand Shinde',
    mobile: '9890066778',
    email: 'anand@shravanicollection.com',
    role: 'INVENTORY_MANAGER',
    branchId: 1,
    branchName: 'Pargaon (Mangrul)',
    active: true,
    pin: '1234',
    storeId: 1,
  },
];

interface AuthState {
  user: User | null;
  token: string | null;
  availableUsers: User[];
  activeStore: StoreProfile;
  registeredStores: StoreProfile[];
  isAuthenticated: boolean;
  customRolePermissions: Record<string, RolePermissionsMap>;

  // Actions
  login: (user: User, token: string) => void;
  switchUser: (user: User) => void;
  logout: () => void;
  hasPermission: (permissionOrModule: string) => boolean;
  hasRole: (role: UserRole | UserRole[]) => boolean;
  updateRolePermission: (role: UserRole, permission: string, allowed: boolean) => void;
  resetDefaultPermissions: () => void;
  updateActiveStore: (updatedFields: Partial<StoreProfile>) => void;
  registerNewStore: (newStore: Omit<StoreProfile, 'id' | 'createdAt'>) => StoreProfile;
  switchActiveStore: (storeId: number) => void;
  addStaffUser: (staff: { fullName: string; mobile: string; username?: string; role: UserRole; pin: string; storeId?: number }) => User;
  removeStaffUser: (userId: number) => void;
  updateUserPin: (userId: number, newPin: string) => void;
  updateOwnerMasterPin: (newPin: string) => void;
  launchDemoShop: () => { store: StoreProfile; owner: User };
}

const loadUsers = (): User[] => {
  try {
    const raw = localStorage.getItem('cloth_shop_erp_users');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading users from localStorage', e);
  }
  return defaultUsers;
};

const loadActiveStore = (): StoreProfile => {
  try {
    const raw = localStorage.getItem('cloth_shop_erp_active_store');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.name) return { ...defaultStoreProfile, ...parsed };
    }
  } catch (e) {
    console.warn('Error reading active store from localStorage', e);
  }
  return defaultStoreProfile;
};

const loadRegisteredStores = (): StoreProfile[] => {
  try {
    const raw = localStorage.getItem('cloth_shop_erp_stores');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.warn('Error reading registered stores from localStorage', e);
  }
  return [defaultStoreProfile];
};

const loadCustomPermissions = (): Record<string, RolePermissionsMap> => {
  try {
    const raw = localStorage.getItem('cloth_shop_erp_role_permissions');
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Error reading role permissions from storage', e);
  }
  return {};
};

const getInitialUser = (): User | null => {
  try {
    const saved = localStorage.getItem('active_user');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.id && parsed.role) {
        return {
          ...parsed,
          role: parsed.role.replace(/^ROLE_/, '') as UserRole,
        };
      }
    }
  } catch (e) {
    console.warn('Error loading active user session', e);
  }
  return null;
};

const initialUser = getInitialUser();

export const useAuthStore = create<AuthState>((set, get) => ({
  user: initialUser,
  token: initialUser ? (localStorage.getItem('auth_token') || 'local-session-active-token') : null,
  availableUsers: loadUsers(),
  activeStore: loadActiveStore(),
  registeredStores: loadRegisteredStores(),
  isAuthenticated: initialUser !== null,
  customRolePermissions: loadCustomPermissions(),

  login: (user, token) => {
    const normalizedRole = (user.role || 'CASHIER').replace(/^ROLE_/, '') as UserRole;
    const cleanUser: User = { ...user, role: normalizedRole };
    try {
      localStorage.setItem('active_user', JSON.stringify(cleanUser));
      localStorage.setItem('auth_token', token);
    } catch (e) {
      console.warn('Failed writing session to localStorage', e);
    }
    set({ user: cleanUser, token, isAuthenticated: true });
  },

  switchUser: (user) => {
    const normalizedRole = (user.role || 'CASHIER').replace(/^ROLE_/, '') as UserRole;
    const cleanUser: User = { ...user, role: normalizedRole };
    try {
      localStorage.setItem('active_user', JSON.stringify(cleanUser));
    } catch (e) {
      console.warn('Failed writing active user to localStorage', e);
    }
    set({ user: cleanUser });
  },

  logout: () => {
    const current = get().user;
    if (current) {
      syncAuthBackend('/auth/logout', 'POST', { username: current.username, role: current.role });
    }
    try {
      localStorage.removeItem('active_user');
      localStorage.removeItem('auth_token');
      sessionStorage.clear();
    } catch (e) {
      console.warn('Failed clearing auth storage on logout', e);
    }
    set({ user: null, token: null, isAuthenticated: false });
  },

  hasPermission: (permissionOrModule: string) => {
    const user = get().user;
    if (!user) return false;

    const role = (user.role || '').replace(/^ROLE_/, '') as UserRole;
    if (role === 'OWNER') return true;

    // Check custom permissions overrides first
    const custom = get().customRolePermissions;
    if (custom[role] && typeof custom[role][permissionOrModule] === 'boolean') {
      return custom[role][permissionOrModule];
    }

    // Default permission lookup
    const roleMap = defaultRolePermissions[role];
    if (!roleMap) return false;
    return roleMap[permissionOrModule] === true;
  },

  hasRole: (role) => {
    const user = get().user;
    if (!user) return false;
    const current = (user.role || '').replace(/^ROLE_/, '') as UserRole;

    if (Array.isArray(role)) {
      const normalizedArray = role.map((r) => r.replace(/^ROLE_/, '') as UserRole);
      return normalizedArray.includes(current);
    }
    return current === role.replace(/^ROLE_/, '');
  },

  updateRolePermission: (role: UserRole, permission: string, allowed: boolean) => {
    const current = { ...get().customRolePermissions };
    if (!current[role]) current[role] = {};
    current[role][permission] = allowed;

    try {
      localStorage.setItem('cloth_shop_erp_role_permissions', JSON.stringify(current));
    } catch (e) {
      console.warn('Failed saving custom role permissions', e);
    }
    set({ customRolePermissions: current });
  },

  resetDefaultPermissions: () => {
    try {
      localStorage.removeItem('cloth_shop_erp_role_permissions');
    } catch (e) {}
    set({ customRolePermissions: {} });
  },

  updateActiveStore: (updatedFields: Partial<StoreProfile>) => {
    const current = get().activeStore;
    const merged: StoreProfile = { ...current, ...updatedFields };
    const existingStores = get().registeredStores;
    const found = existingStores.some((s) => s.id === merged.id);
    const allStores = found
      ? existingStores.map((s) => (s.id === merged.id ? merged : s))
      : [merged, ...existingStores];
    try {
      localStorage.setItem('cloth_shop_erp_active_store', JSON.stringify(merged));
      localStorage.setItem('cloth_shop_erp_stores', JSON.stringify(allStores));
      if (updatedFields.stateCode) {
        const rawSettings = localStorage.getItem('cloth_shop_erp_settings');
        const settings = rawSettings ? JSON.parse(rawSettings) : {};
        settings.storeStateCode = updatedFields.stateCode;
        localStorage.setItem('cloth_shop_erp_settings', JSON.stringify(settings));
      }
    } catch (e) {
      console.warn('Error saving store profile update', e);
    }
    set({ activeStore: merged, registeredStores: allStores });
    syncAuthBackend(`/stores/${merged.id}`, 'PUT', updatedFields);
  },

  registerNewStore: (newStoreData: Omit<StoreProfile, 'id' | 'createdAt'>) => {
    const newId = Date.now();
    const newStore: StoreProfile = {
      ...newStoreData,
      id: newId,
      ownerPin: newStoreData.ownerPin || '1234',
      openingCash: Number(newStoreData.openingCash) || 0,
      createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
    };
    const updatedStores = [...get().registeredStores, newStore];

    // Automatically provision Owner user for this new shop workspace
    const ownerName = newStore.ownerName?.trim() || 'Store Owner';
    const ownerUsername =
      ownerName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12) || 'owner';
    const newOwnerUser: User = {
      id: newId + 1,
      username: ownerUsername,
      fullName: ownerName,
      mobile: newStore.phone || '9999999999',
      email: newStore.email || `${ownerUsername}@store.local`,
      role: 'OWNER',
      branchId: newId,
      branchName: newStore.city || newStore.branch || 'Main Branch',
      active: true,
      pin: newStore.ownerPin || '1234',
      storeId: newId,
    };

    const updatedUsers = [...get().availableUsers, newOwnerUser];

    try {
      localStorage.setItem('cloth_shop_erp_active_store', JSON.stringify(newStore));
      localStorage.setItem('cloth_shop_erp_stores', JSON.stringify(updatedStores));
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
      const rawSettings = localStorage.getItem('cloth_shop_erp_settings');
      const settings = rawSettings ? JSON.parse(rawSettings) : {};
      settings.storeStateCode = newStore.stateCode;
      localStorage.setItem('cloth_shop_erp_settings', JSON.stringify(settings));
    } catch (e) {
      console.warn('Error registering new store', e);
    }
    set({ activeStore: newStore, registeredStores: updatedStores, availableUsers: updatedUsers });
    syncAuthBackend('/stores', 'POST', newStoreData);
    return newStore;
  },

  switchActiveStore: (storeId: number) => {
    const target = get().registeredStores.find((s) => s.id === storeId);
    if (!target) return;
    try {
      localStorage.setItem('cloth_shop_erp_active_store', JSON.stringify(target));
      const rawSettings = localStorage.getItem('cloth_shop_erp_settings');
      const settings = rawSettings ? JSON.parse(rawSettings) : {};
      settings.storeStateCode = target.stateCode;
      localStorage.setItem('cloth_shop_erp_settings', JSON.stringify(settings));
    } catch (e) {
      console.warn('Error switching active store', e);
    }
    set({ activeStore: target });
  },

  addStaffUser: ({ fullName, mobile, username, role, pin, storeId }) => {
    const activeStore = get().activeStore;
    const cleanName = fullName.trim();
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10) || mobile.trim();
    const generatedUsername =
      username?.trim() ||
      `${role.toLowerCase()}_${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)}_${Date.now().toString().slice(-3)}`;

    const newUser: User = {
      id: Date.now() + Math.floor(Math.random() * 100),
      username: generatedUsername,
      fullName: cleanName,
      mobile: cleanMobile,
      email: `${generatedUsername}@${activeStore.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'shop'}.in`,
      role,
      branchId: activeStore.id,
      branchName: activeStore.branch || activeStore.city || 'Main',
      active: true,
      pin: pin.trim() || '1234',
      storeId: storeId ?? activeStore.id,
    };

    const updatedUsers = [...get().availableUsers, newUser];
    try {
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
    } catch (e) {
      console.warn('Failed saving new staff user', e);
    }
    set({ availableUsers: updatedUsers });
    syncAuthBackend('/auth/staff', 'POST', {
      fullName: cleanName,
      mobile: cleanMobile,
      role,
      pin: pin.trim() || '1234',
      storeId: storeId ?? activeStore.id,
    });
    return newUser;
  },

  removeStaffUser: (userId: number) => {
    const current = get().user;
    if (current && current.id === userId) return; // Don't delete currently logged-in user
    const updatedUsers = get().availableUsers.filter((u) => u.id !== userId);
    try {
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
    } catch (e) {
      console.warn('Failed removing staff user', e);
    }
    set({ availableUsers: updatedUsers });
    syncAuthBackend(`/auth/staff/${userId}`, 'DELETE');
  },

  updateUserPin: (userId: number, newPin: string) => {
    const cleanPin = newPin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) return;
    const updatedUsers = get().availableUsers.map((u) =>
      u.id === userId ? { ...u, pin: cleanPin } : u
    );
    const updatedCurrent =
      get().user && get().user!.id === userId ? { ...get().user!, pin: cleanPin } : get().user;
    try {
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
      if (updatedCurrent) {
        localStorage.setItem('active_user', JSON.stringify(updatedCurrent));
      }
    } catch (e) {
      console.warn('Failed updating user PIN', e);
    }
    set({ availableUsers: updatedUsers, user: updatedCurrent });
    syncAuthBackend(`/auth/staff/${userId}/pin`, 'PUT', { pin: cleanPin });
  },

  updateOwnerMasterPin: (newPin: string) => {
    const cleanPin = newPin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) return;
    const activeStore = get().activeStore;
    const mergedStore: StoreProfile = { ...activeStore, ownerPin: cleanPin };
    const allStores = get().registeredStores.map((s) =>
      s.id === mergedStore.id ? mergedStore : s
    );
    const updatedUsers = get().availableUsers.map((u) =>
      u.role === 'OWNER' && (!u.storeId || u.storeId === activeStore.id)
        ? { ...u, pin: cleanPin }
        : u
    );
    const currentUser = get().user;
    const updatedCurrent =
      currentUser && currentUser.role === 'OWNER'
        ? { ...currentUser, pin: cleanPin }
        : currentUser;

    try {
      localStorage.setItem('cloth_shop_erp_active_store', JSON.stringify(mergedStore));
      localStorage.setItem('cloth_shop_erp_stores', JSON.stringify(allStores));
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
      if (updatedCurrent) {
        localStorage.setItem('active_user', JSON.stringify(updatedCurrent));
      }
    } catch (e) {
      console.warn('Failed updating owner master PIN', e);
    }
    set({
      activeStore: mergedStore,
      registeredStores: allStores,
      availableUsers: updatedUsers,
      user: updatedCurrent,
    });
    syncAuthBackend(`/stores/${activeStore.id}/master-pin`, 'PUT', { pin: cleanPin });
  },

  launchDemoShop: () => {
    const demoStoreId = 9001;
    const demoStore: StoreProfile = {
      id: demoStoreId,
      name: 'Shreeji Textiles',
      ownerName: 'Rameshbhai Desai',
      branch: 'Ring Road Main, Surat',
      city: 'Surat',
      tagline: 'Wholesale & Retail Sarees, Suiting & Shirting',
      gstin: '24AAACS4829L1Z7',
      phone: '9825099887',
      email: 'billing@shreejitextiles.in',
      address: 'Shop 14, Millennium Textile Market, Ring Road, Surat',
      stateCode: '24',
      stateName: 'Gujarat',
      pincode: '395002',
      upiId: 'shreejitextiles@ybl',
      ownerPin: '1234',
      openingCash: 15000,
      thermalFooter: 'Thank you for shopping at Shreeji Textiles! Goods exchange within 7 days with original bill.',
      createdAt: '2026-01-10',
    };

    const demoOwner: User = {
      id: 901,
      username: 'ramesh_owner',
      fullName: 'Rameshbhai Desai',
      mobile: '9825099887',
      email: 'ramesh@shreejitextiles.in',
      role: 'OWNER',
      branchId: demoStoreId,
      branchName: 'Ring Road Main, Surat',
      active: true,
      pin: '1234',
      storeId: demoStoreId,
    };

    const demoManager: User = {
      id: 902,
      username: 'pooja_mgr',
      fullName: 'Pooja Mehta',
      mobile: '9825144556',
      email: 'pooja@shreejitextiles.in',
      role: 'MANAGER',
      branchId: demoStoreId,
      branchName: 'Ring Road Main, Surat',
      active: true,
      pin: '2222',
      storeId: demoStoreId,
    };

    const demoCashier: User = {
      id: 903,
      username: 'karan_pos',
      fullName: 'Karan Joshi',
      mobile: '9724011220',
      email: 'karan@shreejitextiles.in',
      role: 'CASHIER',
      branchId: demoStoreId,
      branchName: 'Ring Road Main, Surat',
      active: true,
      pin: '1111',
      storeId: demoStoreId,
    };

    const existingStores = get().registeredStores.filter((s) => s.id !== demoStoreId);
    const updatedStores = [demoStore, ...existingStores];

    const existingUsers = get().availableUsers.filter((u) => u.storeId !== demoStoreId);
    const updatedUsers = [demoOwner, demoManager, demoCashier, ...existingUsers];
    const token = `jwt-demo-shreeji-${Date.now()}`;

    try {
      localStorage.setItem('cloth_shop_erp_active_store', JSON.stringify(demoStore));
      localStorage.setItem('cloth_shop_erp_stores', JSON.stringify(updatedStores));
      localStorage.setItem('cloth_shop_erp_users', JSON.stringify(updatedUsers));
      localStorage.setItem('active_user', JSON.stringify(demoOwner));
      localStorage.setItem('auth_token', token);
    } catch (e) {
      console.warn('Failed saving Shreeji Textiles demo shop state', e);
    }

    set({
      activeStore: demoStore,
      registeredStores: updatedStores,
      availableUsers: updatedUsers,
      user: demoOwner,
      token,
      isAuthenticated: true,
    });

    return { store: demoStore, owner: demoOwner };
  },
}));
