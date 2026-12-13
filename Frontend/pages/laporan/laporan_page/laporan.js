// ==============================================================================
// Katalog Laporan Barang (Terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  let laporanList = [];
  let currentStatusFilter = 'Semua';
  let lastFocused = null;

  function showSkeletonCards() {
    const container = document.getElementById('card-container');
    const summary = document.getElementById('summary-text');
    if (summary) summary.textContent = 'Memuat daftar laporan...';
    if (!container) return;

    container.innerHTML = Array.from({ length: 6 }).map(function () {
      return `
        <div class="card" aria-hidden="true">
          <div class="card-image skeleton-shimmer"></div>
          <div class="card-content">
            <span class="skeleton-shimmer skeleton-line--badge"></span>
            <div class="skeleton-shimmer skeleton-line skeleton-line--title" style="margin-top: 4px;"></div>
            <div class="skeleton-shimmer skeleton-line skeleton-line--meta"></div>
            <div class="skeleton-shimmer" style="height: 38px; border-radius: 999px; margin-top: 0.75rem;"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderCards(data) {
    const container = document.getElementById('card-container');
    const { escapeHTML, formatDate } = window.LostnFoundUtils;
    if (!container) return;

    container.innerHTML = '';

    if (data.length === 0) {
      container.innerHTML = '<p class="empty-state">Tidak ada laporan yang cocok dengan filter.</p>';
    } else {
      data.forEach(function (item) {
        const badgeCls = escapeHTML(String(item.status || 'hilang').toLowerCase());
        container.insertAdjacentHTML('beforeend', `
          <div class="card">
            <div class="card-image" aria-hidden="true">
              <img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.nama)}" loading="lazy">
            </div>
            <div class="card-content">
              <span class="badge ${badgeCls}">${escapeHTML(item.status)}</span>
              <h3 class="card-title">${escapeHTML(item.nama)}</h3>
              <p class="card-info">${escapeHTML(item.lokasi)} · ${escapeHTML(formatDate(item.tanggal))}</p>
              <button type="button" class="btn-detail" data-id="${escapeHTML(item.id)}">Lihat detail</button>
            </div>
          </div>
        `);
      });
    }

    const summary = document.getElementById('summary-text');
    if (summary) {
      summary.textContent = `Menampilkan ${data.length} dari ${laporanList.length} laporan`;
    }
  }

  function filterByStatus(status, btnElement) {
    document.querySelectorAll('.status-btn').forEach(function (btn) {
      const active = btn === btnElement;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    currentStatusFilter = status;
    executeFilters();
  }

  function executeFilters() {
    const queryEl = document.getElementById('filter-q');
    const q = queryEl ? queryEl.value.trim().toLowerCase() : '';
    const filterJenis = document.getElementById('filter-jenis').value;
    const filterLokasi = document.getElementById('filter-lokasi').value;
    const startDate = document.getElementById('filter-start-date').value;
    const endDate = document.getElementById('filter-end-date').value;

    if (startDate && endDate && startDate > endDate) {
      document.getElementById('summary-text').textContent =
        'Tanggal "Dari" tidak boleh setelah tanggal "Sampai".';
      return;
    }

    const filtered = laporanList.filter(function (item) {
      const matchStatus = (currentStatusFilter === 'Semua') || (item.status === currentStatusFilter);
      const matchJenis = (filterJenis === 'Semua') || (item.jenis === filterJenis);
      const matchLokasi = (filterLokasi === 'Semua') || String(item.lokasi || '').includes(filterLokasi);
      const matchStart = !startDate || item.tanggal >= startDate;
      const matchEnd = !endDate || item.tanggal <= endDate;
      const matchQuery = !q ||
        String(item.nama || '').toLowerCase().includes(q) ||
        String(item.deskripsi || '').toLowerCase().includes(q) ||
        String(item.lokasi || '').toLowerCase().includes(q);
      return matchStatus && matchJenis && matchLokasi && matchStart && matchEnd && matchQuery;
    });

    renderCards(filtered);
  }

  function resetFilters() {
    const queryEl = document.getElementById('filter-q');
    if (queryEl) queryEl.value = '';
    document.getElementById('filter-jenis').value = 'Semua';
    document.getElementById('filter-lokasi').value = 'Semua';
    document.getElementById('filter-start-date').value = '';
    document.getElementById('filter-end-date').value = '';
    filterByStatus('Semua', document.querySelector('.status-btn'));
  }

  function closeModal() {
    const modal = document.getElementById('detail-modal');
    if (modal) modal.hidden = true;
    document.body.style.overflow = '';
    if (lastFocused) lastFocused.focus();
  }

  async function loadLaporanData() {
    showSkeletonCards();
    const { resolveImgUrl } = window.LostnFoundUtils;

    try {
      const result = await window.LostnFoundAPI.laporan.list();
      const rows = Array.isArray(result.data) ? result.data : [];
      laporanList = rows.map(function (item) {
        return {
          id: item.id,
          nama: item.nama || item.nama_barang,
          jenis: item.jenis || item.jenis_barang,
          lokasi: item.lokasi,
          tanggal: item.tanggal,
          status: item.status,
          img: resolveImgUrl(item.foto || item.img),
          deskripsi: item.deskripsi || '',
          pelapor_email: item.pelapor_email || '',
          pelapor_name: item.pelapor_name || 'Civitas Kampus'
        };
      });
      executeFilters();
    } catch (err) {
      const container = document.getElementById('card-container');
      const summary = document.getElementById('summary-text');
      const { escapeHTML } = window.LostnFoundUtils;
      if (summary) summary.textContent = 'Gagal memuat data laporan.';
      if (container) {
        container.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
            <p style="margin-bottom: 1rem;">${escapeHTML(err.message || 'Tidak dapat terhubung ke server backend.')}</p>
            <button type="button" class="btn-terapkan" id="btn-retry-katalog">Coba Lagi</button>
          </div>
        `;
        const retry = document.getElementById('btn-retry-katalog');
        if (retry) retry.addEventListener('click', loadLaporanData);
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.getElementById('btn-terapkan').addEventListener('click', executeFilters);
    document.getElementById('btn-reset').addEventListener('click', resetFilters);

    const queryEl = document.getElementById('filter-q');
    if (queryEl) {
      queryEl.addEventListener('input', executeFilters);
      queryEl.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeFilters();
        }
      });
    }

    document.querySelectorAll('.status-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { filterByStatus(btn.dataset.status, btn); });
    });

    document.getElementById('card-container').addEventListener('click', function (e) {
      const btn = e.target.closest('.btn-detail');
      if (btn) {
        window.location.href = `../detail_barang/detail_barang.html?id=${encodeURIComponent(btn.dataset.id)}`;
      }
    });

    const modal = document.getElementById('detail-modal');
    if (modal) {
      document.getElementById('modal-close').addEventListener('click', closeModal);
      modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !modal.hidden) closeModal();
      });
    }

    const params = new URLSearchParams(window.location.search);
    const jenisDariHero = params.get('jenis');
    const lokasiDariHero = params.get('lokasi');
    const qDariUrl = params.get('q');

    if (jenisDariHero) {
      const selectJenis = document.getElementById('filter-jenis');
      if (Array.from(selectJenis.options).some(function (o) { return o.value === jenisDariHero; })) {
        selectJenis.value = jenisDariHero;
      }
    }
    if (lokasiDariHero) {
      const selectLokasi = document.getElementById('filter-lokasi');
      if (Array.from(selectLokasi.options).some(function (o) { return o.value === lokasiDariHero; })) {
        selectLokasi.value = lokasiDariHero;
      }
    }
    if (qDariUrl && queryEl) {
      queryEl.value = qDariUrl;
    }

    loadLaporanData();
    window.addEventListener('lostnfound:modal-closed', loadLaporanData);
  });
})();
