/**
 * LostnFound - Shared Frontend Utilities
 * Menyediakan helper path, formatting tanggal/kode, sanitasi HTML, dan resolusi URL gambar.
 */
(function (global) {
  'use strict';

  /**
   * Deteksi path relatif menuju folder Frontend/ dari lokasi script core/js/*.js
   */
  function getFrontendRoot() {
    const coreScript = document.querySelector('script[src*="core/js/"]');
    if (coreScript) {
      const src = coreScript.getAttribute('src') || '';
      const idx = src.indexOf('core/js/');
      if (idx !== -1) {
        return src.slice(0, idx);
      }
    }

    const path = window.location.pathname.replace(/\\/g, '/');
    if (path.includes('/pages/laporan/')) return '../../../';
    if (path.includes('/pages/')) return '../../';
    return '';
  }

  /**
   * Escape karakter HTML untuk mencegah XSS saat merender string ke DOM
   */
  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  /**
   * Format tanggal ISO (YYYY-MM-DD) ke format lokal Indonesia
   */
  function formatDate(dateString, options) {
    if (!dateString) return '-';
    const parts = String(dateString).split('-');
    if (parts.length !== 3) return String(dateString);
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (!y || !m || !d) return String(dateString);

    const fmtOptions = options || { day: 'numeric', month: 'long', year: 'numeric' };
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', fmtOptions);
  }

  /**
   * Bentuk kode laporan standar: LF-YYYYMMDD-001
   */
  function formatKodeLaporan(id, tanggal) {
    const datePart = String(tanggal || '2026-10-01').replace(/-/g, '');
    return 'LF-' + datePart + '-' + String(id ?? 0).padStart(3, '0');
  }

  /**
   * Resolusi path foto barang (upload Backend/uploads/... maupun aset Frontend/assets/...)
   */
  function resolveImgUrl(url) {
    const root = getFrontendRoot();
    if (!url) return root + 'assets/nowrite.jpg';

    const clean = String(url).trim();
    if (clean.startsWith('data:image') || clean.startsWith('http://') || clean.startsWith('https://')) {
      return clean;
    }
    if (clean.startsWith('Backend/')) {
      return root + '../' + clean;
    }
    if (clean.startsWith('assets/')) {
      return root + clean;
    }
    return clean;
  }

  /**
   * Ambil inisial maksimal 2 huruf dari nama lengkap
   */
  function getInitials(name) {
    return String(name || '?')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (w) { return w[0]; })
      .join('')
      .toUpperCase() || '?';
  }

  /**
   * Tampilkan toast notifikasi ringan di sudut kanan atas
   */
  function showToast(message, type, durationMs) {
    if (!document.body) return;
    let stack = document.querySelector('.lnf-toast-stack');
    if (!stack) {
      stack = document.createElement('div');
      stack.className = 'lnf-toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }

    const kind = type === 'success' || type === 'error' ? type : 'info';
    const toast = document.createElement('div');
    toast.className = 'lnf-toast lnf-toast--' + kind;
    toast.setAttribute('role', kind === 'error' ? 'alert' : 'status');

    const iconChar = kind === 'success' ? '✓' : (kind === 'error' ? '!' : 'i');
    const badge = document.createElement('span');
    badge.style.cssText = 'width:20px;height:20px;border-radius:50%;background:rgba(255,255,255,0.2);display:grid;place-items:center;font-size:0.75rem;font-weight:800;flex-shrink:0;';
    badge.textContent = iconChar;

    const textEl = document.createElement('span');
    textEl.textContent = String(message || '');

    toast.appendChild(badge);
    toast.appendChild(textEl);
    stack.appendChild(toast);

    const ttl = Number(durationMs) > 0 ? Number(durationMs) : 3600;
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.18s ease';
      setTimeout(function () { toast.remove(); }, 200);
    }, ttl);
  }

  /**
   * Modal dialog konfirmasi / informasi pengganti alert() dan confirm() bawaan browser
   */
  function openFeedbackDialog(opts) {
    const cfg = typeof opts === 'string' ? { message: opts } : (opts || {});
    const isNotice = Boolean(cfg.noticeOnly);

    if (typeof HTMLDialogElement === 'undefined' || !document.body) {
      if (isNotice) {
        window.alert(cfg.message || '');
        return Promise.resolve(true);
      }
      return Promise.resolve(window.confirm(cfg.message || ''));
    }

    return new Promise(function (resolve) {
      const dialog = document.createElement('dialog');
      dialog.className = 'lnf-dialog';

      const title = document.createElement('h3');
      title.textContent = cfg.title || (isNotice ? 'Informasi' : 'Konfirmasi');

      const body = document.createElement('p');
      body.textContent = String(cfg.message || '');

      const actions = document.createElement('div');
      actions.className = 'lnf-dialog-actions';

      let settled = false;
      function closeWith(val) {
        if (settled) return;
        settled = true;
        if (dialog.open) dialog.close();
        dialog.remove();
        resolve(val);
      }

      if (!isNotice) {
        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'lnf-dialog-btn';
        cancelBtn.textContent = cfg.cancelText || 'Batal';
        cancelBtn.addEventListener('click', function () { closeWith(false); });
        actions.appendChild(cancelBtn);
      }

      const confirmBtn = document.createElement('button');
      confirmBtn.type = 'button';
      confirmBtn.className = 'lnf-dialog-btn ' + (cfg.danger ? 'lnf-dialog-btn--danger' : 'lnf-dialog-btn--primary');
      confirmBtn.textContent = cfg.confirmText || (isNotice ? 'Mengerti' : 'Ya, Lanjutkan');
      confirmBtn.addEventListener('click', function () { closeWith(true); });
      actions.appendChild(confirmBtn);

      dialog.appendChild(title);
      dialog.appendChild(body);
      dialog.appendChild(actions);

      dialog.addEventListener('click', function (e) {
        if (e.target === dialog) closeWith(false);
      });
      dialog.addEventListener('cancel', function (e) {
        e.preventDefault();
        closeWith(false);
      });

      document.body.appendChild(dialog);
      dialog.showModal();
      confirmBtn.focus();
    });
  }

  function confirmAction(opts) {
    return openFeedbackDialog(typeof opts === 'string' ? { message: opts } : opts);
  }

  function showNotice(opts) {
    const cfg = typeof opts === 'string' ? { message: opts } : Object.assign({}, opts);
    cfg.noticeOnly = true;
    return openFeedbackDialog(cfg).then(function () { return undefined; });
  }

  global.LostnFoundUtils = {
    getFrontendRoot,
    escapeHTML,
    formatDate,
    formatKodeLaporan,
    resolveImgUrl,
    getInitials,
    showToast,
    confirmAction,
    showNotice
  };
})(window);
