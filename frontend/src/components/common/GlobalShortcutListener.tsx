import React, { useEffect, useState } from 'react';
import { useShortcutStore } from '../../stores/shortcutStore';
import { useCartStore } from '../../stores/cartStore';
import { useAuthStore } from '../../stores/authStore';
import { api } from '../../services/api';
import { SystemSettingsConfig } from '../../types';

interface GlobalShortcutListenerProps {
  onOpenPaymentModal?: (mode: 'CASH' | 'DIGITAL' | 'SPLIT') => void;
  onFocusSearch?: () => void;
  onOpenHoldBills?: () => void;
  onOpenExchange?: () => void;
  onNavigate?: (tab: string) => void;
}

function matchesKeyCombo(e: KeyboardEvent, combo: string): boolean {
  if (!combo) return false;
  const parts = combo
    .split('+')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return false;

  const needCtrl = parts.some((p) => p.toLowerCase() === 'ctrl' || p.toLowerCase() === 'control');
  const needAlt = parts.some((p) => p.toLowerCase() === 'alt');
  const needShift = parts.some((p) => p.toLowerCase() === 'shift');

  if (e.ctrlKey !== needCtrl || e.altKey !== needAlt || e.shiftKey !== needShift) {
    return false;
  }

  const keyToken = parts[parts.length - 1];
  const pressedKey = e.key || '';

  if (keyToken.toLowerCase() === 'esc' || keyToken.toLowerCase() === 'escape') {
    return pressedKey === 'Escape' || pressedKey === 'Esc';
  }
  return pressedKey.toLowerCase() === keyToken.toLowerCase();
}

function dispatchPosAction(eventName: string, detail?: unknown) {
  try {
    sessionStorage.setItem('pos_pending_shortcut', JSON.stringify({ eventName, detail, ts: Date.now() }));
  } catch {
    // Ignore storage errors
  }
  window.dispatchEvent(new CustomEvent(eventName, detail !== undefined ? { detail } : undefined));
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(eventName, detail !== undefined ? { detail } : undefined));
  }, 60);
}

export const GlobalShortcutListener: React.FC<GlobalShortcutListenerProps> = ({
  onOpenPaymentModal,
  onFocusSearch,
  onOpenHoldBills,
  onOpenExchange,
  onNavigate,
}) => {
  const { shortcuts } = useShortcutStore();
  const { clearCart, holdBill, items } = useCartStore();
  const { isAuthenticated, user, hasPermission } = useAuthStore();
  const [splitEnabled, setSplitEnabled] = useState<boolean>(true);

  useEffect(() => {
    api.getSettings().then((s) => {
      setSplitEnabled(s.enableSplitPayment !== false);
    });
    const handler = (evt: Event) => {
      const detail = (evt as CustomEvent<SystemSettingsConfig>).detail;
      if (detail) {
        setSplitEnabled(detail.enableSplitPayment !== false);
      }
    };
    window.addEventListener('erp:settings-updated', handler);
    return () => window.removeEventListener('erp:settings-updated', handler);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // 1. Never intercept shortcuts if user is not authenticated or while holding key down
      if (!isAuthenticated || !user || e.repeat) return;

      // Never intercept while capturing a shortcut rebinding in Settings
      const activeEl = document.activeElement as HTMLElement | null;
      if (activeEl?.getAttribute('data-shortcut-recorder') === 'true') {
        return;
      }

      // 2. Check if user is typing in standard textarea/input or if a visible modal dialog is active
      const isInput =
        activeEl instanceof HTMLInputElement ||
        activeEl instanceof HTMLTextAreaElement ||
        activeEl instanceof HTMLSelectElement;

      const isModalOpen = Array.from(document.querySelectorAll('.fixed.inset-0')).some((el) => {
        if (!(el instanceof HTMLElement)) return false;
        if (el.hasAttribute('data-non-modal')) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });

      // If a modal is open, let the modal focus trap handle keys (including Escape)
      if (isModalOpen) {
        return;
      }

      const matched = shortcuts.find((s) => matchesKeyCombo(e, s.keyCombo));
      if (!matched) return;

      // 3. RBAC Enforcement on POS actions
      const isPosAction = [
        'NEW_SALE',
        'SEARCH_PRODUCT',
        'EXCHANGE_MODE',
        'CASH_PAYMENT',
        'DIGITAL_PAYMENT',
        'SPLIT_PAYMENT',
        'HOLD_BILL',
        'CLEAR_CART',
        'CUSTOMER_SEARCH',
        'APPLY_DISCOUNT',
      ].includes(matched.action);

      if (isPosAction && !hasPermission('pos')) {
        return;
      }

      // 4. Execute Action cleanly in capture phase so browser F3/F5/F10/Ctrl+P never steal focus
      switch (matched.action) {
        case 'NEW_SALE':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          if (items.length === 0) {
            dispatchPosAction('pos:focus-search');
          } else {
            dispatchPosAction('pos:new-sale');
          }
          break;

        case 'SEARCH_PRODUCT':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          dispatchPosAction('pos:focus-search');
          onFocusSearch?.();
          break;

        case 'EXCHANGE_MODE':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          dispatchPosAction('pos:open-exchange');
          onOpenExchange?.();
          break;

        case 'CASH_PAYMENT':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          if (items.length > 0) {
            dispatchPosAction('pos:open-payment', { mode: 'CASH' });
            onOpenPaymentModal?.('CASH');
          } else {
            dispatchPosAction('pos:shortcut-notice', {
              type: 'warning',
              text: 'Add at least 1 product to the cart before opening Cash Payment.',
            });
          }
          break;

        case 'DIGITAL_PAYMENT':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          if (items.length > 0) {
            dispatchPosAction('pos:open-payment', { mode: 'DIGITAL' });
            onOpenPaymentModal?.('DIGITAL');
          } else {
            dispatchPosAction('pos:shortcut-notice', {
              type: 'warning',
              text: 'Add at least 1 product to the cart before opening UPI / QR Payment.',
            });
          }
          break;

        case 'SPLIT_PAYMENT':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          if (!splitEnabled) {
            dispatchPosAction('pos:shortcut-notice', {
              type: 'warning',
              text: 'Split payment is disabled. Enable it under Settings -> Guardrails & Billing Modes.',
            });
            break;
          }
          if (items.length > 0) {
            dispatchPosAction('pos:open-payment', { mode: 'SPLIT' });
            onOpenPaymentModal?.('SPLIT');
          } else {
            dispatchPosAction('pos:shortcut-notice', {
              type: 'warning',
              text: 'Add at least 1 product to the cart before opening Split Settlement.',
            });
          }
          break;

        case 'HOLD_BILL':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          if (items.length > 0) {
            holdBill();
            dispatchPosAction('pos:shortcut-notice', {
              type: 'success',
              text: 'Current cart parked in Held Bills queue. Press F10 again to recall.',
            });
          } else {
            dispatchPosAction('pos:open-held-bills');
            onOpenHoldBills?.();
          }
          break;

        case 'CUSTOMER_SEARCH':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          dispatchPosAction('pos:focus-customer');
          break;

        case 'APPLY_DISCOUNT':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          dispatchPosAction('pos:focus-discount');
          break;

        case 'PRINT_INVOICE':
          e.preventDefault();
          e.stopPropagation();
          onNavigate?.('pos');
          dispatchPosAction('pos:print-last-invoice');
          break;

        case 'CLEAR_CART':
          if (isInput) {
            e.preventDefault();
            activeEl?.blur();
          } else if (items.length > 0) {
            e.preventDefault();
            clearCart();
            dispatchPosAction('pos:shortcut-notice', {
              type: 'info',
              text: 'Cart cleared.',
            });
          }
          break;

        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [
    shortcuts,
    items,
    clearCart,
    holdBill,
    isAuthenticated,
    user,
    hasPermission,
    splitEnabled,
    onOpenPaymentModal,
    onFocusSearch,
    onOpenExchange,
    onOpenHoldBills,
    onNavigate,
  ]);

  return null;
};
