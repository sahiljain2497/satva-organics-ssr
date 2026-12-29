/**
 * Google Apps Script Web App to store Satva Organics website enquiries in a Google Sheet.
 *
 * Deployment steps:
 * 1. Create a Google Sheet with a tab named "Leads" (or let this script create it).
 * 2. Open Extensions -> Apps Script and paste this file.
 * 3. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 4. Copy the Web app URL (https://script.google.com/macros/s/.../exec) into:
 *      src/app/core/constants/sheet-lead.constants.ts (SHEET_WEBHOOK_URL)
 */

const SHEET_NAME = 'Leads';
const HEADERS = [
  'Submitted At (UTC)',
  'Name',
  'Phone',
  'Location',
  'Requirement',
  'Message',
  'Source Page',
  'Form',
  'Language',
];

function doPost(e) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
  }

  const raw = (e && e.postData && e.postData.contents) || '{}';
  const data = JSON.parse(raw);

  sheet.appendRow([
    data.submittedAt || new Date().toISOString(),
    data.name || '',
    data.phone || '',
    data.location || '',
    data.requirement || '',
    data.message || '',
    data.sourcePage || '',
    data.formName || '',
    data.language || '',
  ]);

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(
    ContentService.MimeType.JSON,
  );
}
