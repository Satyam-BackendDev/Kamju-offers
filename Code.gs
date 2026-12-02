/**
 * Kamju Creatives — Offer Letter backend (Google Apps Script)
 * ------------------------------------------------------------
 * Saves every Accept / Decline into this Google Sheet,
 * stores uploaded documents (Aadhaar, PAN, KYC, photo) in a private
 * Google Drive folder per candidate, and emails HR an alert.
 *
 * Setup: see SETUP.md. Paste this whole file into
 * Google Sheet → Extensions → Apps Script → Code.gs
 */

// Leave blank to send alerts to the Google account that owns this script.
const NOTIFY_EMAIL = "";
const SHEET_NAME   = "Offer Responses";
const ROOT_FOLDER  = "Kamju Creatives – Offer Documents";
const MAX_BYTES    = 6 * 1024 * 1024;               // per file
const ALLOWED      = ["image/jpeg", "image/png", "application/pdf"];

const HEADERS = [
  "Timestamp", "Acceptance ID", "Status", "Offer Ref", "Offered Name", "Designation", "Department", "CTC (₹/yr)", "Reporting To",
  "Full Name", "Father/Guardian", "DOB", "Gender", "Mobile", "Email", "Address",
  "Emergency Contact", "Emergency Phone", "Aadhaar No.", "PAN No.", "KYC Type", "e-Signature", "Place & Date",
  "Decline Reason", "Documents Folder", "Aadhaar Front", "Aadhaar Back", "PAN Card", "Photo", "KYC Document", "Certificate"
];
const FILE_COLS = ["Aadhaar_Front", "Aadhaar_Back", "PAN_Card", "Photo", "KYC_Document", "Certificate"];

function doGet() {
  return ContentService.createTextOutput("Kamju Creatives offer endpoint is running.");
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    const action = d.action === "decline" ? "Declined" : "Accepted";
    const c = d.candidate || {};
    const o = d.offer || {};
    const ref = clean(d.ref, 60);
    const fullName = clean(c.fullName, 120);
    if (!fullName) throw new Error("Name is required.");

    if (action === "Accepted") {
      if (!/^[2-9]\d{11}$/.test(String(c.aadhaar || ""))) throw new Error("Invalid Aadhaar number.");
      if (!/^[A-Z]{5}\d{4}[A-Z]$/.test(String(c.pan || ""))) throw new Error("Invalid PAN number.");
    }

    const id = "KC-" + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyMMdd-HHmmss") + "-" + Math.floor(Math.random() * 900 + 100);

    // Save documents
    const links = {};
    let folderUrl = "";
    const files = Array.isArray(d.files) ? d.files.slice(0, 8) : [];
    if (files.length) {
      const root = getFolder(ROOT_FOLDER);
      const folder = root.createFolder(safeName(fullName + " – " + ref + " – " + id));
      folderUrl = folder.getUrl();
      files.forEach(function (f) {
        if (ALLOWED.indexOf(f.type) === -1) throw new Error("File type not allowed: " + f.type);
        const bytes = Utilities.base64Decode(f.data);
        if (bytes.length > MAX_BYTES) throw new Error("A file is larger than 6 MB.");
        const field = FILE_COLS.indexOf(f.field) > -1 ? f.field : "Other";
        const ext = f.type === "application/pdf" ? "pdf" : (f.type === "image/png" ? "png" : "jpg");
        const file = folder.createFile(Utilities.newBlob(bytes, f.type, field + "_" + safeName(fullName) + "." + ext));
        links[field] = file.getUrl();
      });
    }

    const sh = getSheet();
    sh.appendRow([
      new Date(), id, action, ref, clean(o.name, 120), clean(o.role, 120), clean(o.dept, 120), clean(o.ctc, 30), clean(o.mgr, 120),
      fullName, clean(c.fatherName, 120), clean(c.dob, 20), clean(c.gender, 30), clean(c.mobile, 15), clean(c.email, 120), clean(c.address, 500),
      clean(c.emgName, 120), clean(c.emgPhone, 15), clean(c.aadhaar, 12), clean(c.pan, 10), clean(c.kycType, 60), clean(c.esign, 120), clean(c.placeDate, 60),
      clean(c.reason, 1000), folderUrl
    ].concat(FILE_COLS.map(function (k) { return links[k] || ""; })));

    // Email alert
    const to = NOTIFY_EMAIL || Session.getEffectiveUser().getEmail();
    if (to) {
      const subject = (action === "Accepted" ? "✅ Offer ACCEPTED: " : "❌ Offer declined: ") + fullName + " – " + clean(o.role, 80);
      const body = [
        "Status: " + action,
        "Candidate: " + fullName,
        "Designation: " + clean(o.role, 120),
        "Offer ref: " + ref,
        "Acceptance ID: " + id,
        action === "Accepted" ? "Mobile: " + clean(c.mobile, 15) + "  |  Email: " + clean(c.email, 120) : "Reason: " + (clean(c.reason, 1000) || "—"),
        folderUrl ? "Documents: " + folderUrl : "",
        "",
        "Full record: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()
      ].filter(String).join("\n");
      MailApp.sendEmail(to, subject, body);
    }

    return json({ ok: true, id: id });
  } catch (err) {
    return json({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

// ---------- helpers ----------
function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold").setBackground("#0f1f3d").setFontColor("#ffffff");
    sh.setFrozenRows(1);
    // keep Aadhaar / mobile as text so leading digits are not lost
    sh.getRange("N:N").setNumberFormat("@"); sh.getRange("R:S").setNumberFormat("@");
  }
  return sh;
}
function getFolder(name) {
  const it = DriveApp.getFoldersByName(name);
  return it.hasNext() ? it.next() : DriveApp.createFolder(name);
}
function clean(v, max) {
  let s = String(v == null ? "" : v).trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;   // block spreadsheet formula injection
  return s;
}
function safeName(s) { return String(s).replace(/[\\/:*?"<>|#%]/g, "").slice(0, 120); }
function json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/** Run once from the editor to grant permissions and create the sheet + folder. */
function setup() { getSheet(); getFolder(ROOT_FOLDER); Logger.log("Ready: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()); }
