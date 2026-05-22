// ============================================================
// Grevo Content Script — injected on Amazon & Flipkart pages
// ============================================================

const API_BASE = (typeof GREVO_CONFIG !== "undefined")
    ? GREVO_CONFIG.API_BASE
    : "https://grevo-backend.onrender.com/api";

// Prevent double-injection if script is re-run
if (!window.__grevoInjected) {
    window.__grevoInjected = true;
    window.addEventListener("load", () => setTimeout(injectGrevo, 2000));
}


// ============================================================
// PRODUCT TITLE EXTRACTION (multi-site)
// ============================================================
function getProductTitle() {
    const selectors = [
        "#productTitle",                            // Amazon
        ".B_NuCI",                                  // Flipkart
        "h1.yhB1nd",                                // Flipkart (alternate)
        "span[data-automation-id='product-title']", // Generic
        "h1.product-title",
        "h1",
    ];
    for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText.trim().length > 3) {
            return el.innerText.trim();
        }
    }
    return null;
}


// ============================================================
// LOCALSTORAGE — save scan to grevo_history
// No duplicates: keyed on product name (case-insensitive)
// ============================================================
function saveToHistory(productName, scoreData, recData) {
    try {
        const entry = {
            product:         productName,
            score:           scoreData.greenscore,
            breakdown:       scoreData.breakdown      || {},
            recommendations: recData.alternatives     || [],
            date:            new Date().toISOString(),
        };

        const raw     = localStorage.getItem("grevo_history");
        const history = raw ? JSON.parse(raw) : [];

        // Remove any existing entry for the same product (dedup)
        const deduped = history.filter(
            h => h.product.toLowerCase() !== productName.toLowerCase()
        );

        // Newest first
        deduped.unshift(entry);

        // Cap at 200 entries so storage doesn't grow unbounded
        if (deduped.length > 200) deduped.length = 200;

        localStorage.setItem("grevo_history", JSON.stringify(deduped));
        console.log("Grevo: saved to history →", productName);
    } catch (err) {
        console.warn("Grevo: could not save to localStorage:", err);
    }
}


// ============================================================
// MAIN INJECTION
// ============================================================
async function injectGrevo() {
    // Don't inject twice
    if (document.getElementById("grevo-panel")) return;

    const titleEl = document.querySelector(
        "#productTitle, .B_NuCI, h1.yhB1nd"
    );

    if (!titleEl) {
        console.log("Grevo: Product title not found on this page.");
        return;
    }

    const productName = getProductTitle();
    if (!productName) return;

    console.log("Grevo — analysing:", productName);

    // Show loading badge immediately
    const badge = createBadge(null);
    titleEl.insertAdjacentElement("afterend", badge);

    // Fetch score
    const scoreData = await fetchScore(productName);
    updateBadge(badge, scoreData.greenscore);

    // Build panel (hidden until badge click)
    const panel = createPanel();
    document.body.appendChild(panel);

    badge.addEventListener("click", async () => {
        panel.style.display = "block";
        populatePanel(panel, scoreData, productName);

        const recData = await fetchRecommend(productName);
        populateRecommendations(panel, recData);

        // ── Save to localStorage after we have both score + recs ──
        saveToHistory(productName, scoreData, recData);
    });
}


// ============================================================
// API CALLS
// ============================================================
async function fetchScore(productName) {
    try {
        const res = await fetch(`${API_BASE}/score`, {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ product_name: productName }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (err) {
        console.error("Grevo Score Error:", err);
        return { greenscore: null, rating: "Unknown", breakdown: {} };
    }
}

async function fetchRecommend(productName) {
    try {
        const res = await fetch(`${API_BASE}/recommend`, {
            method:  "POST",
            headers: { "Content-Type": "application/json" },
            body:    JSON.stringify({ product_name: productName }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } catch (err) {
        console.error("Grevo Recommend Error:", err);
        return { alternatives: [], message: "" };
    }
}


// ============================================================
// BADGE
// ============================================================
function createBadge(score) {
    const badge = document.createElement("span");
    badge.id        = "grevo-badge";
    badge.innerText = score === null ? "🌱 Analysing…" : `🌱 GreenScore: ${score}`;

    Object.assign(badge.style, {
        display:       "inline-block",
        marginLeft:    "10px",
        padding:       "4px 12px",
        borderRadius:  "20px",
        fontSize:      "13px",
        fontWeight:    "600",
        cursor:        "pointer",
        color:         "white",
        verticalAlign: "middle",
        background:    score === null ? "#6b7280" : scoreColor(score),
        transition:    "background 0.3s",
    });
    return badge;
}

function updateBadge(badge, score) {
    badge.innerText     = score !== null ? `🌱 GreenScore: ${score}` : "🌱 Grevo (offline)";
    badge.style.background = score !== null ? scoreColor(score) : "#6b7280";
}

function scoreColor(score) {
    if (score >= 80) return "#16a34a";
    if (score >= 60) return "#65a30d";
    if (score >= 40) return "#eab308";
    return "#dc2626";
}


// ============================================================
// SIDE PANEL
// ============================================================
function createPanel() {
    const panel = document.createElement("div");
    panel.id = "grevo-panel";

    Object.assign(panel.style, {
        position:   "fixed",
        top:        "0",
        right:      "0",
        width:      "360px",
        height:     "100%",
        background: "#ffffff",
        boxShadow:  "-4px 0 20px rgba(0,0,0,0.15)",
        zIndex:     "2147483647",
        padding:    "0",
        overflowY:  "auto",
        display:    "none",
        fontFamily: "'Segoe UI', Arial, sans-serif",
        fontSize:   "14px",
    });

    panel.innerHTML = `
        <div style="
            background: linear-gradient(135deg, #166534, #15803d);
            padding: 14px 18px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            color: white;
            position: sticky;
            top: 0;
            z-index: 1;">

            <span style="font-size:17px;font-weight:700">🌱 Grevo</span>

            <div style="display:flex;align-items:center;gap:8px">
                <!-- HOME BUTTON -->
                <button id="grevo-home" title="Open Dashboard" style="
                    border:none;
                    background:rgba(255,255,255,0.18);
                    color:white;
                    font-size:12px;
                    font-weight:600;
                    cursor:pointer;
                    border-radius:8px;
                    padding:5px 10px;
                    display:flex;
                    align-items:center;
                    gap:5px;
                    transition:background 0.2s;">
                    🏠 Dashboard
                </button>

                <button id="grevo-close" style="
                    border:none;background:rgba(255,255,255,0.2);
                    color:white;font-size:16px;cursor:pointer;
                    border-radius:50%;width:30px;height:30px;
                    display:flex;align-items:center;justify-content:center">✕</button>
            </div>
        </div>

        <div style="padding: 18px">
            <div id="grevo-score-section"></div>
            <h4 style="color:#166534;margin:16px 0 8px;border-bottom:1px solid #e5e7eb;padding-bottom:6px">
                Sustainability Breakdown
            </h4>
            <div id="grevo-breakdown"></div>
            <h4 style="color:#166534;margin:16px 0 8px;border-bottom:1px solid #e5e7eb;padding-bottom:6px">
                🔄 Better Alternatives
            </h4>
            <div id="grevo-recommend"><p style="color:#6b7280">Loading recommendations…</p></div>
        </div>
    `;

    // Close button
    panel.querySelector("#grevo-close").onclick = () => {
        panel.style.display = "none";
    };

    // Home / Dashboard button — opens dashboard in a new tab
    panel.querySelector("#grevo-home").onclick = () => {
        const dashboardUrl = chrome.runtime.getURL("dashboard/index.html");
        window.open(dashboardUrl, "_blank");
    };

    return panel;
}


// ============================================================
// POPULATE SCORE + BREAKDOWN
// ============================================================
function populatePanel(panel, data, productName) {
    const score  = data.greenscore;
    const rating = data.rating || "Unknown";
    const b      = data.breakdown || {};

    panel.querySelector("#grevo-score-section").innerHTML = `
        <div style="
            text-align:center;
            background: linear-gradient(135deg, #f0fdf4, #dcfce7);
            border-radius:12px;
            padding:16px;
            margin-bottom:12px;">
            <div style="
                font-size:48px;font-weight:800;
                color:${scoreColor(score)};
                line-height:1">${score ?? "—"}</div>
            <div style="font-size:13px;color:#374151;margin-top:4px">GreenScore / 100</div>
            <div style="
                display:inline-block;
                margin-top:8px;
                padding:3px 14px;
                border-radius:20px;
                font-size:12px;font-weight:600;
                background:${scoreColor(score)};color:white">${rating}</div>
        </div>
        <p style="font-size:12px;color:#6b7280;margin:0 0 4px">
            Analysed: <em>${productName.slice(0, 80)}${productName.length > 80 ? "…" : ""}</em>
        </p>
    `;

    const breakdownItems = [
        { label: "Material",         key: "material_score",         icon: "🧱" },
        { label: "Manufacturer",     key: "manufacturer_score",     icon: "🏭" },
        { label: "Packaging",        key: "packaging_score",        icon: "📦" },
        { label: "Recyclability",    key: "recyclability_score",    icon: "♻️" },
        { label: "Reusability",      key: "reusability_score",      icon: "🔄" },
        { label: "Carbon",           key: "carbon_score",           icon: "💨" },
        { label: "Toxicity",         key: "toxicity_score",         icon: "⚗️" },
        { label: "Biodegradability", key: "biodegradability_score", icon: "🌿" },
    ];

    panel.querySelector("#grevo-breakdown").innerHTML = breakdownItems
        .filter(item => b[item.key] !== undefined)
        .map(item => scoreBar(item.icon + " " + item.label, b[item.key]))
        .join("");
}


// ============================================================
// SCORE BAR COMPONENT
// ============================================================
function scoreBar(label, value) {
    const color = scoreColor(value);
    return `
        <div style="margin:8px 0">
            <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px">
                <span style="color:#374151">${label}</span>
                <span style="font-weight:600;color:${color}">${value}</span>
            </div>
            <div style="background:#f3f4f6;border-radius:6px;height:8px;overflow:hidden">
                <div style="
                    width:${value}%;height:100%;
                    background:${color};
                    border-radius:6px;
                    transition:width 0.5s ease"></div>
            </div>
        </div>
    `;
}


// ============================================================
// POPULATE RECOMMENDATIONS
// ============================================================
function populateRecommendations(panel, data) {
    const container = panel.querySelector("#grevo-recommend");

    // Already eco-friendly
    if (data.alternatives && data.alternatives.length === 0 && data.category_known !== false) {
        container.innerHTML = `
            <div style="background:#f0fdf4;border:1px solid #bbf7d0;
                border-radius:10px;padding:12px;color:#166534;font-size:13px">
                ✅ ${data.message || "This product is already eco-friendly!"}
            </div>`;
        return;
    }

    // Category not yet supported — show polite message
    if (data.category_known === false || !data.alternatives || data.alternatives.length === 0) {
        container.innerHTML = `
            <div style="background:#fffbeb;border:1px solid #fde68a;
                border-radius:10px;padding:12px;font-size:13px;
                color:#92400e;line-height:1.6">
                🔧 ${data.message}
            </div>`;
        return;
    }

    container.innerHTML = data.alternatives.map(p => {
        const query       = encodeURIComponent(p.product);
        const amazonURL   = `https://www.amazon.in/s?k=${query}`;
        const flipkartURL = `https://www.flipkart.com/search?q=${query}`;

        return `
            <div style="
                border:1px solid #e5e7eb;padding:12px;
                margin:8px 0;border-radius:10px;
                background:#fafafa">
                <div style="font-weight:600;margin-bottom:4px">${p.product}</div>
                <div style="font-size:12px;color:#6b7280;margin-bottom:8px">
                    🌱 GreenScore: <strong style="color:#16a34a">${p.score}</strong>
                    ${p.material ? ` &nbsp;·&nbsp; Material: ${p.material}` : ""}
                </div>
                <div style="display:flex;gap:8px">
                    <a href="${amazonURL}" target="_blank" style="
                        background:#16a34a;color:white;border:none;
                        padding:5px 10px;border-radius:6px;
                        cursor:pointer;font-size:12px;text-decoration:none">
                        View on Amazon
                    </a>
                    <a href="${flipkartURL}" target="_blank" style="
                        background:#2563eb;color:white;border:none;
                        padding:5px 10px;border-radius:6px;
                        cursor:pointer;font-size:12px;text-decoration:none">
                        View on Flipkart
                    </a>
                </div>
            </div>
        `;
    }).join("");
}
