// Dark-mode toggle with persistence
const toggle = document.getElementById("theme-toggle");
const root = document.documentElement;

// Feather-style sun / moon icons
const SUN_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
const MOON_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>';

// Respect saved choice, else system preference
const saved = localStorage.getItem("theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const initial = saved || (prefersDark ? "dark" : "light");
setTheme(initial);

toggle.addEventListener("click", () => {
  const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
  setTheme(next);
  localStorage.setItem("theme", next);
});

function setTheme(theme) {
  root.setAttribute("data-theme", theme);
  // Show the icon for the current mode: sun in light, moon in dark
  toggle.innerHTML = theme === "dark" ? MOON_ICON : SUN_ICON;
  toggle.setAttribute(
    "aria-label",
    theme === "dark" ? "Switch to light mode" : "Switch to dark mode"
  );
}

// Spreadsheet-style sortable tables
document.querySelectorAll(".fav-table").forEach((table) => {
  const headers = table.querySelectorAll("thead th");
  headers.forEach((th, index) => {
    if (th.classList.contains("no-sort")) return;
    th.classList.add("sortable");
    th.addEventListener("click", () => sortTable(table, index, th, headers));
  });
});

function sortTable(table, col, th, headers) {
  const tbody = table.tBodies[0];
  const rows = Array.from(tbody.rows);
  const ascending = th.dataset.sortDir !== "asc"; // toggle direction

  // Reset all header indicators, then mark the active one
  headers.forEach((h) => {
    delete h.dataset.sortDir;
    h.classList.remove("sorted-asc", "sorted-desc");
  });
  th.dataset.sortDir = ascending ? "asc" : "desc";
  th.classList.add(ascending ? "sorted-asc" : "sorted-desc");

  const cellText = (row) => (row.cells[col] ? row.cells[col].textContent.trim() : "");
  const asNumber = (s) => parseFloat(s.replace(/[^0-9.\-]/g, ""));
  const numeric = rows.every((r) => {
    const stripped = cellText(r).replace(/[^0-9.\-]/g, "");
    return stripped !== "" && !isNaN(stripped);
  });

  rows.sort((a, b) => {
    const x = cellText(a);
    const y = cellText(b);
    if (numeric) {
      return ascending ? asNumber(x) - asNumber(y) : asNumber(y) - asNumber(x);
    }
    return ascending ? x.localeCompare(y) : y.localeCompare(x);
  });

  rows.forEach((r) => tbody.appendChild(r));
}

// Editable "Memorized?" cells — saved in this browser via localStorage,
// keyed by the poem title so entries survive page updates.
document.querySelectorAll("td.col-memo").forEach((cell) => {
  const titleCell = cell.parentElement.querySelector(".col-title");
  const key = "memo:" + (titleCell ? titleCell.textContent.trim() : cell.cellIndex);
  const saved = localStorage.getItem(key);
  if (saved) cell.textContent = saved;
  cell.addEventListener("blur", () => {
    const val = cell.textContent.trim();
    if (val) localStorage.setItem(key, val);
    else localStorage.removeItem(key);
  });
});

// Collapsible favorite sub-sections — click a category heading to expand/collapse
document.querySelectorAll(".fav-group .sub-title").forEach((title) => {
  title.addEventListener("click", () => {
    title.parentElement.classList.toggle("collapsed");
  });
});

// Deletable rows (e.g. the Vocabulary table). Removals persist in this browser
// via localStorage, keyed by the row's title cell so they survive page updates.
const DELETED_KEY = "deletedRows";
const getDeletedRows = () => {
  try {
    return JSON.parse(localStorage.getItem(DELETED_KEY)) || [];
  } catch (e) {
    return [];
  }
};
const rowKey = (row) => {
  const label = row.querySelector(".col-title");
  return (label ? label.textContent : row.textContent).trim();
};

document.querySelectorAll("table.deletable-rows tbody tr").forEach((row) => {
  // Hide rows the user previously removed
  if (getDeletedRows().includes(rowKey(row))) {
    row.remove();
    return;
  }
  const btn = row.querySelector(".row-delete");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const key = rowKey(row);
    if (!confirm('Remove "' + key + '" from the table?')) return;
    const list = getDeletedRows();
    if (!list.includes(key)) {
      list.push(key);
      localStorage.setItem(DELETED_KEY, JSON.stringify(list));
    }
    row.remove();
  });
});
