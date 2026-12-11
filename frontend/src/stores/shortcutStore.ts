import { create } from 'zustand';
import { ShortcutConfig } from '../types';

interface ShortcutState {
  shortcuts: ShortcutConfig[];
  updateShortcut: (id: string, newKeyCombo: string) => void;
  resetDefaults: () => void;
  getCombo: (id: string) => string;
}

export const defaultShortcuts: ShortcutConfig[] = [
  { id: 'new_sale', action: 'NEW_SALE', label: 'New Sale', keyCombo: 'F2', description: 'Clear active cart and start new transaction', category: 'POS' },
  { id: 'search_product', action: 'SEARCH_PRODUCT', label: 'Product Search', keyCombo: 'F3', description: 'Focus product & barcode search box', category: 'POS' },
  { id: 'exchange_mode', action: 'EXCHANGE_MODE', label: 'Exchange / Return', keyCombo: 'F4', description: 'Lookup past invoice for garment exchange & credit notes', category: 'POS' },
  { id: 'cash_payment', action: 'CASH_PAYMENT', label: 'Cash Payment', keyCombo: 'F5', description: 'Open Cash payment tender modal', category: 'POS' },
  { id: 'digital_payment', action: 'DIGITAL_PAYMENT', label: 'Card / UPI Payment', keyCombo: 'F6', description: 'Open UPI / Card settlement modal', category: 'POS' },
  { id: 'split_payment', action: 'SPLIT_PAYMENT', label: 'Split Bill', keyCombo: 'F8', description: 'Open multi-tender split payment modal', category: 'POS' },
  { id: 'hold_bill', action: 'HOLD_BILL', label: 'Hold Bill', keyCombo: 'F10', description: 'Park current cart in hold queue', category: 'POS' },
  { id: 'clear_cart', action: 'CLEAR_CART', label: 'Clear Cart', keyCombo: 'Escape', description: 'Clear all items or dismiss active dialog', category: 'POS' },
  { id: 'customer_search', action: 'CUSTOMER_SEARCH', label: 'Customer Lookup', keyCombo: 'Alt+C', description: 'Focus customer search / Khata link', category: 'POS' },
  { id: 'apply_bill_discount', action: 'APPLY_DISCOUNT', label: 'Bill Discount', keyCombo: 'Alt+D', description: 'Apply bill level ₹ or % discount', category: 'POS' },
  { id: 'quick_print', action: 'PRINT_INVOICE', label: 'Print Last Invoice', keyCombo: 'Ctrl+P', description: 'Reprint previous receipt on thermal printer', category: 'GLOBAL' },
];

const SHORTCUT_STORAGE_KEY = 'cloth_shop_erp_shortcuts';

function loadShortcuts(): ShortcutConfig[] {
  try {
    const raw = localStorage.getItem(SHORTCUT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return defaultShortcuts.map((def) => {
          const saved = parsed.find((item: ShortcutConfig) => item?.id === def.id);
          return saved && saved.keyCombo ? { ...def, keyCombo: saved.keyCombo } : def;
        });
      }
    }
  } catch (e) {
    console.warn('Failed loading shortcuts from storage', e);
  }
  return defaultShortcuts;
}

export const useShortcutStore = create<ShortcutState>((set, get) => ({
  shortcuts: loadShortcuts(),
  updateShortcut: (id, newKeyCombo) =>
    set((state) => {
      const updated = state.shortcuts.map((s) => (s.id === id ? { ...s, keyCombo: newKeyCombo } : s));
      try {
        localStorage.setItem(SHORTCUT_STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.warn('Failed saving shortcuts', e);
      }
      return { shortcuts: updated };
    }),
  resetDefaults: () => {
    try {
      localStorage.removeItem(SHORTCUT_STORAGE_KEY);
    } catch (e) {
      console.warn('Failed clearing shortcut storage', e);
    }
    set({ shortcuts: defaultShortcuts });
  },
  getCombo: (id) => get().shortcuts.find((s) => s.id === id)?.keyCombo || '',
}));
