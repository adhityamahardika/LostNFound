// ==============================================================================
// Form Buat Laporan (Terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  const MAX_PHOTOS = 3;
  const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  const ALLOWED_PHOTO_TYPES = ['image/png', 'image/jpeg'];

  const form = document.getElementById('form-laporan');
  const statusEl = document.getElementById('form-status');
  const photoErrorEl = document.getElementById('foto-error');
  const photoInput = document.getElementById('foto-barang');
  const dropArea = document.getElementById('foto-drop-area');
  const uploadLabel = document.getElementById('upload-text-label');
  const previewGrid = document.getElementById('foto-preview-grid');
  const submitBtn = form ? form.querySelector('.btn-submit') : null;
  let selectedPhotos = [];

  function todayLocalISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function showStatus(message, isError) {
    statusEl.textContent = message;
    statusEl.classList.toggle('is-error', Boolean(isError));
    statusEl.hidden = false;
  }

  function showPhotoError(message) {
    photoErrorEl.textContent = message;
    photoErrorEl.hidden = !message;
  }

  function redirectToLogin() {
    if (window.self !== window.top) {
      window.top.location.href = '../../login/login.html';
    } else {
      window.location.href = '../../login/login.html';
    }
  }

  function switchTab(jenis) {
    const isNemu = jenis === 'nemu' || jenis === 'ditemukan';
    const btnHilang = document.getElementById('tab-hilang');
    const btnNemu = document.getElementById('tab-nemu');

    btnHilang.classList.toggle('active', !isNemu);
    btnNemu.classList.toggle('active', isNemu);
    btnHilang.setAttribute('aria-pressed', String(!isNemu));
    btnNemu.setAttribute('aria-pressed', String(isNemu));

    document.getElementById('tipe-laporan').value = isNemu ? 'Ditemukan' : 'Hilang';
    document.getElementById('field-penitipan').hidden = !isNemu;
    document.getElementById('penitipan').required = isNemu;
    document.getElementById('ciri-rahasia').required = isNemu;
  }

  function renderPhotoPreviews() {
    if (!previewGrid) return;
    const { escapeHTML } = window.LostnFoundUtils;

    if (selectedPhotos.length === 0) {
      previewGrid.hidden = true;
      previewGrid.innerHTML = '';
      if (dropArea) dropArea.hidden = false;
      if (uploadLabel) {
        uploadLabel.textContent = 'Klik untuk unggah foto barang (maks. 3 foto, PNG/JPG, maks. 2 MB/foto)';
      }
      return;
    }

    previewGrid.hidden = false;
    previewGrid.innerHTML = selectedPhotos.map(function (item, idx) {
      const mainTag = idx === 0 ? '<span class="foto-badge-main">Utama</span>' : '';
      return `
        <div class="foto-preview-item">
          <img src="${escapeHTML(item.dataUrl)}" alt="Pratinjau foto ${idx + 1}">
          ${mainTag}
          <button type="button" class="foto-remove-btn" data-remove-index="${idx}" aria-label="Hapus foto ${idx + 1}">&times;</button>
        </div>
      `;
    }).join('');

    if (dropArea) {
      dropArea.hidden = selectedPhotos.length >= MAX_PHOTOS;
    }
    if (uploadLabel) {
      uploadLabel.textContent = `Tambah foto lagi (${selectedPhotos.length}/${MAX_PHOTOS} terpasang, maks. 2 MB/foto)`;
    }
  }

  function readFileAsDataUrl(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('Foto tidak dapat dibaca. Coba pilih file lain.')); };
      reader.readAsDataURL(file);
    });
  }

  async function previewImage(event) {
    const files = Array.from(event.target.files || []);
    showPhotoError('');
    if (!files.length) return;

    const errors = [];
    for (let i = 0; i < files.length; i++) {
      if (selectedPhotos.length >= MAX_PHOTOS) {
        errors.push(`Maksimal ${MAX_PHOTOS} foto yang dapat diunggah.`);
        break;
      }
      const file = files[i];
      if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
        errors.push(`"${file.name}": format foto harus PNG atau JPG.`);
        continue;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        errors.push(`"${file.name}": ukuran foto maksimal 2 MB.`);
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        selectedPhotos.push({ file: file, dataUrl: dataUrl });
      } catch (err) {
        errors.push(err.message || 'Foto gagal dibaca.');
      }
    }

    photoInput.value = '';
    renderPhotoPreviews();
    if (errors.length) {
      showPhotoError(errors[0]);
    }
  }

  let toastTimer = null;
  function showToast(message) {
    let toast = document.getElementById('toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.innerHTML = '<span class="toast-icon" aria-hidden="true">&#10003;</span><span class="toast-text"></span>';
    toast.querySelector('.toast-text').textContent = message;

    toast.classList.remove('show');
    void toast.offsetWidth;
    toast.classList.add('show');

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 4500);
  }

  function resetForm() {
    const activeTipe = document.getElementById('tipe-laporan')
      ? document.getElementById('tipe-laporan').value
      : 'Hilang';
    form.reset();
    switchTab(activeTipe === 'Ditemukan' ? 'nemu' : 'hilang');
    selectedPhotos = [];
    photoInput.value = '';
    renderPhotoPreviews();
    showPhotoError('');
    statusEl.hidden = true;

    const lain = document.getElementById('lokasi-lain');
    if (lain) { lain.hidden = true; lain.required = false; lain.value = ''; }
  }

  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      statusEl.hidden = true;
      if (submitBtn.disabled) return;

      const value = function (id) { return document.getElementById(id).value.trim(); };
      const tipe = value('tipe-laporan');
      const namaBarang = value('nama-barang');
      const jenis = value('jenis-barang');
      const tanggal = value('tanggal');
      const lokasi = value('lokasi') === 'Lainnya' ? value('lokasi-lain') : value('lokasi');
      const deskripsi = value('deskripsi');
      const ciriRahasia = value('ciri-rahasia');
      const penitipan = value('penitipan');

      if (!namaBarang || !lokasi || !deskripsi) {
        showStatus('Nama barang, lokasi, dan deskripsi tidak boleh hanya berisi spasi.', true);
        return;
      }
      if (tipe === 'Ditemukan' && (!ciriRahasia || !penitipan)) {
        showStatus('Laporan barang temuan wajib mengisi lokasi penitipan dan ciri rahasia.', true);
        return;
      }
      if (tanggal > todayLocalISO()) {
        showStatus('Tanggal kejadian tidak boleh di masa depan.', true);
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Mengirim...';

      const formData = new FormData();
      formData.append('tipe', tipe);
      formData.append('nama_barang', namaBarang);
      formData.append('jenis_barang', jenis);
      formData.append('tanggal', tanggal);
      formData.append('lokasi', lokasi);
      formData.append('deskripsi', deskripsi);
      formData.append('penitipan', penitipan);
      formData.append('ciri_rahasia', ciriRahasia);

      selectedPhotos.forEach(function (entry) {
        formData.append('fotos[]', entry.file);
      });

      try {
        await window.LostnFoundAPI.laporan.create(formData);
        resetForm();
        showToast('Laporan berhasil dikirim dan tersimpan di database!');
        if (window.self !== window.top) {
          setTimeout(function () {
            window.parent.postMessage({ type: 'lostnfound:laporan-created' }, '*');
          }, 1100);
        }
      } catch (err) {
        if (err.status === 401) {
          await window.LostnFoundUtils.showNotice({
            title: 'Sesi Berakhir',
            message: err.message || 'Sesi login berakhir, silakan masuk kembali.',
            confirmText: 'Masuk'
          });
          redirectToLogin();
          return;
        }
        showStatus(err.message || 'Laporan gagal disimpan.', true);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kirim Laporan';
      }
    });
  }

  document.getElementById('tab-hilang').addEventListener('click', function () { switchTab('hilang'); });
  document.getElementById('tab-nemu').addEventListener('click', function () { switchTab('nemu'); });
  photoInput.addEventListener('change', previewImage);
  if (previewGrid) {
    previewGrid.addEventListener('click', function (e) {
      const btn = e.target.closest('.foto-remove-btn[data-remove-index]');
      if (!btn) return;
      const idx = Number(btn.dataset.removeIndex);
      if (!Number.isNaN(idx) && idx >= 0 && idx < selectedPhotos.length) {
        selectedPhotos.splice(idx, 1);
        showPhotoError('');
        renderPhotoPreviews();
      }
    });
  }
  document.getElementById('tanggal').max = todayLocalISO();

  const lokasiSelect = document.getElementById('lokasi');
  const lokasiLain = document.getElementById('lokasi-lain');
  lokasiSelect.addEventListener('change', function () {
    const isLain = lokasiSelect.value === 'Lainnya';
    lokasiLain.hidden = !isLain;
    lokasiLain.required = isLain;
    if (isLain) lokasiLain.focus(); else lokasiLain.value = '';
  });

  const params = new URLSearchParams(window.location.search);
  const tipeParam = params.get('tipe');
  if (tipeParam) switchTab(tipeParam);

  document.addEventListener('DOMContentLoaded', async function () {
    if (params.get('popup') === '1' || window.self !== window.top) {
      const nav = document.querySelector('.navbar');
      if (nav) nav.style.display = 'none';
    }

    try {
      const authData = await window.LostnFoundAPI.auth.me();
      if (!authData.authenticated || !authData.user) {
        await window.LostnFoundUtils.showNotice({
          title: 'Perlu Masuk Akun',
          message: 'Silakan masuk terlebih dahulu sebelum membuat laporan.',
          confirmText: 'Masuk Sekarang'
        });
        redirectToLogin();
      }
    } catch (_) {
      if (!window.LostnFoundAuth || !window.LostnFoundAuth.getUser()) {
        await window.LostnFoundUtils.showNotice({
          title: 'Perlu Masuk Akun',
          message: 'Silakan masuk terlebih dahulu sebelum membuat laporan.',
          confirmText: 'Masuk Sekarang'
        });
        redirectToLogin();
      }
    }
  });
})();
