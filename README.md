# 🛡️ DocVerify AI

**AI-powered identity document cross-verification with smart spelling detection.**

DocVerify AI extracts structured data from multiple identity documents (Aadhaar Card, Voter ID, PAN Card, Passport, Driving License) using **Gemini 2.5 Flash**, then intelligently cross-compares them — catching not just obvious mismatches but subtle spelling variations like *Sameesha* vs *Samisha*.

---

## ✨ Features

- **Multi-Document Upload** — Upload 2 or more identity documents simultaneously (JPEG, PNG, PDF)
- **AI-Powered Extraction** — Uses `gemini-2.5-flash` via the Google GenAI SDK to extract:
  - Full Name
  - Date of Birth
  - Address
  - City
  - Document Type & ID Number
- **Smart Spelling Detection** — Detects phonetic and spelling variations using:
  - Levenshtein distance (character-level similarity)
  - Soundex phonetic algorithm (sounds-alike detection)
- **Three Verdict Levels**:
  - ✅ **Match** — Fields are identical across all documents
  - ⚠️ **Spelling Variation** — Fields are similar but differ (e.g. name typos between Aadhaar and Voter ID)
  - ❌ **Mismatch** — Fields are clearly different — requires manual review
- **Image Preview** — Click to preview uploaded documents before analysis
- **Professional Dark UI** — Built with Tailwind CSS v4, Syne + DM Sans fonts, animated transitions

---

## 🖥️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | React 19 + Vite 8 |
| Styling | Tailwind CSS v4 |
| Icons | Lucide React |
| AI Extraction | Google GenAI SDK (`gemini-2.5-flash`) |
| Fuzzy Matching | Custom Levenshtein + Soundex (no external dependency) |

---

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- A **Gemini API Key** → Get one free at [aistudio.google.com](https://aistudio.google.com/app/apikey)

### Installation

```bash
# 1. Unzip and enter the project
unzip docverify-project.zip
cd docverify

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Build for Production

```bash
npm run build
npm run preview
```

---

## 🔑 API Key Setup

1. Go to [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Paste it into the **Gemini API Key** field in the app

> Your API key is used only in the browser session and is never stored or sent anywhere except directly to Google's API.

---

## 📁 Project Structure

```
docverify/
├── src/
│   ├── App.jsx                 # Main UI — all components
│   ├── main.jsx                # React entry point
│   ├── index.css               # Global styles, dark theme, animations
│   └── utils/
│       ├── gemini.js           # Gemini 2.5 Flash extraction logic
│       └── compare.js          # Fuzzy matching & cross-document comparison
├── index.html
├── vite.config.js
└── package.json
```

---

## 🧠 How the Spelling Detection Works

When comparing a field (e.g. Name) across documents, the app:

1. **Levenshtein Similarity** — Calculates edit distance between two strings, normalized to a 0–1 score
   - Score ≥ 0.95 → **Match**
   - Score 0.65–0.95 → **Spelling Variation** (flagged with ⚠️)
   - Score < 0.65 → **Mismatch**

2. **Soundex Phonetics** — If two names sound alike (same Soundex code), the warning message notes *"sounds alike (possible spelling error)"*

**Example:**

| Document | Name |
|----------|------|
| Aadhaar Card | Sameesha Patil |
| Voter ID | Samisha Patil |

→ Similarity: ~88% → Status: ⚠️ **Spelling Variation**  
→ Soundex: S512 = S512 → *"sounds alike (possible spelling error)"*

---

## 📋 Supported Document Types

- Aadhaar Card
- Voter ID Card
- PAN Card
- Passport
- Driving License
- Any photo ID with Name / DOB / Address

---

## ⚠️ Notes

- For best extraction accuracy, upload clear, well-lit photos or scans
- PDF support works for single-page documents; for multi-page PDFs only the first page is analyzed
- The app requires at least **2 documents** to perform a comparison
- All processing happens in the browser — no data is stored on any server

---

## 📄 License

MIT — free to use and modify.