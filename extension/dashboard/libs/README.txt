# Chart.js — One Manual Step Required

Chrome Extension MV3 blocks CDN scripts. You must save Chart.js locally.

STEP 1: Open this URL in your browser:
  https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js

STEP 2: Save the file (Ctrl+S / Cmd+S) as:
  extension/dashboard/libs/chart.umd.min.js
  (overwrite the placeholder file already there)

---

NOTE: When opening index.html directly in a browser (not as an extension),
the dashboard will automatically fall back to the CDN — no manual step needed.
The local file is only required inside the Chrome Extension.
