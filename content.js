(function () {
  "use strict";

  // Prevent running twice
  if (window.__dbxLinkDeleterRunning) {
    alert("Dropbox Link Deleter is already running.");
    return;
  }
  window.__dbxLinkDeleterRunning = true;

  // ---------------------------------------------------------------------------
  // Config
  // ---------------------------------------------------------------------------
  const DELAY_CLICK_MENU = 600;       // after clicking ellipsis, wait for menu
  const DELAY_CLICK_DELETE = 600;     // after clicking "Delete view link", wait for modal
  const DELAY_AFTER_CONFIRM = 1200;   // after confirming delete, wait for row removal
  const DELAY_BETWEEN_ROWS = 400;     // pause between rows
  const MAX_RETRIES = 3;              // retries per step before skipping

  // ---------------------------------------------------------------------------
  // State
  // ---------------------------------------------------------------------------
  let deleted = 0;
  let skipped = 0;
  let running = true;

  // ---------------------------------------------------------------------------
  // UI – floating status panel
  // ---------------------------------------------------------------------------
  const panel = document.createElement("div");
  panel.id = "dbx-deleter-panel";
  panel.innerHTML = `
    <style>
      #dbx-deleter-panel {
        position: fixed;
        top: 16px;
        right: 16px;
        z-index: 999999;
        background: #1a1a2e;
        color: #e0e0e0;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 14px;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 32px rgba(0,0,0,0.4);
        min-width: 260px;
        line-height: 1.5;
      }
      #dbx-deleter-panel h3 {
        margin: 0 0 8px 0;
        font-size: 15px;
        color: #fff;
      }
      #dbx-deleter-panel .stats {
        margin: 8px 0;
      }
      #dbx-deleter-panel .status {
        color: #8be9fd;
        margin: 8px 0;
        min-height: 20px;
      }
      #dbx-deleter-panel button {
        margin-top: 8px;
        padding: 6px 16px;
        border: none;
        border-radius: 6px;
        cursor: pointer;
        font-size: 13px;
        font-weight: 600;
      }
      #dbx-deleter-stop {
        background: #ff5555;
        color: #fff;
      }
      #dbx-deleter-stop:hover {
        background: #ff3333;
      }
    </style>
    <h3>🗑️ Dropbox Link Deleter</h3>
    <div class="stats">
      Deleted: <span id="dbx-del-count">0</span> &nbsp;|&nbsp;
      Skipped: <span id="dbx-skip-count">0</span>
    </div>
    <div class="status" id="dbx-del-status">Starting…</div>
    <button id="dbx-deleter-stop">Stop</button>
  `;
  document.body.appendChild(panel);

  const elCount = document.getElementById("dbx-del-count");
  const elSkip = document.getElementById("dbx-skip-count");
  const elStatus = document.getElementById("dbx-del-status");
  document.getElementById("dbx-deleter-stop").addEventListener("click", () => {
    running = false;
    elStatus.textContent = "Stopping…";
  });

  function updateUI(status) {
    elCount.textContent = deleted;
    elSkip.textContent = skipped;
    if (status) elStatus.textContent = status;
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function waitForElement(selector, root = document, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const existing = root.querySelector(selector);
      if (existing) return resolve(existing);

      const observer = new MutationObserver(() => {
        const el = root.querySelector(selector);
        if (el) {
          observer.disconnect();
          resolve(el);
        }
      });
      observer.observe(root, { childList: true, subtree: true });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Timeout waiting for: ${selector}`));
      }, timeout);
    });
  }

  // Find the ellipsis button – using the stable data-testid attribute
  function getNextEllipsisButton() {
    return document.querySelector('button[data-testid="open-menu-button"]');
  }

  // Find menu item by its text content
  function getMenuItemByText(text) {
    const rows = document.querySelectorAll('.dig-Menu-row[role="menuitem"]');
    for (const row of rows) {
      const title = row.querySelector(".dig-Menu-row-title");
      if (title && title.textContent.trim().toLowerCase() === text.toLowerCase()) {
        return row;
      }
    }
    return null;
  }

  // Find the confirm button inside the modal
  function getConfirmButton() {
    const modal = document.querySelector(".db-modal-box");
    if (!modal) return null;
    const btn = modal.querySelector("button.button-primary.dbmodal-button");
    return btn;
  }

  // Scroll down to trigger lazy-loading of more rows
  async function scrollToLoadMore() {
    const scrollContainer =
      document.querySelector(".shared-links-table-body") ||
      document.querySelector('[class*="shared-link"]') ||
      document.scrollingElement ||
      document.documentElement;

    scrollContainer.scrollTop = scrollContainer.scrollHeight;
    await sleep(1000);
  }

  // ---------------------------------------------------------------------------
  // Main loop
  // ---------------------------------------------------------------------------
  async function deleteOneLink() {
    // Step 1: Click the ellipsis button
    updateUI("Finding next link…");
    const ellipsis = getNextEllipsisButton();
    if (!ellipsis) return false;

    ellipsis.scrollIntoView({ block: "center", behavior: "smooth" });
    await sleep(300);
    ellipsis.click();
    await sleep(DELAY_CLICK_MENU);

    // Step 2: Click "Delete view link" from the menu
    updateUI("Opening menu…");
    let deleteMenuItem = null;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      // Try by class first (most reliable from the DOM you shared)
      deleteMenuItem = document.querySelector('.dig-Menu-row.delete-link[role="menuitem"]');
      // Fallback: find by text
      if (!deleteMenuItem) deleteMenuItem = getMenuItemByText("Delete view link");
      if (deleteMenuItem) break;
      await sleep(500);
    }

    if (!deleteMenuItem) {
      // Close the menu by clicking elsewhere and skip
      document.body.click();
      await sleep(300);
      skipped++;
      updateUI("Skipped (no delete option)");
      return true; // continue loop
    }

    deleteMenuItem.click();
    await sleep(DELAY_CLICK_DELETE);

    // Step 3: Click confirm "Delete link" in the modal
    updateUI("Confirming deletion…");
    let confirmBtn = null;
    for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
      confirmBtn = getConfirmButton();
      if (confirmBtn) break;
      await sleep(500);
    }

    if (!confirmBtn) {
      // Try to close modal
      const closeBtn = document.querySelector(".db-modal-x");
      if (closeBtn) closeBtn.click();
      await sleep(300);
      skipped++;
      updateUI("Skipped (no confirm button)");
      return true;
    }

    confirmBtn.click();
    await sleep(DELAY_AFTER_CONFIRM);

    deleted++;
    updateUI("Deleted ✓");
    return true;
  }

  async function run() {
    updateUI("Starting bulk delete…");
    await sleep(1000);

    let emptyPasses = 0;

    while (running) {
      const btn = getNextEllipsisButton();
      if (!btn) {
        // Maybe more rows need to load
        updateUI("Scrolling to load more rows…");
        await scrollToLoadMore();
        await sleep(1000);

        if (!getNextEllipsisButton()) {
          emptyPasses++;
          if (emptyPasses >= 3) {
            updateUI("✅ Done! No more links found.");
            break;
          }
        } else {
          emptyPasses = 0;
        }
        continue;
      }

      emptyPasses = 0;

      try {
        const more = await deleteOneLink();
        if (!more) {
          updateUI("✅ Done! No more links found.");
          break;
        }
      } catch (err) {
        console.error("Dropbox Link Deleter error:", err);
        skipped++;
        updateUI(`Error: ${err.message}. Continuing…`);
        // Try to dismiss any open menus/modals
        document.body.click();
        await sleep(500);
        const closeBtn = document.querySelector(".db-modal-x");
        if (closeBtn) closeBtn.click();
        await sleep(500);
      }

      await sleep(DELAY_BETWEEN_ROWS);
    }

    if (!running) {
      updateUI(`Stopped. Deleted: ${deleted}, Skipped: ${skipped}`);
    }

    window.__dbxLinkDeleterRunning = false;
  }

  run();
})();
