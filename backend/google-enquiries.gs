// Deploy this script as a web app executing as the owner. Run setup once first.
const HEADERS = ["Reference", "Received (UTC)", "Enquiry", "Name", "Email", "Phone", "Departure", "Adults", "Children", "Message", "Email sent (UTC)"];

function setup() {
  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty("WEBHOOK_SECRET")) {
    properties.setProperty("WEBHOOK_SECRET", Utilities.getUuid() + Utilities.getUuid());
  }
  if (!properties.getProperty("SPREADSHEET_ID")) {
    const spreadsheet = SpreadsheetApp.create("Jumbo Travel Website Enquiries");
    const sheet = spreadsheet.getSheets()[0];
    sheet.setName("Enquiries");
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.autoResizeColumns(1, HEADERS.length);
    properties.setProperty("SPREADSHEET_ID", spreadsheet.getId());
  }
  if (!properties.getProperty("RECIPIENT")) properties.setProperty("RECIPIENT", "fudhailmrahman@gmail.com");
}

function result(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function safeCell(value) {
  // Keep customer-supplied text literal in Sheets, including phone numbers.
  return typeof value === "string" && /^[=+\-@\s]/.test(value) ? "'" + value : value;
}

function doPost(event) {
  const properties = PropertiesService.getScriptProperties();
  const data = JSON.parse(event.postData.contents);
  const secret = properties.getProperty("WEBHOOK_SECRET");
  const recipient = properties.getProperty("RECIPIENT");
  if (!secret || data.secret !== secret || data.recipient !== recipient || !["fudhailmrahman@gmail.com", "holidays@jumbotravels.com"].includes(recipient)) {
    return result({ ok: false });
  }
  const spreadsheetId = properties.getProperty("SPREADSHEET_ID");
  if (!spreadsheetId || (data.sheetId && data.sheetId !== spreadsheetId)) return result({ ok: false });
  if (data.action === "check") {
    try {
      const sheet = SpreadsheetApp.openById(spreadsheetId).getSheetByName("Enquiries");
      return result({ ok: Boolean(sheet), checked: true, sheetId: spreadsheetId });
    } catch (_) { return result({ ok: false }); }
  }
  const enquiry = data.enquiry;
  if (!enquiry || !/^JT-[A-F0-9]{16}$/.test(enquiry.reference)) return result({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const sheet = SpreadsheetApp.openById(properties.getProperty("SPREADSHEET_ID")).getSheetByName("Enquiries");
    const last = sheet.getLastRow();
    const existing = last > 1 ? sheet.getRange(2, 1, last - 1, 1).createTextFinder(enquiry.reference).matchEntireCell(true).findNext() : null;
    let row = existing ? existing.getRow() : last + 1;
    const values = [enquiry.reference, enquiry.createdAt, enquiry.packageTitle, enquiry.name, enquiry.email, enquiry.phone, enquiry.departure, enquiry.adults, enquiry.children, enquiry.message];
    if (!existing) {
      sheet.getRange(row, 1, 1, values.length).setValues([values.map(safeCell)]);
      SpreadsheetApp.flush();
    }
    if (!sheet.getRange(row, 11).getValue()) {
      const body = HEADERS.slice(0, 10).map((heading, index) => heading + ": " + (values[index] ?? "")).join("\n");
      MailApp.sendEmail({ to: recipient, subject: "Jumbo Travel enquiry " + enquiry.reference, body, replyTo: enquiry.email });
      sheet.getRange(row, 11).setValue(new Date().toISOString());
      SpreadsheetApp.flush();
    }
    return result({ ok: true, reference: enquiry.reference });
  } finally {
    lock.releaseLock();
  }
}
