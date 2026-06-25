// Application State
const state = {
    rawData: [],      // Raw parsed data from Google Sheet
    filteredData: [],  // Filtered data for the table
    imageMappings: {
        1: "image29.jpg", 2: "image21.jpg", 3: "image10.jpg", 4: "image14.jpg",
        5: "image24.jpg", 6: "image35.jpg", 7: "image13.jpg", 9: "image8.jpg",
        10: "image9.jpg", 11: "image23.jpg", 12: "image25.jpg", 13: "image4.jpg",
        14: "image34.jpg", 18: "image11.jpg", 27: "image20.jpg", 28: "image16.jpg",
        36: "image2.jpg", 40: "image18.jpg", 41: "image31.jpg", 43: "image1.jpg",
        45: "image22.jpg", 47: "image32.jpg", 53: "image26.jpg", 58: "image15.jpg",
        61: "image30.jpg", 62: "image17.jpg", 65: "image19.jpg", 66: "image7.jpg",
        67: "image5.jpg", 68: "image27.jpg", 72: "image36.jpg", 73: "image33.jpg",
        78: "image6.jpg", 79: "image28.jpg", 101: "image3.jpg", 102: "image12.jpg",
        103: "image12.jpg", 104: "image12.jpg", 105: "image12.jpg"
    },
    categories: [],    // Unique list of product categories
    currentPage: 1,
    itemsPerPage: 25,
    charts: {},         // ChartJS instances
    scriptUrl: localStorage.getItem("sheets_script_url") || "" // Sync script URL
};

// Google Sheet Details
const SPREADSHEET_ID = "1kUCeEwNeQ3exjvrFap1262NdDSy52P7GZjgEy4294f8";
const SHEET_NAME = "ซาก Return 2569";
const GVIZ_URL = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json&sheet=${encodeURIComponent(SHEET_NAME)}`;

// DOM Elements
const elements = {
    loadingOverlay: document.getElementById("loading-overlay"),
    refreshBtn: document.getElementById("refresh-btn"),
    refreshIcon: document.getElementById("refresh-icon"),
    syncTimeDisplay: document.getElementById("sync-time-display"),
    pageTitle: document.getElementById("page-title"),
    navItems: document.querySelectorAll(".nav-item"),
    viewSections: document.querySelectorAll(".view-section"),
    
    // KPI Cards
    kpiTotalBills: document.getElementById("kpi-total-bills"),
    kpiTotalQty: document.getElementById("kpi-total-qty"),
    kpiOverdue: document.getElementById("kpi-overdue"),
    kpiNearDue: document.getElementById("kpi-near-due"),
    
    // Filters
    filterSearch: document.getElementById("filter-search"),
    filterStatus: document.getElementById("filter-status"),
    filterPayment: document.getElementById("filter-payment"),
    filterDestruct: document.getElementById("filter-destruct"),
    filterCategory: document.getElementById("filter-category"),
    clearFiltersBtn: document.getElementById("clear-filters-btn"),
    exportCsvBtn: document.getElementById("export-csv-btn"),
    filterStatsText: document.getElementById("filter-stats-text"),
    
    // Table
    tableBody: document.getElementById("table-body"),
    itemsPerPageSelect: document.getElementById("items-per-page-select"),
    paginationControls: document.getElementById("pagination-controls"),
    
    // Lightbox
    lightbox: document.getElementById("image-lightbox"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCaption: document.getElementById("lightbox-caption-text"),
    lightboxClose: document.getElementById("lightbox-close-btn"),

    // Manage Data Entry Form
    formTitle: document.getElementById("form-title"),
    formSubtitle: document.getElementById("form-subtitle"),
    dataEntryForm: document.getElementById("data-entry-form"),
    entrySeq: document.getElementById("entry-seq"),
    entryBillId: document.getElementById("entry-bill-id"),
    entryDocId: document.getElementById("entry-doc-id"),
    entryBillDate: document.getElementById("entry-bill-date"),
    entryDocDate: document.getElementById("entry-doc-date"),
    entryPaymentType: document.getElementById("entry-payment-type"),
    entryClearanceStatus: document.getElementById("entry-clearance-status"),
    entryCategory: document.getElementById("entry-category"),
    categoryDatalist: document.getElementById("category-datalist"),
    entryQty: document.getElementById("entry-qty"),
    entrySender: document.getElementById("entry-sender"),
    entryReceiver: document.getElementById("entry-receiver"),
    entryImage: document.getElementById("entry-image"),
    btnCancelForm: document.getElementById("btn-cancel-form"),
    btnSubmitForm: document.getElementById("btn-submit-form"),

    // Connection Settings Panel
    settingsScriptUrl: document.getElementById("settings-script-url"),
    btnSaveSettings: document.getElementById("btn-save-settings"),
    btnTestConnection: document.getElementById("btn-test-connection"),
    connectionBadge: document.getElementById("connection-badge"),
    codeSnippet: document.getElementById("code-snippet"),
    btnCopyScript: document.getElementById("btn-copy-script"),
    toastContainer: document.getElementById("toast-container")
};

// Start Up
document.addEventListener("DOMContentLoaded", () => {
    setupNavigation();
    setupFilters();
    setupLightbox();
    initSyncSystem();
    initDataEntryForm();
    loadAllData();
    
    elements.refreshBtn.addEventListener("click", () => {
        loadAllData(true);
    });
});

// Sidebar Navigation Control
function setupNavigation() {
    elements.navItems.forEach(item => {
        item.addEventListener("click", (e) => {
            e.preventDefault();
            const target = item.getAttribute("data-target");
            
            // Toggle active classes on nav
            elements.navItems.forEach(nav => nav.classList.remove("active"));
            item.classList.add("active");
            
            // Toggle active sections
            elements.viewSections.forEach(section => {
                section.classList.remove("active");
                if (section.id === `${target}-view`) {
                    section.classList.add("active");
                }
            });
            
            // Update page title text
            if (target === "dashboard") {
                elements.pageTitle.innerText = "แดชบอร์ดสรุปข้อมูล";
            } else if (target === "list") {
                elements.pageTitle.innerText = "รายการซากสินค้า";
            } else if (target === "edit") {
                elements.pageTitle.innerText = "จัดการข้อมูลและตั้งค่าซิงค์";
            }
        });
    });
}

// Lightbox modal setup
function setupLightbox() {
    elements.lightboxClose.addEventListener("click", () => {
        elements.lightbox.style.display = "none";
    });
    
    elements.lightbox.addEventListener("click", (e) => {
        if (e.target === elements.lightbox || e.target === elements.lightboxClose) {
            elements.lightbox.style.display = "none";
        }
    });
}

// Filter Event Listeners setup
function setupFilters() {
    const handleFilterChange = () => {
        state.currentPage = 1;
        applyFiltersAndRender();
    };
    
    elements.filterSearch.addEventListener("input", handleFilterChange);
    elements.filterStatus.addEventListener("change", handleFilterChange);
    elements.filterPayment.addEventListener("change", handleFilterChange);
    elements.filterDestruct.addEventListener("change", handleFilterChange);
    elements.filterCategory.addEventListener("change", handleFilterChange);
    
    elements.itemsPerPageSelect.addEventListener("change", (e) => {
        state.itemsPerPage = parseInt(e.target.value);
        state.currentPage = 1;
        renderTable();
    });
    
    elements.clearFiltersBtn.addEventListener("click", () => {
        elements.filterSearch.value = "";
        elements.filterStatus.value = "";
        elements.filterPayment.value = "";
        elements.filterDestruct.value = "";
        elements.filterCategory.value = "";
        handleFilterChange();
    });
    
    elements.exportCsvBtn.addEventListener("click", exportToCSV);
}

// Setup JSONP Global Callback
window.handleGoogleSheetResponse = function(dataObj) {
    try {
        parseSheetsData(dataObj);
        
        // Populate Categories dropdown filter
        populateCategoryFilter();
        
        // Update category list in data entry form
        if (typeof updateCategoryDatalist === 'function') {
            updateCategoryDatalist();
        }
        
        // Update stats, charts, and render
        updateKPIs();
        renderCharts();
        applyFiltersAndRender();
        
        // Set update timestamp
        const now = new Date();
        elements.syncTimeDisplay.innerText = `อัปเดตล่าสุด: ${now.toLocaleDateString("th-TH")} ${now.toLocaleTimeString("th-TH")}`;
        
        showLoader(false);
        elements.refreshIcon.classList.remove("spinning");
    } catch (e) {
        console.error("Error processing JSONP response:", e);
        alert("เกิดข้อผิดพลาดในการประมวลผลข้อมูล: " + e.message);
        showLoader(false);
        elements.refreshIcon.classList.remove("spinning");
    }
};

// Fetch spreadsheet using JSONP to bypass local CORS rules
function loadAllData(isRefresh = false) {
    showLoader(true);
    if (isRefresh) {
        elements.refreshIcon.classList.add("spinning");
    }
    
    // Remove old script tag if exists
    const oldScript = document.getElementById("gviz-jsonp-script");
    if (oldScript) {
        oldScript.remove();
    }
    
    // Create new script tag
    const script = document.createElement("script");
    script.id = "gviz-jsonp-script";
    
    // Append a timestamp to bypass browser script caching if refreshing
    const cacheBuster = isRefresh ? `&cb=${new Date().getTime()}` : "";
    script.src = `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/gviz/tq?tqx=out:json;responseHandler:handleGoogleSheetResponse&sheet=${encodeURIComponent(SHEET_NAME)}${cacheBuster}`;
    
    script.onerror = () => {
        alert("ไม่สามารถซิงค์ข้อมูลล่าสุดได้ กรุณาตรวจสอบอินเทอร์เน็ตและการเชื่อมต่อกับ Google Sheet");
        showLoader(false);
        elements.refreshIcon.classList.remove("spinning");
    };
    
    document.body.appendChild(script);
}

function showLoader(show) {
    if (show) {
        elements.loadingOverlay.classList.add("show");
    } else {
        elements.loadingOverlay.classList.remove("show");
    }
}

// Parse gviz JSON format to clean JS objects
function parseSheetsData(gvizObj) {
    const rows = gvizObj.table.rows;
    const parsed = [];
    const categoriesSet = new Set();
    
    rows.forEach(r => {
        if (!r.c || r.c.length < 1) return;
        
        // Check if Column A contains a serial number (seq)
        const seqCell = r.c[0];
        if (seqCell && seqCell.v !== null && seqCell.v !== undefined) {
            const seq = parseInt(seqCell.v);
            if (!isNaN(seq) && seq > 0) {
                // Extract and normalize each field
                const docId = getCellString(r.c[1]);
                const billId = getCellString(r.c[2]);
                const billDateStr = getCellString(r.c[3]);
                const paymentType = getCellString(r.c[4]);
                const clearanceStatus = getCellString(r.c[5]);
                const docDateStr = getCellString(r.c[6]);
                const category = getCellString(r.c[8]);
                
                // Parse Quantity (default to 0 if blank/null)
                let qty = 0;
                const qtyCell = r.c[9];
                if (qtyCell && qtyCell.v !== null) {
                    qty = parseInt(qtyCell.v) || 0;
                }
                
                const sender = getCellString(r.c[10]);
                const receiver = getCellString(r.c[11]);
                
                // Date parsing for calculations
                const docDate = parseGvizDateValue(r.c[6]);
                const billDate = parseGvizDateValue(r.c[3]);
                
                // Calculate Destruction Status
                const destructionInfo = calculateDestructionStatus(docDate);
                
                if (category) {
                    categoriesSet.add(category);
                }
                
                parsed.push({
                    seq,
                    docId,
                    billId,
                    billDateStr,
                    billDate,
                    paymentType,
                    clearanceStatus,
                    docDateStr,
                    docDate,
                    category,
                    qty,
                    sender,
                    receiver,
                    destructionStatus: destructionInfo.status,
                    daysRemaining: destructionInfo.daysRemaining,
                    dueDate: destructionInfo.dueDate
                });
            }
        }
    });
    
    state.rawData = parsed;
    state.categories = Array.from(categoriesSet).sort();
}

function getCellString(cell) {
    if (!cell) return "";
    if (cell.f !== null && cell.f !== undefined) return cell.f.trim();
    if (cell.v !== null && cell.v !== undefined) return cell.v.toString().trim();
    return "";
}

// Convert Google Viz Date string (e.g., "Date(2025,10,7)") to JS Date
function parseGvizDateValue(cell) {
    if (!cell || cell.v === null || cell.v === undefined) return null;
    const val = cell.v;
    if (typeof val === 'string' && val.startsWith('Date(')) {
        const match = val.match(/Date\((\d+),(\d+),(\d+)\)/);
        if (match) {
            const y = parseInt(match[1]);
            const m = parseInt(match[2]); // Google visualization months are 0-indexed
            const d = parseInt(match[3]);
            return new Date(y, m, d);
        }
    }
    // Fallback: try parsing format DD/MM/YYYY if string
    if (cell.f) {
        const parts = cell.f.split('/');
        if (parts.length === 3) {
            const d = parseInt(parts[0]);
            const m = parseInt(parts[1]) - 1;
            const y = parseInt(parts[2]);
            return new Date(y, m, d);
        }
    }
    return null;
}

// Calculate the 30-day destruction rule from Document Date (วันที่เอกสาร)
function calculateDestructionStatus(docDate) {
    if (!docDate) {
        return { status: "ยังไม่ครบกำหนด", daysRemaining: null, dueDate: null };
    }
    
    // Add 30 days to docDate
    const dueDate = new Date(docDate.getTime());
    dueDate.setDate(dueDate.getDate() + 30);
    
    // Today's date (reset time to midnight for exact day diff)
    const today = new Date();
    today.setHours(0,0,0,0);
    
    const targetDue = new Date(dueDate.getTime());
    targetDue.setHours(0,0,0,0);
    
    // Day difference
    const diffTime = targetDue.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let status = "ยังไม่ครบกำหนด";
    if (diffDays <= 0) {
        status = "ครบกำหนดทำลาย";
    } else if (diffDays <= 3) {
        status = "ใกล้ครบกำหนด";
    }
    
    return {
        status,
        daysRemaining: diffDays,
        dueDate
    };
}

// Update the Categories dropdown list
function populateCategoryFilter() {
    // Clear old options except the first "ทั้งหมด"
    elements.filterCategory.innerHTML = '<option value="">ทั้งหมด</option>';
    
    state.categories.forEach(cat => {
        const opt = document.createElement("option");
        opt.value = cat;
        opt.innerText = cat;
        elements.filterCategory.appendChild(opt);
    });
}

// Compute metrics and update dashboard boxes
function updateKPIs() {
    const totalBills = state.rawData.length;
    let totalQty = 0;
    let overdueCount = 0;
    let nearDueCount = 0;
    
    state.rawData.forEach(row => {
        totalQty += row.qty;
        if (row.destructionStatus === "ครบกำหนดทำลาย") {
            overdueCount++;
        } else if (row.destructionStatus === "ใกล้ครบกำหนด") {
            nearDueCount++;
        }
    });
    
    elements.kpiTotalBills.innerText = totalBills.toLocaleString("th-TH");
    elements.kpiTotalQty.innerText = totalQty.toLocaleString("th-TH");
    elements.kpiOverdue.innerText = overdueCount.toLocaleString("th-TH");
    elements.kpiNearDue.innerText = nearDueCount.toLocaleString("th-TH");
}

// Render Dashboard charts using ChartJS
function renderCharts() {
    // Destroy previous chart instances if they exist
    Object.keys(state.charts).forEach(key => {
        if (state.charts[key]) {
            state.charts[key].destroy();
        }
    });
    
    // Data Aggregations
    const clearanceData = { "01 รับเรื่อง": 0, "03 ส่งออกเคลียร์": 0 };
    const paymentData = { "02 เงินสด": 0, "01 เครดิต": 0 };
    const categoryCounts = {};
    const timelineCounts = {}; // Key: YYYY-MM
    
    state.rawData.forEach(row => {
        // Clearance Status
        if (row.clearanceStatus in clearanceData) {
            clearanceData[row.clearanceStatus]++;
        } else {
            // Handle other or empty values
            const statusKey = row.clearanceStatus || "ไม่ระบุ";
            if (!clearanceData[statusKey]) clearanceData[statusKey] = 0;
            clearanceData[statusKey]++;
        }
        
        // Payment Type
        if (row.paymentType in paymentData) {
            paymentData[row.paymentType]++;
        } else {
            const payKey = row.paymentType || "ไม่ระบุ";
            if (!paymentData[payKey]) paymentData[payKey] = 0;
            paymentData[payKey]++;
        }
        
        // Categories
        const cat = row.category || "ไม่ระบุประเภท";
        categoryCounts[cat] = (categoryCounts[cat] || 0) + row.qty;
        
        // Monthly Timeline (using billDate or docDate)
        const dateObj = row.billDate || row.docDate;
        if (dateObj) {
            const yr = dateObj.getFullYear();
            const mo = String(dateObj.getMonth() + 1).padStart(2, '0');
            const key = `${yr}-${mo}`;
            timelineCounts[key] = (timelineCounts[key] || 0) + 1;
        }
    });
    
    // Sort Categories (top 10)
    const sortedCats = Object.entries(categoryCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10);
    const catLabels = sortedCats.map(x => x[0]);
    const catValues = sortedCats.map(x => x[1]);
    
    // Sort Timeline
    const sortedTimeline = Object.entries(timelineCounts)
        .sort((a, b) => a[0].localeCompare(b[0]));
    
    // Thai Month Names mapping for YYYY-MM
    const thaiMonths = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
    const timelineLabels = sortedTimeline.map(x => {
        const parts = x[0].split('-');
        const yTh = parseInt(parts[0]) + 543; // Convert to Buddhist Era
        const mTh = thaiMonths[parseInt(parts[1]) - 1];
        return `${mTh} ${String(yTh).substring(2)}`;
    });
    const timelineValues = sortedTimeline.map(x => x[1]);
    
    // Chart 1: Clearance Status Doughnut
    const ctxClearance = document.getElementById("chart-clearance").getContext("2d");
    state.charts.clearance = new Chart(ctxClearance, {
        type: 'doughnut',
        data: {
            labels: Object.keys(clearanceData),
            datasets: [{
                data: Object.values(clearanceData),
                backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 1,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Sarabun' } } }
            }
        }
    });
    
    // Chart 2: Payment Type Doughnut
    const ctxPayment = document.getElementById("chart-payment").getContext("2d");
    state.charts.payment = new Chart(ctxPayment, {
        type: 'doughnut',
        data: {
            labels: Object.keys(paymentData),
            datasets: [{
                data: Object.values(paymentData),
                backgroundColor: ['#10b981', '#6366f1', '#64748b'],
                borderWidth: 1,
                borderColor: '#1e293b'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Sarabun' } } }
            }
        }
    });
    
    // Chart 3: Top Categories Horizontal Bar
    const ctxCategories = document.getElementById("chart-categories").getContext("2d");
    state.charts.categories = new Chart(ctxCategories, {
        type: 'bar',
        data: {
            labels: catLabels,
            datasets: [{
                label: 'จำนวนสินค้าสะสม (ชิ้น)',
                data: catValues,
                backgroundColor: 'rgba(99, 102, 241, 0.75)',
                hoverBackgroundColor: 'rgba(99, 102, 241, 0.95)',
                borderRadius: 5,
                borderWidth: 0
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { family: 'Sarabun' } }
                },
                y: {
                    grid: { display: false },
                    ticks: { color: '#f8fafc', font: { family: 'Sarabun', size: 12 } }
                }
            }
        }
    });
    
    // Chart 4: Timeline Line Chart
    const ctxTimeline = document.getElementById("chart-timeline").getContext("2d");
    state.charts.timeline = new Chart(ctxTimeline, {
        type: 'line',
        data: {
            labels: timelineLabels,
            datasets: [{
                label: 'จำนวนบิลสินค้าคืน (ใบ)',
                data: timelineValues,
                borderColor: '#6366f1',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                borderWidth: 2,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#6366f1',
                pointHoverRadius: 6,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { family: 'Sarabun' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: '#94a3b8', font: { family: 'Sarabun' }, stepSize: 5 }
                }
            }
        }
    });
}

// Filter the local dataset and re-render the list view
function applyFiltersAndRender() {
    const q = elements.filterSearch.value.toLowerCase().trim();
    const statusVal = elements.filterStatus.value;
    const paymentVal = elements.filterPayment.value;
    const destructVal = elements.filterDestruct.value;
    const categoryVal = elements.filterCategory.value;
    
    state.filteredData = state.rawData.filter(row => {
        // Search matches
        const searchMatches = !q || 
            row.billId.toLowerCase().includes(q) || 
            row.docId.toLowerCase().includes(q) || 
            row.category.toLowerCase().includes(q) || 
            row.sender.toLowerCase().includes(q) || 
            row.receiver.toLowerCase().includes(q);
            
        // Dropdown matches
        const statusMatches = !statusVal || row.clearanceStatus === statusVal;
        const paymentMatches = !paymentVal || row.paymentType === paymentVal;
        const categoryMatches = !categoryVal || row.category === categoryVal;
        
        // Destruction status matches
        const destructMatches = !destructVal || row.destructionStatus === destructVal;
        
        return searchMatches && statusMatches && paymentMatches && categoryMatches && destructMatches;
    });
    
    renderTable();
}

// Render data table rows based on filteredData, page, and limit
function renderTable() {
    elements.tableBody.innerHTML = "";
    
    const totalItems = state.filteredData.length;
    const totalPages = Math.ceil(totalItems / state.itemsPerPage);
    
    // Bounds check for current page
    if (state.currentPage > totalPages) {
        state.currentPage = totalPages || 1;
    }
    
    const startIdx = (state.currentPage - 1) * state.itemsPerPage;
    const endIdx = Math.min(startIdx + state.itemsPerPage, totalItems);
    
    const pageItems = state.filteredData.slice(startIdx, endIdx);
    
    // Update footer status text
    if (totalItems === 0) {
        elements.filterStatsText.innerText = "ไม่พบรายการสินค้า";
    } else {
        elements.filterStatsText.innerText = `พบทั้งหมด ${totalItems.toLocaleString("th-TH")} รายการ (แสดงรายการที่ ${startIdx + 1} ถึง ${endIdx})`;
    }
    
    // Render dynamic rows
    pageItems.forEach((row) => {
        const tr = document.createElement("tr");
        
        // Status clear cell classes/badges
        let statusBadgeClass = "badge-received";
        if (row.clearanceStatus.includes("ส่งออกเคลียร์")) {
            statusBadgeClass = "badge-cleared";
        }
        
        // Destruction status badge classes
        let destructBadgeClass = "badge-pending";
        if (row.destructionStatus === "ครบกำหนดทำลาย") {
            destructBadgeClass = "badge-overdue";
        } else if (row.destructionStatus === "ใกล้ครบกำหนด") {
            destructBadgeClass = "badge-near-due";
        }
        
        // Image thumbnail check
        const mappedImg = state.imageMappings[row.seq];
        let imgHtml = '<div class="no-img-badge"><i data-lucide="image-off"></i></div>';
        if (mappedImg) {
            const imgPath = `assets/images/${mappedImg}`;
            imgHtml = `<img src="${imgPath}" class="td-img-thumbnail" alt="ซากสินค้า ${row.seq}" onclick="openLightbox('${imgPath}', 'ซากสินค้าลำดับ ${row.seq} : ${row.category || 'ไม่ระบุประเภท'} (บิล: ${row.billId})')">`;
        }
        
        tr.innerHTML = `
            <td>${row.seq}</td>
            <td>${imgHtml}</td>
            <td><strong>${row.billId}</strong></td>
            <td>${row.docId || '<span class="text-muted">ไม่พบข้อมูล</span>'}</td>
            <td>${row.billDateStr}</td>
            <td>${row.paymentType}</td>
            <td><span class="badge ${statusBadgeClass}">${row.clearanceStatus}</span></td>
            <td>${row.docDateStr}</td>
            <td>${row.category || '<span class="text-muted">-</span>'}</td>
            <td>${row.qty.toLocaleString("th-TH")}</td>
            <td class="text-muted" title="${row.sender}">${truncateText(row.sender, 25)}</td>
            <td class="text-muted" title="${row.receiver}">${truncateText(row.receiver, 25)}</td>
            <td>
                <span class="badge ${destructBadgeClass}">${row.destructionStatus}</span>
                ${row.destructionStatus !== "ยังไม่ครบกำหนด" && row.daysRemaining !== null ? 
                    `<div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 4px;">
                        ${row.daysRemaining <= 0 ? 'เลยกำหนด ' + Math.abs(row.daysRemaining) + ' วัน' : 'เหลืออีก ' + row.daysRemaining + ' วัน'}
                    </div>` : ''
                }
            </td>
            <td>
                <button class="btn-table-edit" title="แก้ไขแถวนี้" onclick="triggerRowEdit(${row.seq})">
                    <i data-lucide="edit-2"></i>
                </button>
            </td>
        `;
        
        elements.tableBody.appendChild(tr);
    });
    
    // Re-trigger Lucide icons for new elements
    lucide.createIcons();
    
    // Render pagination buttons
    renderPagination(totalPages);
}

function truncateText(str, maxLen) {
    if (!str) return "-";
    if (str.length <= maxLen) return str;
    return str.substring(0, maxLen - 3) + "...";
}

// Lightbox Action trigger
window.openLightbox = function(src, caption) {
    elements.lightboxImg.src = src;
    elements.lightboxCaption.innerText = caption;
    elements.lightbox.style.display = "flex";
};

// Render pagination control buttons dynamically
function renderPagination(totalPages) {
    elements.paginationControls.innerHTML = "";
    
    if (totalPages <= 1) return;
    
    // Prev Button
    const btnPrev = document.createElement("button");
    btnPrev.className = "pg-btn";
    btnPrev.innerHTML = '<i data-lucide="chevron-left"></i>';
    btnPrev.disabled = state.currentPage === 1;
    btnPrev.addEventListener("click", () => {
        if (state.currentPage > 1) {
            state.currentPage--;
            renderTable();
            scrollToTableTop();
        }
    });
    elements.paginationControls.appendChild(btnPrev);
    
    // Page Number Buttons
    const maxVisiblePages = 5;
    let startPage = Math.max(1, state.currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    if (startPage > 1) {
        const btnFirst = document.createElement("button");
        btnFirst.className = `pg-btn`;
        btnFirst.innerText = "1";
        btnFirst.addEventListener("click", () => {
            state.currentPage = 1;
            renderTable();
            scrollToTableTop();
        });
        elements.paginationControls.appendChild(btnFirst);
        
        if (startPage > 2) {
            const btnEllipsis = document.createElement("span");
            btnEllipsis.innerText = "...";
            btnEllipsis.style.padding = "0 8px";
            btnEllipsis.style.color = "var(--text-muted)";
            elements.paginationControls.appendChild(btnEllipsis);
        }
    }
    
    for (let p = startPage; p <= endPage; p++) {
        const btnPage = document.createElement("button");
        btnPage.className = `pg-btn ${state.currentPage === p ? 'active' : ''}`;
        btnPage.innerText = p;
        btnPage.addEventListener("click", () => {
            state.currentPage = p;
            renderTable();
            scrollToTableTop();
        });
        elements.paginationControls.appendChild(btnPage);
    }
    
    if (endPage < totalPages) {
        if (endPage < totalPages - 1) {
            const btnEllipsis = document.createElement("span");
            btnEllipsis.innerText = "...";
            btnEllipsis.style.padding = "0 8px";
            btnEllipsis.style.color = "var(--text-muted)";
            elements.paginationControls.appendChild(btnEllipsis);
        }
        
        const btnLast = document.createElement("button");
        btnLast.className = `pg-btn`;
        btnLast.innerText = totalPages;
        btnLast.addEventListener("click", () => {
            state.currentPage = totalPages;
            renderTable();
            scrollToTableTop();
        });
        elements.paginationControls.appendChild(btnLast);
    }
    
    // Next Button
    const btnNext = document.createElement("button");
    btnNext.className = "pg-btn";
    btnNext.innerHTML = '<i data-lucide="chevron-right"></i>';
    btnNext.disabled = state.currentPage === totalPages;
    btnNext.addEventListener("click", () => {
        if (state.currentPage < totalPages) {
            state.currentPage++;
            renderTable();
            scrollToTableTop();
        }
    });
    elements.paginationControls.appendChild(btnNext);
    
    lucide.createIcons();
}

function scrollToTableTop() {
    const listSec = document.getElementById("list-view");
    listSec.scrollIntoView({ behavior: 'smooth' });
}

// Convert filteredData to CSV format and download it
function exportToCSV() {
    if (state.filteredData.length === 0) {
        alert("ไม่มีข้อมูลที่จะดาวน์โหลด");
        return;
    }
    
    // Define headers
    const headers = [
        "ลำดับ",
        "เลขที่บิล",
        "เลขที่เอกสาร",
        "วันที่บิล",
        "ประเภทการจ่ายเงิน",
        "สถานะเคลียร์",
        "วันที่เอกสาร",
        "รายการสินค้า",
        "จำนวน",
        "บริษัท ผู้ส่ง",
        "บริษัท ผู้รับ",
        "สถานะทำลาย"
    ];
    
    // Helper to escape double quotes and wrap values in quotes
    const escapeCsvValue = (val) => {
        if (val === null || val === undefined) return '""';
        const str = val.toString().replace(/"/g, '""');
        return `"${str}"`;
    };
    
    // Create CSV rows
    const csvRows = [];
    csvRows.push(headers.join(",")); // Header row
    
    state.filteredData.forEach(row => {
        const values = [
            row.seq,
            row.billId,
            row.docId,
            row.billDateStr,
            row.paymentType,
            row.clearanceStatus,
            row.docDateStr,
            row.category,
            row.qty,
            row.sender,
            row.receiver,
            row.destructionStatus
        ];
        csvRows.push(values.map(escapeCsvValue).join(","));
    });
    
    // Add UTF-8 Byte Order Mark (BOM) to support Thai language display in Excel
    const BOM = "\uFEFF";
    const csvContent = BOM + csvRows.join("\n");
    
    // Download triggers
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    
    const now = new Date();
    const dateStamp = `${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
    
    link.setAttribute("href", url);
    link.setAttribute("download", `Return_Stock_Report_${dateStamp}.csv`);
    link.style.visibility = "hidden";
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// --- Data Sync and Management System ---

// 1. Toast Notifications Utility
function showToast(message, type = 'info') {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    
    let iconName = 'info';
    if (type === 'success') iconName = 'check-circle';
    else if (type === 'error') iconName = 'alert-triangle';
    
    toast.innerHTML = `
        <i data-lucide="${iconName}" class="toast-icon"></i>
        <span>${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    lucide.createIcons();
    
    // Animate out and remove
    setTimeout(() => {
        toast.classList.add("toast-out");
        toast.addEventListener("animationend", () => {
            toast.remove();
        });
    }, 4000);
}

// 2. Initialize Synchronization System Settings
function initSyncSystem() {
    // Load script URL from state
    if (state.scriptUrl) {
        elements.settingsScriptUrl.value = state.scriptUrl;
        updateConnectionBadge("connected", "พร้อมใช้งาน");
    } else {
        updateConnectionBadge("disconnected", "ยังไม่ได้ตั้งค่า");
    }
    
    // Copy Apps Script code to clipboard
    elements.btnCopyScript.addEventListener("click", () => {
        fetch('google-apps-script.js')
            .then(res => {
                if (!res.ok) throw new Error();
                return res.text();
            })
            .catch(() => {
                // Fallback to static code string if fetch fails (e.g. file protocol)
                return getAppsScriptCode();
            })
            .then(code => {
                navigator.clipboard.writeText(code)
                    .then(() => showToast("คัดลอกโค้ดไปยังคลิปบอร์ดแล้ว!", "success"))
                    .catch(() => showToast("ไม่สามารถคัดลอกโค้ดได้ กรุณาคัดลอกด้วยตนเอง", "error"));
            });
    });
    
    // Load code into preview box
    fetch('google-apps-script.js')
        .then(res => {
            if (!res.ok) throw new Error();
            return res.text();
        })
        .catch(() => getAppsScriptCode())
        .then(code => {
            elements.codeSnippet.innerText = code;
        });

    // Save Settings
    elements.btnSaveSettings.addEventListener("click", () => {
        const url = elements.settingsScriptUrl.value.trim();
        if (!url) {
            localStorage.removeItem("sheets_script_url");
            state.scriptUrl = "";
            updateConnectionBadge("disconnected", "ยังไม่ได้ตั้งค่า");
            showToast("ล้างการตั้งค่าเรียบร้อย", "info");
            return;
        }
        
        if (!url.startsWith("https://script.google.com/")) {
            showToast("URL ไม่ถูกต้อง ต้องขึ้นต้นด้วย https://script.google.com/", "error");
            return;
        }
        
        localStorage.setItem("sheets_script_url", url);
        state.scriptUrl = url;
        updateConnectionBadge("connected", "พร้อมใช้งาน");
        showToast("บันทึกการตั้งค่าเรียบร้อย", "success");
    });
    
    // Test Connection
    elements.btnTestConnection.addEventListener("click", () => {
        const url = elements.settingsScriptUrl.value.trim();
        if (!url) {
            showToast("กรุณาใส่ Apps Script URL ก่อนทดสอบ", "error");
            return;
        }
        
        elements.btnTestConnection.disabled = true;
        const testIcon = elements.btnTestConnection.querySelector("i");
        if (testIcon) testIcon.classList.add("spinning");
        
        showToast("กำลังเชื่อมต่อทดสอบ...", "info");
        
        // Simple POST request that bypasses CORS preflight by using text/plain
        fetch(url, {
            method: 'POST',
            mode: 'cors',
            headers: {
                'Content-Type': 'text/plain'
            },
            body: JSON.stringify({ action: 'test' })
        })
        .then(res => {
            if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
            return res.json();
        })
        .then(data => {
            if (data.success) {
                updateConnectionBadge("connected", "เชื่อมต่อสำเร็จ");
                showToast(data.message || "เชื่อมต่อกับ Google Sheet สำเร็จ!", "success");
            } else {
                updateConnectionBadge("error", "เกิดข้อผิดพลาด");
                showToast(`บิลด์แจ้งเตือน: ${data.message}`, "error");
            }
        })
        .catch(err => {
            console.error(err);
            updateConnectionBadge("error", "เชื่อมต่อล้มเหลว");
            showToast("ไม่สามารถเชื่อมต่อได้ ตรวจสอบสิทธิ์ของ Web App (ต้องเป็น Anyone)", "error");
        })
        .finally(() => {
            elements.btnTestConnection.disabled = false;
            if (testIcon) testIcon.classList.remove("spinning");
        });
    });
}

// 3. Update status badge
function updateConnectionBadge(status, text) {
    elements.connectionBadge.className = `status-badge ${status}`;
    const badgeText = elements.connectionBadge.querySelector(".badge-text");
    if (badgeText) badgeText.innerText = text;
}

// 4. Initialize Data Entry / Edit Form
function initDataEntryForm() {
    // Populate Category datalist dynamically
    updateCategoryDatalist();
    
    // Cancel / Reset Form
    elements.btnCancelForm.addEventListener("click", () => {
        resetDataForm();
        showToast("ล้างแบบฟอร์มแล้ว", "info");
    });
    
    // Submit Form
    elements.dataEntryForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        // Check connection first
        if (!state.scriptUrl) {
            showToast("กรุณาติดตั้งและบันทึก URL ของ Google Apps Script ก่อนส่งข้อมูล", "error");
            elements.settingsScriptUrl.focus();
            
            // Switch navigation to Settings tab
            const editNavItem = document.querySelector('.nav-item[data-target="edit"]');
            if (editNavItem) editNavItem.click();
            return;
        }
        
        const seq = elements.entrySeq.value;
        const isEdit = seq !== "";
        
        // Build data payload
        const payload = {
            action: isEdit ? "update" : "create",
            seq: isEdit ? parseInt(seq) : undefined,
            billId: elements.entryBillId.value.trim(),
            docId: elements.entryDocId.value.trim(),
            billDateStr: formatDateForSheet(elements.entryBillDate.value),
            docDateStr: formatDateForSheet(elements.entryDocDate.value),
            paymentType: elements.entryPaymentType.value,
            clearanceStatus: elements.entryClearanceStatus.value,
            category: elements.entryCategory.value.trim(),
            qty: parseInt(elements.entryQty.value) || 1,
            sender: elements.entrySender.value.trim(),
            receiver: elements.entryReceiver.value.trim(),
            imageUrl: elements.entryImage.value.trim()
        };
        
        // Validation
        if (!payload.billId) {
            showToast("กรุณากรอกเลขที่บิล", "error");
            return;
        }
        
        // Show spinner / disable button
        elements.btnSubmitForm.disabled = true;
        const submitIcon = elements.btnSubmitForm.querySelector("i");
        if (submitIcon) submitIcon.className = "spinning";
        showToast(isEdit ? "กำลังอัปเดตข้อมูลลงใน Google Sheet..." : "กำลังเพิ่มข้อมูลลงใน Google Sheet...", "info");
        
        // Send request to Apps Script Web App
        fetch(state.scriptUrl, {
            method: 'POST',
            mode: 'cors',
            headers: {
                'Content-Type': 'text/plain'
            },
            body: JSON.stringify(payload)
        })
        .then(res => {
            if (!res.ok) throw new Error(`HTTP Error ${res.status}`);
            return res.json();
        })
        .then(data => {
            if (data.success) {
                showToast(data.message || "บันทึกข้อมูลสำเร็จ!", "success");
                resetDataForm();
                
                // Navigate back to table
                setTimeout(() => {
                    // Sync the view from Sheets instantly
                    loadAllData(true);
                    
                    // Navigate to items list to see the changes
                    const listNavItem = document.querySelector('.nav-item[data-target="list"]');
                    if (listNavItem) listNavItem.click();
                }, 800);
            } else {
                showToast(`เกิดข้อผิดพลาดในการบันทึก: ${data.message}`, "error");
            }
        })
        .catch(err => {
            console.error("Save failed:", err);
            showToast("บันทึกข้อมูลล้มเหลว ตรวจสอบการตั้งค่าเครือข่ายและสิทธิ์ของ Apps Script", "error");
        })
        .finally(() => {
            elements.btnSubmitForm.disabled = false;
            if (submitIcon) submitIcon.className = "";
        });
    });
}

// Populate / Refresh datalist of categories for autofill
function updateCategoryDatalist() {
    if (!elements.categoryDatalist) return;
    elements.categoryDatalist.innerHTML = "";
    
    // Sort and filter categories from state
    state.categories.forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        elements.categoryDatalist.appendChild(option);
    });
}

// Reset form fields back to "Add Mode"
function resetDataForm() {
    elements.dataEntryForm.reset();
    elements.entrySeq.value = "";
    elements.formTitle.innerText = "เพิ่มข้อมูลใหม่";
    elements.formSubtitle.innerText = "กรอกข้อมูลเพื่อบันทึกลงใน Google Sheet";
    
    const submitBtnSpan = elements.btnSubmitForm.querySelector("span");
    if (submitBtnSpan) submitBtnSpan.innerText = "บันทึกข้อมูล";
    
    const submitBtnIcon = elements.btnSubmitForm.querySelector("i");
    if (submitBtnIcon) {
        submitBtnIcon.className = "";
        submitBtnIcon.setAttribute("data-lucide", "save");
    }
    lucide.createIcons();
}

// 5. Trigger row editing from table row click
window.triggerRowEdit = function(seq) {
    const row = state.rawData.find(r => r.seq === seq);
    if (!row) {
        showToast("ไม่พบข้อมูลรายการที่ต้องการแก้ไข", "error");
        return;
    }
    
    // Populate form fields
    elements.entrySeq.value = row.seq;
    elements.entryBillId.value = row.billId || "";
    elements.entryDocId.value = row.docId || "";
    
    // Convert sheet dates (Date or DD/MM/YYYY) to picker dates (YYYY-MM-DD)
    elements.entryBillDate.value = formatDateForInput(row.billDate || row.billDateStr);
    elements.entryDocDate.value = formatDateForInput(row.docDate || row.docDateStr);
    
    // Select dropdown matching
    if (row.paymentType) {
        const payVal = row.paymentType.trim();
        if (payVal === "02 เงินสด" || payVal === "01 เครดิต") {
            elements.entryPaymentType.value = payVal;
        } else {
            elements.entryPaymentType.value = "อื่น ๆ";
        }
    }
    
    if (row.clearanceStatus) {
        const clearVal = row.clearanceStatus.trim();
        if (clearVal === "01 รับเรื่อง" || clearVal === "03 ส่งออกเคลียร์") {
            elements.entryClearanceStatus.value = clearVal;
        }
    }
    
    elements.entryCategory.value = row.category || "";
    elements.entryQty.value = row.qty || 1;
    elements.entrySender.value = row.sender || "";
    elements.entryReceiver.value = row.receiver || "";
    
    // Image matching
    elements.entryImage.value = state.imageMappings[row.seq] || "";
    
    // Update titles
    elements.formTitle.innerText = `แก้ไขข้อมูล ลำดับที่ ${row.seq}`;
    elements.formSubtitle.innerText = `บิลเลขที่: ${row.billId} | กำลังแก้ไขข้อมูลใน Google Sheet`;
    
    const submitBtnSpan = elements.btnSubmitForm.querySelector("span");
    if (submitBtnSpan) submitBtnSpan.innerText = "อัปเดตข้อมูล";
    
    // Navigate to edit view
    const editNavItem = document.querySelector('.nav-item[data-target="edit"]');
    if (editNavItem) editNavItem.click();
    
    showToast(`โหลดข้อมูลแถวที่ ${row.seq} เรียบร้อย`, "success");
};

// 6. Helpers for Date Conversion
function formatDateForSheet(dateVal) {
    if (!dateVal) return "";
    const parts = dateVal.split('-');
    if (parts.length === 3) {
        // YYYY-MM-DD -> DD/MM/YYYY
        return `${parseInt(parts[2])}/${parseInt(parts[1])}/${parts[0]}`;
    }
    return dateVal;
}

function formatDateForInput(dateObj) {
    if (!dateObj) return "";
    let date = null;
    if (dateObj instanceof Date) {
        date = dateObj;
    } else if (typeof dateObj === 'string' && dateObj.trim() !== '') {
        const parts = dateObj.split('/');
        if (parts.length === 3) {
            const d = parseInt(parts[0]);
            const m = parseInt(parts[1]) - 1;
            const y = parseInt(parts[2]);
            date = new Date(y, m, d);
        }
    }
    
    if (date && !isNaN(date.getTime())) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    return "";
}

// 7. Get fallback code string
function getAppsScriptCode() {
    return `// Handle POST requests from the webapp
function doPost(e) {
  var result = { success: false, message: "" };
  try {
    if (!e || !e.postData || !e.postData.contents) {
      throw new Error("No post data received");
    }
    
    var params = JSON.parse(e.postData.contents);
    var action = params.action;
    
    var doc = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = doc.getSheetByName("ซาก Return 2569");
    if (!sheet) throw new Error("Sheet 'ซาก Return 2569' not found");
    
    if (action === "create") {
      var lastRow = sheet.getLastRow();
      var nextSeq = 1;
      if (lastRow >= 5) {
        var seqs = sheet.getRange(5, 1, lastRow - 4, 1).getValues();
        var maxSeq = 0;
        for (var i = 0; i < seqs.length; i++) {
          var val = parseInt(seqs[i][0]);
          if (!isNaN(val) && val > maxSeq) maxSeq = val;
        }
        nextSeq = maxSeq + 1;
      }
      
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
      var targetSeq = parseInt(params.seq);
      if (isNaN(targetSeq)) throw new Error("Invalid sequence number");
      
      var lastRow = sheet.getLastRow();
      var foundRowIndex = -1;
      if (lastRow >= 5) {
        var seqs = sheet.getRange(5, 1, lastRow - 4, 1).getValues();
        for (var i = 0; i < seqs.length; i++) {
          if (parseInt(seqs[i][0]) === targetSeq) {
            foundRowIndex = i + 5;
            break;
          }
        }
      }
      
      if (foundRowIndex === -1) throw new Error("ไม่พบข้อมูล ลำดับที่ " + targetSeq);
      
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
      result.success = true;
      result.message = "เชื่อมต่อสำเร็จ! ชีตมีข้อมูลทั้งหมด " + (sheet.getLastRow() - 4) + " รายการ";
    }
  } catch (e) {
    result.success = false;
    result.message = e.toString();
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
`;
}
