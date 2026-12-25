// ============================================================
//  Tech Excuse Generator — App Logic
// ============================================================

(function () {
  "use strict";

  // Canonical origin used in shared links, whatever host the page runs on
  const SITE_ORIGIN = "https://techexcuse.com";
  const HISTORY_LIMIT = 20;

  // ── State ──────────────────────────────────────────────────
  let currentCategory = "all";
  let currentExcuse = null;
  let excuseHistory = [];

  // ── DOM References ─────────────────────────────────────────
  const generateBtn = document.getElementById("generateBtn");
  const randomCatBtn = document.getElementById("randomCatBtn");
  const excuseCard = document.getElementById("excuseCard");
  const excuseInner = document.getElementById("excuseInner");
  const excuseActions = document.getElementById("excuseActions");
  const copyBtn = document.getElementById("copyBtn");
  const shareSlackBtn = document.getElementById("shareSlackBtn");
  const teamsBtn = document.getElementById("teamsBtn");
  const shareBtn = document.getElementById("shareBtn");
  const anotherBtn = document.getElementById("anotherBtn");
  const categoryBtns = document.querySelectorAll(".cat-btn");
  const severityZone = document.getElementById("severityZone");
  const severityFill = document.getElementById("severityFill");
  const severityText = document.getElementById("severityText");
  const historyToggle = document.getElementById("historyToggle");
  const historyClose = document.getElementById("historyClose");
  const historyPanel = document.getElementById("historyPanel");
  const historyOverlay = document.getElementById("historyOverlay");
  const historyList = document.getElementById("historyList");
  const clearHistory = document.getElementById("clearHistory");
  const themeToggle = document.querySelector("[data-theme-toggle]");
  const excuseCount = document.getElementById("excuseCount");

  // Set dynamic excuse count
  if (excuseCount) {
    excuseCount.textContent = window.EXCUSES.length;
  }

  // ── Helpers ────────────────────────────────────────────────
  function getFilteredExcuses() {
    if (currentCategory === "all") return window.EXCUSES;
    return window.EXCUSES.filter((e) => e.category === currentCategory);
  }

  // Safe for both element content and quoted attribute values
  function escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value).replace(/[&<>"']/g, (ch) => entities[ch]);
  }

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function getCredibilityLabel(score) {
    if (score >= 90) return { label: "Rock solid", color: "var(--color-success)" };
    if (score >= 80) return { label: "Very convincing", color: "var(--color-primary)" };
    if (score >= 70) return { label: "Plausible", color: "var(--color-gold)" };
    if (score >= 60) return { label: "Use with caution", color: "var(--color-warning)" };
    return { label: "High risk", color: "var(--color-error)" };
  }

  function getCategoryLabel(cat) {
    const labels = {
      connectivity: "Connectivity",
      app: "Apps & Software",
      device: "Device",
      security: "Security",
      infra: "Infra / VPN",
      ai: "AI",
      pwned: "Pwned",
    };
    return labels[cat] || cat;
  }

  // ── Permalinks ─────────────────────────────────────────────
  function getPermalink(excuse) {
    return excuse.id ? `${SITE_ORIGIN}/#${excuse.id}` : `${SITE_ORIGIN}/`;
  }

  // The hash is untrusted: it is only ever compared with known ids. Ids are
  // plain kebab-case, so no percent-decoding is needed.
  function findExcuseFromHash() {
    const id = window.location.hash.slice(1);
    if (!id) return null;
    return window.EXCUSES.find((e) => e.id === id) || null;
  }

  function updateAddressBar(excuse) {
    if (!excuse.id) return;
    try {
      window.history.replaceState(window.history.state, "", `#${excuse.id}`);
    } catch {
      // Safari throws when this is called too often; the excuse still shows
    }
  }

  // ── Generate Excuse ────────────────────────────────────────
  function generateExcuse(pool = getFilteredExcuses()) {
    if (!pool.length) return null;

    // Avoid repeating the same excuse twice in a row
    const fresh = pool.filter((e) => e !== currentExcuse);
    const excuse = pickRandom(fresh.length ? fresh : pool);
    showExcuse(excuse);
    return excuse;
  }

  // For anything the user triggers: also puts the permalink in the address bar
  function generateForUser(pool) {
    const excuse = generateExcuse(pool);
    if (excuse) updateAddressBar(excuse);
  }

  function showExcuse(excuse) {
    currentExcuse = excuse;

    // An excuse seen before moves to the top instead of being listed twice
    excuseHistory = [
      { excuse, timestamp: new Date() },
      ...excuseHistory.filter((entry) => entry.excuse !== excuse),
    ].slice(0, HISTORY_LIMIT);

    renderExcuse(excuse);
    renderSeverity(excuse);
    renderHistory();
  }

  function renderExcuse(excuse) {
    excuseInner.classList.remove("excuse-visible");

    // Typewriter reveal
    setTimeout(() => {
      const catLabel = getCategoryLabel(excuse.category);
      excuseInner.innerHTML = `
        <div class="excuse-category-tag cat-${escapeHtml(excuse.category)}">${escapeHtml(catLabel)}</div>
        <blockquote class="excuse-text">"${escapeHtml(excuse.text)}"</blockquote>
        <div class="excuse-tags">
          ${excuse.tags.map((t) => `<span class="excuse-tag">#${escapeHtml(t)}</span>`).join("")}
        </div>
      `;
      excuseInner.classList.add("excuse-visible");
      excuseActions.style.display = "flex";
      excuseCard.classList.add("has-excuse");
    }, 80);
  }

  function renderSeverity(excuse) {
    const { label, color } = getCredibilityLabel(excuse.credibility);
    severityZone.style.display = "flex";
    severityFill.style.width = `${excuse.credibility}%`;
    severityFill.style.background = color;
    severityText.textContent = `${label} — ${excuse.credibility}% credibility`;
    severityText.style.color = color;
  }

  // ── Copy / Share ───────────────────────────────────────────
  async function writeClipboard(text) {
    // navigator.clipboard is undefined on insecure origins
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Permission denied or similar: try the legacy route
      }
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    const previousFocus = document.activeElement;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.readOnly = true;
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    if (previousFocus) previousFocus.focus({ preventScroll: true });
    return ok;
  }

  // Buttons currently showing feedback, with the markup to put back
  const activeFeedback = new Map();

  function showFeedback(btn, ok) {
    const active = activeFeedback.get(btn);
    if (active) clearTimeout(active.timer);
    const original = active ? active.original : btn.innerHTML;

    btn.innerHTML = ok
      ? `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg> Copied!`
      : "Copy failed";
    btn.classList.toggle("copied", ok);

    const timer = setTimeout(() => {
      btn.innerHTML = original;
      btn.classList.remove("copied");
      activeFeedback.delete(btn);
    }, 2000);
    activeFeedback.set(btn, { original, timer });
  }

  async function copyText(text, btn) {
    showFeedback(btn, await writeClipboard(text));
  }

  async function shareExcuse(excuse) {
    const url = getPermalink(excuse);
    if (navigator.share) {
      try {
        await navigator.share({ text: excuse.text, url });
        return;
      } catch (err) {
        // AbortError: user closed the sheet. InvalidStateError: it is already open.
        if (err.name === "AbortError" || err.name === "InvalidStateError") return;
      }
    }
    await copyText(`${excuse.text}\n${url}`, shareBtn);
  }

  copyBtn.addEventListener("click", () => {
    if (currentExcuse) copyText(currentExcuse.text, copyBtn);
  });

  shareSlackBtn.addEventListener("click", () => {
    if (currentExcuse) copyText(`> ${currentExcuse.text}\n_🖥️ Tech excuse — credibility: ${currentExcuse.credibility}%_\n${getPermalink(currentExcuse)}`, shareSlackBtn);
  });

  teamsBtn.addEventListener("click", () => {
    if (currentExcuse) copyText(`**[Tech Excuse]** ${currentExcuse.text}\n${getPermalink(currentExcuse)}`, teamsBtn);
  });

  shareBtn && shareBtn.addEventListener("click", () => {
    if (currentExcuse) shareExcuse(currentExcuse);
  });

  anotherBtn.addEventListener("click", () => generateForUser());

  // ── Category Filter ────────────────────────────────────────
  function selectCategory(category) {
    currentCategory = category;
    categoryBtns.forEach((btn) => {
      const selected = btn.dataset.cat === category;
      btn.classList.toggle("active", selected);
      btn.setAttribute("aria-pressed", String(selected));
    });
  }

  categoryBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectCategory(btn.dataset.cat);
      generateForUser();
    });
  });
  selectCategory(currentCategory);

  // ── Main Buttons ───────────────────────────────────────────
  generateBtn.addEventListener("click", () => generateForUser());

  // Draws from every category without touching the selected filter
  randomCatBtn.addEventListener("click", () => generateForUser(window.EXCUSES));

  // ── History Panel ──────────────────────────────────────────
  function renderHistory() {
    if (!excuseHistory.length) {
      historyList.innerHTML = `<p class="history-empty">No excuses generated yet.<br/>Get to work! 😅</p>`;
      return;
    }
    historyList.innerHTML = excuseHistory
      .map(
        ({ excuse, timestamp }) => `
          <div class="history-item">
            <span class="history-cat cat-${escapeHtml(excuse.category)}">${escapeHtml(getCategoryLabel(excuse.category))}</span>
            <p class="history-text">${escapeHtml(excuse.text)}</p>
            <span class="history-time">${formatTime(timestamp)}</span>
          </div>`
      )
      .join("");
  }

  function formatTime(date) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  function isHistoryOpen() {
    return historyPanel.classList.contains("open");
  }

  function openHistory() {
    renderHistory();
    historyPanel.inert = false;
    historyPanel.classList.add("open");
    historyOverlay.classList.add("open");
    historyPanel.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    historyClose.focus({ preventScroll: true });
  }

  function closeHistory() {
    if (!isHistoryOpen()) return;
    // Move focus out before the panel becomes inert
    historyToggle.focus({ preventScroll: true });
    historyPanel.inert = true;
    historyPanel.classList.remove("open");
    historyOverlay.classList.remove("open");
    historyPanel.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }

  // Closed panel is only off-screen, so keep it out of the tab order
  historyPanel.inert = true;

  historyToggle.addEventListener("click", openHistory);
  historyClose.addEventListener("click", closeHistory);
  historyOverlay.addEventListener("click", closeHistory);

  clearHistory.addEventListener("click", () => {
    excuseHistory = [];
    renderHistory();
  });

  // ── Theme Toggle ───────────────────────────────────────────
  // Cycles: auto (system) → light → dark → auto
  (function () {
    const root = document.documentElement;
    const mq = matchMedia("(prefers-color-scheme: dark)");
    // null = follow system; "light" | "dark" = manual override
    let mode = localStorage.getItem("theme") || null;

    applyMode(mode);
    mq.addEventListener("change", () => { if (mode === null) updateThemeIcon(null); });

    themeToggle && themeToggle.addEventListener("click", () => {
      if (mode === null)        mode = "light";
      else if (mode === "light") mode = "dark";
      else                       mode = null;
      applyMode(mode);
    });

    function applyMode(m) {
      if (m === "dark" || m === "light") {
        root.setAttribute("data-theme", m);
        localStorage.setItem("theme", m);
      } else {
        root.removeAttribute("data-theme");
        localStorage.removeItem("theme");
      }
      updateThemeIcon(m);
    }

    function updateThemeIcon(m) {
      if (!themeToggle) return;
      const isDark = m === "dark" || (m === null && mq.matches);
      if (m === null) {
        themeToggle.setAttribute("aria-label", "Theme: auto — click to override");
        themeToggle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`;
      } else if (isDark) {
        themeToggle.setAttribute("aria-label", "Theme: dark — click for auto");
        themeToggle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>`;
      } else {
        themeToggle.setAttribute("aria-label", "Theme: light — click for dark");
        themeToggle.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
      }
    }
  })();

  // ── Keyboard shortcuts ─────────────────────────────────────
  document.addEventListener("keydown", (e) => {
    if (isHistoryOpen()) {
      if (e.key === "Escape") closeHistory();
      return;
    }
    if (e.code === "Space" && !["INPUT", "TEXTAREA", "BUTTON"].includes(document.activeElement.tagName)) {
      e.preventDefault();
      generateForUser();
    }
  });

  // ── First excuse ───────────────────────────────────────────
  window.addEventListener("hashchange", () => {
    const linked = findExcuseFromHash();
    if (linked && linked !== currentExcuse) showExcuse(linked);
  });

  const linkedExcuse = findExcuseFromHash();
  if (linkedExcuse) {
    showExcuse(linkedExcuse);
  } else {
    // Auto-generate one for fun, unless the user got there first
    setTimeout(() => {
      if (!currentExcuse) generateExcuse();
    }, 600);
  }
})();
