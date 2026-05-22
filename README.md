# Grevo — AI-Powered Sustainability Scoring System 🌍
> **Real-time sustainability analysis for e-commerce products using AI, NLP, and browser-integrated scoring.**

Grevo is an AI-powered sustainability analysis platform designed to help users make environmentally responsible purchasing decisions while shopping online. By integrating a **Chrome Extension**, a **FastAPI backend**, a lightweight **NLP pipeline**, and an **interactive analytics dashboard**, Grevo provides real-time sustainability insights for products on major platforms like Amazon and Flipkart.

The system analyzes key product attributes—such as material composition, packaging, recyclability, and manufacturer sustainability—to generate a composite **GreenScore (0–100)** and instantly recommend eco-friendly alternatives.

---

## 🚀 Key Highlights
* **Real-Time Analysis:** Instantly scans and scores products as you browse.
* **Lightweight AI Architecture:** Fast, file-based NLP pipeline that doesn't require heavy cloud or GPU infrastructure.
* **Seamless Browser Workflow:** Injects insights directly into Amazon and Flipkart product pages.
* **Interactive Data Visualization:** Comprehensive analytics dashboard tracking your shopping carbon footprint over time.

---

## 🛠️ Tech Stack

### Frontend & Extension
* **Core:** HTML5, CSS3, JavaScript (ES6)
* **APIs:** Chrome Extension APIs (Manifest V3)
* **Visualization:** Chart.js (v4.x)

### Backend & NLP
* **Framework:** Python, FastAPI, Uvicorn
* **NLP Pipeline:** Custom rule-based NLP, Tokenization, Text Normalization, Entity Extraction (with optional `spaCy` integration)

### Data Storage
* **Local/File-based:** CSV files, JSON datasets, Browser `localStorage`

---

## 📊 How It Works

```text
User opens product page (Amazon / Flipkart)
        ↓
Chrome Extension extracts product details from DOM
        ↓
API request sent to FastAPI backend (/api/score)
        ↓
NLP Engine normalizes text & extracts product entities
        ↓
Scoring Engine computes the composite GreenScore
        ↓
Recommendation Engine suggests eco-friendly alternatives
        ↓
Results beautifully injected into the webpage + synced to Dashboard
```

---

## 🧮 The GreenScore Formula

The **GreenScore** is an algorithmic evaluation scaled strictly between **0 and 100**, calculated using four heavily weighted sustainability vectors:

$$\text{GreenScore} = \text{Material Impact} + \text{Packaging Sustainability} + \text{Recyclability} + \text{Manufacturer Sustainability}$$

* **0 – 40:** High Environmental Impact (Avoid)
* **41 – 70:** Moderate Sustainability (Look for improvements)
* **71 – 100:** Eco-Friendly / Sustainable Choice (Recommended)

---

## 📂 Project Structure

```text
grevo/
│
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI application entrypoint
│   │   ├── scoring.py           # GreenScore calculation engine
│   │   ├── recommender.py       # Eco-alternative matching logic
│   │   ├── nlp_engine.py        # Tokenization & entity extraction
│   │   └── schemas.py           # Pydantic request/response models
│
├── extension/
│   ├── manifest.json            # Extension configuration (MV3)
│   ├── content.js               # DOM scraping and UI injection script
│   ├── popup.html               # Extension quick-view panel
│   ├── popup.js                 # Popup logic & communication
│   └── dashboard/               # Analytics web app
│       ├── index.html           # Dashboard layout
│       ├── script.js            # Chart generation & history logic
│       ├── styles.css           # UI styling
│       └── libs/
│           └── chart.umd.min.js # Local Chart.js library
│
├── data/
│   ├── material_impact.csv      # Raw scoring weight per material
│   ├── manufacturers.csv        # Corporate ESG and brand ratings
│   ├── reusability.csv          # Product category lifecycles
│   ├── eco_alternatives.csv     # Product swap mapping database
│   └── packaging_heuristics.json# Heuristic rules for packaging text
│
└── README.md
