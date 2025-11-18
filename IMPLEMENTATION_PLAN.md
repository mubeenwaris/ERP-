# Sale Invoice Customization – Implementation Plan

## Overview
Add a new tenant-scoped configuration module that lets admins fully customize sale invoices (print & PDF). Work is divided into four phases so we can ship incremental value while keeping the system stable.

---

## Phase 1 – Foundation & Data Model
**Goals**
- Create the Settings → Configurations → Sale Invoice page shell.
- Persist invoice settings per tenant.
- Apply base settings (language, page size, section toggles, editable fields) to the current invoice.

**Tasks**
1. **Backend**
   - Add `invoice_settings` table (tenantId, language, pageSize, template, editableFields, visibleSections, styleConfig JSON, updatedAt).
   - Endpoints under `/settings/invoice`:  
     `GET` returns current settings (with defaults).  
     `PUT` saves updates (validated DTO).  
   - Add permission `settings.update_invoice` to RBAC seed.
2. **Frontend**
   - New route `frontend/app/settings/configurations/page.tsx` with React Query hook (`useInvoiceSettings`).
   - Form controls: language radios, invoice size (A4 portrait/landscape, A5, 80 mm), toggles for customer info/payment summary/bilty/notes, editable fields (quantity & unit price).  
   - “Reset to default” button.
3. **Invoice rendering**
   - Introduce helper `getInvoiceSettings()` (cached) used by `printInvoice.ts` and `generateInvoicePDF.ts`.
   - Apply settings: translate labels, adjust page size/orientation, hide sections, enforce editable fields in POS cart (`CartItems.tsx`).

**Deliverables**
- Configurations page (basic controls) with tenant-scoped persistence.
- Invoice print & PDF reflect language, page size, and section toggles.
- POS cart respects editable-field switches.

---

## Phase 2 – Layout & Styling Controls
**Goals**
- Provide fine-grained styling (fonts, colors, spacing, logo placement).
- Add a live preview so admins see changes immediately.

**Tasks**
1. **Backend**
   - Extend `styleConfig` (fontFamily, fontSizes header/body/table, color palette, margin/padding, logo alignment, table options, footer text).
   - Update DTO validation with ranges (font sizes 10–24, margin limits, etc.).
2. **Frontend**
   - Live preview component using sample sale data (render same markup as `printInvoice` within the page).
   - New controls: font family dropdown, sliders for font sizes & margins, color pickers, logo alignment/size, column chooser (drag order), decimal precision toggles.
   - Persist all fields; preview updates in real time.
3. **Invoice rendering**
   - Shared utility `applyInvoiceStyles(settings)` consumed by both print & PDF functions.
   - Ensure CSS & jsPDF output honor the saved styles (colors, fonts, spacing, column order).

**Deliverables**
- Fully styleable invoice (typography, colors, layout).
- Accurate live preview.
- Print & PDF remain consistent with preview.

---

## Phase 3 – Advanced Features & Presets
**Goals**
- Allow multiple templates/presets, invoice-specific logos, and advanced sections (QR, signatures, custom footer text).
- Enable backup/restore of settings.

**Tasks**
1. **Backend**
   - New `invoice_templates` table (tenantId, name, settings JSON, isDefault).
   - Endpoints for CRUD + apply preset (`POST/PUT/DELETE /settings/invoice/templates`, `POST /.../:id/apply`).
   - Invoice-logo upload endpoint (reuse branding upload service).
2. **Frontend**
   - Preset management UI (list, duplicate, delete, set default).
   - Buttons “Save as preset”, “Apply preset”.
   - Invoice-logo uploader with preview.
   - Toggles for QR/barcode, cashier info, signature line, custom footer text, multi-language labels per field.
   - Export/import JSON (download config, upload to restore).
3. **Invoice rendering**
   - Generate QR/barcode (sale ID URL) in print/PDF.
   - Use invoice-specific logo when available (fallback to branding logo).
   - Render signature lines, custom footer text, optional sections.

**Deliverables**
- Multiple presets per tenant with apply/reset workflow.
- Advanced sections and logo overrides.
- Config backup/restore.

---

## Phase 4 – POS Integration, Permissions & Performance
**Goals**
- Surface configuration context in POS, tighten permissions, and optimize performance.

**Tasks**
1. **POS UI**
   - Display badges indicating enforced restrictions (e.g., “Unit price locked by config”).
   - Optional preset dropdown in checkout to select a template per sale (if enabled).
   - Quick link to Configurations page for authorized users.
2. **Permissions & Audit**
   - Ensure `settings.update_invoice` is required for edits; add view-only permission if needed.
   - Audit log each change (old vs new settings, user ID, timestamp).
3. **Caching & Performance**
   - Cache invoice settings per tenant (memory/Redis) for fast access; invalidate on update.
   - Preload settings during POS boot to avoid fetch on every print.
4. **Testing & Documentation**
   - Jest/unit tests for API + reducers.
   - Integration tests for preview rendering.
   - Update docs/help center with customization guide.

**Deliverables**
- POS-aware UX cues, permissioned access, faster invoice rendering, full test + documentation coverage.

---

## Timeline (indicative)

| Phase | Scope | Estimated Duration |
|------|-------|--------------------|
| Phase 1 | Data model, API, basic controls, apply to print/PDF | 1.5–2 weeks |
| Phase 2 | Styling controls + live preview | ~2 weeks |
| Phase 3 | Presets, logo overrides, advanced sections, backup/restore | 2–2.5 weeks |
| Phase 4 | POS integration, permissions, caching, docs/tests | ~1 week |

Each phase is deployable independently, keeping multi-tenant isolation intact throughout.

