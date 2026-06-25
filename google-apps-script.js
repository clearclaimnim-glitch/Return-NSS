/**
 * Google Apps Script backend for Return 2569 Web Application.
 * This script allows the web app to add new rows and edit existing rows in the Google Sheet in real time.
 * 
 * Instructions:
 * 1. Open your Google Sheet: https://docs.google.com/spreadsheets/d/1kUCeEwNeQ3exjvrFap1262NdDSy52P7GZjgEy4294f8/edit
 * 2. Click "Extensions" (ส่วนขยาย) > "Apps Script".
 * 3. Delete any default code in Code.gs and paste this code.
 * 4. Click "Save" (บันทึก) icon.
 * 5. Click "Deploy" (การทำให้ใช้งานได้) > "New deployment" (การทำให้ใช้งานได้ใหม่).
 * 6. Select Type: "Web app" (เว็บแอป).
 * 7. Set Description: "Return 2569 Data Sync API".
 * 8. Set Execute as: "Me" (ฉัน - your email).
 * 9. Set Who has access: "Anyone" (ทุกคน - even anonymous).
 * 10. Click "Deploy".
 * 11. Copy the "Web app URL" (it starts with https://script.google.com/macros/s/...) and paste it in the Connection Settings of the Web Dashboard.
 */

// Handle POST requests from the webapp
function doPost(e) {
  var result = { success: false, message: "" };
  
  // Set CORS headers for the response
  var headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("No post data received");
    }
    
    var params = JSON.parse(e.postData.contents);
    var action = params.action;
    
    var doc = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = doc.getSheetByName("ซาก Return 2569");
    if (!sheet) {
      throw new Error("Sheet 'ซาก Return 2569' not found in active spreadsheet");
    }
    
    if (action === "create") {
      // Find the next sequence number (seq) in Column A
      var lastRow = sheet.getLastRow();
      var nextSeq = 1;
      
      if (lastRow >= 5) { // Data rows start at row 5
        var seqRange = sheet.getRange(5, 1, lastRow - 4, 1);
        var seqs = seqRange.getValues();
        var maxSeq = 0;
        
        for (var i = 0; i < seqs.length; i++) {
          var val = parseInt(seqs[i][0]);
          if (!isNaN(val) && val > maxSeq) {
            maxSeq = val;
          }
        }
        nextSeq = maxSeq + 1;
      }
      
      // Values mapping (12 columns total):
      // Col 1 (A): ลำดับ (nextSeq)
      // Col 2 (B): เลขที่เอกสาร (docId)
      // Col 3 (C): เลขที่บิล (billId)
      // Col 4 (D): วันที่บิล (billDateStr)
      // Col 5 (E): ประเภทการจ่ายเงิน (paymentType)
      // Col 6 (F): สถานะเคลียร์ (clearanceStatus)
      // Col 7 (G): วันที่เอกสาร (docDateStr)
      // Col 8 (H): รูปภาพ (imageUrl)
      // Col 9 (I): รายการสินค้า (category)
      // Col 10 (J): จำนวน (qty)
      // Col 11 (K): บริษัท ผู้ส่ง (sender)
      // Col 12 (L): บริษัท ผู้รับ (receiver)
      var newRow = [
        nextSeq,
        params.docId || "",
        params.billId || "",
        params.billDateStr || "",
        params.paymentType || "",
        params.clearanceStatus || "",
        params.docDateStr || "",
        params.imageUrl || "",
        params.category || "",
        parseInt(params.qty) || 0,
        params.sender || "",
        params.receiver || ""
      ];
      
      sheet.appendRow(newRow);
      
      result.success = true;
      result.data = { seq: nextSeq };
      result.message = "เพิ่มข้อมูลใหม่สำเร็จ ลำดับที่ " + nextSeq;
      
    } else if (action === "update") {
      // Update existing record by seq (Column A)
      var targetSeq = parseInt(params.seq);
      if (isNaN(targetSeq)) {
        throw new Error("Invalid or missing sequence number (seq)");
      }
      
      var lastRow = sheet.getLastRow();
      var foundRowIndex = -1;
      
      if (lastRow >= 5) {
        var seqs = sheet.getRange(5, 1, lastRow - 4, 1).getValues();
        for (var i = 0; i < seqs.length; i++) {
          if (parseInt(seqs[i][0]) === targetSeq) {
            foundRowIndex = i + 5; // Rows start at 5
            break;
          }
        }
      }
      
      if (foundRowIndex === -1) {
        throw new Error("ไม่พบข้อมูล ลำดับที่ " + targetSeq);
      }
      
      // Update fields if they are provided in the parameters
      if (params.docId !== undefined) sheet.getRange(foundRowIndex, 2).setValue(params.docId);
      if (params.billId !== undefined) sheet.getRange(foundRowIndex, 3).setValue(params.billId);
      if (params.billDateStr !== undefined) sheet.getRange(foundRowIndex, 4).setValue(params.billDateStr);
      if (params.paymentType !== undefined) sheet.getRange(foundRowIndex, 5).setValue(params.paymentType);
      if (params.clearanceStatus !== undefined) sheet.getRange(foundRowIndex, 6).setValue(params.clearanceStatus);
      if (params.docDateStr !== undefined) sheet.getRange(foundRowIndex, 7).setValue(params.docDateStr);
      if (params.imageUrl !== undefined) sheet.getRange(foundRowIndex, 8).setValue(params.imageUrl);
      if (params.category !== undefined) sheet.getRange(foundRowIndex, 9).setValue(params.category);
      if (params.qty !== undefined) sheet.getRange(foundRowIndex, 10).setValue(parseInt(params.qty) || 0);
      if (params.sender !== undefined) sheet.getRange(foundRowIndex, 11).setValue(params.sender);
      if (params.receiver !== undefined) sheet.getRange(foundRowIndex, 12).setValue(params.receiver);
      
      result.success = true;
      result.message = "แก้ไขข้อมูลลำดับที่ " + targetSeq + " สำเร็จ";
      
    } else if (action === "test") {
      // Test action to verify API connection and sheet access
      result.success = true;
      result.message = "เชื่อมต่อสำเร็จ! ชีตมีข้อมูลทั้งหมด " + (sheet.getLastRow() - 4) + " รายการ";
    } else {
      throw new Error("Unknown action: " + action);
    }
  } catch (e) {
    result.success = false;
    result.message = e.toString();
  }
  
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// Handle GET requests (optional helper to check if service is running)
function doGet(e) {
  var result = {
    success: true,
    message: "Return 2569 Apps Script API Service is active. Send POST requests to write data."
  };
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

// Handle options preflight request
function doOptions(e) {
  var output = ContentService.createTextOutput("");
  output.setMimeType(ContentService.MimeType.TEXT);
  return output;
}
