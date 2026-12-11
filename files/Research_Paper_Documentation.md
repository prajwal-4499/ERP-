# Design and Verification of a Desktop-First Hybrid POS and Automated Khata ERP System for Indian Textile Retail Enterprises

**Document Type:** Publication-Ready Technical Research Paper & Architectural Verification Specification  
**Target Venues:** IEEE / ACM / Springer Software Engineering & Enterprise Systems Conferences  
**Reference Implementation:** Cloth Shop ERP & POS Desktop System (`d:\ERP SYSTEM`)  
**Primary Store Benchmark Profile:** Shravani Collection & New SK Telors (Pargaon / Mangrul, Maharashtra, India)

---

## Abstract

Indian textile, apparel, and bespoke tailoring enterprises face an operational gap left by generic cloud-only Point-of-Sale (POS) tools and legacy paper-based ledger books. Retail counters in this domain must process high-velocity discrete garment SKUs (`PCS`) alongside continuous cut-piece fabric sales billed to fractional meter precision (`METER`, $0.01\text{ m}$), enforce customer-specific credit ceilings across multi-tender split settlements (`CASH`, `UPI`, `CARD`, and `CREDIT`), maintain dual-sided Customer Receivable and Supplier Payable *Khata* accounts, reconcile end-of-day cash drawers, and operate seamlessly during intermittent or absent internet connectivity. This paper presents the design, formal domain model, desktop security architecture, and empirical fault audit of a **Desktop-First Hybrid POS and Automated Khata ERP System**. Built on React 19.2, TypeScript 6.0, Zustand 5.0, Tailwind CSS 3.4, and an Electron 34.3 desktop shell backed by an optional Spring Boot 3.2.5 / Java 17 API with H2 and MySQL 8.0 persistence, the system combines offline-first responsiveness with enterprise ACID synchronization. We formalize five mathematical invariants governing fractional inventory, percentage vs. flat line discounts, split-tender credit caps, daily cash shift reconciliation, and negative-net exchange credit vouchers. Furthermore, we document a systematic 16-defect fault audit (`BUG-001` through `BUG-016`) spanning financial integrity, desktop runtime stability, and keyboard-first operator ergonomics, alongside verified static build gates and a reproducible verification and benchmarking protocol.

**Keywords:** Hybrid POS, Khata ERP, Textile Retail Systems, Fractional Inventory, Electron Security, Split-Tender Accounting, Static & Formal Verification.

---

## 1. Introduction & Research Motivation

### 1.1 Domain Challenges in Indian Textile & Tailoring Retail
Small and Medium Textile Enterprises (SMTEs) in India represent a hybrid commerce model combining ready-made multi-variant garments (size $\times$ color matrices), unstitched cut-piece suiting/shirting fabrics measured in continuous lengths, and custom tailoring/alteration workflows. Existing retail software exhibits four critical deficiencies:
1. **Discrete-Only Inventory Truncation:** Conventional POS databases model inventory as integers (`INTEGER`), truncating cut-piece meter deductions (e.g., $1.25\text{ m}$ or $0.40\text{ m}$) or introducing floating-point drift.
2. **Split-Payment & Khata Desynchronization:** Customers routinely settle single invoices across multiple tenders (partial cash, partial UPI, and remaining *Udhaar*/credit). Systems lacking unified credit-ceiling checks and cash-portion extraction corrupt both accounts receivable and end-of-day cash drawer balances.
3. **Manual Communication Overhead:** Unorganized *Khata* recovery relies on manual calculation and ad-hoc messaging without structured overdue filtering or persistent dispatch audit logs.
4. **Cloud Dependency & Browser Fragility:** Browser-tab POS deployments expose counter operators to accidental tab closure mid-checkout, duplicate process launches corrupting local storage, missing native save/print bridges, and inconsistent keyboard navigation.

### 1.2 Core Contributions & Novelty
1. **Continuous Fractional + Discrete Dual-Unit Inventory Engine:** Models fabric meter cuts to $0.01\text{ m}$ precision (`BigDecimal(10,2)` on backend JPA entities and 2-decimal fixed-point arithmetic on client stores) alongside combinatorial size-by-color discrete garment SKUs (`ProductVariant`).
2. **Unified Split-Tender Credit Guard & Drawer Reconciliation:** Enforces customer credit limits across both pure `CREDIT` and hybrid `SPLIT` checkouts while extracting exact cash tender inflows and *Khata* repayments/refunds into the daily `CashShift` register.
3. **Dual-Sided Customer & Supplier Khata with Automated WhatsApp Queues:** Unifies receivable (`CustomerLedger`) and payable (`SupplierLedger`) accounting with a 50/50 split Alert Center filtering active `balance > 0` dues, customizable English/Hinglish/Overdue/Supplier templates, `https://wa.me/91...` deep-link dispatch, and live `CommunicationLog` auditing.
4. **Hardened Electron Desktop Shell & Universal Keyboard Ergonomics:** Enforces single-instance locking (`app.requestSingleInstanceLock()`), persistent window geometry (`window-state.json`), context-isolated IPC bridges (`contextIsolation: true`, `nodeIntegration: false`), native OS file dialogs, right-click input menus, modal focus trapping (`useFocusTrap`), and active-cart close protection.
5. **Embedded Bilingual Shop Owner Training Assistant:** Provides an always-accessible floating/dockable `ShopAssistantChatbot` supporting English and Hinglish operational walkthroughs (POS meter billing, manual *Khata* setup, staff PIN management, WhatsApp alerts) with zero external LLM API latency or cost (prompt-refiner controls decoupled in production to keep operator guidance strictly task-focused).

---

## 2. System Architecture & Technology Stack

### 2.1 Multi-Tier Architecture & Technology Matrix

| Architectural Tier | Technologies & Versions | Responsibilities & Design Patterns |
| :--- | :--- | :--- |
| **Presentation & Reactive UI** | React `19.2.8`, TypeScript `~6.0.2`, Vite `8.3.0`, Tailwind CSS `3.4.17`, Lucide React `1.52.0`, Recharts `3.10.1` | Keyboard-first POS terminal, dual-pane Khata/WhatsApp consoles, monochrome stroke iconography (zero emojis), `en-IN` currency formatting with `tabular-nums`, inline validation banners (zero `alert()` popups). |
| **Client State & Persistence** | Zustand `5.0.15` (`useAuthStore`, `useCartStore`, `useShortcutStore`), TanStack Query `5.104.1`, `localStorage` | Deterministic cart math, held bills, role permission matrix rehydration, active multi-store workspace registry, offline standalone fallback cache. |
| **Document & QR Rendering** | jsPDF `4.2.1`, `qrcode` `1.5.4` | Client-side 80mm thermal and A4 tax invoice PDF generation, high-density structured QR receipt encoding (`billGenerator.ts`). |
| **Desktop Execution & IPC Shell** | Electron `34.3.0`, `@electron/packager`, `electron-builder` | Single-instance lock, persistent window bounds, `contextBridge` IPC (`print-thermal`, `verify-pin`, `get-printers`, `check-printer-status`, `show-save-dialog`, `write-file-to-disk`), OS browser delegation. |
| **Backend REST & Domain Layer** | Java `17`, Spring Boot `3.2.5`, Spring Security, JJWT `0.12.5`, Jakarta Validation, Flyway | Atomic `@Transactional` invoice, stock, *Khata*, credit note, and shift commits; RBAC with `ROLE_` normalization; structured HTTP error handling via `@RestControllerAdvice`. |
| **Database Engines** | Embedded H2 (`./data/clothshoperp`) & MySQL `8.0` | Zero-setup embedded storage for single-counter Windows deployments and relational multi-terminal server persistence via Spring Data JPA / Hibernate. |

### 2.2 End-to-End Architectural Data Flow

```text
+-----------------------------------------------------------------------------------+
|                        ELECTRON DESKTOP HOST PROCESS (main.cjs)                   |
|  - Single-Instance Lock (requestSingleInstanceLock)                               |
|  - Window Bounds Store (window-state.json) & Unsaved Cart Guard (will-prevent-unload)
|  - Native OS Bridges: showSaveDialog, writeFileToDisk, Thermal Print, ContextMenu |
|  - Protocol Router: https://wa.me/... & http(s) -> shell.openExternal()           |
+-----------------------------------------+-----------------------------------------+
                                          ^
                                          | contextBridge (electronAPI)
                                          v
+-----------------------------------------------------------------------------------+
|                 REACT 19 + TYPESCRIPT SPA & ZUSTAND STATE ENGINE                  |
|                                                                                   |
|  +-----------------------+    +----------------------+    +--------------------+  |
|  |   POS Terminal        |    |  Khata & Purchases   |    |  WhatsApp Center   |  |
|  |  - Barcode Scan / F2  |    |  - Customer Udhaar   |    |  - Eligible Queue  |  |
|  |  - METER (0.01) / PCS |    |  - Supplier Payable  |    |    (balance > 0)   |  |
|  |  - F4 Exchange Return |    |  - Direct Alert Btn  |    |  - Live Audit Logs |  |
|  |  - F5/F6/F8 Tenders   |    |                      |    |                    |  |
|  +-----------+-----------+    +----------+-----------+    +---------+----------+  |
|              |                           |                          |             |
|              v                           v                          v             |
|  +-----------------------------------------------------------------------------+  |
|  |        Client Service & Fallback Engine (frontend/src/services/api.ts)      |  |
|  |  - Cart Guardrails (useCartStore) & RBAC/PIN Enforcement (useAuthStore)     |  |
|  |  - Local Offline Store + Optimistic Sync / REST Dispatch                    |  |
|  +-------------------------------------+---------------------------------------+  |
+----------------------------------------|------------------------------------------+
                                         | HTTP / REST + JWT Bearer Token (:8080)
                                         v
+-----------------------------------------------------------------------------------+
|               SPRING BOOT 3.2.5 BACKEND API (com.clothshop.erp)                   |
|                                                                                   |
|  +----------------------+  +-----------------------+  +------------------------+  |
|  | InvoiceController    |  | CustomerController    |  | GlobalExceptionHandler |  |
|  | (@Transactional)     |  | & SupplierController  |  | (@RestControllerAdvice)|  |
|  | - Stock BigDecimal   |  | - Ledger Running Bal  |  | - HTTP 400 / 404 / 409 |  |
|  | - Credit Limit Check |  | - CashShift Sync      |  | - Structured JSON Err  |
|  | - Credit Note Issue  |  |                       |  |                        |
|  +----------+-----------+  +-----------+-----------+  +------------------------+  |
|             |                          |                                          |
|             +------------+-------------+                                          |
|                          v                                                        |
|            +---------------------------+                                          |
|            | JPA / Hibernate + Flyway  |                                          |
|            |  H2 (Embedded) / MySQL 8  |                                          |
|            +---------------------------+                                          |
+-----------------------------------------------------------------------------------+
```

---

## 3. Mathematical Formulations & Domain Algorithms

To ensure deterministic financial parity across client state stores (`cartStore.ts`, `api.ts`) and transactional relational persistence (`InvoiceController.java`, `CustomerController.java`), all billing, tax, stock, and cash-register operations obey five formal invariants.

### 3.1 Continuous & Discrete Stock Adjustment Model
Let $S_t(v) \in \mathbb{R}_{\ge 0}$ denote the available stock of garment or fabric variant $v$ at transaction step $t$, with quantity $q \in \mathbb{R}^+$ (integer steps for `PCS`, decimal steps at $0.01\text{ m}$ granularity for `METER`), and sign $\delta \in \{-1, +1\}$ representing sale outward deduction ($\delta = -1$) or exchange/GRN inward addition ($\delta = +1$):

$$S_{t+1}(v) = \max\Big(0,\; \operatorname{round}_2\big(S_t(v) + \delta \cdot q\big)\Big), \quad \delta \in \{-1, +1\},\; q \in \mathbb{R}^+$$

where $\operatorname{round}_2(x) = \lfloor 100x + 0.5 \rfloor / 100$ maps JavaScript IEEE-754 intermediate floats and Java `BigDecimal(..., scale=2, RoundingMode.HALF_UP)` to identical two-decimal representations. When `blockNegativeStock = true` and $\delta = -1$, checkout and cart mutation enforce the pre-condition $q \le S_t(v)$.

### 3.2 Line-Item Net Valuation (Percentage vs. Flat Discount)
For a cart or invoice line item with unit price $P_u \ge 0$, quantity $q > 0$, discount magnitude $d \ge 0$, and discount mode $\text{type} \in \{\text{PERCENT}, \text{FLAT}\}$:

$$L_{\text{net}} = \max\Big(0,\; \operatorname{round}_2\big(P_u \cdot q - D\big)\Big), \quad D = \begin{cases} \dfrac{P_u \cdot q \cdot d}{100}, & \text{if } \text{type} = \text{PERCENT} \\ d, & \text{if } \text{type} = \text{FLAT} \end{cases}$$

### 3.3 Split-Tender Credit Limit Invariant
Given an invoice grand total $G_{\text{total}} \ge 0$ settled via tender vector $(C_{\text{cash}}, C_{\text{upi}}, C_{\text{card}}, C_{\text{split}})$ satisfying:

$$G_{\text{total}} = C_{\text{cash}} + C_{\text{upi}} + C_{\text{card}} + C_{\text{split}}$$

and a registered customer $c$ with pre-transaction receivable balance $B_{\text{curr}}(c)$ and configured credit ceiling $L_{\text{credit}}(c)$, any checkout introducing positive credit exposure ($C_{\text{split}} > 0$ under `SPLIT` or $C_{\text{split}} = G_{\text{total}}$ under `CREDIT`) is admitted if and only if a valid customer record $c$ exists and:

$$B_{\text{curr}}(c) + C_{\text{split}} \le L_{\text{credit}}(c)$$

Violations reject transaction commit with a structured `400 Bad Request` / `409 Conflict` exception and block invoice creation prior to stock or ledger mutation.

### 3.4 Daily Cash Drawer Expected Balance Equation
Let $O_{\text{float}}$ denote the opening shift cash float. Over shift interval $\mathcal{T}$, let $\mathcal{I}_{\text{cash}}$ denote cash tenders from both pure `CASH` sales ($C_{\text{cash}} = \text{paidAmount}$) and `SPLIT` sales ($C_{\text{cash}} = \text{splitCashAmount}$), $\mathcal{K}_{\text{in,cash}}$ denote customer *Khata* debt settlements collected in cash (`PAYMENT_RECEIVED` with `mode = CASH`), and $\mathcal{K}_{\text{out,cash}}$ denote cash refunds or advances paid out (`PAYMENT_GIVEN` with `mode = CASH`). Expected closing drawer cash $E_{\text{cash}}$ is:

$$E_{\text{cash}} = O_{\text{float}} + \sum_{i \in \mathcal{I}_{\text{cash}}} S_{\text{cash}}(i) + \sum_{k \in \mathcal{K}_{\text{in,cash}}} K_{\text{in,cash}}(k) - \sum_{r \in \mathcal{K}_{\text{out,cash}}} K_{\text{out,cash}}(r)$$

End-of-day drawer audit computes variance $\Delta = A_{\text{counted}} - E_{\text{cash}}$, classifying $\Delta = 0$ as balanced, $\Delta < 0$ as shortage, and $\Delta > 0$ as excess.

### 3.5 Store Credit Voucher Issuance on Negative Net Exchange
During an `F4` garment exchange workflow returning prior item value $R_{\text{ret}} \ge 0$ against new purchase value $P_{\text{new}} \ge 0$, net taxable exchange balance is $T_{\text{net}} = P_{\text{new}} - R_{\text{ret}}$. When return value exceeds new purchase value, a redeemable `StoreCreditNote` voucher $V_{\text{credit}}$ is atomically issued:

$$V_{\text{credit}} = \begin{cases} |T_{\text{net}}|, & \text{if } T_{\text{net}} < 0 \\ 0, & \text{otherwise} \end{cases}$$

---

## 4. Empirical Fault Audit & Verification Matrix (`BUG-001` through `BUG-016`)

A full-stack static and behavioral code audit documented in [BUG_AUDIT_AND_FIX_REPORT.md](file:///d:/ERP%20SYSTEM/BUG_AUDIT_AND_FIX_REPORT.md) uncovered 16 defects across billing math, credit/drawer accounting, Electron OS runtime integration, and operator ergonomics.

### 4.1 Category Summary

| Category | Defect IDs | Severity Distribution | Verification Status |
| :--- | :--- | :--- | :--- |
| **Financial & Inventory Integrity** | `BUG-001`–`BUG-004`, `BUG-010`, `BUG-015`, `BUG-016` | 3 Critical, 2 High, 2 Medium | Code resolved; verified via `tsc`, `vite`, `javac` |
| **Desktop Runtime & OS Integration** | `BUG-005`–`BUG-008`, `BUG-011`, `BUG-013` | 3 High, 2 Medium, 1 Low | Code resolved; verified via `tsc`, `oxlint`, IPC inspection |
| **Operator Ergonomics & Accessibility** | `BUG-009`, `BUG-012`, `BUG-014` | 2 Medium, 1 Low | Code resolved; verified via `tsc`, `oxlint`, hook audit |

### 4.2 Complete Defect & Designed Regression Test Matrix

| Defect ID | Subsystem | Root Cause | Resolution Mechanism | Proposed Automated Verification Case (`Vitest` / `Playwright`) |
| :--- | :--- | :--- | :--- | :--- |
| **`BUG-001`** | POS & Inventory (`api.ts`, `ProductVariant.java`) | `Math.round(item.quantity)` and `Integer` JPA stock fields truncated decimal meter sales (`1.25 m -> 1 m`, `0.40 m -> 0 m`). | Replaced with 2-decimal `Number((stock - qty).toFixed(2))` and `BigDecimal(10,2)` columns across `ProductVariant` & `InventoryMovement`. | **Vitest:** Sell `1.25 m` and `0.40 m` from `10.00 m` variant; assert stock `=== 8.35`, then exchange `0.35 m` and assert `8.70`. |
| **`BUG-002`** | Credit Control (`api.ts`, `PaymentModal.tsx`, `InvoiceController.java`) | Credit limit check only inspected `paymentMode === 'CREDIT'`, letting `SPLIT` mode bypass `creditLimit` and missing customer checks. | Unified credit calculation `creditPortion = CREDIT ? total : splitDetails.credit`; enforce customer presence and `balance + creditPortion <= creditLimit`. | **Vitest:** Set customer balance `₹4,900`, limit `₹5,000`; submit `SPLIT` (`₹10 Cash + ₹500 Credit`); assert rejection error before persistence. |
| **`BUG-003`** | Cash Shift Drawer (`api.ts`, `InvoiceController.java`, `CustomerController.java`) | `SPLIT` cash portions and `CASH` Khata receipts/refunds omitted from `CashShift.expectedCash`. | Added `splitCashAmount` extraction to `cashSales` and wired `CASH` Khata `PAYMENT_RECEIVED` / `PAYMENT_GIVEN` into `cashReceived` / `cashRefunds` & `expectedCash`. | **Vitest:** Open shift float `₹1,000`; run `SPLIT (₹500 Cash + ₹1,500 UPI)` and `₹1,000` Cash Khata receipt; assert `expectedCash === 2500`. |
| **`BUG-004`** | Exchange Voucher (`PaymentModal.tsx`, `StoreCreditNote.java`) | `PaymentModal` dropped `returnRefInvoiceNumber`, `creditNoteIssued`, and `creditNoteRedeemed` during checkout submit. | Forwarded all exchange credit fields from `useCartStore` into `PaymentModal` payload and persisted `StoreCreditNote` atomically in backend. | **Playwright:** Press `F4`, return `₹2,500` SKU, add `₹1,500` SKU, settle via `PaymentModal`; assert `StoreCreditNote` created for `₹1,000`. |
| **`BUG-005`** | Electron Shell (`main.cjs`) | Missing `app.requestSingleInstanceLock()` allowed multiple Windows instances to race on storage and serial printer handles. | Added `requestSingleInstanceLock()`; quit duplicate launch and focus/restore/maximize active `mainWindow` on `second-instance`. | **Playwright (Electron):** Spawn second process while primary window exists; verify duplicate PID exits and existing window regains focus. |
| **`BUG-006`** | Electron Shell (`main.cjs`) | Hardcoded `1366x768` window dimensions discarded user screen placement and maximized state on exit. | Persisted `{ width, height, x, y, isMaximized }` in `%APPDATA%/ClothShopERP/window-state.json` on `resize`, `move`, and `close`. | **Playwright (Electron):** Resize/maximize window, close app, inspect `window-state.json`, relaunch and assert restored bounds. |
| **`BUG-007`** | Desktop Messaging (`main.cjs`, `whatsappShare.ts`) | `window.open('https://wa.me/...')` opened blank internal Chromium windows instead of host browser/WhatsApp app. | Intercepted `setWindowOpenHandler` and `will-navigate` in `main.cjs` to route non-local `http(s)` links through `shell.openExternal()`. | **Playwright (Electron):** Trigger WhatsApp reminder button; spy on `shell.openExternal` URI starting with `https://wa.me/91` and assert no child `BrowserWindow`. |
| **`BUG-008`** | Input Ergonomics (`main.cjs`) | `Menu.setApplicationMenu(null)` left editable inputs without right-click Cut/Copy/Paste context menus. | Attached `webContents.on('context-menu')` displaying native `Cut`, `Copy`, `Paste`, `Select All` menu when `params.isEditable`. | **Playwright (Electron):** Emit `context-menu` IPC on `#pos-barcode-search` with `isEditable: true`; verify clipboard role menu construction. |
| **`BUG-009`** | Barcode Scanning (`POSPage.tsx`) | `searchInput` retained previous barcode after `Enter`, concatenating consecutive laser scanner bursts. | Cleared `setSearchInput('')` synchronously on match and restored input focus via `requestAnimationFrame`. | **Playwright:** Type `8901234567890{Enter}` followed immediately by `8909876543210{Enter}`; assert both items add cleanly with empty input after each. |
| **`BUG-010`** | Cart Pricing (`POSPage.tsx`) | Negotiated `customTotal` persisted after adding/removing items, causing under-billing on modified carts. | Reset `customTotal` (and cleared discount when cart empties) via `itemsSignature` synchronization effect. | **Vitest / Playwright:** Add `₹1,200` item, set `customTotal = 1000`, add `₹500` item; assert `customTotal` resets and payable total reflects updated cart. |
| **`BUG-011`** | File & Print IPC (`main.cjs`, `preload.cjs`, `ReportsPage.tsx`) | CSV exports bypassed Windows Save Dialog and silent printing lacked printer status diagnostics. | Added `show-save-dialog`, `write-file-to-disk`, `get-printers`, and `check-printer-status` IPC handlers with web download fallback. | **Playwright (Electron):** Invoke Export CSV with mocked `dialog.showSaveDialog`; verify `writeFileToDisk` writes CSV to chosen destination path. |
| **`BUG-012`** | Modal Accessibility (`useFocusTrap.ts`, all modals) | `Tab` escaped modals into background sidebar and closing modals dropped focus from POS search input. | Built `useFocusTrap.ts` trapping `Tab`/`Shift+Tab`, binding `Escape` close, and restoring focus to `#pos-barcode-search`. | **Playwright:** Open `PaymentModal`, press `Tab` through all controls; assert `document.activeElement` remains inside modal and returns to search on `Esc`. |
| **`BUG-013`** | Session Safety (`POSPage.tsx`, `AppLayout.tsx`, `main.cjs`) | Closing window while active items remained in POS cart silently discarded unbilled transactions. | Added `beforeunload` guard when `items.length > 0` coupled with `will-prevent-unload` native OS confirmation dialog in `main.cjs`. | **Playwright (Electron):** Add item to cart, click window close; assert native unload confirmation dialog prevents silent exit. |
| **`BUG-014`** | Operator UI (`AppLayout.tsx`) | Cashiers lacked an on-screen hotkey reference for `F2`–`F10`, `↑↓`, and `Esc`. | Added persistent compact 32px footer bar displaying context-aware function-key shortcut badges. | **Playwright:** Inspect bottom viewport layout at desktop resolution; assert footer renders all active function-key shortcut indicators without overflow. |
| **`BUG-015`** | Stock Guardrail (`cartStore.ts`, `POSPage.tsx`) | `updateQuantity()` omitted `blockNegativeStock` cap enforced in `addItem()`, letting users type or increment past stock. | Persisted `maxStock` on `CartItem` and enforced `qty <= maxStock` inside `updateQuantity()` with inline error banner feedback. | **Vitest:** With `blockNegativeStock = true` and `stock = 2`, call `addItem` (`qty=1`) then `updateQuantity(..., 5)`; assert failure/cap at `2`. |
| **`BUG-016`** | Discount Engine (`api.ts`, `POSPage.tsx`, `PaymentModal.tsx`) | Percentage item discounts (`PERCENT`) were treated as flat rupee deductions in fallback `createInvoice` math. | Forwarded `discountType` across UI/payload and evaluated `(unitPrice * quantity * discount) / 100` for `PERCENT`. | **Vitest:** Bill `₹2,000` item with `discount = 10`, `discountType = 'PERCENT'`; assert persisted `lineNet === 1800` (not `1990`). |

---

## 5. Desktop Security & Data Integrity Controls

Retail POS terminals face physical and software threats distinct from single-user productivity software: unattended counter terminals between shifts, unauthorized retrospective bill tampering, accidental process duplication corrupting local storage, arbitrary external URL execution inside privileged browser frames, and malformed or negative monetary payloads.

### 5.1 Threat Model & Implemented Mitigations

1. **Role-Based Access Control (RBAC) & PIN Escalation:**
   - Normalized 6-role taxonomy (`OWNER`, `MANAGER`, `CASHIER`, `ACCOUNTANT`, `TAILOR`, `INVENTORY_MANAGER`) enforced identically across TypeScript (`types/index.ts`), `authStore.ts`, UI route guards (`App.tsx`), global keyboard shortcuts (`GlobalShortcutListener.tsx`), and Spring Security authorities (handling `ROLE_` prefix normalization).
   - Sensitive retrospective invoice edits trigger `InvoiceEditPinModal.tsx` and server-side validation against `StoreProfile.ownerPin` / authenticated admin accounts, recording immutable `AuditLog` entries (`AUTH_METHOD`, `BEFORE`/`AFTER` snapshots).
   - Quick terminal switching resets active permissions and cashier attributions immediately so downgrading from `OWNER`/`MANAGER` to `CASHIER` strips privileged views without residual state.
2. **Electron Process & IPC Sandboxing (`main.cjs`, `preload.cjs`):**
   - `BrowserWindow` runs with `contextIsolation: true` and `nodeIntegration: false`, prohibiting arbitrary Node.js / filesystem access from React components.
   - `preload.cjs` exposes a minimal, frozen `window.electronAPI` whitelist (`printThermal`, `verifyPin`, `getPrinters`, `checkPrinterStatus`, `showSaveDialog`, `writeFileToDisk`).
   - All untrusted outbound links (`https://wa.me/...`) are denied inside Electron frames (`setWindowOpenHandler` / `will-navigate`) and delegated exclusively to the host OS browser via `shell.openExternal`.
3. **Atomic Backend Validation & Exception Uniformity (`GlobalExceptionHandler.java`):**
   - Multi-step checkout (`InvoiceController.createInvoice`) executes inside `@Transactional` boundaries validating non-empty items, strictly positive quantities, unique invoice numbers (`409 Conflict`), physical stock bounds, credit ceilings, `CashShift` updates, and `StoreCreditNote` issuance/redemption as one atomic unit.
   - `GlobalExceptionHandler` intercepts `EntityNotFoundException` (`404`), `IllegalArgumentException` (`400`), `IllegalStateException` (`409`), and unhandled exceptions (`500`), returning deterministic JSON error payloads rather than stack-trace crashes.

---

## 6. Verification Results, Evaluation Protocol & Comparative Analysis

### 6.1 Observed Build & Static Verification Results
In accordance with strict empirical reporting standards, the following checks were directly executed against the current codebase after the final refactor pass:

| Verification Gate | Command / Scope | Observed Outcome |
| :--- | :--- | :--- |
| **TypeScript & Vite Production Bundle** | `npm run build` (`tsc -b && vite build`) in `frontend/` | **PASSED (`exit 0`)** — `2,734` modules transformed in `4.36s`, `0` TypeScript errors. |
| **Frontend Static Linter** | `npm run lint` (`oxlint`) across `45` frontend files | **PASSED (`exit 0`)** — `0` errors (`131` non-blocking style/hook warnings). |
| **Java 17 Backend Compilation** | `javac -encoding UTF-8 -d backend/target/classes` across all Spring Boot sources | **PASSED (`exit 0`)** — All JPA entities, repositories, config, and controllers compiled cleanly. |
| **Commercial UI Emoji Audit** | Regex scan (`[\u2600-\u27BF] \|\p{Cs}`) across `frontend/src`, `frontend/electron`, `frontend/index.html`, `backend/src` | **PASSED (`0` matches)** — 100% decorative Unicode emoji elimination verified. |
| **Browser Popup (`alert`) Audit** | Scan (`\balert\s*\(`) across `frontend/src` & `frontend/electron` | **PASSED (`0` executable calls)** — 1 match in `POSPage.tsx:84` is an inline explanatory comment only; all validation uses inline banners. |

> **Methodological Note on Runtime & Latency Benchmarks:** While static compilation, linting, and source-level audits succeeded cleanly above, automated runtime test runners (`vitest`, `playwright`) are not yet installed in `frontend/package.json` and live end-to-end runtime timings have not yet been executed in CI. Section 6.2 defines the target engineering benchmark protocol designed for full empirical capture prior to conference submission.

### 6.2 Proposed Automated Test & Latency Benchmark Protocol

| Benchmark / Suite Metric | Experimental Target / Budget | Instrumentation Method |
| :--- | :--- | :--- |
| **Defect Regression Suite (`BUG-001`–`BUG-016`)** | `16 / 16` automated cases passing (`100%` branch pass rate) | Execute matrix in Section 4.2 under `Vitest` (store/API unit math) + `Playwright` (`_electron.launch` desktop workflows). |
| **Barcode Scan-to-Cart Insertion Latency** | $< 15\text{ ms}$ (P95) | Measure `performance.now()` delta from `Enter` keydown on `#pos-barcode-search` to committed Zustand cart render on a 2,000-SKU synthetic catalog (`generate1000Inventory.js`). |
| **Atomic Checkout Commit Latency** | $< 40\text{ ms}$ local / $< 120\text{ ms}$ REST + H2 | Measure checkout dispatch through stock deduction, `CustomerLedger` balance update, `StoreCreditNote` issuance, and `CashShift` reconciliation. |
| **1-Click WhatsApp Alert Queue Prep** | $< 25\text{ ms}$ | Measure template variable substitution (`{Name}`, `{Amount}`, `{ShopName}`, `{UPI}`), URL encoding, and `CommunicationLog` state prepending per dispatch. |

### 6.3 Comparative Feature Matrix

| Capability | Legacy Paper Khata & Bill Books | Generic Cloud-Only Retail POS | **Proposed Desktop-First Hybrid POS & Khata ERP** |
| :--- | :--- | :--- | :--- |
| **Fractional Meter (`0.01 m`) + Discrete `PCS` Stock** | Manual mental arithmetic | Typically integer-only; truncates cut pieces | Dual `METER` (`BigDecimal(10,2)`) & `PCS` precision |
| **Split-Tender (`Cash + UPI + Credit`) Credit Guard** | Post-hoc reconciliation errors | Often bypasses credit cap in split mode | Unified ceiling guard across `CREDIT` & `SPLIT` |
| **End-of-Day Cash Drawer + Khata Math** | Manual nightly tally | Excludes Khata repayments/split cash | Exact `CashShift` formula across sales & Khata |
| **Customer & Supplier Khata + WhatsApp Queue** | Separate notebooks; manual calls | Usually absent or paid SMS gateway add-on | 50/50 split Alert Center + `wa.me` logs + inline Khata modal |
| **Offline Continuity & Hardware Ergonomics** | Paper offline only | Fails when ISP drops; browser tab risks | Standalone Electron shell + single-instance lock + ESC/POS |
| **Commercial Operator Clarity** | Handwritten variability | Visual clutter / inconsistent focus | Zero-emoji Lucide UI, `tabular-nums`, full keyboard nav |

---

## 7. Conclusion & Future Research Directions

This work demonstrates how aligning domain-specific mathematical invariants (fractional textile inventory, split-tender credit ceilings, drawer cash conservation, and negative-net exchange credit notes) with a sandboxed, keyboard-first Electron desktop architecture resolves systemic failure modes in Indian textile retail operations. Through systematic defect auditing (`BUG-001`–`BUG-016`), zero-emoji UI standardization, and strict build/lint/backend verification, the resulting system bridges offline counter speed with double-entry financial integrity.

Future research and engineering extensions include:
1. **WhatsApp Business Cloud API Integration:** Adding server-side webhook ingestion for automated `DELIVERED` and `READ` delivery receipts alongside existing zero-cost `https://wa.me` click-to-chat dispatch.
2. **Automated GST E-Invoicing & GSTR-1 Export:** Direct JSON schema generation compliant with Indian GSTN portals for B2B/B2C textile tax filing, stratified by `< ₹1,000` (5%) and `>= ₹1,000` (12%) garment slabs.
3. **Lightweight Local Telemetry & Demand Forecasting:** Time-series reorder prediction using historical seasonal festival spikes (e.g., Diwali, wedding seasons) and dead-stock aging telemetry (`60 / 90 / 180+` days) directly inside the embedded desktop footprint.
