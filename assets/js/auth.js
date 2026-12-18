/**
 * LostnFound - Auth & Session Manager (Murni terhubung ke Backend PHP Session)
 * Mengelola sinkronisasi sesi $_SESSION, Navbar, Pop-up Lapor, & Notifikasi Chat.
 */
(function (global) {
  'use strict';

  const CACHE_KEY = 'lostnfound_user';
  const LEGACY_CACHE_KEY = 'lostnfound_demo_user';
  const CHAT_PATH_FROM_ROOT = 'views/chat/index.php';

  function utils() {
    return global.LostnFoundUtils;
  }

  function api() {
    return global.LostnFoundAPI;
  }

  /**
   * Validasi email kampus: format valid DAN mengandung '@student' atau '@kampus.ac.id'.
   */
  function isValidCampusEmail(value) {
    const email = String(value || '').trim().toLowerCase();
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      && (email.includes('@student') || email.includes('@kampus.ac.id'));
  }

  function getPaths() {
    const rawPath = window.location.pathname.replace(/\\/g, '/');
    const root = utils() ? utils().getFrontendRoot() : '';

    return {
      root: root,
      home: root + 'index.php',
      login: root + 'views/auth/login.php',
      profile: root + 'views/profile/index.php',
      admin: root + 'views/admin/index.php',
      lapor: root + 'views/laporan/form.php',
      daftarBarang: root + 'views/laporan/index.php',
      chat: root + CHAT_PATH_FROM_ROOT,
      isLogin: rawPath.includes('/auth/login'),
      isProfile: rawPath.includes('/profile/'),
      isAdmin: rawPath.includes('/admin/'),
      isChat: rawPath.includes('/chat/')
    };
  }

  function getUser() {
    try {
      const data = localStorage.getItem(CACHE_KEY);
      return data ? JSON.parse(data) : null;
    } catch (_) {
      return null;
    }
  }

  function setUser(user) {
    try {
      localStorage.removeItem(LEGACY_CACHE_KEY);
      if (user) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(CACHE_KEY);
      }
    } catch (_) {}
  }

  function removeUser() {
    try {
      localStorage.removeItem(CACHE_KEY);
      localStorage.removeItem(LEGACY_CACHE_KEY);
    } catch (_) {}
  }

  function isAdminUser(user) {
    return Boolean(user && user.accessRole === 'admin');
  }

  function homeFor(user, paths) {
    return isAdminUser(user) ? paths.admin : paths.profile;
  }

  function showAuthFeedback(form, message, isError) {
    if (!form) return;
    let box = form.querySelector('.auth-feedback-box');
    if (!box) {
      box = document.createElement('div');
      box.className = 'auth-feedback-box';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'padding:0.75rem 1rem;border-radius:10px;font-size:0.875rem;font-weight:600;margin-bottom:1rem;';
      form.prepend(box);
    }
    box.textContent = message;
    if (isError) {
      box.style.background = '#fee2e2';
      box.style.color = '#b91c1c';
      box.style.border = '1px solid #fecaca';
    } else {
      box.style.background = '#d1fae5';
      box.style.color = '#065f46';
      box.style.border = '1px solid #a7f3d0';
    }
  }

  async function performLogout(paths) {
    try {
      await api().auth.logout();
    } catch (_) {
      // Tetap bersihkan cache lokal meski server tidak merespon
    }
    removeUser();
    if (paths.isProfile || paths.isAdmin || paths.isChat) {
      window.location.href = paths.home;
    } else {
      updateNavbar();
    }
  }

  function updateNavbar() {
    const user = getUser();
    const paths = getPaths();
    const navActions = document.querySelector('.nav-actions');
    if (!navActions) return;

    const esc = utils() ? utils().escapeHTML : function (v) { return String(v); };

    const chatButtonHTML = `
      <a href="${paths.chat}" class="btn-nav-chat" id="btn-navbar-chat" aria-label="Buka Pesan Chat" title="Chat">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
        <span class="chat-notif-dot" id="chat-notif-badge" hidden></span>
      </a>
    `;

    if (user) {
      const onOwnPage = isAdminUser(user) ? paths.isAdmin : paths.isProfile;

      if (onOwnPage) {
        navActions.innerHTML = `
          ${chatButtonHTML}
          <button type="button" class="btn-nav-action btn-nav-outline" id="btn-nav-logout" title="Keluar Akun">
            Keluar
          </button>
        `;
      } else {
        const label = isAdminUser(user) ? 'Dashboard Admin' : 'Profil Saya';
        navActions.innerHTML = `
          ${chatButtonHTML}
          <a class="nav-user-badge" href="${homeFor(user, paths)}" title="Buka ${label}">
            <span class="nav-user-avatar">${esc(user.initials || 'US')}</span>
            <span class="nav-user-label">${label}</span>
          </a>
          <button type="button" class="btn-nav-action btn-nav-outline" id="btn-nav-logout" title="Keluar Akun">
            Keluar
          </button>
        `;
      }

      const logoutBtn = document.getElementById('btn-nav-logout');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', function (e) {
          e.preventDefault();
          performLogout(paths);
        });
      }
    } else {
      navActions.innerHTML = `
        ${chatButtonHTML}
        <a class="btn-nav-action" href="${paths.login}">Masuk</a>
      `;
    }
  }

  function populateProfileHeader(user) {
    if (!user) return;
    const esc = utils() ? utils().escapeHTML : function (v) { return String(v); };

    const avatarEl = document.querySelector('.profile-avatar');
    if (avatarEl) avatarEl.textContent = user.initials || 'US';

    const h1El = document.querySelector('.user-meta-details h1');
    if (h1El) {
      h1El.innerHTML = '';
      h1El.appendChild(document.createTextNode(user.name || 'Pengguna'));
      const showRoleBadge = user.accessRole === 'admin' || user.accessRole === 'petugas';
      if (showRoleBadge && user.role) {
        h1El.appendChild(document.createTextNode(' '));
        const badge = document.createElement('span');
        badge.className = 'badge badge-role';
        badge.textContent = user.role;
        h1El.appendChild(badge);
      }
    }

    const acadEl = document.querySelector('.user-academic-line');
    if (acadEl) {
      acadEl.textContent = user.emailVerified ? 'Akun Email Kampus Terverifikasi' : 'Civitas Kampus';
    }

    const pills = document.querySelectorAll('.user-contacts-line .contact-pill');
    if (pills[0]) {
      const svg = pills[0].querySelector('svg');
      pills[0].textContent = ' ' + (user.email || '-');
      if (svg) pills[0].prepend(svg);
    }
    if (pills[1]) {
      const svg = pills[1].querySelector('svg');
      const phoneLabel = user.phone ? `${user.phone} (Privat)` : 'Belum diisi (Privat)';
      pills[1].textContent = ' ' + phoneLabel;
      if (svg) pills[1].prepend(svg);
    }
  }

  function setupLoginPage() {
    const paths = getPaths();
    if (!paths.isLogin) return;

    const loginPanel = document.getElementById('login-panel');
    const forgotPanel = document.getElementById('forgot-panel');
    const forgotTrigger = document.getElementById('btn-forgot-password');
    const forgotEmailForm = document.getElementById('forgot-email-form');
    const forgotResetForm = document.getElementById('forgot-reset-form');
    const forgotTargetEl = document.getElementById('forgot-target-email');
    const forgotOtpInput = document.getElementById('forgot-otp');
    const resendForgotBtn = document.getElementById('btn-resend-forgot-otp');
    const backToLoginBtns = [
      document.getElementById('btn-back-to-login-1'),
      document.getElementById('btn-back-to-login-2')
    ];

    const masukForm = document.getElementById('login-form') || document.querySelector('#content-masuk form');
    const daftarForm = document.getElementById('register-form') || document.querySelector('#content-daftar form');
    const otpForm = document.getElementById('otp-verify-form');
    const otpTargetEl = document.getElementById('otp-target-email');
    const otpInputEl = document.getElementById('reg-otp');
    const resendBtn = document.getElementById('btn-resend-otp');
    const changeEmailBtn = document.getElementById('btn-change-reg-email');

    function createCooldownController(btn, defaultLabel) {
      let timerId = null;
      return {
        start: function (seconds) {
          if (!btn) return;
          if (timerId) {
            clearInterval(timerId);
            timerId = null;
          }
          let remaining = Math.max(0, Number(seconds) || 0);
          function render() {
            if (remaining <= 0) {
              btn.disabled = false;
              btn.textContent = defaultLabel;
              if (timerId) {
                clearInterval(timerId);
                timerId = null;
              }
            } else {
              btn.disabled = true;
              btn.textContent = `${defaultLabel} (${remaining}d)`;
            }
          }
          render();
          if (remaining > 0) {
            timerId = setInterval(function () {
              remaining -= 1;
              render();
            }, 1000);
          }
        },
        stop: function () {
          if (timerId) {
            clearInterval(timerId);
            timerId = null;
          }
          if (btn) {
            btn.disabled = false;
            btn.textContent = defaultLabel;
          }
        }
      };
    }

    let pendingEmail = '';
    let pendingForgotEmail = '';
    const registerCooldown = createCooldownController(resendBtn, 'Kirim Ulang OTP');
    const forgotCooldown = createCooldownController(resendForgotBtn, 'Kirim Ulang OTP');

    function openForgotPanel() {
      if (!loginPanel || !forgotPanel) return;
      loginPanel.hidden = true;
      forgotPanel.hidden = false;
      if (forgotEmailForm) forgotEmailForm.hidden = false;
      if (forgotResetForm) forgotResetForm.hidden = true;
      const loginIdVal = (document.getElementById('login-id')?.value || '').trim();
      const forgotEmailEl = document.getElementById('forgot-email');
      if (forgotEmailEl && loginIdVal.includes('@')) {
        forgotEmailEl.value = loginIdVal;
      }
      if (forgotEmailEl) forgotEmailEl.focus();
    }

    function returnToLoginPanel(prefillEmail, successMsg) {
      if (!loginPanel || !forgotPanel) return;
      forgotCooldown.stop();
      forgotPanel.hidden = true;
      loginPanel.hidden = false;
      if (forgotEmailForm) forgotEmailForm.reset();
      if (forgotResetForm) forgotResetForm.reset();
      const loginIdEl = document.getElementById('login-id');
      const loginPassEl = document.getElementById('login-password');
      if (loginIdEl && prefillEmail) loginIdEl.value = prefillEmail;
      if (loginPassEl) loginPassEl.value = '';
      if (successMsg && masukForm) {
        showAuthFeedback(masukForm, successMsg, false);
      }
    }

    if (forgotTrigger) {
      forgotTrigger.addEventListener('click', function (e) {
        e.preventDefault();
        openForgotPanel();
      });
    }

    backToLoginBtns.forEach(function (btn) {
      if (btn) {
        btn.addEventListener('click', function () {
          returnToLoginPanel('', '');
        });
      }
    });

    if (forgotEmailForm) {
      forgotEmailForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const emailEl = document.getElementById('forgot-email');
        const emailVal = (emailEl ? emailEl.value : '').trim().toLowerCase();
        const submitBtn = forgotEmailForm.querySelector('button[type="submit"]');

        if (!isValidCampusEmail(emailVal)) {
          showAuthFeedback(forgotEmailForm, 'Gunakan email kampus yang valid (mengandung @student atau @kampus.ac.id).', true);
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Mengirim OTP...';
        }

        try {
          const data = await api().auth.forgotPassword(emailVal);
          pendingForgotEmail = data.email || emailVal;
          if (forgotResetForm) {
            forgotEmailForm.hidden = true;
            forgotResetForm.hidden = false;
            if (forgotTargetEl) forgotTargetEl.textContent = pendingForgotEmail;
            if (forgotOtpInput) {
              forgotOtpInput.value = '';
              forgotOtpInput.focus();
            }
            showAuthFeedback(forgotResetForm, data.message || `Kode OTP dikirim ke ${pendingForgotEmail}.`, false);
            forgotCooldown.start(data.cooldown || 60);
          }
        } catch (err) {
          showAuthFeedback(forgotEmailForm, err.message || 'Gagal mengirim OTP reset kata sandi.', true);
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Kirim Kode OTP Reset';
          }
        }
      });
    }

    if (forgotResetForm) {
      forgotResetForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const otpVal = (forgotOtpInput ? forgotOtpInput.value : '').replace(/\s+/g, '');
        const newPass = document.getElementById('forgot-new-pass')?.value || '';
        const confirmPass = document.getElementById('forgot-confirm-pass')?.value || '';
        const submitBtn = forgotResetForm.querySelector('button[type="submit"]');

        if (!pendingForgotEmail) {
          showAuthFeedback(forgotResetForm, 'Sesi email tidak ditemukan. Silakan ulangi dari langkah awal.', true);
          return;
        }
        if (!/^\d{6}$/.test(otpVal)) {
          showAuthFeedback(forgotResetForm, 'Masukkan 6 digit angka kode OTP dari emailmu.', true);
          return;
        }
        if (newPass.length < 8) {
          showAuthFeedback(forgotResetForm, 'Kata sandi baru minimal 8 karakter.', true);
          return;
        }
        if (newPass !== confirmPass) {
          showAuthFeedback(forgotResetForm, 'Konfirmasi kata sandi baru tidak cocok.', true);
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Menyimpan...';
        }

        try {
          const data = await api().auth.resetPassword(pendingForgotEmail, otpVal, newPass, confirmPass);
          const resetEmail = pendingForgotEmail;
          pendingForgotEmail = '';
          returnToLoginPanel(resetEmail, data.message || 'Kata sandi berhasil direset. Silakan masuk dengan kata sandi baru.');
        } catch (err) {
          showAuthFeedback(forgotResetForm, err.message || 'Gagal mereset kata sandi.', true);
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Simpan Kata Sandi Baru';
          }
        }
      });
    }

    if (resendForgotBtn) {
      resendForgotBtn.addEventListener('click', async function () {
        if (!pendingForgotEmail || resendForgotBtn.disabled) return;
        resendForgotBtn.disabled = true;
        resendForgotBtn.textContent = 'Mengirim ulang...';
        try {
          const data = await api().auth.forgotPassword(pendingForgotEmail);
          showAuthFeedback(forgotResetForm, data.message || `Kode OTP baru dikirim ke ${pendingForgotEmail}.`, false);
          forgotCooldown.start(data.cooldown || 60);
        } catch (err) {
          showAuthFeedback(forgotResetForm, err.message || 'Gagal mengirim ulang OTP.', true);
          const retryAfter = err && err.payload && err.payload.retryAfter ? err.payload.retryAfter : 0;
          if (retryAfter > 0) {
            forgotCooldown.start(retryAfter);
          } else {
            resendForgotBtn.disabled = false;
            resendForgotBtn.textContent = 'Kirim Ulang OTP';
          }
        }
      });
    }

    if (masukForm) {
      masukForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const idInput = document.getElementById('login-id');
        const passInput = document.getElementById('login-password');
        const submitBtn = masukForm.querySelector('button[type="submit"]');
        const identifier = idInput ? idInput.value.trim() : '';
        const password = passInput ? passInput.value : '';

        if (!identifier || !password) {
          showAuthFeedback(masukForm, 'Email kampus dan kata sandi wajib diisi.', true);
          return;
        }

        // Validasi email kampus hanya bila input berupa email (mengandung '@').
        // Username (tanpa '@') tetap diizinkan untuk login.
        if (identifier.includes('@') && !isValidCampusEmail(identifier)) {
          showAuthFeedback(masukForm, 'Gunakan email kampus yang valid (mengandung @student atau @kampus.ac.id).', true);
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Memproses...';
        }

        try {
          const data = await api().auth.login(identifier, password);
          setUser(data.user);
          window.location.href = homeFor(data.user, paths);
        } catch (err) {
          showAuthFeedback(masukForm, err.message || 'Gagal masuk. Periksa kembali akun atau server backend.', true);
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Masuk';
          }
        }
      });
    }

    if (daftarForm) {
      daftarForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const namaVal = (document.getElementById('reg-nama')?.value || '').trim();
        const emailVal = (document.getElementById('reg-email')?.value || '').trim().toLowerCase();
        const passVal = document.getElementById('reg-pass')?.value || '';
        const phoneVal = (document.getElementById('reg-phone')?.value || '').trim();
        const submitBtn = daftarForm.querySelector('button[type="submit"]');

        if (!namaVal || !emailVal || !passVal) {
          showAuthFeedback(daftarForm, 'Nama lengkap, email kampus, dan kata sandi wajib diisi.', true);
          return;
        }

        if (!isValidCampusEmail(emailVal)) {
          showAuthFeedback(daftarForm, 'Gunakan email kampus yang valid (mengandung @student atau @kampus.ac.id).', true);
          return;
        }

        if (passVal.length < 8) {
          showAuthFeedback(daftarForm, 'Kata sandi minimal 8 karakter.', true);
          return;
        }

        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Mengirim OTP...';
        }

        try {
          const data = await api().auth.sendOtp({
            nama: namaVal,
            email: emailVal,
            password: passVal,
            phone: phoneVal
          });
          pendingEmail = data.email || emailVal;
          if (otpForm) {
            daftarForm.hidden = true;
            otpForm.hidden = false;
            if (otpTargetEl) otpTargetEl.textContent = pendingEmail;
            if (otpInputEl) {
              otpInputEl.value = '';
              otpInputEl.focus();
            }
            showAuthFeedback(otpForm, data.message || `Kode OTP dikirim ke ${pendingEmail}.`, false);
            registerCooldown.start(data.cooldown || 60);
          }
        } catch (err) {
          showAuthFeedback(daftarForm, err.message || 'Gagal mengirim OTP. Periksa konfigurasi SMTP atau koneksi backend.', true);
        } finally {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Kirim Kode OTP';
          }
        }
      });
    }

    if (otpForm) {
      otpForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const otpVal = (otpInputEl ? otpInputEl.value : '').replace(/\s+/g, '');
        const verifyBtn = otpForm.querySelector('button[type="submit"]');

        if (!pendingEmail) {
          showAuthFeedback(otpForm, 'Sesi email pendaftaran tidak ditemukan. Silakan isi ulang formulir daftar.', true);
          return;
        }

        if (!/^\d{6}$/.test(otpVal)) {
          showAuthFeedback(otpForm, 'Masukkan 6 digit angka kode OTP dari email kampusmu.', true);
          return;
        }

        if (verifyBtn) {
          verifyBtn.disabled = true;
          verifyBtn.textContent = 'Memverifikasi...';
        }

        try {
          const data = await api().auth.verifyOtp(pendingEmail, otpVal);
          registerCooldown.stop();
          setUser(data.user);
          window.location.href = paths.profile;
        } catch (err) {
          showAuthFeedback(otpForm, err.message || 'Kode OTP tidak valid.', true);
          if (verifyBtn) {
            verifyBtn.disabled = false;
            verifyBtn.textContent = 'Verifikasi & Aktifkan Akun';
          }
        }
      });
    }

    if (resendBtn) {
      resendBtn.addEventListener('click', async function () {
        if (!pendingEmail || resendBtn.disabled) return;
        resendBtn.disabled = true;
        resendBtn.textContent = 'Mengirim ulang...';
        try {
          const data = await api().auth.resendOtp(pendingEmail);
          showAuthFeedback(otpForm, data.message || `Kode OTP baru telah dikirim ke ${pendingEmail}.`, false);
          registerCooldown.start(data.cooldown || 60);
        } catch (err) {
          showAuthFeedback(otpForm, err.message || 'Gagal mengirim ulang OTP.', true);
          const retryAfter = err && err.payload && err.payload.retryAfter ? err.payload.retryAfter : 0;
          if (retryAfter > 0) {
            registerCooldown.start(retryAfter);
          } else {
            resendBtn.disabled = false;
            resendBtn.textContent = 'Kirim Ulang OTP';
          }
        }
      });
    }

    if (changeEmailBtn && daftarForm && otpForm) {
      changeEmailBtn.addEventListener('click', function () {
        registerCooldown.stop();
        otpForm.hidden = true;
        daftarForm.hidden = false;
        if (otpInputEl) otpInputEl.value = '';
      });
    }
  }

  async function refreshUnreadChatBadge() {
    const badge = document.getElementById('chat-notif-badge');
    const chatBtn = document.getElementById('btn-navbar-chat');
    if (!badge) return;

    if (!getUser()) {
      badge.hidden = true;
      return;
    }

    try {
      const data = await api().chat.unreadCount();
      const count = Number((data && data.unread) || 0);
      badge.hidden = count <= 0;
      if (chatBtn) {
        chatBtn.title = count > 0 ? `Chat (${count} pesan baru)` : 'Chat';
      }
    } catch (_) {
      badge.hidden = true;
    }
  }

  async function syncSessionWithBackend() {
    const paths = getPaths();
    try {
      const data = await api().auth.me();
      if (data.authenticated && data.user) {
        setUser(data.user);
        updateNavbar();
        refreshUnreadChatBadge();
        window.dispatchEvent(new CustomEvent('lostnfound:auth-synced', { detail: data.user }));
        if (paths.isProfile) {
          if (isAdminUser(data.user)) {
            window.location.replace(paths.admin);
            return;
          }
          populateProfileHeader(data.user);
        } else if (paths.isAdmin && !isAdminUser(data.user)) {
          window.location.replace(paths.profile);
        }
      } else {
        if (getUser()) {
          removeUser();
          updateNavbar();
        }
        if (paths.isProfile || paths.isAdmin || paths.isChat) {
          window.location.replace(paths.login);
        }
      }
    } catch (_) {
      // Server backend tidak aktif / error jaringan
      if (paths.isAdmin && !isAdminUser(getUser())) {
        window.location.replace(paths.login);
      } else if (paths.isProfile && getUser()) {
        populateProfileHeader(getUser());
      }
    }
  }

  function setupLaporPopupModal() {
    if (window.location.pathname.includes('/laporan/form.php')) return;

    const style = document.createElement('style');
    style.textContent = `
      .lapor-modal-overlay {
        position: fixed;
        inset: 0;
        background: rgba(26, 26, 64, 0.55);
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        opacity: 0;
        visibility: hidden;
        transition: opacity 0.22s ease, visibility 0.22s ease;
        padding: 1rem;
      }
      .lapor-modal-overlay.is-open { opacity: 1; visibility: visible; }
      .lapor-modal-box {
        position: relative;
        width: min(680px, 100%);
        height: min(88vh, 780px);
        background: #ffffff;
        border-radius: 16px;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.22);
        overflow: hidden;
        transform: translateY(16px) scale(0.98);
        transition: transform 0.22s ease;
      }
      .lapor-modal-overlay.is-open .lapor-modal-box { transform: translateY(0) scale(1); }
      .lapor-modal-close {
        position: absolute;
        top: 14px;
        right: 16px;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        border: 1px solid #d0e4e8;
        background: #ffffff;
        color: #202050;
        font-size: 1.3rem;
        font-weight: 700;
        line-height: 1;
        cursor: pointer;
        display: grid;
        place-items: center;
        z-index: 10;
        box-shadow: 0 2px 8px rgba(0,0,0,0.08);
      }
      .lapor-modal-iframe { width: 100%; height: 100%; border: none; display: block; }
    `;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.className = 'lapor-modal-overlay';
    overlay.innerHTML = `
      <div class="lapor-modal-box">
        <button type="button" class="lapor-modal-close" aria-label="Tutup pop-up">&times;</button>
        <iframe class="lapor-modal-iframe" id="lapor-iframe" title="Form Buat Laporan"></iframe>
      </div>
    `;
    document.body.appendChild(overlay);

    const iframe = overlay.querySelector('#lapor-iframe');
    const closeBtn = overlay.querySelector('.lapor-modal-close');
    const paths = getPaths();

    function isLaporFormLink(link) {
      if (!link) return false;
      const rawHref = (link.getAttribute('href') || '').trim();
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) {
        return false;
      }
      try {
        const resolved = new URL(link.href, window.location.href);
        return resolved.origin === window.location.origin
          && /\/laporan\/form\.php$/i.test(resolved.pathname);
      } catch (_) {
        return false;
      }
    }

    function openLaporModal(url) {
      const modalUrl = new URL(url, window.location.href);
      modalUrl.searchParams.set('popup', '1');
      iframe.src = modalUrl.toString();
      overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }

    function closeLaporModal() {
      overlay.classList.remove('is-open');
      document.body.style.overflow = '';
      setTimeout(function () {
        if (!overlay.classList.contains('is-open')) {
          iframe.src = 'about:blank';
        }
      }, 220);
      window.dispatchEvent(new CustomEvent('lostnfound:modal-closed'));
    }

    document.addEventListener('click', async function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }
      const link = e.target.closest('a[href]');
      if (!isLaporFormLink(link) || link.target === '_blank') return;
      e.preventDefault();

      if (!getUser()) {
        const u = utils();
        const goLogin = u && typeof u.confirmAction === 'function'
          ? await u.confirmAction({
              title: 'Perlu Masuk Akun',
              message: 'Silakan masuk terlebih dahulu sebelum membuat laporan.',
              confirmText: 'Masuk Sekarang',
              cancelText: 'Batal'
            })
          : true;
        if (goLogin) window.location.href = paths.login;
        return;
      }

      openLaporModal(link.href);
    });

    window.addEventListener('message', function (e) {
      if (e.source === iframe.contentWindow && e.data && e.data.type === 'lostnfound:laporan-created') {
        closeLaporModal();
        if (utils() && typeof utils().showToast === 'function') {
          utils().showToast('Laporan baru berhasil disimpan!', 'success');
        }
      }
    });

    closeBtn.addEventListener('click', closeLaporModal);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay) closeLaporModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && overlay.classList.contains('is-open')) {
        closeLaporModal();
      }
    });
  }

  function setupMobileNavbar() {
    const wrapper = document.querySelector('.site-nav-wrapper, .site-header');
    const nav = document.querySelector('.site-nav, .nav');
    const menu = nav ? nav.querySelector('.nav-menu') : null;
    if (!wrapper || !nav || !menu || nav.querySelector('.nav-toggle-btn')) return;

    const menuId = menu.id || 'site-nav-menu';
    menu.id = menuId;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-toggle-btn';
    btn.setAttribute('aria-label', 'Buka menu navigasi');
    btn.setAttribute('aria-controls', menuId);
    btn.setAttribute('aria-expanded', 'false');

    const iconOpen = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';
    const iconClose = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" width="20" height="20" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>';
    btn.innerHTML = iconOpen;

    function setOpen(open) {
      wrapper.classList.toggle('is-mobile-open', open);
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', open ? 'Tutup menu navigasi' : 'Buka menu navigasi');
      btn.innerHTML = open ? iconClose : iconOpen;
    }

    btn.addEventListener('click', function () {
      setOpen(!wrapper.classList.contains('is-mobile-open'));
    });

    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) setOpen(false);
    });

    document.addEventListener('click', function (e) {
      if (wrapper.classList.contains('is-mobile-open') && !wrapper.contains(e.target)) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && wrapper.classList.contains('is-mobile-open')) {
        setOpen(false);
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 768 && wrapper.classList.contains('is-mobile-open')) {
        setOpen(false);
      }
    });

    nav.appendChild(btn);
  }

  global.LostnFoundAuth = {
    getUser,
    isAdminUser,
    refreshUnreadChatBadge,
    logout: function () { performLogout(getPaths()); }
  };
  global.logout = global.LostnFoundAuth.logout;
  global.refreshUnreadChatBadge = refreshUnreadChatBadge;

  document.addEventListener('DOMContentLoaded', function () {
    const paths = getPaths();
    const user = getUser();
    if (paths.isProfile && user) {
      if (isAdminUser(user)) {
        window.location.replace(paths.admin);
        return;
      }
      populateProfileHeader(user);
    }
    setupMobileNavbar();
    updateNavbar();
    setupLoginPage();
    setupLaporPopupModal();
    syncSessionWithBackend();
  });
})(window);
