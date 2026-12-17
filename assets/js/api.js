/**
 * LostnFound - Centralized Backend API Client
 * Satu pintu komunikasi ke Backend PHP/MySQL dengan session cookie & error handling seragam.
 */
(function (global) {
  'use strict';

  function getApiBase() {
    const utils = global.LostnFoundUtils;
    const root = utils ? utils.getFrontendRoot() : '';
    return root + 'controllers/api/';
  }

  function buildUrl(endpoint, params) {
    let url = getApiBase() + endpoint;
    if (params && typeof params === 'object') {
      const qs = new URLSearchParams();
      Object.keys(params).forEach(function (key) {
        const val = params[key];
        if (val !== undefined && val !== null && val !== '') {
          qs.append(key, String(val));
        }
      });
      const str = qs.toString();
      if (str) {
        url += (url.includes('?') ? '&' : '?') + str;
      }
    }
    return url;
  }

  async function request(endpoint, options) {
    const opts = options || {};
    const url = buildUrl(endpoint, opts.params);
    const fetchOpts = {
      method: opts.method || 'GET',
      credentials: 'include',
      headers: Object.assign({}, opts.headers || {})
    };

    if (opts.body !== undefined) {
      if (opts.body instanceof FormData) {
        fetchOpts.body = opts.body;
      } else if (typeof opts.body === 'object') {
        fetchOpts.headers['Content-Type'] = 'application/json';
        fetchOpts.body = JSON.stringify(opts.body);
      } else {
        fetchOpts.body = opts.body;
      }
    }

    let res;
    try {
      res = await fetch(url, fetchOpts);
    } catch (networkErr) {
      const err = new Error('Tidak dapat terhubung ke server backend. Pastikan Apache & MySQL menyala.');
      err.isNetworkError = true;
      throw err;
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const err = new Error('Respon server bukan JSON yang valid (HTTP ' + res.status + ').');
      err.status = res.status;
      throw err;
    }

    const data = await res.json();
    if (!res.ok || !data || data.success === false) {
      const err = new Error((data && data.message) || ('Permintaan gagal (HTTP ' + res.status + ').'));
      err.status = res.status;
      err.payload = data;
      err.isApiError = true;
      throw err;
    }

    return data;
  }

  const api = {
    request,

    auth: {
      me: function () {
        return request('auth.php', { params: { action: 'me' } });
      },
      login: function (identifier, password) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'login' },
          body: { identifier, password }
        });
      },
      register: function (payload) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'send_otp' },
          body: payload
        });
      },
      sendOtp: function (payload) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'send_otp' },
          body: payload
        });
      },
      resendOtp: function (email) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'resend_otp' },
          body: { email }
        });
      },
      verifyOtp: function (email, otp) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'verify_otp' },
          body: { email, otp }
        });
      },
      changePassword: function (oldPassword, newPassword, confirmPassword) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'change_password' },
          body: {
            old_password: oldPassword,
            new_password: newPassword,
            confirm_password: confirmPassword
          }
        });
      },
      forgotPassword: function (email) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'forgot_password' },
          body: { email }
        });
      },
      resetPassword: function (email, otp, newPassword, confirmPassword) {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'reset_password' },
          body: {
            email,
            otp,
            new_password: newPassword,
            confirm_password: confirmPassword
          }
        });
      },
      logout: function () {
        return request('auth.php', {
          method: 'POST',
          params: { action: 'logout' }
        });
      },
      users: function () {
        return request('auth.php', { params: { action: 'users' } });
      }
    },

    laporan: {
      list: function (filters) {
        return request('laporan.php', { params: filters });
      },
      getById: function (id) {
        return request('laporan.php', { params: { id } });
      },
      create: function (formDataOrJson) {
        return request('laporan.php', {
          method: 'POST',
          body: formDataOrJson
        });
      },
      update: function (id, formDataOrJson) {
        if (formDataOrJson instanceof FormData) {
          formDataOrJson.append('_method', 'PUT');
          return request('laporan.php', {
            method: 'POST',
            params: { id },
            body: formDataOrJson
          });
        }
        return request('laporan.php', {
          method: 'PUT',
          params: { id },
          body: formDataOrJson
        });
      },
      remove: function (id) {
        return request('laporan.php', {
          method: 'DELETE',
          params: { id }
        });
      }
    },

    status: {
      update: function (id, status) {
        return request('update_status.php', {
          method: 'POST',
          body: { id: Number(id), status }
        });
      }
    },

    chat: {
      list: function (filters) {
        return request('chat.php', { params: filters });
      },
      unreadCount: function () {
        return request('chat.php', { params: { action: 'unread_count' } });
      },
      getMessages: function (conversationId, afterId) {
        return request('chat.php', {
          params: {
            conversation_id: conversationId,
            after_id: afterId || 0
          }
        });
      },
      start: function (laporanId, ciriRahasia, catatan, lokasiTemuan) {
        if (laporanId instanceof FormData) {
          return request('chat.php', {
            method: 'POST',
            params: { action: 'start' },
            body: laporanId
          });
        }
        return request('chat.php', {
          method: 'POST',
          params: { action: 'start' },
          body: {
            laporan_id: Number(laporanId),
            ciri_rahasia: ciriRahasia || '',
            lokasi_temuan: lokasiTemuan || '',
            catatan: catatan || ''
          }
        });
      },
      send: function (conversationId, message) {
        return request('chat.php', {
          method: 'POST',
          params: { action: 'send' },
          body: {
            conversation_id: Number(conversationId),
            message
          }
        });
      },
      updateStatus: function (conversationId, status) {
        return request('chat.php', {
          method: 'POST',
          params: { action: 'update_status' },
          body: {
            conversation_id: Number(conversationId),
            status
          }
        });
      }
    },

    // Stub siap sambung ketika controllers/api/report.php diimplementasikan
    reports: {
      create: function (payload) {
        return request('report.php', {
          method: 'POST',
          body: payload
        });
      }
    }
  };

  global.LostnFoundAPI = api;
})(window);
