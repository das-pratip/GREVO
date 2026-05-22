/* ============================================================
   Grevo — popup.js
   Calls /api/score + /api/recommend, stores result to
   localStorage("grevo_history"), opens dashboard on click.
   ============================================================ */

'use strict';

const API_BASE = (typeof GREVO_CONFIG !== 'undefined')
    ? GREVO_CONFIG.API_BASE
    : 'https://grevo-backend.onrender.com/api';

/* ── DOM refs ─────────────────────────────────────────────── */
const analyzeBtn     = document.getElementById('analyze');
const openDashBtn    = document.getElementById('openDashboard');
const scoreEl        = document.getElementById('score');
const ratingEl       = document.getElementById('rating');
const reusabilityEl  = document.getElementById('reusability');
const ecoTipEl       = document.getElementById('ecoTip');
const altDiv         = document.getElementById('alternatives');
const statusEl       = document.getElementById('status');

/* ── Open dashboard ───────────────────────────────────────── */
openDashBtn.addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('dashboard/index.html') });
});

/* ── Analyze button ───────────────────────────────────────── */
analyzeBtn.addEventListener('click', async () => {
    analyzeBtn.disabled   = true;
    analyzeBtn.innerText  = 'Analysing…';
    setStatus('Fetching product info…');
    clearUI();

    try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        // Extract product title from the active tab
        const [{ result: productName }] = await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            func: () => {
                const selectors = [
                    '#productTitle',
                    '.B_NuCI',
                    'h1.yhB1nd',
                    'h1',
                ];
                for (const sel of selectors) {
                    const el = document.querySelector(sel);
                    if (el && el.innerText.trim().length > 3) return el.innerText.trim();
                }
                return null;
            },
        });

        if (!productName) {
            setStatus('⚠️ Open a product page first.', true);
            return;
        }

        setStatus(`Scoring: "${productName.slice(0, 50)}…"`);

        // Fetch score
        const scoreRes  = await fetchJSON(`${API_BASE}/score`,    productName);
        const recRes    = await fetchJSON(`${API_BASE}/recommend`, productName);

        // ── Render UI ──────────────────────────────────────
        const score = scoreRes.greenscore;
        scoreEl.innerText   = `GreenScore: ${score} / 100`;
        scoreEl.style.color = scoreColor(score);
        ratingEl.innerText  = `Rating: ${scoreRes.rating}`;

        const reuse = scoreRes.breakdown?.reusability_score ?? 50;
        if      (reuse >= 80) { reusabilityEl.innerText = 'Highly Reusable ♻️'; reusabilityEl.style.background = '#bbf7d0'; reusabilityEl.style.color = '#166534'; }
        else if (reuse >= 50) { reusabilityEl.innerText = 'Reusable ♻️';        reusabilityEl.style.background = '#fef9c3'; reusabilityEl.style.color = '#713f12'; }
        else                  { reusabilityEl.innerText = 'Single-Use ⚠️';      reusabilityEl.style.background = '#fee2e2'; reusabilityEl.style.color = '#991b1b'; }

        ecoTipEl.innerText = ecoTip(scoreRes.breakdown?.material ?? '');

        if (recRes.alternatives?.length) {
            altDiv.innerHTML = recRes.alternatives.map(item => `
                <div class="altItem">
                    <strong>${item.product}</strong>
                    <span style="float:right;color:#16a34a;font-weight:700">🌱 ${item.score}</span>
                </div>
            `).join('');
        } else if (recRes.category_known === false) {
            altDiv.innerHTML = `<div class="altItem" style="color:#92400e">🔧 ${recRes.message}</div>`;
        } else {
            altDiv.innerHTML = `<div class="altItem" style="color:#16a34a">✅ Already eco-friendly!</div>`;
        }

        setStatus('');

        // ── Save to localStorage ───────────────────────────
        saveToHistory(productName, scoreRes, recRes);

    } catch (err) {
        console.error('Grevo popup error:', err);
        setStatus(`❌ Error: ${err.message}. Is the backend running?`, true);
    } finally {
        analyzeBtn.disabled  = false;
        analyzeBtn.innerText = 'Analyze Sustainability';
    }
});

/* ── Helpers ──────────────────────────────────────────────── */
async function fetchJSON(url, productName) {
    const res = await fetch(url, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ product_name: productName }),
    });
    if (!res.ok) throw new Error(`Server error ${res.status}`);
    return res.json();
}

function saveToHistory(productName, scoreData, recData) {
    try {
        const entry = {
            product:         productName,
            score:           scoreData.greenscore,
            breakdown:       scoreData.breakdown      || {},
            recommendations: recData.alternatives     || [],
            date:            new Date().toISOString(),
        };
        const raw     = localStorage.getItem('grevo_history');
        const history = raw ? JSON.parse(raw) : [];

        // Deduplicate by product name (case-insensitive)
        const deduped = history.filter(
            h => h.product.toLowerCase() !== productName.toLowerCase()
        );
        deduped.unshift(entry);
        if (deduped.length > 200) deduped.length = 200;

        localStorage.setItem('grevo_history', JSON.stringify(deduped));
    } catch (e) {
        console.warn('Grevo: localStorage save failed', e);
    }
}

function clearUI() {
    scoreEl.innerText      = '';
    ratingEl.innerText     = '';
    reusabilityEl.innerText= '';
    ecoTipEl.innerText     = '';
    altDiv.innerHTML       = '';
}

function setStatus(msg, isError = false) {
    statusEl.innerText    = msg;
    statusEl.style.color  = isError ? '#dc2626' : '#6b7280';
}

function scoreColor(score) {
    if (score >= 80) return '#16a34a';
    if (score >= 60) return '#65a30d';
    if (score >= 40) return '#d97706';
    return '#dc2626';
}

function ecoTip(material) {
    const tips = {
        plastic:          '💡 Plastic has high environmental impact. Consider a steel or bamboo alternative.',
        steel:            '💡 Steel products are durable and highly recyclable.',
        stainless_steel:  '💡 Excellent! Stainless steel is long-lasting and eco-friendly.',
        bamboo:           '💡 Bamboo is one of the most sustainable materials available!',
        glass:            '💡 Glass is 100% recyclable and free from harmful chemicals.',
        cotton:           '💡 Prefer organic cotton products to reduce pesticide use.',
        paper:            '💡 Paper is biodegradable. Look for FSC-certified options.',
        aluminium:        '💡 Aluminium is recyclable, but production has a high energy cost.',
    };
    return tips[material] ?? '💡 Tip: Prefer reusable, recyclable, and biodegradable materials.';
}
