// ==============================================================================
// Ajukan Klaim (Barang Ditemukan) / Konfirmasi Penemuan (Barang Hilang)
// ==============================================================================
(function () {
  'use strict';

  function showFormError(form, message) {
    let box = form.querySelector('.klaim-error-box');
    if (!box) {
      box = document.createElement('p');
      box.className = 'klaim-error-box';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'margin:0 0 1rem;padding:0.75rem 1rem;border-radius:8px;background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;font-size:0.88rem;font-weight:600;';
      form.prepend(box);
    }
    box.textContent = message;
  }

  function renderMissingState(message) {
    const { escapeHTML } = window.LostnFoundUtils;
    const container = document.querySelector('.klaim-page .container');
    if (!container) return;
    container.innerHTML = `
      <div style="text-align:center;padding:3rem 1rem;background:#fff;border:1px solid var(--border-subtle,#d0e4e8);border-radius:14px;">
        <h2 style="margin:0 0 0.5rem;">Laporan Tidak Tersedia</h2>
        <p style="color:var(--muted,#6b7280);margin:0 0 1.25rem;">${escapeHTML(message)}</p>
        <a href="../laporan/laporan_page/laporan.html" class="btn btn--primary">Kembali ke Daftar Barang</a>
      </div>
    `;
  }

  function applyLostItemMode(item) {
    document.title = `Laporkan Penemuan ${item.nama} - LostnFound`;

    document.getElementById('klaim-page-title').textContent = 'Konfirmasi Penemuan Barang';
    document.getElementById('klaim-page-subtitle').textContent =
      'Beritahu pemilik bahwa Anda menemukan atau melihat barang yang dilaporkan hilang ini.';

    document.getElementById('meta-label-lokasi').textContent = 'Lokasi Terakhir Hilang';
    document.getElementById('meta-label-tanggal').textContent = 'Tanggal Hilang';

    document.getElementById('form-section-title').textContent = 'Informasi Penemuan & Serah Terima';
    document.getElementById('form-section-intro').textContent =
      'Jelaskan di mana Anda menemukan barang ini dan di mana barang sekarang disimpan/dititipkan agar pemilik dapat memverifikasi dan mengambilnya.';

    const petunjukGroup = document.getElementById('group-petunjuk');
    if (petunjukGroup) petunjukGroup.hidden = true;

    const labelField = document.getElementById('label-ciri-rahasia');
    labelField.innerHTML = 'Lokasi Ditemukan &amp; Penitipan Sekarang <span class="required" aria-hidden="true">*</span>';

    const textareaField = document.getElementById('ciri-rahasia');
    textareaField.placeholder = 'Contoh: Ditemukan di meja Kantin Utama pukul 10.00, saat ini sudah saya titipkan di Pos Satpam Depan.';

    document.getElementById('hint-ciri-rahasia').textContent =
      'Sebutkan lokasi penemuan, kondisi barang, serta lokasi penitipan atau ketersediaan Anda untuk menyerahkan barang.';

    document.getElementById('label-bukti').textContent = 'Foto Barang Temuan (Opsional)';
    document.getElementById('hint-bukti').textContent =
      'Unggah foto kondisi barang saat ditemukan untuk membantu pemilik memastikan kecocokan. Maksimal 5 MB.';

    document.getElementById('catatan').placeholder =
      'Tambahkan informasi jam bisa dihubungi atau lokasi aman serah terima di kampus...';

    document.getElementById('checkbox-text').textContent =
      'Saya menyatakan benar menemukan/mengetahui keberadaan barang ini dan bersedia mengembalikannya kepada pemilik sah.';

    document.getElementById('btn-submit-klaim').textContent = 'Kirim Info Penemuan & Hubungi Pemilik';
    document.getElementById('klaim-info-box').innerHTML =
      '<strong>Info:</strong> Setelah mengirim informasi penemuan, Anda akan diarahkan ke ruang Chat dengan pemilik barang untuk verifikasi dan serah terima.';
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const { escapeHTML, formatDate, formatKodeLaporan, resolveImgUrl } = window.LostnFoundUtils;
    const api = window.LostnFoundAPI;

    let currentUser = null;
    try {
      const authData = await api.auth.me();
      if (!authData.authenticated || !authData.user) {
        await window.LostnFoundUtils.showNotice({
          title: 'Perlu Masuk Akun',
          message: 'Silakan masuk terlebih dahulu.',
          confirmText: 'Masuk Sekarang'
        });
        window.location.href = '../login/login.html';
        return;
      }
      currentUser = authData.user;
    } catch (_) {
      currentUser = window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null;
      if (!currentUser) {
        await window.LostnFoundUtils.showNotice({
          title: 'Perlu Masuk Akun',
          message: 'Silakan masuk terlebih dahulu.',
          confirmText: 'Masuk Sekarang'
        });
        window.location.href = '../login/login.html';
        return;
      }
    }

    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) {
      renderMissingState('Parameter ID barang tidak ditemukan.');
      return;
    }

    let item;
    try {
      const res = await api.laporan.getById(id);
      const itm = res.data;
      item = {
        id: itm.id,
        tipe: itm.tipe || (itm.status === 'Ditemukan' ? 'Ditemukan' : 'Hilang'),
        nama: itm.nama || itm.nama_barang,
        jenis: itm.jenis || itm.jenis_barang || 'Lainnya',
        lokasi: itm.lokasi || '-',
        tanggal: itm.tanggal,
        status: itm.status || 'Ditemukan',
        pelapor_email: itm.pelapor_email || '',
        img: resolveImgUrl(itm.foto || itm.img),
        petunjuk: `Sebutkan ciri khusus, warna spesifik, nomor seri, atau isi bagian dalam pada ${itm.nama || itm.nama_barang} yang tidak tampak di foto.`
      };
    } catch (err) {
      renderMissingState(err.message || 'Gagal memuat data barang dari server.');
      return;
    }

    if (currentUser && currentUser.email && item.pelapor_email &&
        currentUser.email.toLowerCase() === item.pelapor_email.toLowerCase()) {
      renderMissingState('Ini adalah laporan Anda sendiri. Anda tidak dapat mengajukan klaim atau konfirmasi penemuan pada laporan yang Anda buat sendiri.');
      return;
    }

    const itemStatusLower = String(item.status || '').toLowerCase();
    if (itemStatusLower === 'dikembalikan') {
      renderMissingState('Barang ini sudah dikembalikan kepada pemiliknya, sehingga pengajuan baru tidak lagi diterima.');
      return;
    }
    if (item.tipe !== 'Hilang' && itemStatusLower === 'diklaim') {
      renderMissingState('Barang ini sedang dalam proses verifikasi klaim dengan pengklaim lain.');
      return;
    }
    if (item.tipe === 'Hilang' && itemStatusLower === 'ditemukan') {
      renderMissingState('Barang hilang ini sudah dikonfirmasi ditemukan dan sedang dalam proses serah terima.');
      return;
    }

    const isLostItem = (item.tipe === 'Hilang');
    const kodeLaporan = formatKodeLaporan(item.id, item.tanggal);
    const imgContainer = document.getElementById('klaim-img-container');
    if (imgContainer) {
      imgContainer.classList.remove('lnf-skeleton');
      imgContainer.innerHTML = `<img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.nama)}" style="width: 100%; height: 100%; object-fit: cover; display: block;">`;
    }

    ['klaim-item-title', 'klaim-item-kategori', 'klaim-item-lokasi', 'klaim-item-tanggal', 'klaim-item-kode'].forEach(function (elId) {
      const node = document.getElementById(elId);
      if (node) {
        node.classList.remove('lnf-skeleton', 'lnf-skel-line');
        node.style.width = '';
        node.style.minHeight = '';
        node.style.borderRadius = '';
      }
    });

    document.getElementById('klaim-item-title').textContent = item.nama;
    document.getElementById('klaim-item-kategori').textContent = item.jenis;
    document.getElementById('klaim-item-lokasi').textContent = item.lokasi;
    document.getElementById('klaim-item-tanggal').textContent = formatDate(item.tanggal);
    document.getElementById('klaim-item-kode').textContent = kodeLaporan;

    const statusBadge = document.getElementById('klaim-item-status');
    statusBadge.style.minWidth = '';
    statusBadge.style.display = '';
    statusBadge.textContent = item.status;
    statusBadge.className = `status-badge status-${item.status.toLowerCase()}`;

    document.getElementById('verification-question').textContent = item.petunjuk;
    document.getElementById('btn-batal-klaim').href = `../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(item.id)}`;

    if (isLostItem) {
      applyLostItemMode(item);
    }

    const formKlaim = document.getElementById('form-klaim');
    const submitBtn = document.getElementById('btn-submit-klaim');

    formKlaim.addEventListener('submit', async function (e) {
      e.preventDefault();
      const inputUtama = document.getElementById('ciri-rahasia').value.trim();
      const catatan = document.getElementById('catatan').value.trim();
      const buktiInput = document.getElementById('bukti');
      const buktiFile = (buktiInput && buktiInput.files && buktiInput.files[0]) ? buktiInput.files[0] : null;

      if (!inputUtama) {
        showFormError(
          formKlaim,
          isLostItem ? 'Lokasi ditemukan / penitipan wajib diisi.' : 'Jawaban ciri rahasia wajib diisi.'
        );
        return;
      }

      if (buktiFile) {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
        if (!allowedTypes.includes(buktiFile.type)) {
          showFormError(formKlaim, 'Format foto bukti harus JPG, PNG, atau WebP.');
          return;
        }
        if (buktiFile.size > 5 * 1024 * 1024) {
          showFormError(formKlaim, 'Ukuran foto bukti maksimal 5 MB.');
          return;
        }
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Membuka ruang chat...';
      }

      try {
        const formData = new FormData();
        formData.append('laporan_id', String(item.id));
        formData.append('catatan', catatan);
        if (isLostItem) {
          formData.append('lokasi_temuan', inputUtama);
        } else {
          formData.append('ciri_rahasia', inputUtama);
        }
        if (buktiFile) {
          formData.append('bukti', buktiFile);
        }

        const result = await api.chat.start(formData);
        window.location.href = `../chat/chat.html?conv=${encodeURIComponent(result.conversation_id)}`;
      } catch (err) {
        if (err.status === 401) {
          await window.LostnFoundUtils.showNotice({
            title: 'Sesi Berakhir',
            message: err.message || 'Silakan masuk kembali.',
            confirmText: 'Masuk'
          });
          window.location.href = '../login/login.html';
          return;
        }
        showFormError(formKlaim, err.message || 'Gagal mengirim pengajuan.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = isLostItem
            ? 'Kirim Info Penemuan & Hubungi Pemilik'
            : 'Ajukan Klaim & Hubungi Penemu';
        }
      }
    });
  });
})();
