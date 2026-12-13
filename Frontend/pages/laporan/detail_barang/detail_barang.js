// ==============================================================================
// Detail Barang Page (Murni terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  let item = null;
  let currentPhotos = [];
  let activePhotoIdx = 0;

  function showSkeleton() {
    currentPhotos = [];
    activePhotoIdx = 0;
    const mainImage = document.getElementById('main-image');
    if (mainImage) {
      mainImage.className = 'main-image skeleton';
      mainImage.innerHTML = '';
      mainImage.style.padding = '';
      mainImage.style.overflow = '';
      mainImage.removeAttribute('tabindex');
      mainImage.setAttribute('role', 'img');
      mainImage.setAttribute('aria-label', 'Memuat foto utama barang...');
    }

    const thumbList = document.querySelector('.thumbnail-list');
    if (thumbList) {
      thumbList.hidden = false;
      thumbList.innerHTML = Array.from({ length: 3 }).map(function () {
        return '<button type="button" class="thumbnail skeleton" aria-hidden="true" tabindex="-1"></button>';
      }).join('');
    }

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

    const warn = document.querySelector('.claim-warning');
    if (warn) {
      warn.className = 'claim-warning skeleton skeleton-warning';
      warn.innerHTML = '&nbsp;';
    }

    const timeline = document.querySelector('.timeline-section');
    if (timeline) {
      timeline.classList.add('is-loading');
    }
    document.querySelectorAll('.timeline-step').forEach(function (step) {
      step.classList.remove('active');
      step.removeAttribute('aria-current');
      const labelEl = step.querySelector('span');
      if (labelEl) labelEl.innerHTML = '&nbsp;';
    });
    document.querySelectorAll('.timeline-line').forEach(function (line) {
      line.classList.remove('active');
    });

    const klaimBtn = document.getElementById('btn-klaim');
    if (klaimBtn) {
      klaimBtn.disabled = true;
      klaimBtn.textContent = 'Memuat...';
    }

    const hapusBtn = document.getElementById('btn-hapus');
    if (hapusBtn) {
      hapusBtn.style.display = 'none';
    }

    const reportBtn = document.getElementById('btn-report');
    if (reportBtn) {
      reportBtn.style.display = 'none';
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

  function isItemOwner(itemData) {
    const user = window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null;
    return Boolean(
      user && itemData && itemData.pelapor_email && user.email &&
      user.email.toLowerCase() === itemData.pelapor_email.toLowerCase()
    );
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
    const isOwner = isItemOwner(itemData);

    if (isAdmin || isOwner) {
      hapusBtn.style.display = 'inline-flex';
      hapusBtn.title = isAdmin ? 'Hapus Laporan (Sebagai Administrator)' : 'Hapus Laporan Saya';
    } else {
      hapusBtn.style.display = 'none';
    }
  }

  async function handleOwnerStatusChange(itemId, newStatus, btn) {
    const { confirmAction, showToast } = window.LostnFoundUtils;
    const isRet = newStatus === 'Dikembalikan';
    const confirmed = await confirmAction({
      title: isRet ? 'Tandai Dikembalikan' : 'Konfirmasi Penemuan',
      message: isRet
        ? 'Tandai barang ini sudah dikembalikan kepada pemiliknya?'
        : 'Konfirmasi bahwa barang hilang ini telah ditemukan?',
      confirmText: isRet ? 'Ya, Dikembalikan' : 'Ya, Sudah Ketemu'
    });
    if (!confirmed) return;

    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Memproses...';

    try {
      await window.LostnFoundAPI.status.update(itemId, newStatus);
      showToast(isRet ? 'Barang ditandai dikembalikan.' : 'Barang dikonfirmasi ditemukan.', 'success');
      await loadItemDetailAsync();
    } catch (err) {
      showToast(err.message || 'Gagal memperbarui status barang.', 'error');
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  function configureOwnerControls(itemData) {
    const oldFound = document.getElementById('btn-owner-found');
    const oldReturned = document.getElementById('btn-owner-returned');
    if (oldFound) oldFound.remove();
    if (oldReturned) oldReturned.remove();

    const klaimBtnEl = document.getElementById('btn-klaim');
    const reportBtnEl = document.getElementById('btn-report');
    const hapusBtnEl = document.getElementById('btn-hapus');
    const actionsEl = document.querySelector('.action-buttons');
    const warn = document.querySelector('.claim-warning');

    const isOwner = isItemOwner(itemData);
    const isReturned = String(itemData && itemData.status || '').toLowerCase() === 'dikembalikan';

    if (reportBtnEl) {
      reportBtnEl.style.display = isOwner ? 'none' : '';
    }

    if (!isOwner) {
      if (klaimBtnEl) klaimBtnEl.style.display = '';
      return;
    }

    // Pemilik laporan tidak boleh mengajukan klaim / penemuan pada laporannya sendiri
    if (klaimBtnEl) {
      klaimBtnEl.style.display = 'none';
    }

    if (isReturned || !actionsEl) {
      return;
    }

    const isLost = (itemData.tipe === 'Hilang');
    if (warn) {
      warn.classList.remove('is-returned');
      warn.innerHTML = isLost
        ? '<strong>Ini laporan Anda sendiri</strong><br>Anda tidak dapat mengajukan penemuan pada laporan sendiri. Konfirmasikan di bawah jika barang sudah ditemukan atau dikembalikan.'
        : '<strong>Ini laporan Anda sendiri</strong><br>Anda tidak dapat mengklaim laporan sendiri. Jika barang sudah diserahkan kepada pemiliknya, tandai sebagai dikembalikan.';
    }

    if (isLost && String(itemData.status || '').toLowerCase() === 'hilang') {
      const btnFound = document.createElement('button');
      btnFound.type = 'button';
      btnFound.id = 'btn-owner-found';
      btnFound.className = 'btn-primary';
      btnFound.textContent = 'Konfirmasi Telah Ketemu';
      btnFound.addEventListener('click', function () {
        handleOwnerStatusChange(itemData.id, 'Ditemukan', btnFound);
      });
      actionsEl.insertBefore(btnFound, hapusBtnEl || null);
    }

    const btnReturned = document.createElement('button');
    btnReturned.type = 'button';
    btnReturned.id = 'btn-owner-returned';
    btnReturned.className = (isLost && String(itemData.status || '').toLowerCase() === 'hilang') ? 'btn-secondary' : 'btn-primary';
    btnReturned.textContent = 'Tandai Dikembalikan';
    btnReturned.addEventListener('click', function () {
      handleOwnerStatusChange(itemData.id, 'Dikembalikan', btnReturned);
    });
    actionsEl.insertBefore(btnReturned, hapusBtnEl || null);
  }

  function applyStatusState(data) {
    if (!data || !data.status) return;
    const status = data.status.toLowerCase();

    const timeline = document.querySelector('.timeline-section');
    if (timeline) {
      timeline.classList.remove('is-loading');
    }
    const activeCount = { hilang: 1, ditemukan: 2, diklaim: 3, dikembalikan: 4 }[status] || 1;
    const steps = document.querySelectorAll('.timeline-step');
    const lines = document.querySelectorAll('.timeline-line');

    const isLost = (data.tipe === 'Hilang');
    const stepLabels = isLost
      ? ['Dilaporkan', 'Ditemukan', 'Serah Terima', 'Dikembalikan']
      : ['Dilaporkan', 'Dititipkan', 'Diklaim', 'Dikembalikan'];
    steps.forEach(function (step, i) {
      const labelEl = step.querySelector('span');
      if (labelEl && stepLabels[i]) labelEl.textContent = stepLabels[i];
      step.classList.toggle('active', i < activeCount);
      if (i === activeCount - 1) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    lines.forEach(function (line, i) { line.classList.toggle('active', i < activeCount - 1); });

    if (status === 'dikembalikan') {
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
          'Barang ini sudah diserahkan kepada pemiliknya, jadi pengajuan baru tidak lagi diterima.';
      }

      const klaim = document.getElementById('btn-klaim');
      if (klaim) {
        klaim.textContent = 'Sudah dikembalikan';
        klaim.disabled = true;
      }
      return;
    }

    if (!isLost && status === 'diklaim') {
      const warn = document.querySelector('.claim-warning');
      if (warn) {
        warn.classList.add('is-returned');
        warn.innerHTML = '<strong>Barang sedang diklaim</strong><br>' +
          'Barang ini sedang dalam proses verifikasi klaim dengan pengklaim lain.';
      }
      const klaim = document.getElementById('btn-klaim');
      if (klaim) {
        klaim.textContent = 'Sedang Diklaim';
        klaim.disabled = true;
      }
      return;
    }

    if (isLost && status === 'ditemukan') {
      const warn = document.querySelector('.claim-warning');
      if (warn) {
        warn.classList.add('is-returned');
        warn.innerHTML = '<strong>Barang sudah ditemukan</strong><br>' +
          'Pemilik sudah mengonfirmasi penemuan barang ini dan sedang dalam proses serah terima.';
      }
      const klaim = document.getElementById('btn-klaim');
      if (klaim) {
        klaim.textContent = 'Sudah Ditemukan';
        klaim.disabled = true;
      }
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

    const { escapeHTML, formatDate, formatKodeLaporan } = window.LostnFoundUtils;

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

    const isLost = (item.tipe === 'Hilang');
    const labels = document.querySelectorAll('.info-label');
    const values = document.querySelectorAll('.info-value');
    values.forEach(function (v) { v.classList.remove('skeleton', 'skeleton-value'); });

    if (labels[1]) labels[1].textContent = isLost ? 'Tanggal hilang' : 'Tanggal ditemukan';
    if (labels[3]) labels[3].textContent = isLost ? 'Lokasi terakhir terlihat' : 'Lokasi ditemukan';
    if (labels[4]) labels[4].textContent = isLost ? 'Status pencarian' : 'Barang sekarang di';

    if (values[0]) values[0].textContent = item.jenis || '-';
    if (values[1]) values[1].textContent = formatDate(item.tanggal, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (values[2]) values[2].textContent = isLost ? 'Barang Hilang' : 'Barang Temuan';
    if (values[3]) values[3].textContent = item.lokasi || '-';
    if (values[4]) {
      if (isLost) {
        if (item.status === 'Dikembalikan') values[4].textContent = 'Sudah dikembalikan ke pemilik';
        else if (item.status === 'Ditemukan' || item.status === 'Diklaim') values[4].textContent = 'Sudah ditemukan, menunggu serah terima';
        else values[4].textContent = 'Masih dalam pencarian pemilik';
      } else {
        values[4].textContent = item.penitipan || '-';
      }
    }
    if (values[5]) values[5].textContent = item.pelapor_name || 'Civitas Kampus';

    const descEl = document.querySelector('.item-desc');
    if (descEl) descEl.textContent = item.deskripsi || 'Tidak ada deskripsi rinci.';

    const warn = document.querySelector('.claim-warning');
    if (warn) {
      warn.className = 'claim-warning';
      warn.innerHTML = isLost
        ? '<strong>Menemukan barang ini?</strong><br>Beritahu pemilik di mana barang ditemukan atau dititipkan agar segera bisa dikembalikan.'
        : '<strong>Ini barangmu?</strong><br>Kamu akan diminta menyebutkan ciri yang tidak terlihat di foto sebelum bisa menghubungi penemu.';
    }

    const photos = (Array.isArray(item.fotos) && item.fotos.length) ? item.fotos : [item.img];
    currentPhotos = photos;
    activePhotoIdx = 0;

    const mainImage = document.getElementById('main-image');
    if (mainImage) {
      mainImage.classList.remove('skeleton');
      mainImage.classList.add('is-zoomable');
      mainImage.tabIndex = 0;
      mainImage.setAttribute('role', 'button');
      mainImage.setAttribute('aria-label', 'Klik untuk memperbesar foto ' + (item.nama || 'barang'));
      renderImageElement(mainImage, photos[0], item.nama);
    }

    const thumbList = document.querySelector('.thumbnail-list');
    if (thumbList) {
      if (photos.length <= 1) {
        thumbList.innerHTML = '';
        thumbList.hidden = true;
      } else {
        thumbList.hidden = false;
        thumbList.innerHTML = photos.map(function (src, idx) {
          return `<button type="button" class="thumbnail${idx === 0 ? ' active' : ''}" data-idx="${idx}" data-img="${escapeHTML(src)}" aria-pressed="${idx === 0 ? 'true' : 'false'}" aria-label="Lihat foto ${idx + 1}"><img src="${escapeHTML(src)}" alt="${escapeHTML(item.nama)} - Foto ${idx + 1}" style="width: 100%; height: 100%; object-fit: cover; display: block; border-radius: inherit;"></button>`;
        }).join('');
      }
    }

    const klaimBtn = document.getElementById('btn-klaim');
    if (klaimBtn) {
      if (isLost) {
        klaimBtn.textContent = isLoggedIn() ? 'Saya Menemukan Ini' : 'Masuk untuk Kabari Pemilik';
      } else {
        klaimBtn.textContent = isLoggedIn() ? 'Ajukan Klaim' : 'Masuk untuk Klaim';
      }
      klaimBtn.disabled = false;
    }

    applyStatusState(item);
    updateHapusButtonVisibility(item);
    configureOwnerControls(item);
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
      const fotos = Array.isArray(itm.fotos) && itm.fotos.length
        ? itm.fotos.map(resolveImgUrl)
        : [resolveImgUrl(itm.foto || itm.img)];
      renderItemDetail({
        id: itm.id,
        tipe: itm.tipe || (itm.status === 'Ditemukan' ? 'Ditemukan' : 'Hilang'),
        nama: itm.nama || itm.nama_barang,
        jenis: itm.jenis || itm.jenis_barang,
        lokasi: itm.lokasi,
        tanggal: itm.tanggal,
        status: itm.status,
        img: fotos[0],
        fotos: fotos,
        deskripsi: itm.deskripsi,
        penitipan: itm.penitipan || '-',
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

  // Galeri thumbnail click & Lightbox zoom
  const thumbnailContainer = document.querySelector('.thumbnail-list');
  if (thumbnailContainer) {
    thumbnailContainer.addEventListener('click', function (e) {
      const thumb = e.target.closest('.thumbnail');
      if (!thumb || thumb.classList.contains('skeleton') || !thumb.dataset.img) return;
      activePhotoIdx = Number(thumb.dataset.idx) || 0;
      renderImageElement(document.getElementById('main-image'), thumb.dataset.img, 'Foto utama barang');
      document.querySelectorAll('.thumbnail').forEach(function (t) {
        const active = t === thumb;
        t.classList.toggle('active', active);
        t.setAttribute('aria-pressed', String(active));
      });
    });
  }

  (function setupPhotoLightbox() {
    let dialog = null;
    let imgEl = null;
    let prevBtn = null;
    let nextBtn = null;
    let captionEl = null;
    let lightboxIdx = 0;

    function buildLightbox() {
      dialog = document.createElement('dialog');
      dialog.className = 'lnf-lightbox';
      dialog.setAttribute('aria-label', 'Pratinjau foto ukuran penuh');
      dialog.innerHTML = `
        <div class="lnf-lightbox-stage">
          <button type="button" class="lnf-lightbox-close" aria-label="Tutup foto">&times;</button>
          <button type="button" class="lnf-lightbox-nav lnf-lightbox-nav--prev" aria-label="Foto sebelumnya">&#8249;</button>
          <img src="" alt="Foto barang ukuran penuh">
          <button type="button" class="lnf-lightbox-nav lnf-lightbox-nav--next" aria-label="Foto berikutnya">&#8250;</button>
          <span class="lnf-lightbox-caption"></span>
        </div>
      `;
      imgEl = dialog.querySelector('img');
      prevBtn = dialog.querySelector('.lnf-lightbox-nav--prev');
      nextBtn = dialog.querySelector('.lnf-lightbox-nav--next');
      captionEl = dialog.querySelector('.lnf-lightbox-caption');

      dialog.querySelector('.lnf-lightbox-close').addEventListener('click', function () { dialog.close(); });
      prevBtn.addEventListener('click', function () { step(-1); });
      nextBtn.addEventListener('click', function () { step(1); });
      dialog.addEventListener('click', function (e) {
        if (e.target === dialog) dialog.close();
      });
      dialog.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
      });
      document.body.appendChild(dialog);
    }

    function renderSlide() {
      if (!currentPhotos.length || !imgEl) return;
      const total = currentPhotos.length;
      lightboxIdx = ((lightboxIdx % total) + total) % total;
      imgEl.src = currentPhotos[lightboxIdx];
      imgEl.alt = (item && item.nama ? item.nama : 'Barang') + ' - Foto ' + (lightboxIdx + 1);
      if (prevBtn) prevBtn.hidden = total <= 1;
      if (nextBtn) nextBtn.hidden = total <= 1;
      if (captionEl) {
        captionEl.textContent = total > 1
          ? `Foto ${lightboxIdx + 1} dari ${total}`
          : (item && item.nama ? item.nama : 'Foto barang');
      }
    }

    function step(delta) {
      if (currentPhotos.length <= 1) return;
      lightboxIdx += delta;
      renderSlide();
    }

    function openAt(idx) {
      if (!currentPhotos.length) return;
      if (!dialog) buildLightbox();
      lightboxIdx = idx || 0;
      renderSlide();
      dialog.showModal();
    }

    const mainImage = document.getElementById('main-image');
    if (mainImage) {
      mainImage.addEventListener('click', function () {
        if (!mainImage.classList.contains('is-zoomable') || !currentPhotos.length) return;
        openAt(activePhotoIdx);
      });
      mainImage.addEventListener('keydown', function (e) {
        if ((e.key === 'Enter' || e.key === ' ') && mainImage.classList.contains('is-zoomable') && currentPhotos.length) {
          e.preventDefault();
          openAt(activePhotoIdx);
        }
      });
    }
  })();

  // Tombol Klaim / Laporkan Temuan
  const klaimBtn = document.getElementById('btn-klaim');
  if (klaimBtn) {
    klaimBtn.disabled = true;
    klaimBtn.textContent = 'Memuat...';
    klaimBtn.addEventListener('click', async function () {
      if (item && isItemOwner(item)) return;
      if (!isLoggedIn()) {
        const msg = (item && item.tipe === 'Hilang')
          ? 'Silakan masuk terlebih dahulu untuk melaporkan penemuan barang ini.'
          : 'Silakan masuk terlebih dahulu untuk mengajukan klaim barang ini.';
        const goLogin = await window.LostnFoundUtils.confirmAction({
          title: 'Perlu Masuk Akun',
          message: msg,
          confirmText: 'Masuk Sekarang',
          cancelText: 'Nanti'
        });
        if (goLogin) {
          window.location.href = '../../login/login.html';
        }
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const targetId = params.get('id') || (item ? item.id : '');
      if (targetId) {
        window.location.href = `../../klaim/klaim.html?id=${encodeURIComponent(targetId)}`;
      }
    });
  }

  window.addEventListener('lostnfound:auth-synced', function () {
    if (item) {
      updateHapusButtonVisibility(item);
      configureOwnerControls(item);
    }
  });

  // Tombol Hapus Laporan
  const hapusBtn = document.getElementById('btn-hapus');
  if (hapusBtn) {
    hapusBtn.addEventListener('click', async function () {
      if (!item || !item.id) return;
      const { confirmAction, showNotice, showToast } = window.LostnFoundUtils;
      if (!isLoggedIn()) {
        await showNotice({
          title: 'Perlu Masuk Akun',
          message: 'Anda harus masuk terlebih dahulu.',
          confirmText: 'Masuk'
        });
        window.location.href = '../../login/login.html';
        return;
      }

      const confirmed = await confirmAction({
        title: 'Hapus Laporan',
        message: `Apakah Anda yakin ingin menghapus laporan "${item.nama}"?\nData akan dihapus permanen dari database.`,
        confirmText: 'Ya, Hapus',
        danger: true
      });
      if (!confirmed) return;

      hapusBtn.disabled = true;
      hapusBtn.textContent = 'Menghapus...';

      try {
        await window.LostnFoundAPI.laporan.remove(item.id);
        await showNotice({
          title: 'Laporan Dihapus',
          message: 'Laporan berhasil dihapus dari daftar barang.',
          confirmText: 'Kembali ke Daftar'
        });
        window.location.href = '../laporan_page/laporan.html';
      } catch (err) {
        showToast(err.message || 'Gagal menghapus laporan.', 'error');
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
