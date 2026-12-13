// ==============================================================================
// Profile Page Manager (Murni terhubung ke Backend MySQL via LostnFoundAPI)
// ==============================================================================
(function () {
  'use strict';

  function statusBadgeInfo(status) {
    const s = String(status || 'Hilang').toLowerCase();
    if (s === 'dikembalikan') return { cls: 'badge-kembali', label: 'Dikembalikan (Selesai)' };
    if (s === 'diklaim') return { cls: 'badge-klaim', label: 'Sedang Diklaim' };
    if (s === 'ditemukan') return { cls: 'badge-ditemukan', label: 'Ditemukan' };
    return { cls: 'badge-hilang', label: 'Hilang (Aktif Dicari)' };
  }

  function claimBadgeInfo(convStatus, isLostReport) {
    const s = String(convStatus || 'Menunggu');
    if (s === 'Selesai') return { cls: 'badge-kembali', label: 'Selesai Dikembalikan' };
    if (s === 'Terverifikasi') return { cls: 'badge-ditemukan', label: isLostReport ? 'Dikonfirmasi Pemilik' : 'Klaim Disetujui' };
    return { cls: 'badge-klaim', label: isLostReport ? 'Info Penemuan Dikirim' : 'Menunggu Verifikasi Penemu' };
  }

  function buildStepper(status, tipe) {
    const { escapeHTML } = window.LostnFoundUtils;
    const s = String(status || 'Hilang').toLowerCase();
    const isLostType = String(tipe || s).toLowerCase() === 'hilang';
    const isReturned = s === 'dikembalikan';
    const isClaimed = s === 'diklaim';
    const isFound = s === 'ditemukan';

    const steps = isLostType
      ? ['Dilaporkan', 'Ditemukan', 'Verifikasi', 'Dikembalikan']
      : ['Dilaporkan', 'Klaim Masuk', 'Serah Terima', 'Dikembalikan'];

    let activeStep = 1;
    if (isReturned) {
      activeStep = 4;
    } else if (isLostType) {
      if (isFound) activeStep = 2;
      else if (isClaimed) activeStep = 3;
    } else if (isClaimed) {
      activeStep = 2;
    }

    return `
      <div class="status-stepper" aria-label="Alur Status Barang">
        ${steps.map(function (label, idx) {
          const stepNum = idx + 1;
          if (isReturned || stepNum < activeStep) {
            return `<div class="step-node completed"><span class="step-marker">✓</span><span>${escapeHTML(label)}</span></div>`;
          }
          if (stepNum === activeStep) {
            return `<div class="step-node current"><span class="step-marker">${stepNum}</span><span>${escapeHTML(label)}</span></div>`;
          }
          return `<div class="step-node"><span class="step-marker">${stepNum}</span><span>${escapeHTML(label)}</span></div>`;
        }).join('')}
      </div>
    `;
  }

  function updateStats(reports, myClaims) {
    const hilangAktif = reports.filter(function (r) { return r.status === 'Hilang'; }).length;
    const temuanCount = reports.filter(function (r) { return r.tipe === 'Ditemukan'; }).length;
    const kembaliCount = reports.filter(function (r) { return r.status === 'Dikembalikan'; }).length;
    const klaimCount = myClaims.length;

    const set = function (id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = String(val);
    };
    set('stat-hilang', hilangAktif);
    set('stat-ditemukan', temuanCount);
    set('stat-kembali', kembaliCount);
    set('stat-klaim', klaimCount);
    set('badge-count-laporan', reports.length);
    set('badge-count-klaim', klaimCount);
  }

  function renderReports(reports, chatCountsByLaporan) {
    const container = document.getElementById('profile-laporan-list');
    if (!container) return;

    const { escapeHTML, formatDate, formatKodeLaporan, resolveImgUrl } = window.LostnFoundUtils;

    if (!reports.length) {
      container.innerHTML = `
        <article class="item-report-card" style="text-align: center; padding: 2.5rem 1.5rem; align-items: center;">
          <h3 style="margin: 0; color: var(--brand-navy);">Belum Ada Laporan</h3>
          <p style="margin: 0; color: var(--text-muted); max-width: 440px;">
            Anda belum pernah membuat laporan barang hilang atau temuan dengan akun ini.
          </p>
          <a href="../laporan/laporan_pop_up/laporan_pop_up.html" class="btn btn-primary btn-sm">+ Lapor Barang Baru</a>
        </article>
      `;
      return;
    }

    container.innerHTML = reports.map(function (item) {
      const badge = statusBadgeInfo(item.status);
      const kode = formatKodeLaporan(item.id, item.tanggal);
      const thumb = resolveImgUrl(item.foto || item.img);
      const isReturned = String(item.status || '').toLowerCase() === 'dikembalikan';
      const chatCount = (chatCountsByLaporan && chatCountsByLaporan[item.id]) || 0;

      const secretHtml = item.ciri_rahasia ? `
        <div class="secret-trait-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="11" width="18" height="11" rx="2"></rect>
            <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
          </svg>
          <div>
            <strong>Ciri Rahasia Tercatat:</strong>
            ${escapeHTML(item.ciri_rahasia)}
          </div>
        </div>
      ` : '';

      const chatBtn = chatCount > 0
        ? `<a href="../chat/chat.html?laporan_id=${encodeURIComponent(item.id)}" class="btn btn-primary btn-sm">Chat Masuk (${chatCount})</a>`
        : '';

      const isLostItem = (item.tipe === 'Hilang');
      const foundBtn = (isLostItem && String(item.status || '').toLowerCase() === 'hilang')
        ? `<button type="button" class="btn btn-outline btn-sm" data-action="mark-found" data-id="${escapeHTML(item.id)}">Konfirmasi Ketemu</button>`
        : '';

      const actionStatusBtn = !isReturned
        ? `<button type="button" class="btn btn-outline btn-sm" data-action="mark-returned" data-id="${escapeHTML(item.id)}">Tandai Dikembalikan</button>`
        : '';

      return `
        <article class="item-report-card" data-report-id="${escapeHTML(item.id)}">
          <div class="card-top-row">
            <div class="card-main-meta">
              <div class="item-category-icon" style="overflow: hidden; padding: 0;">
                <img src="${escapeHTML(thumb)}" alt="${escapeHTML(item.nama)}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
              </div>
              <div class="card-title-group">
                <h3>${escapeHTML(item.nama)}</h3>
                <div class="card-meta-inline">
                  <span>${escapeHTML(item.lokasi)}</span>
                  <span>${escapeHTML(formatDate(item.tanggal))}</span>
                  <span>Kode: <strong>${escapeHTML(kode)}</strong></span>
                </div>
              </div>
            </div>
            <span class="badge ${badge.cls}">
              <span class="badge-dot"></span>
              ${escapeHTML(badge.label)}
            </span>
          </div>

          ${buildStepper(item.status, item.tipe)}
          ${secretHtml}

          <div class="card-actions-row">
            <span style="font-size: 0.86rem; color: var(--text-muted);">
              ${escapeHTML(item.penitipan ? 'Dititipkan di: ' + item.penitipan : (item.deskripsi || ''))}
            </span>
            <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
              ${chatBtn}
              <a href="../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(item.id)}" class="btn btn-outline btn-sm">Lihat Detail</a>
              ${foundBtn}
              ${actionStatusBtn}
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-report" data-id="${escapeHTML(item.id)}" data-name="${escapeHTML(item.nama)}">Hapus</button>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderClaims(claims) {
    const container = document.getElementById('profile-klaim-list');
    if (!container) return;

    const { escapeHTML } = window.LostnFoundUtils;

    if (!claims.length) {
      container.innerHTML = `
        <article class="item-report-card" style="text-align: center; padding: 2.5rem 1.5rem; align-items: center;">
          <h3 style="margin: 0; color: var(--brand-navy);">Belum Ada Klaim Barang</h3>
          <p style="margin: 0; color: var(--text-muted); max-width: 440px;">
            Anda belum mengajukan klaim kepemilikan pada barang temuan mana pun.
          </p>
          <a href="../laporan/laporan_page/laporan.html" class="btn btn-outline btn-sm">Cari di Daftar Barang</a>
        </article>
      `;
      return;
    }

    container.innerHTML = claims.map(function (c) {
      const isLostReport = (c.laporanTipe === 'Hilang');
      const badge = claimBadgeInfo(c.status, isLostReport);
      const roleLabel = isLostReport ? 'Pemilik' : 'Penemu/Pelapor';

      return `
        <article class="item-report-card">
          <div class="card-top-row">
            <div class="card-main-meta">
              <div class="item-category-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
              </div>
              <div class="card-title-group">
                <h3>${escapeHTML(c.itemTitle || 'Barang')}</h3>
                <div class="card-meta-inline">
                  <span>${roleLabel}: <strong>${escapeHTML(c.otherName || 'Civitas Kampus')}</strong></span>
                  <span>Lokasi: ${escapeHTML(c.itemLokasi || '-')}</span>
                  <span>Kode: <strong>${escapeHTML(c.itemCode || '-')}</strong></span>
                </div>
              </div>
            </div>
            <span class="badge ${badge.cls}">
              <span class="badge-dot"></span>
              ${escapeHTML(badge.label)}
            </span>
          </div>

          <div class="secret-trait-box">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <div>
              <strong>Pesan Terakhir:</strong>
              ${escapeHTML(c.lastMessage || 'Percakapan klaim telah dibuka.')}
            </div>
          </div>

          <div class="card-actions-row">
            <span style="font-size: 0.85rem; color: var(--text-muted);">
              Status barang: <strong>${escapeHTML(c.itemStatus || '-')}</strong>
            </span>
            <div style="display: flex; gap: 0.5rem;">
              <a href="../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(c.laporanId)}" class="btn btn-outline btn-sm">Detail Barang</a>
              <a href="../chat/chat.html?conv=${encodeURIComponent(c.id)}" class="btn btn-primary btn-sm">Buka Chat</a>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  let currentProfileUser = null;

  async function initProfile() {
    const api = window.LostnFoundAPI;
    let user = null;

    try {
      const authData = await api.auth.me();
      if (!authData.authenticated || !authData.user) return;
      user = authData.user;
      currentProfileUser = user;
    } catch (err) {
      const container = document.getElementById('profile-laporan-list');
      if (container) {
        container.innerHTML = `<article class="item-report-card"><p style="margin:0;color:#b91c1c;">${window.LostnFoundUtils.escapeHTML(err.message)}</p></article>`;
      }
      return;
    }

    try {
      const [reportsRes, chatRes] = await Promise.all([
        api.laporan.list({ pelapor_email: user.email }),
        api.chat.list()
      ]);

      const reports = Array.isArray(reportsRes.data) ? reportsRes.data : [];
      const conversations = Array.isArray(chatRes.data) ? chatRes.data : [];

      const chatCounts = {};
      conversations.forEach(function (c) {
        if (c.isOwner && c.laporanId) {
          chatCounts[c.laporanId] = (chatCounts[c.laporanId] || 0) + 1;
        }
      });

      const myClaims = conversations.filter(function (c) { return !c.isOwner; });

      updateStats(reports, myClaims);
      renderReports(reports, chatCounts);
      renderClaims(myClaims);
    } catch (err) {
      const container = document.getElementById('profile-laporan-list');
      if (container) {
        container.innerHTML = `<article class="item-report-card"><p style="margin:0;color:#b91c1c;">Gagal memuat data profil: ${window.LostnFoundUtils.escapeHTML(err.message)}</p></article>`;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    const listEl = document.getElementById('profile-laporan-list');
    if (listEl) {
      listEl.addEventListener('click', async function (e) {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;

        const action = btn.dataset.action;
        const id = btn.dataset.id;
        const { confirmAction, showToast } = window.LostnFoundUtils;

        if (action === 'mark-found') {
          const ok = await confirmAction({
            title: 'Konfirmasi Penemuan',
            message: 'Konfirmasi bahwa barang hilang ini telah ditemukan?',
            confirmText: 'Ya, Sudah Ketemu'
          });
          if (!ok) return;
          btn.disabled = true;
          btn.textContent = 'Memproses...';
          try {
            await window.LostnFoundAPI.status.update(id, 'Ditemukan');
            showToast('Barang dikonfirmasi telah ditemukan.', 'success');
            initProfile();
          } catch (err) {
            showToast(err.message || 'Gagal memperbarui status.', 'error');
            btn.disabled = false;
            btn.textContent = 'Konfirmasi Ketemu';
          }
        } else if (action === 'mark-returned') {
          const ok = await confirmAction({
            title: 'Tandai Dikembalikan',
            message: 'Tandai barang ini sudah berhasil dikembalikan ke pemiliknya?',
            confirmText: 'Ya, Dikembalikan'
          });
          if (!ok) return;
          btn.disabled = true;
          btn.textContent = 'Memproses...';
          try {
            await window.LostnFoundAPI.status.update(id, 'Dikembalikan');
            showToast('Barang berhasil ditandai dikembalikan.', 'success');
            initProfile();
          } catch (err) {
            showToast(err.message || 'Gagal memperbarui status.', 'error');
            btn.disabled = false;
            btn.textContent = 'Tandai Dikembalikan';
          }
        } else if (action === 'delete-report') {
          const name = btn.dataset.name || 'laporan ini';
          const ok = await confirmAction({
            title: 'Hapus Laporan',
            message: `Hapus laporan "${name}" secara permanen?`,
            confirmText: 'Ya, Hapus',
            danger: true
          });
          if (!ok) return;
          btn.disabled = true;
          btn.textContent = 'Menghapus...';
          try {
            await window.LostnFoundAPI.laporan.remove(id);
            showToast('Laporan berhasil dihapus.', 'success');
            initProfile();
          } catch (err) {
            showToast(err.message || 'Gagal menghapus laporan.', 'error');
            btn.disabled = false;
            btn.textContent = 'Hapus';
          }
        }
      });
    }

    const changePassForm = document.getElementById('change-password-form');
    const feedbackBox = document.getElementById('change-pass-feedback');
    const otpPanel = document.getElementById('profile-otp-reset-panel');
    const otpFeedbackBox = document.getElementById('profile-otp-feedback');
    const otpEmailEl = document.getElementById('profile-otp-email');
    const forgotTriggerBtn = document.getElementById('btn-profile-forgot-pass');
    const sendOtpBtn = document.getElementById('btn-profile-send-otp');
    const backToOldPassBtn = document.getElementById('btn-profile-back-pass');
    const otpResetForm = document.getElementById('profile-otp-reset-form');

    function showSettingsFeedback(boxEl, message, isError) {
      if (!boxEl) return;
      boxEl.textContent = message;
      boxEl.hidden = false;
      if (isError) {
        boxEl.style.background = '#fee2e2';
        boxEl.style.color = '#b91c1c';
        boxEl.style.border = '1px solid #fecaca';
      } else {
        boxEl.style.background = '#d1fae5';
        boxEl.style.color = '#065f46';
        boxEl.style.border = '1px solid #a7f3d0';
      }
    }

    let otpCooldownTimer = null;
    function startProfileOtpCooldown(seconds) {
      if (!sendOtpBtn) return;
      if (otpCooldownTimer) {
        clearInterval(otpCooldownTimer);
        otpCooldownTimer = null;
      }
      let remaining = Math.max(0, Number(seconds) || 0);
      function render() {
        if (remaining <= 0) {
          sendOtpBtn.disabled = false;
          sendOtpBtn.textContent = otpResetForm && !otpResetForm.hidden ? 'Kirim Ulang OTP' : 'Kirim Kode OTP ke Email';
          if (otpCooldownTimer) {
            clearInterval(otpCooldownTimer);
            otpCooldownTimer = null;
          }
        } else {
          sendOtpBtn.disabled = true;
          sendOtpBtn.textContent = `Kirim Ulang OTP (${remaining}d)`;
        }
      }
      render();
      if (remaining > 0) {
        otpCooldownTimer = setInterval(function () {
          remaining -= 1;
          render();
        }, 1000);
      }
    }

    if (changePassForm) {
      changePassForm.addEventListener('reset', function () {
        if (feedbackBox) feedbackBox.hidden = true;
      });
      changePassForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const oldPass = document.getElementById('change-old-pass')?.value || '';
        const newPass = document.getElementById('change-new-pass')?.value || '';
        const confirmPass = document.getElementById('change-confirm-pass')?.value || '';
        const saveBtn = document.getElementById('btn-save-password');

        if (!oldPass || !newPass || !confirmPass) {
          showSettingsFeedback(feedbackBox, 'Semua kolom kata sandi wajib diisi.', true);
          return;
        }
        if (newPass.length < 8) {
          showSettingsFeedback(feedbackBox, 'Kata sandi baru minimal 8 karakter.', true);
          return;
        }
        if (newPass !== confirmPass) {
          showSettingsFeedback(feedbackBox, 'Konfirmasi kata sandi baru tidak cocok.', true);
          return;
        }
        if (oldPass === newPass) {
          showSettingsFeedback(feedbackBox, 'Kata sandi baru harus berbeda dari kata sandi saat ini.', true);
          return;
        }

        if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.textContent = 'Menyimpan...';
        }
        try {
          const res = await window.LostnFoundAPI.auth.changePassword(oldPass, newPass, confirmPass);
          changePassForm.reset();
          showSettingsFeedback(feedbackBox, res.message || 'Kata sandi berhasil diperbarui.', false);
        } catch (err) {
          showSettingsFeedback(feedbackBox, err.message || 'Gagal memperbarui kata sandi.', true);
        } finally {
          if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.textContent = 'Simpan Kata Sandi';
          }
        }
      });
    }

    if (forgotTriggerBtn && otpPanel && changePassForm) {
      forgotTriggerBtn.addEventListener('click', function () {
        const activeUser = currentProfileUser || (window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null);
        const email = activeUser && activeUser.email ? activeUser.email : '';
        if (!email) {
          showSettingsFeedback(feedbackBox, 'Data email akun tidak ditemukan. Coba muat ulang halaman.', true);
          return;
        }
        changePassForm.hidden = true;
        otpPanel.hidden = false;
        if (otpEmailEl) otpEmailEl.textContent = email;
        if (otpFeedbackBox) otpFeedbackBox.hidden = true;
        if (otpResetForm) {
          otpResetForm.reset();
          otpResetForm.hidden = true;
        }
      });
    }

    if (backToOldPassBtn && otpPanel && changePassForm) {
      backToOldPassBtn.addEventListener('click', function () {
        otpPanel.hidden = true;
        changePassForm.hidden = false;
        if (otpFeedbackBox) otpFeedbackBox.hidden = true;
      });
    }

    if (sendOtpBtn) {
      sendOtpBtn.addEventListener('click', async function () {
        const activeUser = currentProfileUser || (window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null);
        const email = activeUser && activeUser.email ? activeUser.email : '';
        if (!email || sendOtpBtn.disabled) return;

        sendOtpBtn.disabled = true;
        sendOtpBtn.textContent = 'Mengirim OTP...';
        try {
          const res = await window.LostnFoundAPI.auth.forgotPassword(email);
          if (otpResetForm) otpResetForm.hidden = false;
          showSettingsFeedback(otpFeedbackBox, res.message || `Kode OTP dikirim ke ${email}.`, false);
          startProfileOtpCooldown(res.cooldown || 60);
          const otpInput = document.getElementById('profile-otp-code');
          if (otpInput) otpInput.focus();
        } catch (err) {
          showSettingsFeedback(otpFeedbackBox, err.message || 'Gagal mengirim OTP reset kata sandi.', true);
          const retryAfter = err && err.payload && err.payload.retryAfter ? err.payload.retryAfter : 0;
          if (retryAfter > 0) {
            if (otpResetForm) otpResetForm.hidden = false;
            startProfileOtpCooldown(retryAfter);
          } else {
            sendOtpBtn.disabled = false;
            sendOtpBtn.textContent = otpResetForm && !otpResetForm.hidden ? 'Kirim Ulang OTP' : 'Kirim Kode OTP ke Email';
          }
        }
      });
    }

    if (otpResetForm) {
      otpResetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const activeUser = currentProfileUser || (window.LostnFoundAuth ? window.LostnFoundAuth.getUser() : null);
        const email = activeUser && activeUser.email ? activeUser.email : '';
        const otpVal = (document.getElementById('profile-otp-code')?.value || '').replace(/\s+/g, '');
        const newPass = document.getElementById('profile-otp-new-pass')?.value || '';
        const confirmPass = document.getElementById('profile-otp-confirm-pass')?.value || '';
        const submitBtn = document.getElementById('btn-profile-otp-submit');

        if (!email) {
          showSettingsFeedback(otpFeedbackBox, 'Data email akun tidak ditemukan.', true);
          return;
        }
        if (!/^\d{6}$/.test(otpVal)) {
          showSettingsFeedback(otpFeedbackBox, 'Masukkan 6 digit angka kode OTP dari email Anda.', true);
          return;
        }
        if (newPass.length < 8) {
          showSettingsFeedback(otpFeedbackBox, 'Kata sandi baru minimal 8 karakter.', true);
          return;
        }
        if (newPass !== confirmPass) {
          showSettingsFeedback(otpFeedbackBox, 'Konfirmasi kata sandi baru tidak cocok.', true);
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Memproses...';
        }
        try {
          await window.LostnFoundAPI.auth.resetPassword(email, otpVal, newPass, confirmPass);
          if (otpCooldownTimer) {
            clearInterval(otpCooldownTimer);
            otpCooldownTimer = null;
          }
          otpResetForm.reset();
          otpResetForm.hidden = true;
          otpPanel.hidden = true;
          changePassForm.reset();
          changePassForm.hidden = false;
          showSettingsFeedback(feedbackBox, 'Kata sandi berhasil diperbarui melalui OTP email.', false);
        } catch (err) {
          showSettingsFeedback(otpFeedbackBox, err.message || 'Gagal mereset kata sandi.', true);
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Verifikasi OTP & Simpan Sandi';
          }
        }
      });
    }

    initProfile();
    window.addEventListener('lostnfound:modal-closed', initProfile);
  });
})();
