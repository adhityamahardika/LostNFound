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

  global.LostnFoundUtils = {
    getFrontendRoot,
    escapeHTML,
    formatDate,
    formatKodeLaporan,
    resolveImgUrl,
    getInitials
  };
})(window);
