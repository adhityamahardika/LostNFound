// ==========================================================================
// CHAT (Murni terhubung ke Backend PHP/MySQL via LostnFoundAPI + Smart Delta Polling)
// ==========================================================================
document.addEventListener('DOMContentLoaded', function () {
  'use strict';

  const POLL_INTERVAL_MS = 3500;
  const { escapeHTML, getInitials } = window.LostnFoundUtils;
  const api = window.LostnFoundAPI;

  const $ = function (id) { return document.getElementById(id); };
  const els = {
    shell: $('chat-shell'),
    list: $('conv-list'),
    search: $('conv-search'),
    empty: $('room-empty'),
    room: $('room-active'),
    avatar: $('room-avatar'),
    name: $('room-name'),
    subtitle: $('room-subtitle'),
    context: $('item-context'),
    banner: $('chat-banner'),
    messages: $('messages'),
    input: $('msg-input'),
    send: $('send-btn'),
    back: $('back-btn'),
    quick: $('quick-replies')
  };

  let user = null;
  let chats = [];
  let activeId = null;
  let activeMessages = [];
  let pollTimer = null;
  let bannerTimer = null;
  let isPolling = false;
  let lastRenderedDay = '';

  const fmtTime = function (ts) {
    return new Date(ts).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };
  const dayKey = function (ts) { return new Date(ts).toDateString(); };

  function fmtDay(ts) {
    const d = new Date(ts), today = new Date();
    const yest = new Date(); yest.setDate(today.getDate() - 1);
    if (d.toDateString() === today.toDateString()) return 'Hari ini';
    if (d.toDateString() === yest.toDateString()) return 'Kemarin';
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function showBanner(message, isInfo) {
    if (!els.banner) return;
    els.banner.textContent = message;
    els.banner.classList.toggle('is-info', Boolean(isInfo));
    els.banner.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { els.banner.hidden = true; }, 4500);
  }

  function statusPillMarkup(status) {
    const s = String(status || 'Menunggu');
    let cls = '';
    if (s === 'Terverifikasi') cls = ' is-verified';
    else if (s === 'Selesai') cls = ' is-done';
    return `<span class="conv-status-pill${cls}">${escapeHTML(s)}</span>`;
  }

  function renderQuickReplies(isOwner, isLostReport) {
    if (!els.quick) return;
    let chips;
    if (isLostReport) {
      chips = isOwner
        ? [
            'Ciri khusus barang saya...',
            'Kapan & di mana saya bisa ambil?',
            'Sudah saya terima, terima kasih!',
            'Terima kasih banyak!'
          ]
        : [
            'Saya titipkan di Pos Satpam Depan.',
            'Saya bawa sendiri, bisa ketemu di kampus.',
            'Boleh sebutkan ciri tambahannya?',
            'Sama-sama!'
          ];
    } else {
      chips = isOwner
        ? [
            'Cirinya cocok, silakan ambil!',
            'Saya titipkan di Pos Satpam Depan.',
            'Bisa sebutkan ciri tambahan?',
            'Terima kasih!'
          ]
        : [
            'Ciri rahasia barangnya...',
            'Kapan bisa bertemu?',
            'Barangnya diambil di mana?',
            'Terima kasih!'
          ];
    }

    els.quick.innerHTML = chips.map(function (c) {
      return `<button type="button" class="chip">${escapeHTML(c)}</button>`;
    }).join('');
  }

  async function initSession() {
    try {
      const data = await api.auth.me();
      if (!data.authenticated || !data.user) {
        location.replace('../login/login.html');
        return false;
      }
      user = data.user;
      return true;
    } catch (err) {
      els.list.innerHTML = `<p class="conv-empty">${escapeHTML(err.message || 'Gagal terhubung ke server.')}</p>`;
      return false;
    }
  }

  async function loadConversations() {
    try {
      const data = await api.chat.list();
      if (data && Array.isArray(data.data)) {
        chats = data.data;
      }
    } catch (err) {
      if (err.status === 401) {
        location.replace('../login/login.html');
        return;
      }
      showBanner(err.message || 'Gagal memuat daftar percakapan.', false);
    }
  }

  async function resolveInitialConversation() {
    const p = new URLSearchParams(location.search);
    const convParam = p.get('conv');
    const laporanParam = p.get('laporan_id') || p.get('id');
    const itemParam = p.get('item');

    let targetId = null;

    if (convParam) {
      const found = chats.find(function (c) { return String(c.id) === String(convParam); });
      if (found) targetId = found.id;
    } else if (laporanParam) {
      const found = chats.find(function (c) { return String(c.laporanId) === String(laporanParam); });
      if (found) {
        targetId = found.id;
      } else {
        try {
          const data = await api.chat.start(laporanParam);
          if (data && data.conversation_id) {
            await loadConversations();
            targetId = data.conversation_id;
          }
        } catch (err) {
          showBanner(err.message || 'Tidak dapat membuka percakapan untuk barang ini.', false);
        }
      }
    } else if (itemParam) {
      const found = chats.find(function (c) { return c.itemCode === itemParam; });
      if (found) targetId = found.id;
    }

    if (location.search) {
      history.replaceState(null, '', location.pathname);
    }
    return targetId;
  }

  function renderList() {
    const q = els.search.value.trim().toLowerCase();
    const items = chats
      .filter(function (c) {
        const name = c.otherName || '';
        return !q || (name + ' ' + c.itemTitle + ' ' + (c.itemCode || '')).toLowerCase().includes(q);
      })
      .sort(function (a, b) { return (b.updatedTs || 0) - (a.updatedTs || 0); });

    if (!items.length) {
      els.list.innerHTML = '<p class="conv-empty">Belum ada percakapan.</p>';
      return;
    }

    els.list.innerHTML = '';
    items.forEach(function (c) {
      const displayName = c.otherName || 'Civitas Kampus';
      const preview = (c.lastFromMe ? 'Kamu: ' : '') + (c.lastMessage || 'Percakapan dimulai');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'conv-item' + (String(c.id) === String(activeId) ? ' active' : '');
      btn.innerHTML =
        `<span class="avatar">${escapeHTML(getInitials(displayName))}</span>` +
        `<span class="conv-body"><strong>${escapeHTML(displayName)}</strong>` +
        `<span class="conv-item-name">${escapeHTML(c.itemTitle)}${statusPillMarkup(c.status)}</span>` +
        `<p>${escapeHTML(preview)}</p></span>` +
        `<span class="conv-meta"><span>${fmtTime(c.updatedTs || Date.now())}</span>` +
        (c.unread ? `<span class="unread-badge">${c.unread}</span>` : '') +
        `</span>`;
      btn.addEventListener('click', function () { openChat(c.id); });
      els.list.appendChild(btn);
    });
  }

  function renderRoomHeaderAndContext(c) {
    const displayName = c.otherName || 'Civitas Kampus';
    els.avatar.textContent = getInitials(displayName);
    els.name.textContent = displayName;
    if (els.subtitle) {
      els.subtitle.textContent = c.otherRoleLabel || 'Identitas dijaga';
    }

    const detailHref = c.laporanId
      ? `../laporan/detail_barang/detail_barang.html?id=${encodeURIComponent(c.laporanId)}`
      : '../laporan/laporan_page/laporan.html';

    const isLostReport = (c.laporanTipe === 'Hilang');
    const isItemOpen = isLostReport ? (c.itemStatus === 'Hilang') : (c.itemStatus === 'Ditemukan');
    const canVerifyThisRoom = c.status === 'Menunggu' && isItemOpen;
    const canCompleteThisRoom = c.itemStatus !== 'Dikembalikan' && c.status !== 'Selesai' && (c.status === 'Terverifikasi' || isItemOpen);

    let ownerButtons = '';
    if (c.isOwner || (user && user.accessRole === 'admin')) {
      if (canVerifyThisRoom) {
        const verifyLabel = isLostReport ? 'Konfirmasi Barang Ketemu' : 'Setujui Klaim';
        ownerButtons += `<button type="button" class="btn-ctx btn-ctx--verify" data-conv-status="Terverifikasi">${verifyLabel}</button>`;
      }
      if (canCompleteThisRoom) {
        ownerButtons += `<button type="button" class="btn-ctx btn-ctx--done" data-conv-status="Selesai">Tandai Dikembalikan</button>`;
      }
    }

    els.context.innerHTML =
      `<span class="item-context-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg></span>` +
      `<div class="item-context-info"><strong>${escapeHTML(c.itemTitle)}</strong><span>${escapeHTML(c.itemCode)} · ${escapeHTML(c.status)}${c.itemLokasi ? ' · ' + escapeHTML(c.itemLokasi) : ''}</span></div>` +
      `<div class="item-context-actions">${ownerButtons}<a href="${detailHref}">Lihat barang</a></div>`;

    renderQuickReplies(Boolean(c.isOwner), isLostReport);
  }

  function createMessageNode(m) {
    if (m.from === 'sys') {
      const s = document.createElement('div');
      s.className = 'msg-sys';
      s.dataset.msgId = String(m.id);
      s.textContent = m.text;
      return s;
    }

    const row = document.createElement('div');
    row.className = 'msg ' + (m.from === 'me' ? 'out' : 'in');
    row.dataset.msgId = String(m.id);

    const p = document.createElement('p');
    p.textContent = m.text;
    row.appendChild(p);

    if (m.attachment) {
      const { resolveImgUrl } = window.LostnFoundUtils;
      const imgUrl = resolveImgUrl(m.attachment);
      const link = document.createElement('a');
      link.className = 'msg-attachment';
      link.href = imgUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = 'Lihat foto bukti ukuran penuh';

      const img = document.createElement('img');
      img.src = imgUrl;
      img.alt = 'Lampiran bukti';
      img.loading = 'lazy';
      link.appendChild(img);
      row.appendChild(link);
    }

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    meta.innerHTML = '<span>' + fmtTime(m.ts) + '</span>' +
      (m.from === 'me' ? '<span class="tick' + (m.read ? ' read' : '') + '">' + (m.read ? '✓✓' : '✓') + '</span>' : '');

    row.appendChild(meta);
    return row;
  }

  function appendMessagesToDOM(msgs, resetFirst) {
    if (!els.messages) return;
    const wasNearBottom = (els.messages.scrollHeight - els.messages.scrollTop - els.messages.clientHeight) < 90;

    if (resetFirst) {
      els.messages.innerHTML = '';
      lastRenderedDay = '';
    }

    if (!msgs.length && resetFirst) {
      els.messages.innerHTML = '<div class="msg-sys">Belum ada pesan di percakapan ini.</div>';
      return;
    }

    const fragment = document.createDocumentFragment();
    msgs.forEach(function (m) {
      const dk = dayKey(m.ts);
      if (dk !== lastRenderedDay) {
        lastRenderedDay = dk;
        const d = document.createElement('div');
        d.className = 'msg-day';
        d.textContent = fmtDay(m.ts);
        fragment.appendChild(d);
      }
      fragment.appendChild(createMessageNode(m));
    });

    els.messages.appendChild(fragment);

    if (resetFirst || wasNearBottom) {
      els.messages.scrollTop = els.messages.scrollHeight;
    }
  }

  function updateReadTicks(readIds) {
    if (!Array.isArray(readIds) || !readIds.length || !els.messages) return false;
    const readSet = new Set(readIds);
    let updated = false;

    activeMessages.forEach(function (m) {
      if (m.from === 'me' && !m.read && readSet.has(m.id)) {
        m.read = true;
        updated = true;
        const node = els.messages.querySelector(`.msg[data-msg-id="${m.id}"] .tick`);
        if (node) {
          node.classList.add('read');
          node.textContent = '✓✓';
        }
      }
    });
    return updated;
  }

  function renderRoom() {
    const c = chats.find(function (x) { return String(x.id) === String(activeId); });
    els.empty.hidden = !!c;
    els.room.hidden = !c;
    if (!c) return;

    renderRoomHeaderAndContext(c);
    appendMessagesToDOM(activeMessages, true);
  }

  async function openChat(id) {
    activeId = id;
    const c = chats.find(function (x) { return String(x.id) === String(id); });
    if (c) c.unread = 0;

    els.shell.dataset.view = 'room';
    if (els.banner) els.banner.hidden = true;

    try {
      const data = await api.chat.getMessages(id, 0);
      const idx = chats.findIndex(function (x) { return String(x.id) === String(id); });
      if (idx !== -1 && data.conversation) {
        chats[idx] = data.conversation;
      }
      activeMessages = data.messages || [];

      if (window.LostnFoundAuth) {
        window.LostnFoundAuth.refreshUnreadChatBadge();
      }
      startPolling();
    } catch (err) {
      if (err.status === 401) {
        location.replace('../login/login.html');
        return;
      }
      showBanner(err.message || 'Gagal memuat riwayat pesan.', false);
    }

    renderList();
    renderRoom();

    if (window.matchMedia('(min-width: 769px)').matches) {
      els.input.focus({ preventScroll: true });
    } else {
      window.scrollTo({ top: els.shell.offsetTop - 12, behavior: 'smooth' });
    }
  }

  async function pollOnce() {
    if (document.hidden || isPolling || !activeId) return;
    isPolling = true;
    try {
      const lastMsg = activeMessages.length ? activeMessages[activeMessages.length - 1] : null;
      const afterId = lastMsg ? lastMsg.id : 0;
      const data = await api.chat.getMessages(activeId, afterId);

      let listNeedsRefresh = false;

      if (Array.isArray(data.messages) && data.messages.length > 0) {
        const existingIds = new Set(activeMessages.map(function (m) { return m.id; }));
        const freshMsgs = data.messages.filter(function (m) { return !existingIds.has(m.id); });
        if (freshMsgs.length > 0) {
          activeMessages = activeMessages.concat(freshMsgs);
          appendMessagesToDOM(freshMsgs, false);
          listNeedsRefresh = true;
        }
      }

      if (updateReadTicks(data.read_ids)) {
        listNeedsRefresh = true;
      }

      if (data.conversation) {
        const idx = chats.findIndex(function (x) { return String(x.id) === String(activeId); });
        if (idx !== -1 && (chats[idx].status !== data.conversation.status || chats[idx].itemStatus !== data.conversation.itemStatus)) {
          chats[idx] = data.conversation;
          renderRoomHeaderAndContext(data.conversation);
          listNeedsRefresh = true;
        }
      }

      if (listNeedsRefresh) {
        await loadConversations();
        renderList();
      }
    } catch (err) {
      if (err.status === 401) location.replace('../login/login.html');
    } finally {
      isPolling = false;
    }
  }

  function startPolling() {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(pollOnce, POLL_INTERVAL_MS);
  }

  async function sendMessage(raw) {
    const text = String(raw || '').trim();
    if (!text || !activeId) return;

    els.input.value = '';
    autosize();
    els.send.disabled = true;

    try {
      const data = await api.chat.send(activeId, text);
      if (data.message && !activeMessages.some(function (m) { return m.id === data.message.id; })) {
        activeMessages.push(data.message);
        appendMessagesToDOM([data.message], false);
        els.messages.scrollTop = els.messages.scrollHeight;
      }
      await loadConversations();
      renderList();
    } catch (err) {
      if (err.status === 401) {
        location.replace('../login/login.html');
        return;
      }
      els.input.value = text;
      autosize();
      showBanner(err.message || 'Gagal mengirim pesan.', false);
    }
  }

  function autosize() {
    els.input.style.height = 'auto';
    els.input.style.height = Math.min(els.input.scrollHeight, 120) + 'px';
    els.send.disabled = !els.input.value.trim();
  }

  els.input.addEventListener('input', autosize);
  els.input.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(els.input.value);
    }
  });
  els.send.addEventListener('click', function () { sendMessage(els.input.value); });
  els.search.addEventListener('input', renderList);
  els.back.addEventListener('click', function () { els.shell.dataset.view = 'list'; });

  els.quick.addEventListener('click', function (e) {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const text = chip.textContent.trim();
    if (text.endsWith('...')) {
      els.input.value = 'Ciri yang tidak terlihat di foto: ';
      autosize();
      els.input.focus();
    } else {
      sendMessage(text);
    }
  });

  els.context.addEventListener('click', async function (e) {
    const btn = e.target.closest('button[data-conv-status]');
    if (!btn || !activeId) return;

    const newStatus = btn.dataset.convStatus;
    const activeConv = chats.find(function (x) { return String(x.id) === String(activeId); });
    const isLostReport = Boolean(activeConv && activeConv.laporanTipe === 'Hilang');
    const confirmMsg = newStatus === 'Selesai'
      ? 'Tandai barang ini sudah selesai dikembalikan kepada pemiliknya?'
      : (isLostReport
          ? 'Konfirmasi bahwa penemu di chat ini benar menemukan barang Anda?'
          : 'Setujui kecocokan ciri rahasia dan verifikasi klaim ini?');

    const ok = await window.LostnFoundUtils.confirmAction({
      title: newStatus === 'Selesai' ? 'Tandai Dikembalikan' : (isLostReport ? 'Konfirmasi Penemuan' : 'Setujui Klaim'),
      message: confirmMsg,
      confirmText: newStatus === 'Selesai' ? 'Ya, Dikembalikan' : 'Ya, Konfirmasi'
    });
    if (!ok) return;

    btn.disabled = true;
    try {
      await api.chat.updateStatus(activeId, newStatus);
      await loadConversations();
      await openChat(activeId);
      showBanner(
        newStatus === 'Selesai'
          ? 'Barang berhasil ditandai dikembalikan.'
          : (isLostReport ? 'Penemuan barang berhasil dikonfirmasi.' : 'Klaim berhasil diverifikasi.'),
        true
      );
    } catch (err) {
      showBanner(err.message || 'Gagal memperbarui status percakapan.', false);
      btn.disabled = false;
    }
  });

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && activeId) {
      pollOnce();
    }
  });

  (async function start() {
    els.list.innerHTML = Array.from({ length: 4 }).map(function () {
      return `
        <div class="conv-item" aria-hidden="true" style="pointer-events:none;">
          <span class="lnf-skeleton lnf-skel-avatar"></span>
          <span class="conv-body" style="gap:0.45rem;display:flex;flex-direction:column;">
            <span class="lnf-skeleton lnf-skel-line" style="width:55%;height:15px;"></span>
            <span class="lnf-skeleton lnf-skel-line" style="width:80%;height:12px;"></span>
          </span>
        </div>
      `;
    }).join('');
    const ok = await initSession();
    if (!ok) return;

    await loadConversations();
    const fromParams = await resolveInitialConversation();
    renderList();
    if (fromParams) {
      await openChat(fromParams);
    } else {
      renderRoom();
    }
  })();
});
