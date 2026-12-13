// ==============================================================================
// Detail Barang Page (Murni terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  let item = null;

  function showSkeleton() {
    const mainImage = document.getElementById('main-image');
    if (mainImage) {
      mainImage.className = 'main-image skeleton';
      mainImage.innerHTML = '';
      mainImage.style.padding = '';
      mainImage.style.overflow = '';
    }

    document.querySelectorAll('.thumbnail').forEach(function (thumb) {
      thumb.className = 'thumbnail skeleton';
      thumb.innerHTML = '';
      thumb.dataset.img = '';
    });

    const badge = document.getElementById('item-badge') || document.querySelector('.badge');
    if (badge) {
      badge.className = 'badge skeleton skeleton-badge';
      badge.innerHTML = '&nbsp;';
    }

    const title = document.getElementById('item-title') || document.querySelector('.item-title');
    if (title) {
      title.className = 'item-title skeleton skeleton-title';
      title.innerHTML = '&nbsp;';
    }

    const idEl = document.getElementById('item-id') || document.querySelector('.item-id');
    if (idEl) {
      idEl.className = 'item-id skeleton skeleton-id';
      idEl.innerHTML = '&nbsp;';
    }

    document.querySelectorAll('.info-value').forEach(function (val) {
      val.className = 'info-value skeleton skeleton-value';
      val.innerHTML = '&nbsp;';
    });

    const descEl = document.querySelector('.item-desc');
    if (descEl) {
      descEl.innerHTML = `
        <span class="skeleton-desc-line skeleton"></span>
        <span class="skeleton-desc-line short skeleton"></span>
      `;
    }

    const klaimBtn = document.getElementById('btn-klaim');
    if (klaimBtn) {
      klaimBtn.disabled = true;
      klaimBtn.textContent = 'Memuat...';
    }

    const hapusBtn = document.getElementById('btn-hapus');
    if (hapusBtn) {
      hapusBtn.style.display = 'none';
    }
  }

  function renderImageElement(container, src, alt) {
    if (!container) return;
    const { escapeHTML } = window.LostnFoundUtils;
    container.style.padding = '0';
    container.style.overflow = 'hidden';
    container.innerHTML = `<img src="${escapeHTML(src)}" alt="${escapeHTML(alt)}" style="width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit;">`;
  }

  function isLoggedIn() {
    return Boolean(window.LostnFoundAuth && window.LostnFoundAuth.getUser());
  }

  function updateHapusButtonVisibility(itemData) {
    const hapusBtn = document.getElementById('btn-hapus');
    if (!hapusBtn) return;

    const user = window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null;
    if (!user) {
      hapusBtn.style.display = 'none';
      return;
    }

    const isAdmin = user.accessRole === 'admin';
    const isOwner = Boolean(
      itemData && itemData.pelapor_email && user.email &&
      user.email.toLowerCase() === itemData.pelapor_email.toLowerCase()
    );

    if (isAdmin || isOwner) {
      hapusBtn.style.display = 'inline-flex';
      hapusBtn.title = isAdmin ? 'Hapus Laporan (Sebagai Administrator)' : 'Hapus Laporan Saya';
    } else {
      hapusBtn.style.display = 'none';
    }
  }

  function applyStatusState(data) {
    if (!data || !data.status) return;
    const status = data.status.toLowerCase();

    const activeCount = { hilang: 1, ditemukan: 2, diklaim: 3, dikembalikan: 4 }[status] || 1;
    const steps = document.querySelectorAll('.timeline-step');
    const lines = document.querySelectorAll('.timeline-line');

    steps.forEach(function (step, i) {
      step.classList.toggle('active', i < activeCount);
      if (i === activeCount - 1) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    lines.forEach(function (line, i) { line.classList.toggle('active', i < activeCount - 1); });

    if (status !== 'dikembalikan') return;

    const labels = document.querySelectorAll('.info-label');
    const values = document.querySelectorAll('.info-value');
    if (labels[4] && values[4]) {
      labels[4].textContent = 'Status barang';
      values[4].textContent = 'Sudah dikembalikan ke pemilik';
    }

    const warn = document.querySelector('.claim-warning');
    if (warn) {
      warn.classList.add('is-returned');
      warn.innerHTML = '<strong>Barang sudah dikembalikan</strong><br>' +
        'Barang ini sudah diserahkan kepada pemiliknya, jadi klaim baru tidak lagi diterima.';
    }

    const klaim = document.getElementById('btn-klaim');
    if (klaim) {
      klaim.textContent = 'Sudah dikembalikan';
      klaim.disabled = true;
    }
  }

  function renderErrorState(titleText, messageText) {
    const { escapeHTML } = window.LostnFoundUtils;
    document.querySelector('.detail-main').innerHTML = `
      <div style="text-align: center; padding: 4rem 1rem;">
        <h2 style="font-family: var(--font-head); color: var(--ink); margin-bottom: 0.5rem;">${escapeHTML(titleText)}</h2>
        <p style="color: var(--muted); margin-bottom: 1.5rem;">${escapeHTML(messageText)}</p>
        <a href="../laporan_page/laporan.html" class="btn-primary" style="display: inline-block; text-decoration: none; padding: 0.65rem 1.5rem; border-radius: 8px;">Kembali ke Daftar Laporan</a>
      </div>
    `;
  }

  function renderItemDetail(loadedItem) {
    item = loadedItem;
    if (!item) {
      renderErrorState('Barang Tidak Ditemukan', 'Laporan barang yang Anda cari tidak tersedia atau mungkin sudah dihapus.');
      return;
    }

    const { formatDate, formatKodeLaporan } = window.LostnFoundUtils;

    const badge = document.getElementById('item-badge') || document.querySelector('.badge');
    if (badge) {
      badge.className = `badge ${(item.status || 'hilang').toLowerCase()}`;
      badge.textContent = item.status || 'Hilang';
    }

    const title = document.getElementById('item-title') || document.querySelector('.item-title');
    if (title) {
      title.className = 'item-title';
      title.textContent = item.nama;
    }

    const idEl = document.getElementById('item-id') || document.querySelector('.item-id');
    if (idEl) {
      idEl.className = 'item-id';
      idEl.textContent = 'Kode laporan ' + formatKodeLaporan(item.id, item.tanggal);
    }

    const values = document.querySelectorAll('.info-value');
    values.forEach(function (v) { v.classList.remove('skeleton', 'skeleton-value'); });
    if (values[0]) values[0].textContent = item.jenis || '-';
    if (values[1]) values[1].textContent = formatDate(item.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (values[2]) values[2].textContent = item.waktu || 'Sekitar 08.30';
    if (values[3]) values[3].textContent = item.lokasi || '-';
    if (values[4]) values[4].textContent = item.penitipan || (item.status === 'Hilang' ? '-' : 'Pos satpam, gerbang utama');
    if (values[5]) values[5].textContent = item.pelapor_name || 'Civitas Kampus';

    const descEl = document.querySelector('.item-desc');
    if (descEl) descEl.textContent = item.deskripsi || 'Tidak ada deskripsi rinci.';

    const mainImage = document.getElementById('main-image');
    if (mainImage) {
      mainImage.classList.remove('skeleton');
      renderImageElement(mainImage, item.img, item.nama);
    }

    document.querySelectorAll('.thumbnail').forEach(function (thumb, idx) {
      thumb.classList.remove('skeleton');
      thumb.dataset.img = item.img;
      renderImageElement(thumb, item.img, `${item.nama} - Foto ${idx + 1}`);
      thumb.classList.toggle('active', idx === 0);
      thumb.setAttribute('aria-pressed', String(idx === 0));
    });

    const klaimBtn = document.getElementById('btn-klaim');
    if (klaimBtn) {
      klaimBtn.textContent = isLoggedIn() ? 'Ajukan Klaim' : 'Masuk untuk Klaim';
      klaimBtn.disabled = false;
    }

    applyStatusState(item);
    updateHapusButtonVisibility(item);
  }

  async function loadItemDetailAsync() {
    showSkeleton();

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) {
      renderItemDetail(null);
      return;
    }

    try {
      const json = await window.LostnFoundAPI.laporan.getById(id);
      const itm = json.data;
      const { resolveImgUrl } = window.LostnFoundUtils;
      renderItemDetail({
        id: itm.id,
        nama: itm.nama || itm.nama_barang,
        jenis: itm.jenis || itm.jenis_barang,
        lokasi: itm.lokasi,
        tanggal: itm.tanggal,
        status: itm.status,
        img: resolveImgUrl(itm.foto || itm.img),
        deskripsi: itm.deskripsi,
        penitipan: itm.penitipan || (itm.status === 'Hilang' ? '-' : 'Pos Satpam, gerbang utama'),
        pelapor_email: itm.pelapor_email || '',
        pelapor_name: itm.pelapor_name || 'Civitas Kampus'
      });
    } catch (err) {
      if (err.status === 404) {
        renderItemDetail(null);
      } else {
        renderErrorState('Gagal Memuat Detail Barang', err.message || 'Tidak dapat terhubung ke server backend.');
      }
    }
  }

  // Galeri thumbnail click
  const thumbnailContainer = document.querySelector('.thumbnail-list');
  if (thumbnailContainer) {
    thumbnailContainer.addEventListener('click', function (e) {
      const thumb = e.target.closest('.thumbnail');
      if (!thumb || thumb.classList.contains('skeleton') || !thumb.dataset.img) return;
      renderImageElement(document.getElementById('main-image'), thumb.dataset.img, 'Foto utama barang');
      document.querySelectorAll('.thumbnail').forEach(function (t) {
        const active = t === thumb;
        t.classList.toggle('active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    });
  }

  // Tombol Klaim
  const klaimBtn = document.getElementById('btn-klaim');
  if (klaimBtn) {
    klaimBtn.disabled = true;
    klaimBtn.textContent = 'Memuat...';
    klaimBtn.addEventListener('click', function () {
      if (!isLoggedIn()) {
        alert('Masuk dulu untuk mengajukan klaim.');
        window.location.href = '../../login/login.html';
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('id') || (item ? item.id : '');
      if (targetId) {
        window.location.href = `../../klaim/klaim.html?id=${encodeURIComponent(targetId)}`;
      }
    });
  }

  // Tombol Hapus Laporan
  const hapusBtn = document.getElementById('btn-hapus');
  if (hapusBtn) {
    hapusBtn.addEventListener('click', async function () {
      if (!item || !item.id) return;
      if (!isLoggedIn()) {
        alert('Anda harus login terlebih dahulu.');
        window.location.href = '../../login/login.html';
        return;
      }

      if (!confirm(`Apakah Anda yakin ingin menghapus laporan "${item.nama}"?\nData akan dihapus permanen dari database.`)) {
        return;
      }

      hapusBtn.disabled = true;
      hapusBtn.textContent = 'Menghapus...';

      try {
        await window.LostnFoundAPI.laporan.remove(item.id);
        alert('Laporan berhasil dihapus.');
        window.location.href = '../laporan_page/laporan.html';
      } catch (err) {
        alert(err.message || 'Gagal menghapus laporan.');
        hapusBtn.disabled = false;
        hapusBtn.textContent = 'Hapus Laporan';
      }
    });
  }

  // Dialog Report Barang (terhubung ke stub api.reports.create)
  (function setupReportDialog() {
    const REASONS = [
      'Laporan palsu',
      'Informasi tidak sesuai',
      'Data pribadi terlihat',
      'Laporan duplikat',
      'Konten tidak pantas',
      'Lainnya'
    ];
    const FLAG_SVG =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" width="18" height="18">' +
      '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"></path><line x1="4" y1="22" x2="4" y2="15"></line></svg>';

    let dialog = null;

    function buildDialog() {
      const el = document.createElement('dialog');
      el.className = 'rp-dialog';
      el.setAttribute('aria-labelledby', 'rp-title');
      el.innerHTML =
        '<div class="rp-box">' +
        '  <div class="rp-head"><h2 id="rp-title">Laporkan barang</h2>' +
        '    <button type="button" class="rp-x" data-close aria-label="Tutup">&times;</button></div>' +
        '  <form id="rp-form" novalidate>' +
        '    <p class="rp-target" id="rp-target"></p>' +
        '    <label class="rp-label" for="rp-reason">Alasan <span class="rp-req">*</span></label>' +
        '    <select id="rp-reason" required><option value="">Pilih alasan...</option>' +
        REASONS.map(function (r) { return `<option value="${r}">${r}</option>`; }).join('') +
        '    </select>' +
        '    <label class="rp-label" for="rp-note">Keterangan tambahan</label>' +
        '    <textarea id="rp-note" rows="3" maxlength="300" placeholder="Jelaskan singkat mengapa laporan ini bermasalah..."></textarea>' +
        '    <p class="rp-error" id="rp-error" hidden></p>' +
        '    <div class="rp-actions">' +
        '      <button type="button" class="rp-btn" data-close>Batal</button>' +
        '      <button type="submit" class="rp-btn rp-btn-danger" id="rp-submit">Kirim Report</button>' +
        '    </div>' +
        '  </form>' +
        '  <div class="rp-success" id="rp-success" hidden>' +
        '    <div class="rp-success-icon" aria-hidden="true">' + FLAG_SVG + '</div>' +
        '    <h3>Report terkirim</h3>' +
        '    <p>Terima kasih. Admin akan meninjau laporan ini secepatnya.</p>' +
        '    <div class="rp-actions"><button type="button" class="rp-btn rp-btn-danger" data-close>Tutup</button></div>' +
        '  </div>' +
        '</div>';

      el.addEventListener('click', function (e) {
        if (e.target === el || e.target.closest('[data-close]')) el.close();
      });
      el.querySelector('#rp-form').addEventListener('submit', onSubmit);
      document.body.appendChild(el);
      return el;
    }

    function showError(msg) {
      const el = dialog.querySelector('#rp-error');
      el.textContent = msg;
      el.hidden = false;
    }

    function openDialog() {
      if (!item) return;
      if (!dialog) dialog = buildDialog();
      const kode = window.LostnFoundUtils.formatKodeLaporan(item.id, item.tanggal);
      dialog.querySelector('#rp-target').textContent = `Melaporkan: ${item.nama} (${kode})`;
      dialog.querySelector('#rp-form').reset();
      dialog.querySelector('#rp-form').hidden = false;
      dialog.querySelector('#rp-success').hidden = true;
      dialog.querySelector('#rp-error').hidden = true;
      dialog.showModal();
      dialog.querySelector('#rp-reason').focus();
    }

    async function onSubmit(e) {
      e.preventDefault();
      const reason = dialog.querySelector('#rp-reason').value;
      const note = dialog.querySelector('#rp-note').value.trim();
      const submit = dialog.querySelector('#rp-submit');

      if (!reason) return showError('Pilih alasan report terlebih dahulu.');
      if (reason === 'Lainnya' && !note) return showError('Isi keterangan bila memilih "Lainnya".');

      submit.disabled = true;
      submit.textContent = 'Mengirim...';

      try {
        await window.LostnFoundAPI.reports.create({
          laporan_id: item.id,
          reason: reason,
          note: note
        });
        dialog.querySelector('#rp-form').hidden = true;
        dialog.querySelector('#rp-success').hidden = false;
        const btn = document.getElementById('btn-report');
        if (btn) {
          btn.disabled = true;
          btn.innerHTML = FLAG_SVG + ' Sudah dilaporkan';
        }
      } catch (err) {
        if (err.status === 404) {
          showError('Endpoint Backend/api/report.php belum tersedia. Report akan aktif setelah modul Admin Report dibangun.');
        } else {
          showError(err.message || 'Gagal mengirim report.');
        }
      } finally {
        submit.disabled = false;
        submit.textContent = 'Kirim Report';
      }
    }

    document.addEventListener('click', function (e) {
      const btn = e.target.closest('#btn-report');
      if (btn && !btn.disabled) openDialog();
    });
  })();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadItemDetailAsync);
  } else {
    loadItemDetailAsync();
  }
})();
