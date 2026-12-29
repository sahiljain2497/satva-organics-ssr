/**
 * Google Apps Script Web App URL that appends form enquiries to a Google Sheet.
 *
 * Setup:
 * 1. Open a Google Sheet -> Extensions -> Apps Script.
 * 2. Paste scripts/google-sheet-lead-webhook.gs and Deploy -> New deployment -> Web app
 *    (Execute as: Me, Who has access: Anyone).
 * 3. Paste the generated https://script.google.com/macros/s/.../exec URL below.
 *
 * Leave empty to keep WhatsApp-only flow without failing form submissions.
 */
export const SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbx5XrBqHVP9bybIihP0hZdR7Ga6QkvzXsg5mgRshtGs_B_mzc5E7TwTNFgD3eFd6iYHtg/exec';
