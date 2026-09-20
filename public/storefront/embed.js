/**
 * Vertex Reseller Storefront Embed Widget v1.0
 * Lightweight, zero-dependency, anti-tamper embeddable VPS storefront.
 * (c) Vertex Networks - All Rights Reserved.
 */
(function () {
  'use strict';

  // Resolve Panel Base URL from script tag
  var currentScript = document.currentScript || (function () {
    var scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  var scriptSrc = currentScript ? currentScript.src : '';
  var panelUrl = scriptSrc ? new URL(scriptSrc).origin : window.location.origin;

  function initStorefront() {
    var container = document.getElementById('vertex-storefront');
    var storeId = null;

    if (container) {
      storeId = container.getAttribute('data-store') || container.getAttribute('data-storefront');
    } else if (currentScript) {
      storeId = currentScript.getAttribute('data-store') || currentScript.getAttribute('data-storefront');
      if (storeId) {
        container = document.createElement('div');
        container.id = 'vertex-storefront';
        currentScript.parentNode.insertBefore(container, currentScript);
      }
    }

    if (!container || !storeId) {
      console.warn('[Vertex Storefront] Missing container (#vertex-storefront) or data-store attribute.');
      return;
    }

    // Attach Shadow DOM for complete CSS and event isolation
    var root = container.attachShadow ? container.attachShadow({ mode: 'open' }) : container;

    // Loading State
    root.innerHTML = '<div style="font-family:system-ui,-apple-system,sans-serif;color:#94a3b8;padding:32px;text-align:center;background:#090c15;border-radius:12px;border:1px solid rgba(255,255,255,0.08);"><div style="display:inline-block;width:24px;height:24px;border:2px solid rgba(123,57,252,0.3);border-top-color:#7b39fc;border-radius:50%;animation:vtx-spin 0.8s linear infinite;"></div><p style="margin-top:12px;font-size:13px;">Loading storefront...</p><style>@keyframes vtx-spin{to{transform:rotate(360deg)}}</style></div>';

    // Fetch verified store data from Vertex API
    fetch(panelUrl + '/api/client/storefront/' + encodeURIComponent(storeId), {
      headers: { 'Accept': 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Failed to load storefront (HTTP ' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        renderStorefront(root, data, storeId);
      })
      .catch(function (err) {
        root.innerHTML = '<div style="font-family:system-ui,sans-serif;color:#ef4444;padding:24px;background:#181014;border:1px solid rgba(239,68,68,0.2);border-radius:12px;text-align:center;font-size:13px;"><strong>Unable to load storefront.</strong><br><span style="color:#94a3b8;font-size:12px;">' + (err.message || 'Please check store configuration.') + '</span></div>';
      });
  }

  function renderStorefront(root, data, storeId) {
    var store = data.storefront;
    var plans = data.plans || [];
    var templates = data.templates || [];
    var coins = store.enabled_coins || ['USDT', 'SOL', 'BTC', 'LTC', 'ETH'];

    var primaryColor = store.primary_color || '#7b39fc';
    var accentColor = store.accent_color || '#f87b52';

    // Default styles + Reseller Custom CSS
    var css = `
      :host {
        display: block;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, Helvetica, Arial, sans-serif;
        color: #f1f5f9;
        box-sizing: border-box;
      }
      * { box-sizing: border-box; margin: 0; padding: 0; }

      .vtx-wrap {
        background: #06070a;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 16px;
        padding: 32px 24px;
        position: relative;
        overflow: hidden;
      }
      .vtx-glow-top {
        position: absolute;
        top: -80px;
        left: 50%;
        transform: translateX(-50%);
        width: 600px;
        height: 250px;
        background: radial-gradient(ellipse at center, ${primaryColor}40, transparent 70%);
        pointer-events: none;
        filter: blur(40px);
      }
      .vtx-header {
        text-align: center;
        margin-bottom: 32px;
        position: relative;
        z-index: 1;
      }
      .vtx-badge {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 12px;
        background: rgba(255, 255, 255, 0.05);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 9999px;
        font-size: 11px;
        font-weight: 600;
        color: #cbd5e1;
        margin-bottom: 12px;
      }
      .vtx-badge-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: ${accentColor};
      }
      .vtx-title {
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: #ffffff;
        margin-bottom: 8px;
      }
      .vtx-tagline {
        font-size: 14px;
        color: #94a3b8;
        max-width: 540px;
        margin: 0 auto;
        line-height: 1.5;
      }
      .vtx-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 16px;
        position: relative;
        z-index: 1;
      }
      .vtx-card {
        background: rgba(15, 18, 28, 0.75);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        padding: 22px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        transition: transform 0.2s, border-color 0.2s, box-shadow 0.2s;
      }
      .vtx-card:hover {
        transform: translateY(-2px);
        border-color: ${primaryColor}80;
        box-shadow: 0 12px 30px rgba(0, 0, 0, 0.5), 0 0 20px ${primaryColor}25;
      }
      .vtx-plan-name {
        font-size: 16px;
        font-weight: 700;
        color: #ffffff;
        margin-bottom: 4px;
      }
      .vtx-price {
        font-size: 30px;
        font-weight: 800;
        color: #ffffff;
        margin: 12px 0;
      }
      .vtx-price span {
        font-size: 13px;
        color: #64748b;
        font-weight: 400;
      }
      .vtx-specs {
        list-style: none;
        margin: 16px 0 20px 0;
        font-size: 12px;
        color: #94a3b8;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .vtx-specs li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding-bottom: 6px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.04);
      }
      .vtx-specs strong {
        color: #f1f5f9;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      }
      .vtx-btn {
        width: 100%;
        padding: 10px 16px;
        background: linear-gradient(180deg, ${primaryColor}, ${primaryColor}dd);
        color: #ffffff;
        font-size: 13px;
        font-weight: 600;
        border: 1px solid rgba(255, 255, 255, 0.2);
        border-radius: 8px;
        cursor: pointer;
        transition: opacity 0.2s, box-shadow 0.2s;
        text-align: center;
      }
      .vtx-btn:hover {
        opacity: 0.92;
        box-shadow: 0 0 16px ${primaryColor}60;
      }
      .vtx-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }

      /* Modal */
      .vtx-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(8px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 99999;
        padding: 16px;
      }
      .vtx-modal {
        background: #0d111d;
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 16px;
        width: 100%;
        max-width: 440px;
        padding: 24px;
        box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.8);
        position: relative;
      }
      .vtx-close-btn {
        position: absolute;
        top: 16px;
        right: 16px;
        background: transparent;
        border: none;
        color: #94a3b8;
        font-size: 18px;
        cursor: pointer;
      }
      .vtx-input {
        width: 100%;
        padding: 10px 12px;
        background: rgba(0, 0, 0, 0.4);
        border: 1px solid rgba(255, 255, 255, 0.12);
        border-radius: 8px;
        color: #ffffff;
        font-size: 13px;
        margin-top: 6px;
        outline: none;
      }
      .vtx-input:focus {
        border-color: ${primaryColor};
      }
      .vtx-coin-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
        margin-top: 6px;
      }
      .vtx-coin-btn {
        padding: 8px;
        background: rgba(0, 0, 0, 0.3);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 6px;
        color: #cbd5e1;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
      }
      .vtx-coin-btn.active {
        border-color: ${primaryColor};
        background: ${primaryColor}25;
        color: #ffffff;
      }
      .vtx-footer {
        margin-top: 24px;
        text-align: center;
        font-size: 11px;
        color: #64748b;
      }
      .vtx-footer a {
        color: #94a3b8;
        text-decoration: none;
      }
      .vtx-footer a:hover {
        text-decoration: underline;
      }

      /* Reseller custom CSS */
      ${store.custom_css || ''}
    `;

    var html = `
      <style>${css}</style>
      <div class="vtx-wrap">
        <div class="vtx-glow-top"></div>
        <div class="vtx-header">
          <div class="vtx-badge">
            <span class="vtx-badge-dot"></span>
            <span>Verified Instant Deployment</span>
          </div>
          <h2 class="vtx-title">${escapeHtml(store.name)}</h2>
          <p class="vtx-tagline">${escapeHtml(store.tagline)}</p>
        </div>

        <div class="vtx-grid">
          ${plans.map(function (p) {
            return `
              <div class="vtx-card">
                <div>
                  <div class="vtx-plan-name">${escapeHtml(p.name)}</div>
                  <div class="vtx-price">$${p.price.toFixed(2)}<span>/month</span></div>
                  <ul class="vtx-specs">
                    <li><span>vCPU Compute</span><strong>${p.cpu} Core${p.cpu > 1 ? 's' : ''}</strong></li>
                    <li><span>Memory RAM</span><strong>${p.ram >= 1024 ? (p.ram / 1024).toFixed(0) + ' GB' : p.ram + ' MB'}</strong></li>
                    <li><span>NVMe Storage</span><strong>${p.disk} GB</strong></li>
                    <li><span>Network Port</span><strong>1 Gbps Unmetered</strong></li>
                  </ul>
                </div>
                <button class="vtx-btn" data-plan-id="${p.vps_plan_id}" data-plan-name="${escapeHtml(p.name)}" data-plan-price="${p.price.toFixed(2)}">
                  Deploy Server &rarr;
                </button>
              </div>
            `;
          }).join('')}
        </div>

        <div class="vtx-footer">
          <span>Powered by Vertex High-Performance Cloud</span>
          ${store.support_link ? ` &bull; <a href="${escapeHtml(store.support_link)}" target="_blank" rel="noopener">Support</a>` : ''}
        </div>
      </div>
      <div id="vtx-modal-container"></div>
    `;

    root.innerHTML = html;

    // Attach button listeners
    var buttons = root.querySelectorAll('.vtx-btn');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var planId = parseInt(btn.getAttribute('data-plan-id'), 10);
        var planName = btn.getAttribute('data-plan-name');
        var planPrice = btn.getAttribute('data-plan-price');
        openDeployModal(root, planId, planName, planPrice, templates, coins, storeId);
      });
    });
  }

  function openDeployModal(root, planId, planName, planPrice, templates, coins, storeId) {
    var modalContainer = root.getElementById('vtx-modal-container');
    if (!modalContainer) return;

    var selectedCoin = coins[0] || 'USDT';

    function renderModal(isSubmitting, errorMsg) {
      modalContainer.innerHTML = `
        <div class="vtx-modal-overlay">
          <div class="vtx-modal">
            <button class="vtx-close-btn">&times;</button>
            <h3 style="font-size:18px;font-weight:700;color:#fff;margin-bottom:4px;">Deploy ${escapeHtml(planName)}</h3>
            <p style="font-size:12px;color:#94a3b8;margin-bottom:16px;">$${planPrice}/month &bull; Anti-tamper server-verified</p>

            <form id="vtx-order-form">
              <div style="margin-bottom:12px;">
                <label style="font-size:12px;font-weight:600;color:#cbd5e1;">Server Hostname</label>
                <input class="vtx-input" id="vtx-server-name" type="text" value="vps-node-${Math.floor(100 + Math.random() * 900)}" required maxlength="40" />
              </div>

              <div style="margin-bottom:12px;">
                <label style="font-size:12px;font-weight:600;color:#cbd5e1;">Operating System</label>
                <select class="vtx-input" id="vtx-template-select">
                  ${templates.map(function (t) {
                    return `<option value="${escapeHtml(t.uuid)}">${escapeHtml(t.name)}</option>`;
                  }).join('')}
                </select>
              </div>

              <div style="margin-bottom:16px;">
                <label style="font-size:12px;font-weight:600;color:#cbd5e1;">Pay with Crypto</label>
                <div class="vtx-coin-grid">
                  ${coins.map(function (c) {
                    return `<button type="button" class="vtx-coin-btn ${c === selectedCoin ? 'active' : ''}" data-coin="${c}">${c}</button>`;
                  }).join('')}
                </div>
              </div>

              ${errorMsg ? `<div style="font-size:12px;color:#f87171;margin-bottom:12px;">${escapeHtml(errorMsg)}</div>` : ''}

              <button type="submit" class="vtx-btn" ${isSubmitting ? 'disabled' : ''}>
                ${isSubmitting ? 'Generating Invoice...' : 'Proceed to Checkout ($' + planPrice + ')'}
              </button>
            </form>
          </div>
        </div>
      `;

      // Close events
      var closeBtn = modalContainer.querySelector('.vtx-close-btn');
      if (closeBtn) closeBtn.onclick = function () { modalContainer.innerHTML = ''; };

      var overlay = modalContainer.querySelector('.vtx-modal-overlay');
      if (overlay) overlay.onclick = function (e) {
        if (e.target === overlay) modalContainer.innerHTML = '';
      };

      // Coin buttons
      var coinBtns = modalContainer.querySelectorAll('.vtx-coin-btn');
      coinBtns.forEach(function (cBtn) {
        cBtn.onclick = function () {
          selectedCoin = cBtn.getAttribute('data-coin');
          coinBtns.forEach(function (b) { b.classList.remove('active'); });
          cBtn.classList.add('active');
        };
      });

      // Submit
      var form = modalContainer.querySelector('#vtx-order-form');
      if (form) {
        form.onsubmit = function (e) {
          e.preventDefault();
          var nameInput = modalContainer.querySelector('#vtx-server-name');
          var tmplSelect = modalContainer.querySelector('#vtx-template-select');

          var sName = nameInput ? nameInput.value.trim() : '';
          var tUuid = tmplSelect ? tmplSelect.value : '';

          if (!sName) return;

          renderModal(true, null);

          // Submit order - Notice: Client sends NO PRICE. Server calculates from DB.
          fetch(panelUrl + '/api/client/storefront/' + encodeURIComponent(storeId) + '/order', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json'
            },
            body: JSON.stringify({
              plan_id: planId,
              server_name: sName,
              template_uuid: tUuid,
              coin: selectedCoin
            })
          })
            .then(function (r) {
              return r.json().then(function (json) {
                if (!r.ok) throw new Error(json.message || 'Error processing deployment');
                return json;
              });
            })
            .then(function (res) {
              if (res.checkout_url) {
                window.open(res.checkout_url, '_blank');
              }
              // Render confirmation
              modalContainer.innerHTML = `
                <div class="vtx-modal-overlay">
                  <div class="vtx-modal" style="text-align:center;">
                    <div style="width:48px;height:48px;background:rgba(34,197,94,0.15);border:1px solid rgba(34,197,94,0.3);border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;color:#22c55e;font-size:24px;">&#10003;</div>
                    <h3 style="font-size:20px;font-weight:700;color:#fff;margin-bottom:8px;">Invoice Created!</h3>
                    <p style="font-size:13px;color:#94a3b8;margin-bottom:20px;">
                      Complete payment of <strong>$${res.amount} in ${res.coin}</strong>.<br>
                      Your server will deploy automatically once confirmed.
                    </p>
                    <a href="${res.checkout_url}" target="_blank" rel="noopener" class="vtx-btn" style="display:inline-block;text-decoration:none;margin-bottom:12px;">Open Payment Window</a>
                    <br>
                    <button class="vtx-close-btn-text" style="background:transparent;border:none;color:#64748b;font-size:12px;cursor:pointer;">Close</button>
                  </div>
                </div>
              `;
              var cText = modalContainer.querySelector('.vtx-close-btn-text');
              if (cText) cText.onclick = function () { modalContainer.innerHTML = ''; };
            })
            .catch(function (err) {
              renderModal(false, err.message);
            });
        };
      }
    }

    renderModal(false, null);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Auto initialize on DOMContentLoaded or immediately if ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initStorefront);
  } else {
    initStorefront();
  }
})();
