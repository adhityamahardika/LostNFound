// ==============================================================================
// Beranda (Homepage) - Muat 6 Laporan Terbaru dari Backend MySQL
// ==============================================================================
(function () {
  'use strict';

  function badgeClassFor(status) {
    const s = String(status || '').toLowerCase();
    if (s === 'ditemukan') return 'badge--ditemukan';
    if (s === 'dikembalikan') return 'badge--kembali';
    if (s === 'diklaim') return 'badge--diklaim';
    return 'badge--hilang';
  }

  function renderLatestReports(items) {
    const grid = document.getElementById('latest-reports-grid');
    if (!grid) return;

    const { escapeHTML, resolveImgUrl, formatDate } = window.LostnFoundUtils;

    if (!items || items.length === 0) {
      grid.innerHTML = '<p style="color: var(--muted); grid-column: 1 / -1;">Belum ada laporan barang yang tercatat.</p>';
      return;
    }

    grid.innerHTML = items.slice(0, 6).map(function (item) {
      const title = item.nama || item.nama_barang || 'Barang';
      const status = item.status || 'Hilang';
      const img = resolveImgUrl(item.foto || item.img);
      const detailUrl = `pages/laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(item.id)}`;

      return `
        <article class="item-card" data-detail-url="${escapeHTML(detailUrl)}" tabindex="0" role="link" style="cursor: pointer;">
          <div class="item-card__image">
            <img src="${escapeHTML(img)}" alt="${escapeHTML(title)}" loading="lazy">
          </div>
          <div class="item-card__body">
            <span class="badge ${badgeClassFor(status)}">${escapeHTML(status)}</span>
            <h3 class="item-card__title">${escapeHTML(title)}</h3>
            <p class="item-card__meta">${escapeHTML(item.lokasi || '-')} · ${escapeHTML(formatDate(item.tanggal))}</p>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderErrorState(message) {
    const grid = document.getElementById('latest-reports-grid');
    if (!grid) return;
    const { escapeHTML } = window.LostnFoundUtils;
    grid.innerHTML = `
      <div style="grid-column: 1 / -1; padding: 1.5rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); text-align: center;">
        <p style="margin: 0 0 0.75rem; color: var(--muted);">${escapeHTML(message)}</p>
        <button type="button" class="btn btn--secondary" id="btn-retry-latest">Coba Muat Ulang</button>
      </div>
    `;
    const retryBtn = document.getElementById('btn-retry-latest');
    if (retryBtn) {
      retryBtn.addEventListener('click', loadLatestReports);
    }
  }

  async function loadLatestReports() {
    try {
      const result = await window.LostnFoundAPI.laporan.list({ limit: 6 });
      renderLatestReports(result.data || []);
    } catch (err) {
      renderErrorState(err.message || 'Gagal memuat laporan terbaru dari server.');
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const grid = document.getElementById('latest-reports-grid');
    if (grid) {
      grid.addEventListener('click', function (e) {
        const card = e.target.closest('.item-card[data-detail-url]');
        if (card) window.location.href = card.dataset.detailUrl;
      });
      grid.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          const card = e.target.closest('.item-card[data-detail-url]');
          if (card) {
            e.preventDefault();
            window.location.href = card.dataset.detailUrl;
          }
        }
      });
    }

    loadLatestReports();
    window.addEventListener('lostnfound:modal-closed', loadLatestReports);
  });
})();
