// ==============================================================================
// Form Buat Laporan (Terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
  const ALLOWED_PHOTO_TYPES = ['image/png', 'image/jpeg'];

  const form = document.getElementById('form-laporan');
  const statusEl = document.getElementById('form-status');
  const photoErrorEl = document.getElementById('foto-error');
  const photoInput = document.getElementById('foto-barang');
  const preview = document.getElementById('preview-foto');
  const submitBtn = form ? form.querySelector('.btn-submit') : null;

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

  function previewImage(event) {
    const file = event.target.files[0];
    showPhotoError('');

    const reset = function () {
      preview.hidden = true;
      preview.removeAttribute('src');
      photoInput.value = '';
    };

    if (!file) { reset(); return; }
    if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
      showPhotoError('Format foto harus PNG atau JPG.');
      reset();
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      showPhotoError('Ukuran foto maksimal 2 MB.');
      reset();
      return;
    }

    const reader = new FileReader();
    reader.onload = function () {
      preview.src = reader.result;
      preview.hidden = false;
    };
    reader.onerror = function () {
      showPhotoError('Foto tidak dapat dibaca. Coba pilih file lain.');
      reset();
    };
    reader.readAsDataURL(file);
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
    form.reset();
    preview.hidden = true;
    preview.removeAttribute('src');
    photoInput.value = '';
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

      if (photoInput.files && photoInput.files[0]) {
        formData.append('foto', photoInput.files[0]);
      }

      try {
        await window.LostnFoundAPI.laporan.create(formData);
        resetForm();
        showToast('Laporan berhasil dikirim dan tersimpan di database!');
      } catch (err) {
        if (err.status === 401) {
          alert(err.message || 'Sesi login berakhir, silakan masuk kembali.');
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
        alert('Silakan masuk (login) terlebih dahulu sebelum membuat laporan.');
        redirectToLogin();
      }
    } catch (_) {
      if (!window.LostnFoundAuth || !window.LostnFoundAuth.getUser()) {
        alert('Silakan masuk (login) terlebih dahulu sebelum membuat laporan.');
        redirectToLogin();
      }
    }
  });
})();
