// Shows a message when the server takes long to answer (Render's free plan sleeps when unused)
(() => {
  const realFetch = window.fetch.bind(window);
  let slow = 0;
  let banner;

  function update() {
    if (!banner) {
      if (!slow || !document.body) return;
      banner = document.createElement('div');
      banner.setAttribute('role', 'status');
      banner.textContent = 'Loading, please wait… The server may take about a minute to wake up.';
      banner.style.cssText = 'position:fixed;left:12px;right:12px;bottom:16px;z-index:9999;max-width:420px;margin:auto;padding:12px 16px;border-radius:10px;background:#111827;color:#fff;font:600 13px/1.4 Inter,system-ui,sans-serif;text-align:center';
      document.body.appendChild(banner);
    }
    banner.hidden = !slow;
  }

  window.fetch = async (...args) => {
    let counted = false;
    const timer = setTimeout(() => { counted = true; slow++; update(); }, 2000);
    try {
      return await realFetch(...args);
    } finally {
      clearTimeout(timer);
      if (counted) { slow--; update(); }
    }
  };
})();
