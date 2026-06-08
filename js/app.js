const STORAGE_KEY = "expense-tracker.records.v1";

const categories = {
  income: ["工资", "奖金", "兼职", "投资", "礼金", "其他收入"],
  expense: ["餐饮", "交通", "住房", "购物", "娱乐", "医疗", "学习", "其他支出"]
};

const chartColors = ["#2557d6", "#0f9f6e", "#d64550", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#475569"];

const els = {
  form: document.querySelector("#entryForm"),
  amount: document.querySelector("#amount"),
  date: document.querySelector("#date"),
  category: document.querySelector("#category"),
  note: document.querySelector("#note"),
  typeFilter: document.querySelector("#typeFilter"),
  categoryFilter: document.querySelector("#categoryFilter"),
  sortOrder: document.querySelector("#sortOrder"),
  searchInput: document.querySelector("#searchInput"),
  monthFilter: document.querySelector("#monthFilter"),
  recordsList: document.querySelector("#recordsList"),
  emptyState: document.querySelector("#emptyState"),
  totalIncome: document.querySelector("#totalIncome"),
  totalExpense: document.querySelector("#totalExpense"),
  balance: document.querySelector("#balance"),
  recordCount: document.querySelector("#recordCount"),
  filteredTotal: document.querySelector("#filteredTotal"),
  largestExpense: document.querySelector("#largestExpense"),
  dailyAverage: document.querySelector("#dailyAverage"),
  chart: document.querySelector("#expenseChart"),
  chartEmpty: document.querySelector("#chartEmpty"),
  legend: document.querySelector("#legend"),
  formHint: document.querySelector("#formHint"),
  exportBtn: document.querySelector("#exportBtn"),
  importInput: document.querySelector("#importInput")
};

let records = loadRecords();

function loadRecords() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(isValidRecord) : [];
  } catch {
    return [];
  }
}

function isValidRecord(record) {
  return record &&
    ["income", "expense"].includes(record.type) &&
    Number.isFinite(Number(record.amount)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(record.date) &&
    record.category;
}

function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function formatMoney(value) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY"
  }).format(value);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function makeId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

function setCategoryOptions(type) {
  els.category.innerHTML = categories[type]
    .map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)
    .join("");
}

function getSelectedType() {
  return document.querySelector("input[name='type']:checked").value;
}

function addRecord(event) {
  event.preventDefault();

  const amount = Number(els.amount.value);
  if (!Number.isFinite(amount) || amount <= 0) {
    showHint("请输入大于 0 的金额。", true);
    return;
  }

  records.push({
    id: makeId(),
    type: getSelectedType(),
    amount: Math.round(amount * 100) / 100,
    date: els.date.value,
    category: els.category.value,
    note: els.note.value.trim()
  });

  saveRecords();
  els.form.reset();
  document.querySelector("input[name='type'][value='income']").checked = true;
  els.date.value = today();
  setCategoryOptions("income");
  showHint("记录已保存。");
  render();
}

function showHint(message, isError = false) {
  els.formHint.textContent = message;
  els.formHint.style.color = isError ? "#d64550" : "#0f9f6e";
  window.clearTimeout(showHint.timer);
  showHint.timer = window.setTimeout(() => {
    els.formHint.textContent = "";
  }, 2200);
}

function deleteRecord(id) {
  records = records.filter((record) => record.id !== id);
  saveRecords();
  render();
}

function getFilteredRecords() {
  const query = els.searchInput.value.trim().toLowerCase();
  return records
    .filter((record) => els.typeFilter.value === "all" || record.type === els.typeFilter.value)
    .filter((record) => els.categoryFilter.value === "all" || record.category === els.categoryFilter.value)
    .filter((record) => {
      if (!query) return true;
      return `${record.category} ${record.note}`.toLowerCase().includes(query);
    })
    .sort((a, b) => {
      const diff = new Date(a.date) - new Date(b.date);
      return els.sortOrder.value === "asc" ? diff : -diff;
    });
}

function updateSummary() {
  const totalIncome = records
    .filter((record) => record.type === "income")
    .reduce((sum, record) => sum + record.amount, 0);
  const totalExpense = records
    .filter((record) => record.type === "expense")
    .reduce((sum, record) => sum + record.amount, 0);

  els.totalIncome.textContent = formatMoney(totalIncome);
  els.totalExpense.textContent = formatMoney(totalExpense);
  els.balance.textContent = formatMoney(totalIncome - totalExpense);
  els.recordCount.textContent = records.length;
}

function updateFilters() {
  const currentCategory = els.categoryFilter.value;
  const allCategories = [...new Set(records.map((record) => record.category))].sort((a, b) => a.localeCompare(b, "zh-CN"));
  els.categoryFilter.innerHTML = `<option value="all">全部分类</option>${allCategories
    .map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)
    .join("")}`;
  els.categoryFilter.value = allCategories.includes(currentCategory) ? currentCategory : "all";

  const currentMonth = els.monthFilter.value;
  const months = [...new Set(records.map((record) => record.date.slice(0, 7)))].sort().reverse();
  els.monthFilter.innerHTML = `<option value="all">全部月份</option>${months
    .map((month) => `<option value="${month}">${month}</option>`)
    .join("")}`;
  els.monthFilter.value = months.includes(currentMonth) ? currentMonth : "all";
}

function renderRecords(filteredRecords) {
  els.recordsList.innerHTML = "";
  els.emptyState.style.display = filteredRecords.length ? "none" : "grid";

  filteredRecords.forEach((record) => {
    const item = document.createElement("article");
    item.className = "record-item";
    item.innerHTML = `
      <div class="record-date">${escapeHtml(record.date)}</div>
      <div class="record-main">
        <p class="record-category">${escapeHtml(record.category)}</p>
        <p class="record-note">${escapeHtml(record.note || "无备注")}</p>
      </div>
      <div class="record-amount ${record.type}">
        ${record.type === "income" ? "+" : "-"}${formatMoney(record.amount)}
      </div>
      <button class="delete-button" type="button" title="删除记录" aria-label="删除记录">×</button>
    `;
    item.querySelector("button").addEventListener("click", () => deleteRecord(record.id));
    els.recordsList.appendChild(item);
  });
}

function updateQuickStats(filteredRecords) {
  const filteredIncome = filteredRecords
    .filter((record) => record.type === "income")
    .reduce((sum, record) => sum + record.amount, 0);
  const filteredExpense = filteredRecords
    .filter((record) => record.type === "expense")
    .reduce((sum, record) => sum + record.amount, 0);
  const expenseRecords = filteredRecords.filter((record) => record.type === "expense");
  const largest = expenseRecords.reduce((max, record) => record.amount > (max?.amount || 0) ? record : max, null);
  const uniqueDays = new Set(expenseRecords.map((record) => record.date)).size || 1;

  els.filteredTotal.textContent = `筛选合计：${formatMoney(filteredIncome - filteredExpense)}`;
  els.largestExpense.textContent = largest ? `最大支出：${largest.category} ${formatMoney(largest.amount)}` : "最大支出：暂无";
  els.dailyAverage.textContent = `日均支出：${formatMoney(filteredExpense / uniqueDays)}`;
}

function getChartData() {
  const month = els.monthFilter.value;
  const expenseRecords = records.filter((record) => {
    return record.type === "expense" && (month === "all" || record.date.startsWith(month));
  });

  const totals = expenseRecords.reduce((map, record) => {
    map.set(record.category, (map.get(record.category) || 0) + record.amount);
    return map;
  }, new Map());

  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

function drawChart() {
  const data = getChartData();
  const ctx = els.chart.getContext("2d");
  const size = els.chart.width;
  const center = size / 2;
  const radius = size * 0.38;
  const total = data.reduce((sum, item) => sum + item.amount, 0);

  ctx.clearRect(0, 0, size, size);
  els.legend.innerHTML = "";
  els.chartEmpty.style.display = data.length ? "none" : "block";

  if (!data.length) return;

  let start = -Math.PI / 2;
  data.forEach((item, index) => {
    const angle = (item.amount / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, start, start + angle);
    ctx.closePath();
    ctx.fillStyle = chartColors[index % chartColors.length];
    ctx.fill();
    start += angle;
  });

  ctx.beginPath();
  ctx.arc(center, center, radius * 0.58, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#18202f";
  ctx.font = "700 18px Microsoft YaHei, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(formatMoney(total), center, center + 6);

  data.forEach((item, index) => {
    const percent = Math.round((item.amount / total) * 100);
    const node = document.createElement("div");
    node.className = "legend-item";
    node.innerHTML = `
      <span class="legend-name"><i class="swatch" style="background:${chartColors[index % chartColors.length]}"></i>${escapeHtml(item.category)}</span>
      <strong>${percent}%</strong>
    `;
    els.legend.appendChild(node);
  });
}

function exportData() {
  const blob = new Blob([JSON.stringify(records, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `expense-tracker-${today()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error("Invalid file");
      const clean = imported.filter(isValidRecord).map((record) => ({
        id: record.id || makeId(),
        type: record.type,
        amount: Math.round(Number(record.amount) * 100) / 100,
        date: record.date,
        category: record.category,
        note: String(record.note || "").slice(0, 40)
      }));
      records = clean;
      saveRecords();
      render();
      showHint(`已导入 ${clean.length} 条记录。`);
    } catch {
      showHint("导入失败，请选择正确的 JSON 文件。", true);
    } finally {
      els.importInput.value = "";
    }
  };
  reader.readAsText(file);
}

function render() {
  updateSummary();
  updateFilters();
  const filteredRecords = getFilteredRecords();
  renderRecords(filteredRecords);
  updateQuickStats(filteredRecords);
  drawChart();
}

document.querySelectorAll("input[name='type']").forEach((input) => {
  input.addEventListener("change", () => setCategoryOptions(input.value));
});

els.form.addEventListener("submit", addRecord);
els.typeFilter.addEventListener("change", render);
els.categoryFilter.addEventListener("change", render);
els.sortOrder.addEventListener("change", render);
els.searchInput.addEventListener("input", render);
els.monthFilter.addEventListener("change", drawChart);
els.exportBtn.addEventListener("click", exportData);
els.importInput.addEventListener("change", importData);

els.date.value = today();
setCategoryOptions("income");
render();
