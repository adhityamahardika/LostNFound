// ==============================================================================
// Ajukan Klaim Barang (Murni terhubung ke Backend MySQL via LostnFoundAPI)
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
        <h2 style="margin:0 0 0.5rem;">Barang Tidak Tersedia</h2>
        <p style="color:var(--muted,#6b7280);margin:0 0 1.25rem;">${escapeHTML(message)}</p>
        <a href="../laporan/laporan_page/laporan.html" class="btn btn--primary">Kembali ke Daftar Barang</a>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', async function () {
    const { escapeHTML, formatDate, formatKodeLaporan, resolveImgUrl } = window.LostnFoundUtils;
    const api = window.LostnFoundAPI;

    try {
      const authData = await api.auth.me();
      if (!authData.authenticated || !authData.user) {
        alert('Silakan masuk (login) terlebih dahulu sebelum mengajukan klaim barang.');
        window.location.href = '../login/login.html';
        return;
      }
    } catch (_) {
      if (!window.LostnFoundAuth || !window.LostnFoundAuth.getUser()) {
        alert('Silakan masuk (login) terlebih dahulu sebelum mengajukan klaim barang.');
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
        nama: itm.nama || itm.nama_barang,
        jenis: itm.jenis || itm.jenis_barang || 'Lainnya',
        lokasi: itm.lokasi || '-',
        tanggal: itm.tanggal,
        status: itm.status || 'Ditemukan',
        img: resolveImgUrl(itm.foto || itm.img),
        petunjuk: `Sebutkan ciri khusus, warna spesifik, nomor seri, atau isi bagian dalam pada ${itm.nama || itm.nama_barang} yang tidak tampak di foto.`
      };
    } catch (err) {
      renderMissingState(err.message || 'Gagal memuat data barang dari server.');
      return;
    }

    const kodeLaporan = formatKodeLaporan(item.id, item.tanggal);
    const imgContainer = document.getElementById('klaim-img-container');
    if (imgContainer) {
      imgContainer.innerHTML = `<img src="${escapeHTML(item.img)}" alt="${escapeHTML(item.nama)}" style="width: 100%; height: 100%; object-fit: cover; display: block;">`;
    }

    document.getElementById('klaim-item-title').textContent = item.nama;
    document.getElementById('klaim-item-kategori').textContent = item.jenis;
    document.getElementById('klaim-item-lokasi').textContent = item.lokasi;
    document.getElementById('klaim-item-tanggal').textContent = formatDate(item.tanggal);
    document.getElementById('klaim-item-kode').textContent = kodeLaporan;

    const statusBadge = document.getElementById('klaim-item-status');
    statusBadge.textContent = item.status;
    statusBadge.className = `status-badge status-${item.status.toLowerCase()}`;

    document.getElementById('verification-question').textContent = item.petunjuk;
    document.getElementById('btn-batal-klaim').href = `../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(item.id)}`;

    const formKlaim = document.getElementById('form-klaim');
    const submitBtn = document.getElementById('btn-submit-klaim');

    formKlaim.addEventListener('submit', async function (e) {
      e.preventDefault();
      const ciriRahasia = document.getElementById('ciri-rahasia').value.trim();
      const catatan = document.getElementById('catatan').value.trim();

      if (!ciriRahasia) {
        showFormError(formKlaim, 'Jawaban ciri rahasia wajib diisi.');
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Membuka ruang chat...';
      }

      try {
        const result = await api.chat.start(item.id, ciriRahasia, catatan);
        window.location.href = `../chat/chat.html?conv=${encodeURIComponent(result.conversation_id)}`;
      } catch (err) {
        if (err.status === 401) {
          alert(err.message || 'Silakan masuk kembali.');
          window.location.href = '../login/login.html';
          return;
        }
        showFormError(formKlaim, err.message || 'Gagal mengajukan klaim.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Ajukan Klaim & Hubungi Penemu';
        }
      }
    });
  });
})();
