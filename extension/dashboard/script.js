/* ============================================================
   GREVO DASHBOARD — script.js
   Fixes applied:
     1. GRAPH: Chart.js initialised strictly inside DOMContentLoaded,
        canvas shown/hidden correctly, height set on parent not canvas.
     2. SIDEBAR: data-section click handlers switch .page-section divs,
        update active state and navbar title.
     3. DEMO DATA: Auto-seeded on first load when localStorage is empty,
        with full breakdown + recommendations fields.
   ============================================================ */

'use strict';

/* ─── Config ────────────────────────────────────────────────── */
const STORAGE_KEY   = 'grevo_history';
const ROWS_PER_PAGE = 10;

/* ─── Helpers ────────────────────────────────────────────────── */
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

/* ─── Demo data (exact spec) ─────────────────────────────────── */
const DEMO_DATA = [
  {
    product: 'Eco Bamboo Toothbrush',
    score: 85,
    breakdown: { material: 90, packaging: 80, recyclability: 85, manufacturer: 80 },
    recommendations: ['Wooden toothbrush', 'Biodegradable brush'],
    date: new Date().toISOString(),
  },
  {
    product: 'Plastic Water Bottle',
    score: 40,
    breakdown: { material: 30, packaging: 40, recyclability: 50, manufacturer: 45 },
    recommendations: ['Steel bottle', 'Glass bottle'],
    date: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    product: 'Cotton T-shirt',
    score: 70,
    breakdown: { material: 75, packaging: 65, recyclability: 70, manufacturer: 70 },
    recommendations: ['Organic cotton T-shirt'],
    date: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
];

/* autoSeedIfEmpty removed — dashboard starts empty by design */

/* ─── State ──────────────────────────────────────────────────── */
let currentPage      = 1;
let chartTrend       = null;
let chartPie         = null;
let chartAnalyticsBar = null;
let chartAnalyticsPie = null;
let chartGsTrend     = null;

/* ─── DOM helpers ────────────────────────────────────────────── */
const $  = id => document.getElementById(id);
const el = (tag, attrs = {}, ...children) => {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'className') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v);
  });
  children.flat().forEach(c => typeof c === 'string' ? e.append(c) : e.appendChild(c));
  return e;
};

/* ─── Data helpers ───────────────────────────────────────────── */
function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveHistory(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function scoreCategory(score) {
  if (score >= 70) return 'High';
  if (score >= 40) return 'Medium';
  return 'Low';
}

function scoreBadgeClass(score) {
  if (score >= 70) return 'score-badge--high';
  if (score >= 40) return 'score-badge--medium';
  return 'score-badge--low';
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

function animateCount(el, target) {
  const duration = 800;
  const startTs  = performance.now();
  const step = ts => {
    const progress = Math.min((ts - startTs) / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(target * ease);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ─── Stats Cards ────────────────────────────────────────────── */
function updateStats(data) {
  const total    = data.length;
  const avgScore = total ? Math.round(data.reduce((s, i) => s + i.score, 0) / total) : 0;
  const co2      = parseFloat((total * 0.34).toFixed(1));
  const switches = Math.max(0, Math.floor(data.filter(d => d.score >= 70).length * 0.6));

  const totalEl = $('stat-total');
  const scoreEl = $('stat-score');
  const co2El   = $('stat-co2');
  const swEl    = $('stat-switches');

  if (total) {
    animateCount(totalEl, total);
    setTimeout(() => { scoreEl.textContent = avgScore + '/100'; }, 50);
    setTimeout(() => { co2El.innerHTML = `${co2}<span class="stat-unit">kg</span>`; }, 100);
    animateCount(swEl, switches);
  } else {
    totalEl.textContent = '0';
    scoreEl.textContent = '—';
    co2El.innerHTML     = '0<span class="stat-unit">kg</span>';
    swEl.textContent    = '0';
  }

  $('bar-total').style.width    = Math.min((total / 50) * 100, 100) + '%';
  $('bar-score').style.width    = avgScore + '%';
  $('bar-co2').style.width      = Math.min((co2 / 20) * 100, 100) + '%';
  $('bar-switches').style.width = Math.min((switches / 30) * 100, 100) + '%';

  $('trend-total').textContent    = total ? `+${total}` : '—';
  $('trend-total').className      = 'stat-trend' + (total ? ' stat-trend--up' : '');
  $('trend-score').textContent    = total ? (avgScore >= 60 ? '↑ Good' : '↓ Low') : '—';
  $('trend-score').className      = 'stat-trend' + (avgScore >= 60 ? ' stat-trend--up' : total ? ' stat-trend--down' : '');
  $('trend-co2').textContent      = total ? `−${co2}kg` : '—';
  $('trend-co2').className        = 'stat-trend' + (total ? ' stat-trend--up' : '');
  $('trend-switches').textContent = total ? `+${switches}` : '—';
  $('trend-switches').className   = 'stat-trend' + (total ? ' stat-trend--up' : '');
}

/* ─── Chart colours ──────────────────────────────────────────── */
const CC = {
  green: '#4ead78',
  teal:  '#2a9d8f',
  amber: '#e09b2d',
  red:   '#e05252',
  blue:  '#3a6ea8',
  grid:  'rgba(0,0,0,0.05)',
  text:  '#7d9882',
};

/* ─── FIX 1: Chart helper — destroy & recreate safely ────────── */
function makeOrUpdate(existingChart, canvasId, emptyId, config) {
  const canvas  = $(canvasId);
  const emptyEl = $(emptyId);
  if (!canvas) return existingChart;

  const hasData = config !== null;

  // Show/hide empty state
  emptyEl.style.display  = hasData ? 'none'  : 'flex';
  canvas.style.display   = hasData ? 'block' : 'none';

  if (!hasData) {
    if (existingChart) { existingChart.destroy(); }
    return null;
  }

  if (existingChart) {
    existingChart.data    = config.data;
    existingChart.options = config.options;
    existingChart.update('active');
    return existingChart;
  }

  return new Chart(canvas, config);
}

/* ─── Dashboard Charts (trendChart + pieChart) ───────────────── */
function updateCharts(data) {
  // ── Trend (line) ──────────────────────────────────────────────
  const trendConfig = data.length ? (() => {
    const sorted = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
    return {
      type: 'line',
      data: {
        labels: sorted.map(d => formatDate(d.date)),
        datasets: [{
          label: 'GreenScore',
          data: sorted.map(d => d.score),
          borderColor: CC.green,
          backgroundColor: (ctx) => {
            const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 260);
            gradient.addColorStop(0, 'rgba(78,173,120,0.25)');
            gradient.addColorStop(1, 'rgba(78,173,120,0)');
            return gradient;
          },
          borderWidth: 2.5,
          tension: 0.4,
          fill: true,
          pointBackgroundColor: CC.green,
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 4,
          pointHoverRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#1a2e1e', titleColor: '#fff',
            bodyColor: 'rgba(255,255,255,0.75)', padding: 10, cornerRadius: 8,
            callbacks: { label: ctx => ` Score: ${ctx.parsed.y}/100` },
          },
        },
        scales: {
          x: {
            grid: { color: CC.grid },
            ticks: { color: CC.text, font: { size: 11 }, maxRotation: 30 },
            border: { display: false },
          },
          y: {
            min: 0, max: 100,
            grid: { color: CC.grid },
            ticks: { color: CC.text, font: { size: 11 }, stepSize: 20, callback: v => v + '%' },
            border: { display: false },
          },
        },
      },
    };
  })() : null;

  chartTrend = makeOrUpdate(chartTrend, 'trendChart', 'trendEmpty', trendConfig);

  // ── Pie (doughnut) ────────────────────────────────────────────
  const high   = data.filter(d => d.score >= 70).length;
  const medium = data.filter(d => d.score >= 40 && d.score < 70).length;
  const low    = data.filter(d => d.score < 40).length;

  const pieConfig = data.length ? {
    type: 'doughnut',
    data: {
      labels: ['High (70–100)', 'Medium (40–69)', 'Low (0–39)'],
      datasets: [{
        data: [high, medium, low],
        backgroundColor: [CC.green, CC.amber, CC.red],
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: CC.text, font: { size: 11 },
            padding: 16, usePointStyle: true, pointStyleWidth: 8,
          },
        },
        tooltip: {
          backgroundColor: '#1a2e1e', titleColor: '#fff',
          bodyColor: 'rgba(255,255,255,0.75)', padding: 10, cornerRadius: 8,
          callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} products` },
        },
      },
    },
  } : null;

  chartPie = makeOrUpdate(chartPie, 'pieChart', 'pieEmpty', pieConfig);
}

/* ─── Product History Table (Dashboard) ─────────────────────── */
function updateTable(data) {
  const tbody    = $('productTableBody');
  const emptyEl  = $('tableEmpty');
  const footerEl = $('tableFooter');
  const tableEl  = $('productTable');
  const countEl  = $('tableCount');
  const pagEl    = $('pagination');

  if (!data.length) {
    tableEl.style.display = 'none';
    emptyEl.classList.add('visible');
    footerEl.style.display = 'none';
    return;
  }

  tableEl.style.display = 'table';
  emptyEl.classList.remove('visible');
  footerEl.style.display = 'flex';

  const sorted    = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));
  const total     = sorted.length;
  const pages     = Math.ceil(total / ROWS_PER_PAGE);
  currentPage     = Math.min(currentPage, pages);

  const start     = (currentPage - 1) * ROWS_PER_PAGE;
  const pageData  = sorted.slice(start, start + ROWS_PER_PAGE);

  tbody.innerHTML = '';
  pageData.forEach((item, idx) => {
    const cat   = scoreCategory(item.score);
    const cls   = scoreBadgeClass(item.score);
    const isNew = idx === 0 && currentPage === 1;

    const row = el('tr', {},
      el('td', {}, el('span', { className: 'product-name' }, item.product)),
      el('td', {},
        el('span', { className: `score-badge ${cls}` },
          el('span', { className: 'score-dot' }),
          item.score + '/100'
        )
      ),
      el('td', {}, el('span', { className: 'category-pill' }, cat)),
      el('td', { className: 'date-cell' }, formatDate(item.date)),
      el('td', {},
        el('span', { className: 'status-badge' },
          el('span', { className: isNew ? 'status-pulse' : '' }),
          isNew ? 'Recent' : 'Analyzed'
        )
      )
    );
    tbody.appendChild(row);
  });

  countEl.textContent = `Showing ${start + 1}–${Math.min(start + ROWS_PER_PAGE, total)} of ${total} products`;

  pagEl.innerHTML = '';
  if (pages > 1) {
    const prevBtn = el('button', { className: 'page-btn' + (currentPage === 1 ? ' disabled' : '') }, '‹');
    prevBtn.addEventListener('click', () => { if (currentPage > 1) { currentPage--; updateTable(data); } });
    pagEl.appendChild(prevBtn);

    for (let p = 1; p <= pages; p++) {
      const btn = el('button', { className: 'page-btn' + (p === currentPage ? ' active' : '') }, String(p));
      btn.addEventListener('click', () => { currentPage = p; updateTable(data); });
      pagEl.appendChild(btn);
    }

    const nextBtn = el('button', { className: 'page-btn' + (currentPage === pages ? ' disabled' : '') }, '›');
    nextBtn.addEventListener('click', () => { if (currentPage < pages) { currentPage++; updateTable(data); } });
    pagEl.appendChild(nextBtn);
  }
}

/* ─── Products Section Table ─────────────────────────────────── */
function updateProductsSection(data) {
  const tbody   = $('productsTableBody');
  const emptyEl = $('productsTableEmpty');
  const tableEl = $('productsTable');

  if (!tbody) return;

  if (!data.length) {
    tableEl.style.display = 'none';
    emptyEl.classList.add('visible');
    return;
  }

  tableEl.style.display = 'table';
  emptyEl.classList.remove('visible');

  const sorted = [...data].sort((a, b) => new Date(b.date) - new Date(a.date));
  tbody.innerHTML = '';
  sorted.forEach(item => {
    const bd  = item.breakdown || {};
    const cls = scoreBadgeClass(item.score);
    const row = el('tr', {},
      el('td', {}, el('span', { className: 'product-name' }, item.product)),
      el('td', {},
        el('span', { className: `score-badge ${cls}` },
          el('span', { className: 'score-dot' }),
          item.score + '/100'
        )
      ),
      el('td', {}, bd.material      != null ? bd.material      + '%' : '—'),
      el('td', {}, bd.packaging     != null ? bd.packaging     + '%' : '—'),
      el('td', {}, bd.recyclability != null ? bd.recyclability + '%' : '—'),
      el('td', { className: 'date-cell' }, formatDate(item.date))
    );
    tbody.appendChild(row);
  });
}

/* ─── Analytics Section Charts ───────────────────────────────── */
function updateAnalyticsSection(data) {
  // Bar chart: average breakdown scores
  const fields = ['material', 'packaging', 'recyclability', 'manufacturer'];
  const labels = ['Material', 'Packaging', 'Recyclability', 'Manufacturer'];

  const avgs = fields.map(f => {
    const vals = data.map(d => d.breakdown?.[f]).filter(v => v != null);
    return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
  });

  const barConfig = data.length ? {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Avg Score',
        data: avgs,
        backgroundColor: [CC.green, CC.teal, CC.amber, CC.blue],
        borderRadius: 6,
        borderSkipped: false,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a2e1e', titleColor: '#fff',
          bodyColor: 'rgba(255,255,255,0.75)', padding: 10, cornerRadius: 8,
          callbacks: { label: ctx => ` Avg: ${ctx.parsed.y}/100` },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: CC.text, font: { size: 12 } },
          border: { display: false },
        },
        y: {
          min: 0, max: 100,
          grid: { color: CC.grid },
          ticks: { color: CC.text, font: { size: 11 }, stepSize: 20, callback: v => v + '%' },
          border: { display: false },
        },
      },
    },
  } : null;

  chartAnalyticsBar = makeOrUpdate(chartAnalyticsBar, 'analyticsBarChart', 'analyticsBarEmpty', barConfig);

  // Pie: same distribution as dashboard
  const high   = data.filter(d => d.score >= 70).length;
  const medium = data.filter(d => d.score >= 40 && d.score < 70).length;
  const low    = data.filter(d => d.score < 40).length;

  const pieConfig = data.length ? {
    type: 'doughnut',
    data: {
      labels: ['High (70–100)', 'Medium (40–69)', 'Low (0–39)'],
      datasets: [{
        data: [high, medium, low],
        backgroundColor: [CC.green, CC.amber, CC.red],
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 6,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { color: CC.text, font: { size: 11 }, padding: 16, usePointStyle: true, pointStyleWidth: 8 },
        },
        tooltip: {
          backgroundColor: '#1a2e1e', titleColor: '#fff',
          bodyColor: 'rgba(255,255,255,0.75)', padding: 10, cornerRadius: 8,
          callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} products` },
        },
      },
    },
  } : null;

  chartAnalyticsPie = makeOrUpdate(chartAnalyticsPie, 'analyticsPieChart', 'analyticsPieEmpty', pieConfig);
}

/* ─── GreenScore Section ─────────────────────────────────────── */
function updateGreenScoreSection(data) {
  // Trend chart (same as dashboard)
  const sorted = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
  const trendConfig = data.length ? {
    type: 'line',
    data: {
      labels: sorted.map(d => formatDate(d.date)),
      datasets: [{
        label: 'GreenScore',
        data: sorted.map(d => d.score),
        borderColor: CC.green,
        backgroundColor: (ctx) => {
          const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 260);
          gradient.addColorStop(0, 'rgba(78,173,120,0.25)');
          gradient.addColorStop(1, 'rgba(78,173,120,0)');
          return gradient;
        },
        borderWidth: 2.5, tension: 0.4, fill: true,
        pointBackgroundColor: CC.green, pointBorderColor: '#fff',
        pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6,
      }],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#1a2e1e', titleColor: '#fff',
          bodyColor: 'rgba(255,255,255,0.75)', padding: 10, cornerRadius: 8,
          callbacks: { label: ctx => ` Score: ${ctx.parsed.y}/100` },
        },
      },
      scales: {
        x: { grid: { color: CC.grid }, ticks: { color: CC.text, font: { size: 11 }, maxRotation: 30 }, border: { display: false } },
        y: { min: 0, max: 100, grid: { color: CC.grid }, ticks: { color: CC.text, font: { size: 11 }, stepSize: 20, callback: v => v + '%' }, border: { display: false } },
      },
    },
  } : null;

  chartGsTrend = makeOrUpdate(chartGsTrend, 'gsTrendChart', 'gsTrendEmpty', trendConfig);

  // Top products table
  const tbody   = $('gsTopTableBody');
  const emptyEl = $('gsTopTableEmpty');
  const tableEl = $('gsTopTable');
  if (!tbody) return;

  const topProducts = [...data].filter(d => d.score >= 70).sort((a, b) => b.score - a.score);

  if (!topProducts.length) {
    tableEl.style.display = 'none';
    emptyEl.classList.add('visible');
    return;
  }

  tableEl.style.display = 'table';
  emptyEl.classList.remove('visible');
  tbody.innerHTML = '';

  topProducts.forEach(item => {
    const cls = scoreBadgeClass(item.score);
    const row = el('tr', {},
      el('td', {}, el('span', { className: 'product-name' }, item.product)),
      el('td', {},
        el('span', { className: `score-badge ${cls}` },
          el('span', { className: 'score-dot' }),
          item.score + '/100'
        )
      ),
      el('td', { className: 'date-cell' }, formatDate(item.date))
    );
    tbody.appendChild(row);
  });
}

/* ─── Full render ────────────────────────────────────────────── */
function render() {
  const data = getHistory();
  updateStats(data);
  updateCharts(data);
  updateTable(data);
  updateProductsSection(data);
  updateAnalyticsSection(data);
  updateGreenScoreSection(data);
}

/* ─── FIX 2: Sidebar navigation ─────────────────────────────── */
const SECTION_META = {
  'section-dashboard':  { title: 'Dashboard',  subtitle: 'Your sustainability impact at a glance' },
  'section-products':   { title: 'Products',   subtitle: 'Full product analysis history'          },
  'section-analytics':  { title: 'Analytics',  subtitle: 'Breakdown scores across all products'   },
  'section-greenscore': { title: 'GreenScore', subtitle: 'Your sustainability score over time'     },
};

function initSidebar() {
  const sidebar = $('sidebar');
  const toggle  = $('sidebarToggle');
  const mobBtn  = $('mobileMenuBtn');

  // Desktop collapse
  toggle.addEventListener('click', () => sidebar.classList.toggle('collapsed'));

  // Mobile overlay
  const overlay = document.createElement('div');
  overlay.className = 'sidebar-overlay';
  document.body.appendChild(overlay);

  mobBtn.addEventListener('click', () => {
    sidebar.classList.add('mobile-open');
    overlay.classList.add('visible');
  });
  overlay.addEventListener('click', () => {
    sidebar.classList.remove('mobile-open');
    overlay.classList.remove('visible');
  });

  // ── Section switching ─────────────────────────────────────────
  sidebar.querySelectorAll('.nav-item[data-section]').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();

      const targetId = item.getAttribute('data-section');

      // Hide all page sections
      document.querySelectorAll('.page-section').forEach(sec => {
        sec.style.display = 'none';
      });

      // Show target section
      const target = $(targetId);
      if (target) target.style.display = 'block';

      // Update active nav state
      sidebar.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      // Update navbar title
      const meta = SECTION_META[targetId];
      if (meta) {
        const titleEl    = $('pageTitle');
        const subtitleEl = $('pageSubtitle');
        if (titleEl)    titleEl.textContent    = meta.title;
        if (subtitleEl) subtitleEl.textContent = meta.subtitle;
      }

      // Close mobile sidebar
      sidebar.classList.remove('mobile-open');
      overlay.classList.remove('visible');

      // Re-render charts in newly visible section so they size correctly
      // (Chart.js can't measure a hidden canvas)
      const data = getHistory();
      if (targetId === 'section-analytics')  { updateAnalyticsSection(data);  }
      if (targetId === 'section-greenscore') { updateGreenScoreSection(data); }
    });
  });

  // Nav items without data-section (Extension, Profile) — just close mobile menu
  sidebar.querySelectorAll('.nav-item:not([data-section])').forEach(item => {
    item.addEventListener('click', () => {
      sidebar.classList.remove('mobile-open');
      overlay.classList.remove('visible');
    });
  });
}

/* ─── Data controls ──────────────────────────────────────────── */
function setSeedButtonsState(loaded) {
  const btns = [$('seedDataBtn'), $('seedDataBtnAlt')];
  btns.forEach(btn => {
    if (!btn) return;
    btn.disabled = loaded;
    btn.textContent = loaded ? '✓ Demo Loaded' : (btn.id === 'seedDataBtnAlt' ? 'Load Demo Data' : 'Seed Demo Data');
  });
}

function initDataControls() {
  const seedHandler = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEMO_DATA));
    currentPage = 1;
    setSeedButtonsState(true);
    render();
  };
  const clearHandler = () => {
    if (confirm('Clear all product history? This cannot be undone.')) {
      localStorage.removeItem(STORAGE_KEY);
      currentPage = 1;
      setSeedButtonsState(false);
      render();
    }
  };

  $('seedDataBtn').addEventListener('click', seedHandler);
  $('seedDataBtnAlt').addEventListener('click', seedHandler);
  $('clearDataBtn').addEventListener('click', clearHandler);
}

/* ─── Search ─────────────────────────────────────────────────── */
function initSearch() {
  const input = document.querySelector('.search-bar input');
  if (!input) return;

  let debounceTimer;
  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const q        = input.value.trim().toLowerCase();
      const data     = getHistory();
      const filtered = q ? data.filter(d => d.product.toLowerCase().includes(q)) : data;
      currentPage = 1;
      updateTable(filtered);
    }, 250);
  });
}

/* ─── Cross-tab localStorage sync ───────────────────────────── */
window.addEventListener('storage', e => {
  if (e.key === STORAGE_KEY) render();
});

// Same-tab polling (extension → dashboard same origin)
let _lastHistoryLen = -1;
setInterval(() => {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    if (data.length !== _lastHistoryLen) {
      _lastHistoryLen = data.length;
      render();
    }
  } catch (_) {}
}, 3000);

/* ─── Init ───────────────────────────────────────────────────── */
function boot() {
  // No auto-seed — dashboard starts empty, user clicks "Load Demo Data"
  initSidebar();
  initDataControls();
  initSearch();
  render(); // chart canvases are in DOM; empty state shown if no data
}

document.addEventListener('DOMContentLoaded', () => {
  if (typeof Chart !== 'undefined') {
    boot();
  } else {
    // CDN fallback loaded async — wait for it
    const check = setInterval(() => {
      if (typeof Chart !== 'undefined') {
        clearInterval(check);
        boot();
      }
    }, 50);
    // Timeout after 8s and boot anyway (charts just won't render)
    setTimeout(() => { clearInterval(check); boot(); }, 8000);
  }
});
