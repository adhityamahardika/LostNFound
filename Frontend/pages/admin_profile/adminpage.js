// ==========================================================================
// ADMIN PAGE: data real dari Backend MySQL (laporan & pengguna)
// ==========================================================================
(function () {
  'use strict';

  const tbody = document.getElementById('admin-tbody');
  const usersTbody = document.getElementById('admin-users-tbody');
  const search = document.getElementById('admin-search');
  const filter = document.getElementById('admin-filter');
  const emptyMsg = document.getElementById('admin-empty');

  let allLaporan = [];

  function api() {
    return window.LostnFoundAPI;
  }

  function utils() {
    return window.LostnFoundUtils;
  }

  function esc(val) {
    return utils() ? utils().escapeHTML(val) : String(val ?? '');
  }

  function statusBadgeClass(status) {
    if (utils() && typeof utils().getStatusBadgeClass === 'function') {
      return utils().getStatusBadgeClass(status);
    }
    if (status === 'Hilang') return 'badge-hilang';
    if (status === 'Diklaim') return 'badge-klaim';
    if (status === 'Dikembalikan') return 'badge-dikembalikan';
    return 'badge-ditemukan';
  }

  function populateAdminHeader(user) {
    if (!user) return;
    const avatarEl = document.getElementById('admin-avatar');
    const headingEl = document.getElementById('admin-name-heading');
    const emailPill = document.getElementById('admin-email-pill');

    if (avatarEl) avatarEl.textContent = user.initials || 'AD';
    if (headingEl) {
      headingEl.innerHTML = '';
      headingEl.appendChild(document.createTextNode((user.name || 'Administrator') + ' '));
      const badge = document.createElement('span');
      badge.className = 'badge badge-role';
      badge.textContent = user.role || 'Administrator';
      headingEl.appendChild(badge);
    }
    if (emailPill) {
      const svg = emailPill.querySelector('svg');
      emailPill.textContent = ' ' + (user.email || '-');
      if (svg) emailPill.prepend(svg);
    }
  }

  function updateStats(items) {
    const total = items.length;
    const hilangCount = items.filter(function (item) {
      return item.status === 'Hilang';
    }).length;
    const aktifTemuanKlaim = items.filter(function (item) {
      return item.status === 'Ditemukan' || item.status === 'Diklaim';
    }).length;
    const kembaliCount = items.filter(function (item) {
      return item.status === 'Dikembalikan';
    }).length;

    const elTotal = document.getElementById('stat-total');
    const elPending = document.getElementById('stat-pending');
    const elApproved = document.getElementById('stat-approved');
    const elKembali = document.getElementById('stat-kembali');
    const elTabCount = document.getElementById('tab-count-laporan');

    if (elTotal) elTotal.textContent = total;
    if (elPending) elPending.textContent = hilangCount;
    if (elApproved) elApproved.textContent = aktifTemuanKlaim;
    if (elKembali) elKembali.textContent = kembaliCount;
    if (elTabCount) elTabCount.textContent = total;
  }

  function renderLaporanRows() {
    if (!tbody) return;
    const q = (search ? search.value : '').trim().toLowerCase();
    const statusFilter = filter ? filter.value : 'all';

    const filtered = allLaporan.filter(function (item) {
      const text = [
        item.nama_barang,
        item.lokasi,
        item.pelapor_name,
        item.pelapor_email,
        item.tipe
      ].join(' ').toLowerCase();
      const matchText = !q || text.includes(q);
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchText && matchStatus;
    });

    if (filtered.length === 0) {
      tbody.innerHTML = '';
      if (emptyMsg) emptyMsg.hidden = false;
      return;
    }

    if (emptyMsg) emptyMsg.hidden = true;
    tbody.innerHTML = filtered.map(function (item) {
      const detailUrl = `../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(item.id)}`;
      const completeBtn = item.status !== 'Dikembalikan'
        ? `<button type="button" class="btn btn-primary btn-sm" data-action="complete" data-id="${esc(item.id)}">Selesai</button> `
        : '';
      return `
        <tr>
          <td><strong>${esc(item.nama_barang)}</strong><small>${esc(item.lokasi || '-')}</small></td>
          <td>${esc(item.tipe || '-')}</td>
          <td>${esc(item.pelapor_name || item.pelapor_email || '-')}</td>
          <td>${esc(item.tanggal || '-')}</td>
          <td><span class="badge ${esc(statusBadgeClass(item.status))}"><span class="badge-dot"></span><span class="status-text">${esc(item.status)}</span></span></td>
          <td class="col-actions">
            <a class="btn btn-outline btn-sm" href="${detailUrl}">Detail</a>
            ${completeBtn}<button type="button" class="btn btn-outline btn-sm" data-action="delete" data-id="${esc(item.id)}">Hapus</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  async function loadAdminLaporan() {
    if (!api()) return;
    try {
      const res = await api().laporan.list();
      allLaporan = Array.isArray(res && res.data) ? res.data : [];
      updateStats(allLaporan);
      renderLaporanRows();
    } catch (err) {
      if (tbody) {
        tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#b91c1c;padding:1.5rem;">${esc(err.message || 'Gagal memuat laporan.')}</td></tr>`;
      }
    }
  }

  async function loadAdminUsers() {
    if (!usersTbody || !api()) return;
    try {
      const res = await api().auth.users();
      const users = Array.isArray(res && res.data) ? res.data : [];
      if (users.length === 0) {
        usersTbody.innerHTML = '<tr><td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">Belum ada pengguna terdaftar.</td></tr>';
        return;
      }
      usersTbody.innerHTML = users.map(function (u) {
        const verifiedBadge = u.emailVerified
          ? '<span class="badge badge-ditemukan"><span class="badge-dot"></span>Terverifikasi</span>'
          : '<span class="badge badge-hilang"><span class="badge-dot"></span>Belum Verifikasi</span>';
        return `
          <tr>
            <td><strong>${esc(u.name || '-')}</strong></td>
            <td>${esc(u.email || '-')}</td>
            <td>${esc(u.role || 'Mahasiswa')}</td>
            <td>${verifiedBadge}</td>
          </tr>
        `;
      }).join('');
    } catch (err) {
      usersTbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#b91c1c;padding:1.5rem;">${esc(err.message || 'Gagal memuat daftar pengguna.')}</td></tr>`;
    }
  }

  if (tbody) {
    tbody.addEventListener('click', async function (e) {
      const btn = e.target.closest('button[data-action]');
      if (!btn || !api()) return;

      const id = btn.dataset.id;
      const action = btn.dataset.action;
      if (!id) return;

      if (action === 'complete') {
        const ok = await window.LostnFoundUtils.confirmAction({
          title: 'Tandai Dikembalikan',
          message: 'Tandai laporan ini sebagai Dikembalikan?',
          confirmText: 'Ya, Selesai'
        });
        if (!ok) return;
        btn.disabled = true;
        try {
          await api().status.update(id, 'Dikembalikan');
          window.LostnFoundUtils.showToast('Status laporan diperbarui menjadi Dikembalikan.', 'success');
          await loadAdminLaporan();
        } catch (err) {
          window.LostnFoundUtils.showToast(err.message || 'Gagal memperbarui status laporan.', 'error');
          btn.disabled = false;
        }
      } else if (action === 'delete') {
        const ok = await window.LostnFoundUtils.confirmAction({
          title: 'Hapus Laporan',
          message: 'Hapus laporan ini secara permanen?',
          confirmText: 'Ya, Hapus',
          danger: true
        });
        if (!ok) return;
        btn.disabled = true;
        try {
          await api().laporan.remove(id);
          window.LostnFoundUtils.showToast('Laporan berhasil dihapus.', 'success');
          await loadAdminLaporan();
        } catch (err) {
          window.LostnFoundUtils.showToast(err.message || 'Gagal menghapus laporan.', 'error');
          btn.disabled = false;
        }
      }
    });
  }

  if (search) search.addEventListener('input', renderLaporanRows);
  if (filter) filter.addEventListener('change', renderLaporanRows);

  let initialized = false;
  function initForUser(user) {
    if (!user || user.accessRole !== 'admin') return;
    populateAdminHeader(user);
    if (!initialized) {
      initialized = true;
      loadAdminLaporan();
      loadAdminUsers();
    }
  }

  window.addEventListener('lostnfound:auth-synced', function (e) {
    initForUser(e.detail);
  });

  if (window.LostnFoundAuth && typeof window.LostnFoundAuth.getUser === 'function') {
    const cachedUser = window.LostnFoundAuth.getUser();
    if (cachedUser && cachedUser.accessRole === 'admin') {
      initForUser(cachedUser);
    }
  }
})();
