/* ==========================================================================
   主控台前端逻辑 · public/script.js
   依赖服务端接口：check-auth / get-points / attendance* / get-records /
   generate-phone / verify-authcode / mail/list / get-boost-status /
   announcements / csrf-token / account/cancel / logout
   ========================================================================== */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* 0. 常量                                                             */
  /* ------------------------------------------------------------------ */
  var DAILY_CAP = 14;            // 每日积分上限
  var ATTEND_MIN_DAILY = 3;      // 可签到的今日积分门槛
  var COOLDOWN_MS = 3000;        // 生成按钮冷却
  var CSRF_TTL = 5 * 60 * 1000;  // CSRF 令牌本地缓存时长
  var MAIL_POLL_MS = 30000;      // 邮箱红点轮询间隔
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var AUTH_CODE_RE = /^[A-Z0-9]{8}$/;

  var state = {
    user: null,
    userEmail: '',
    verified: false,
    booting: false,
    csrf: null,
    csrfAt: 0,
    csrfPromise: null,
    generating: false,
    verifying: false,
    attending: false,
    hiddenPhone: null,
    cooldownEnd: 0,
    cooldownTimer: null,
    boostTimer: null,
    mailTimer: null,
    attendanceToken: null,
    attendanceNonce: null,
    attendanceBodyHash: null,
    attendanceExpires: 0,
    attendanceRenewTimer: null,
    attendancePending: null,
    cancelTimer: null,
    cancelLeft: 0,
    announcementCollapsed: false
  };

  /* ------------------------------------------------------------------ */
  /* 1. 通用工具                                                         */
  /* ------------------------------------------------------------------ */
  function $(id) {
    return document.getElementById(id);
  }

  function esc(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toFixed2(value) {
    var n = Number(value);
    return Number.isFinite(n) ? n.toFixed(2) : '0.00';
  }

  function readNumber(value, fallback) {
    var n = Number(value);
    return Number.isFinite(n) ? n : fallback;
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function formatLocalDate(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function formatDateTime(value) {
    if (!value) return '';
    var d;
    if (typeof value === 'number') {
      d = new Date(value < 1e12 ? value * 1000 : value);
    } else {
      d = new Date(String(value).replace(' ', 'T'));
    }
    if (!(d instanceof Date) || Number.isNaN(d.getTime())) return String(value);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
      ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  function formatClock(ms) {
    var total = Math.max(0, Math.ceil(ms / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    if (h > 0) return h + ':' + pad2(m) + ':' + pad2(s);
    return m + ':' + pad2(s);
  }

  function safeGetItem(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function safeSetItem(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (err) {
      /* 隐私模式下忽略 */
    }
  }

  /* ------------------------------------------------------------------ */
  /* 2. 轻提示                                                           */
  /* ------------------------------------------------------------------ */
  function toast(message, type) {
    var stack = $('toastStack');
    var text = String(message == null ? '' : message).trim();
    if (!stack || !text) return;
    var kind = type === 'error' ? 'error' : (type === 'warning' ? 'warning' : 'success');
    while (stack.children.length >= 4) stack.removeChild(stack.firstElementChild);
    var el = document.createElement('div');
    el.className = 'toast toast-' + kind;
    el.textContent = text;
    stack.appendChild(el);
    window.requestAnimationFrame(function () {
      el.classList.add('in');
    });
    window.setTimeout(function () {
      el.classList.remove('in');
      el.classList.add('out');
      window.setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 280);
    }, 3000);
  }

  function setFormMessage(text, type) {
    var el = $('cancellationMessage');
    if (!el) return;
    el.textContent = text || '';
    el.classList.remove('error', 'success');
    if (type === 'error' || type === 'success') el.classList.add(type);
  }

  /* ------------------------------------------------------------------ */
  /* 3. CSRF 与请求封装                                                  */
  /* ------------------------------------------------------------------ */
  function readCsrfCookie() {
    var pairs = document.cookie ? document.cookie.split(';') : [];
    for (var i = 0; i < pairs.length; i++) {
      var pair = pairs[i].trim();
      if (pair.indexOf('csrf_token=') === 0) {
        return decodeURIComponent(pair.slice('csrf_token='.length));
      }
    }
    return null;
  }

  function writeCsrfCookie(token) {
    try {
      document.cookie = 'csrf_token=' + encodeURIComponent(token) + '; path=/; SameSite=Strict; Secure';
    } catch (err) {
      /* 非 HTTPS 环境写入失败时依赖内存令牌 */
    }
  }

  function getCsrfToken() {
    if (state.csrfPromise) return state.csrfPromise;
    if (state.csrf && Date.now() - state.csrfAt < CSRF_TTL) {
      return Promise.resolve(state.csrf);
    }
    var cookie = readCsrfCookie();
    if (cookie) {
      state.csrf = cookie;
      state.csrfAt = Date.now();
      return Promise.resolve(cookie);
    }
    state.csrfPromise = fetch('/api/csrf-token', {
      method: 'GET',
      credentials: 'include',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('获取安全令牌失败 (' + res.status + ')');
        return res.json();
      })
      .then(function (data) {
        if (!data || !data.csrf_token) throw new Error('安全令牌缺失，请刷新页面');
        state.csrf = data.csrf_token;
        state.csrfAt = Date.now();
        writeCsrfCookie(state.csrf);
        return state.csrf;
      })
      .catch(function (err) {
        state.csrf = null;
        state.csrfAt = 0;
        throw err;
      })
      .finally(function () {
        state.csrfPromise = null;
      });
    return state.csrfPromise;
  }

  async function api(path, options) {
    var opts = options || {};
    var method = String(opts.method || 'GET').toUpperCase();
    var needsToken = method !== 'GET' && method !== 'HEAD';
    var baseHeaders = { Accept: 'application/json' };
    if (opts.body !== undefined) baseHeaders['Content-Type'] = 'application/json';
    if (opts.headers) {
      Object.keys(opts.headers).forEach(function (key) {
        baseHeaders[key] = opts.headers[key];
      });
    }

    async function send(token) {
      var headers = Object.assign({}, baseHeaders);
      if (token) headers['X-CSRF-Token'] = token;
      var res = await fetch(path, {
        method: method,
        credentials: 'include',
        headers: headers,
        body: opts.body
      });
      var data = null;
      try {
        data = await res.json();
      } catch (err) {
        data = null;
      }
      return { res: res, data: data };
    }

    var token = needsToken ? await getCsrfToken() : null;
    var out = await send(token);

    if (needsToken && out.res.status === 403) {
      var hint = (out.data && out.data.error) || '';
      if (/csrf/i.test(hint)) {
        state.csrf = null;
        state.csrfAt = 0;
        token = await getCsrfToken();
        out = await send(token);
      }
    }

    if (!out.res.ok) {
      var message = (out.data && out.data.error) || ('请求失败 (' + out.res.status + ')');
      var error = new Error(message);
      error.status = out.res.status;
      error.data = out.data;
      throw error;
    }
    return out.data || {};
  }

  /* ------------------------------------------------------------------ */
  /* 4. SHA-256（签到请求体签名，非安全上下文使用纯 JS 后备实现）          */
  /* ------------------------------------------------------------------ */
  function sha256Hex(str) {
    if (window.crypto && window.crypto.subtle) {
      var enc = new TextEncoder().encode(str);
      return window.crypto.subtle.digest('SHA-256', enc).then(function (buf) {
        return Array.from(new Uint8Array(buf)).map(function (b) {
          return b.toString(16).padStart(2, '0');
        }).join('');
      });
    }
    return Promise.resolve(_fallbackSha256(str));
  }

  function _fallbackSha256(str) {
    function rrot(x, n) { return (x >>> n) | (x << (32 - n)); }
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    function utf8(s) {
      var out = [], i, c;
      for (i = 0; i < s.length; i++) {
        c = s.charCodeAt(i);
        if (c < 0x80) { out.push(c); }
        else if (c < 0x800) { out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F)); }
        else if (c < 0xD800 || c >= 0xE000) { out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)); }
        else { i++; c = 0x10000 + (((c & 0x3FF) << 10) | (s.charCodeAt(i) & 0x3FF)); out.push(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 0x3F), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F)); }
      }
      return out;
    }
    var bytes = utf8(str);
    var l = bytes.length;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    var lenHi = Math.floor(l * 8 / 0x100000000);
    var lenLo = (l * 8) >>> 0;
    bytes.push((lenHi >>> 24) & 0xFF, (lenHi >>> 16) & 0xFF, (lenHi >>> 8) & 0xFF, lenHi & 0xFF);
    bytes.push((lenLo >>> 24) & 0xFF, (lenLo >>> 16) & 0xFF, (lenLo >>> 8) & 0xFF, lenLo & 0xFF);
    var w = new Array(64);
    for (var j = 0; j < bytes.length; j += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = (bytes[j + t * 4] << 24) | (bytes[j + t * 4 + 1] << 16) | (bytes[j + t * 4 + 2] << 8) | bytes[j + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rrot(w[t - 15], 7) ^ rrot(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rrot(w[t - 2], 17) ^ rrot(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rrot(e, 6) ^ rrot(e, 11) ^ rrot(e, 25);
        var ch = (e & f) ^ (~e & g);
        var temp1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rrot(a, 2) ^ rrot(a, 13) ^ rrot(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + temp1) | 0;
        d = c; c = b; b = a; a = (temp1 + temp2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  function computeAttendanceBodyHash(dateStr, nonce) {
    return sha256Hex(JSON.stringify({ date: dateStr, nonce: nonce })).then(function (full) {
      return full.substring(0, 32);
    });
  }

  /* ------------------------------------------------------------------ */
  /* 5. 账户与积分                                                        */
  /* ------------------------------------------------------------------ */
  function readDaily() {
    var el = $('dailyEarnedPoints');
    var n = parseFloat(el ? el.textContent : '0');
    return Number.isFinite(n) ? n : 0;
  }

  function setPoints(total) {
    var el = $('totalPoints');
    if (el) el.textContent = toFixed2(total);
  }

  function syncGenerateButton(daily) {
    var btn = $('generateBtn');
    if (!btn || state.generating) return;
    var value = daily == null ? readDaily() : daily;
    if (value >= DAILY_CAP) {
      btn.disabled = true;
      btn.classList.add('is-capped');
      btn.textContent = '🚫 今日积分已达上限 14 分';
      return;
    }
    btn.classList.remove('is-capped');
    btn.textContent = '✨ 生成手机号';
    btn.disabled = state.cooldownEnd > Date.now();
  }

  function setDailyEarned(value) {
    var n = Math.max(0, readNumber(value, 0));
    var top = $('dailyEarnedPoints');
    if (top) top.textContent = n.toFixed(2);
    var attend = $('attendanceDailyEarned');
    if (attend) attend.textContent = n.toFixed(1);
    var bar = $('dailyProgressBar');
    if (bar) bar.style.width = Math.min(100, (n / DAILY_CAP) * 100) + '%';
    syncGenerateButton(n);
  }

  function renderAccount(data) {
    var nameEl = $('userInfo');
    if (nameEl) {
      nameEl.textContent = state.user || '';
      if (data && data.isNewUser) {
        var badge = document.createElement('span');
        badge.className = 'new-user-badge';
        badge.textContent = '新人 8 折';
        nameEl.appendChild(badge);
      }
    }
    var avatar = $('userAvatar');
    if (avatar) {
      var initial = String(state.user || '?').trim().charAt(0).toUpperCase();
      avatar.textContent = initial || '?';
    }
    var sub = $('userSub');
    if (sub) {
      var bits = [state.userEmail || '未绑定邮箱'];
      bits.push(state.verified ? '已实名认证' : '未实名认证');
      sub.textContent = bits.join(' · ');
    }
  }

  async function refreshPoints() {
    var data = await api('/api/get-points');
    if (data && data.totalPoints !== undefined) setPoints(data.totalPoints);
    if (data && data.dailyEarnedPoints !== undefined) setDailyEarned(data.dailyEarnedPoints);
    await loadAttendance();
  }

  function showDailyBonus() {
    var section = $('dailyBonusSection');
    if (section) section.hidden = false;
  }

  /* ------------------------------------------------------------------ */
  /* 6. 生成手机号                                                        */
  /* ------------------------------------------------------------------ */
  function renderPhone(hiddenPhone) {
    var box = $('phoneDisplay');
    if (!box) return;
    box.textContent = '';
    if (!hiddenPhone) {
      var tip = document.createElement('span');
      tip.className = 'placeholder';
      tip.textContent = '点击上方按钮，获取一个虚拟手机号';
      box.appendChild(tip);
      return;
    }
    var wrap = document.createElement('span');
    wrap.className = 'phone-number';
    var match = String(hiddenPhone).match(/^(\d+)(\*+)(\d+)$/);
    if (match) {
      var head = document.createElement('span');
      head.className = 'pn-part';
      head.textContent = match[1];
      var mask = document.createElement('span');
      mask.className = 'pn-mask';
      mask.textContent = match[2];
      var tail = document.createElement('span');
      tail.className = 'pn-part';
      tail.textContent = match[3];
      wrap.appendChild(head);
      wrap.appendChild(mask);
      wrap.appendChild(tail);
    } else {
      wrap.textContent = String(hiddenPhone);
    }
    box.appendChild(wrap);
  }

  function startCooldown(ms) {
    window.clearInterval(state.cooldownTimer);
    state.cooldownEnd = Date.now() + ms;
    var el = $('cooldownTimer');
    var tick = function () {
      var left = state.cooldownEnd - Date.now();
      if (left <= 0) {
        window.clearInterval(state.cooldownTimer);
        state.cooldownTimer = null;
        state.cooldownEnd = 0;
        if (el) el.textContent = '';
        syncGenerateButton();
        return;
      }
      if (el) el.textContent = '⏳ 冷却中 · ' + Math.ceil(left / 1000) + ' 秒后可再次生成';
      syncGenerateButton();
    };
    tick();
    state.cooldownTimer = window.setInterval(tick, 250);
  }

  function hideVerifyResult() {
    var box = $('fullPhoneDisplay');
    if (!box) return;
    box.hidden = true;
    box.textContent = '';
  }

  async function generatePhone() {
    if (state.generating) return;
    if (readDaily() >= DAILY_CAP) {
      toast('今日积分已达上限（14 分），明天再来吧', 'warning');
      return;
    }
    if (state.cooldownEnd > Date.now()) {
      toast('操作太快了，请稍等 ' + Math.ceil((state.cooldownEnd - Date.now()) / 1000) + ' 秒', 'warning');
      return;
    }

    var btn = $('generateBtn');
    state.generating = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = '生成中…';
    }
    try {
      var data = await api('/api/generate-phone', { method: 'POST', body: '{}' });
      state.hiddenPhone = data.hiddenPhone || null;
      renderPhone(state.hiddenPhone);
      hideVerifyResult();

      var input = $('authCodeInput');
      if (input) input.value = '';
      var verifyBtn = $('verifyBtn');
      if (verifyBtn) {
        verifyBtn.disabled = true;
        verifyBtn.textContent = '🔓 验证并获取积分';
      }
      var hint = $('verifyHint');
      if (hint) hint.textContent = '授权码已生成，请核对上方记录中的 8 位授权码并输入验证。';

      startCooldown(COOLDOWN_MS);
      state.generating = false;
      syncGenerateButton();
      toast(data.authCode ? '手机号已生成，授权码有效期 3 分钟' : '手机号已生成', 'success');

      await Promise.allSettled([loadRecords(), refreshPoints()]);
    } catch (err) {
      state.generating = false;
      syncGenerateButton();
      if (/身份认证/.test(err.message)) {
        toast('请先完成身份认证', 'error');
        window.setTimeout(function () {
          window.location.href = '/identity_verification.html';
        }, 900);
        return;
      }
      toast(err.message || '生成失败，请稍后重试', 'error');
    }
  }

  /* ------------------------------------------------------------------ */
  /* 7. 授权码记录与验证                                                  */
  /* ------------------------------------------------------------------ */
  function renderRecords(records) {
    var list = $('recordsList');
    var countEl = $('recordCount');
    if (countEl) countEl.textContent = String(records.length);
    if (!list) return;

    list.textContent = '';
    if (!records.length) {
      var empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = '📭 暂无授权码记录';
      list.appendChild(empty);
      return;
    }

    var fragment = document.createDocumentFragment();
    records.forEach(function (record) {
      var item = document.createElement('div');
      item.className = 'record-item' + (record.used ? ' used' : '');

      var time = document.createElement('div');
      time.className = 'record-time';
      time.textContent = formatDateTime(record.timestamp) || '时间未知';

      var status = document.createElement('span');
      status.className = 'record-status ' + (record.used ? 'status-used' : 'status-unused');
      status.textContent = record.used ? '已使用' : '未使用';

      var phone = document.createElement('div');
      phone.className = 'record-phone';
      phone.textContent = '📱 ' + (record.hiddenPhone || record.phoneNumber || '—');

      var code = document.createElement('div');
      code.className = 'record-authcode';
      code.textContent = '🔑 ' + (record.authCode || '—');

      item.appendChild(time);
      item.appendChild(status);
      item.appendChild(phone);
      item.appendChild(code);
      fragment.appendChild(item);
    });
    list.appendChild(fragment);
  }

  async function loadRecords() {
    try {
      var data = await api('/api/get-records');
      renderRecords(Array.isArray(data.records) ? data.records : []);
    } catch (err) {
      if (/身份认证/.test(err.message)) {
        toast('请先完成身份认证', 'warning');
        return;
      }
      throw err;
    }
  }

  function onAuthCodeInput() {
    var input = $('authCodeInput');
    if (!input) return;
    var cleaned = String(input.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (input.value !== cleaned) input.value = cleaned;
    var btn = $('verifyBtn');
    if (btn && !state.verifying) {
      btn.disabled = !AUTH_CODE_RE.test(cleaned);
      btn.textContent = '🔓 验证并获取积分';
    }
  }

  function showVerifySuccess(data) {
    var box = $('fullPhoneDisplay');
    if (!box) return;
    box.hidden = false;
    box.classList.remove('is-error');
    box.textContent = '';

    var icon = document.createElement('div');
    icon.className = 'verify-success-icon';
    icon.textContent = '✓';

    var title = document.createElement('div');
    title.className = 'verify-success-title';
    title.textContent = '验证成功，积分已到账';

    var phone = document.createElement('div');
    phone.className = 'verify-success-phone';
    phone.textContent = data.phoneNumber || state.hiddenPhone || '';

    var sub = document.createElement('div');
    sub.className = 'verify-success-sub';
    sub.textContent = '以上为完整手机号，请妥善保存';

    var points = document.createElement('div');
    points.className = 'verify-success-points';
    points.textContent = '+' + toFixed2(data.pointsEarned) + ' 积分';

    box.appendChild(icon);
    box.appendChild(title);
    box.appendChild(phone);
    box.appendChild(sub);
    box.appendChild(points);
  }

  async function verifyAuthCode(event) {
    if (event) event.preventDefault();
    if (state.verifying) return;

    var input = $('authCodeInput');
    var code = String(input ? input.value : '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!AUTH_CODE_RE.test(code)) {
      toast('请输入 8 位授权码（大写字母 + 数字）', 'warning');
      if (input) input.focus();
      return;
    }

    var btn = $('verifyBtn');
    state.verifying = true;
    if (btn) {
      btn.disabled = true;
      btn.textContent = '验证中…';
    }

    try {
      var data = await api('/api/verify-authcode', {
        method: 'POST',
        body: JSON.stringify({ authCode: code })
      });
      showVerifySuccess(data);
      if (input) input.value = '';
      if (btn) {
        btn.disabled = true;
        btn.textContent = '✅ 已验证';
      }
      var hint = $('verifyHint');
      if (hint) hint.textContent = '授权码验证成功，积分已计入账户。';
      toast('🎉 验证成功，获得 ' + toFixed2(data.pointsEarned) + ' 积分', 'success');
      await Promise.allSettled([loadRecords(), refreshPoints(), loadMailBadge()]);
    } catch (err) {
      if (btn) {
        btn.disabled = false;
        btn.textContent = '🔓 验证并获取积分';
      }
      if (/身份认证/.test(err.message)) {
        toast('请先完成身份认证', 'error');
        window.setTimeout(function () {
          window.location.href = '/identity_verification.html';
        }, 900);
        return;
      }
      toast(err.message || '验证失败，请稍后重试', 'error');
    } finally {
      state.verifying = false;
    }
  }

  /* ------------------------------------------------------------------ */
  /* 8. 每日签到                                                          */
  /* ------------------------------------------------------------------ */
  function applyAttendance(data) {
    var total = readNumber(data.totalDays, 0);
    var consecutive = readNumber(data.consecutiveDays, 0);
    var daily = readNumber(data.dailyEarnedPoints, readDaily());
    var attended = !!data.hasAttendedToday;

    var totalEl = $('attendanceTotalDays');
    if (totalEl) totalEl.textContent = String(total);
    var consecutiveEl = $('attendanceConsecutiveDays');
    if (consecutiveEl) consecutiveEl.textContent = String(consecutive);
    setDailyEarned(daily);

    var wrapper = $('attendanceBtnWrapper');
    var doneEl = $('attendanceDone');
    var btn = $('attendanceBtn');

    if (attended) {
      clearAttendanceToken();
      if (wrapper) wrapper.hidden = true;
      if (doneEl) doneEl.hidden = false;
      return;
    }

    if (wrapper) wrapper.hidden = false;
    if (doneEl) doneEl.hidden = true;
    if (!btn || state.attending) return;

    if (daily < ATTEND_MIN_DAILY) {
      btn.disabled = true;
      btn.textContent = '⏳ 积分满 3 分可签到（' + daily.toFixed(2) + '/3）';
      clearAttendanceToken();
      return;
    }

    btn.disabled = false;
    btn.textContent = '✅ 每日签到 (+0.3 积分)';
    if (!state.attendanceToken) {
      ensureAttendanceToken(false).catch(function () { /* 点击时会再次尝试 */ });
    }
  }

  async function loadAttendance() {
    var data = await api('/api/attendance-info');
    applyAttendance(data || {});
  }

  function clearAttendanceToken() {
    state.attendanceToken = null;
    state.attendanceNonce = null;
    state.attendanceBodyHash = null;
    state.attendanceExpires = 0;
    if (state.attendanceRenewTimer) {
      window.clearTimeout(state.attendanceRenewTimer);
      state.attendanceRenewTimer = null;
    }
  }

  function scheduleAttendanceRenewal(ttlSeconds) {
    if (state.attendanceRenewTimer) window.clearTimeout(state.attendanceRenewTimer);
    var delay = Math.max(15000, (ttlSeconds - 8) * 1000);
    state.attendanceRenewTimer = window.setTimeout(function () {
      state.attendanceRenewTimer = null;
      if (document.hidden || state.attending) return;
      var btn = $('attendanceBtn');
      if (btn && !btn.disabled) {
        ensureAttendanceToken(true).catch(function () { /* 下次点击再重试 */ });
      }
    }, delay);
  }

  function ensureAttendanceToken(force) {
    if (!force && state.attendanceToken && Date.now() < state.attendanceExpires - 5000) {
      return Promise.resolve(true);
    }
    if (state.attendancePending) return state.attendancePending;

    state.attendancePending = api('/api/attendance/token', { method: 'POST', body: '{}' })
      .then(function (data) {
        if (!data || !data.success || !data.token || !data.nonce) return false;
        state.attendanceToken = data.token;
        state.attendanceNonce = data.nonce;
        state.attendanceBodyHash = typeof data.body_hash === 'string' && data.body_hash ? data.body_hash : null;
        state.attendanceExpires = Date.now() + readNumber(data.expires_in, 90) * 1000;
        scheduleAttendanceRenewal(readNumber(data.expires_in, 90));
        return true;
      })
      .catch(function (err) {
        console.warn('[attendance] 令牌获取失败：', err.message);
        return false;
      })
      .finally(function () {
        state.attendancePending = null;
      });
    return state.attendancePending;
  }

  async function handleAttendance() {
    var btn = $('attendanceBtn');
    if (!btn || state.attending || btn.disabled) return;

    state.attending = true;
    var previousText = btn.textContent;
    var failed = false;
    btn.disabled = true;
    btn.textContent = '签到中…';

    try {
      var ready = await ensureAttendanceToken(false);
      if (!ready) throw new Error('签到校验失败，请刷新页面后重试');

      var dateStr = formatLocalDate(new Date());
      var bodyHash = state.attendanceBodyHash;
      if (!bodyHash) {
        bodyHash = await computeAttendanceBodyHash(dateStr, state.attendanceNonce);
      }
      var data = await api('/api/attendance', {
        method: 'POST',
        body: JSON.stringify({
          attendance_token: state.attendanceToken,
          nonce: state.attendanceNonce,
          date: dateStr,
          body_hash: bodyHash
        })
      });

      clearAttendanceToken();
      var totalEl = $('attendanceTotalDays');
      if (totalEl && data.totalDays !== undefined) totalEl.textContent = String(data.totalDays);
      var consecutiveEl = $('attendanceConsecutiveDays');
      if (consecutiveEl && data.consecutiveDays !== undefined) consecutiveEl.textContent = String(data.consecutiveDays);
      toast('✅ 签到成功，获得 ' + toFixed2(data.pointsEarned) + ' 积分', 'success');
      if (Array.isArray(data.rewards) && data.rewards.length) showRewards(data.rewards);
      await Promise.allSettled([refreshPoints(), loadMailBadge()]);
    } catch (err) {
      failed = true;
      if (/令牌|过期|已使用|篡改|环境异常/.test(err.message || '')) {
        clearAttendanceToken();
      }
      toast(err.message || '签到失败，请稍后重试', 'error');
    } finally {
      state.attending = false;
      btn.textContent = previousText;
      btn.disabled = false;
      if (failed) {
        loadAttendance().catch(function () { /* 静默纠正状态 */ });
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 9. 签到奖励与里程碑                                                  */
  /* ------------------------------------------------------------------ */
  function rewardText(reward) {
    if (typeof reward === 'string' || typeof reward === 'number') return String(reward);
    if (!reward || typeof reward !== 'object') return '奖励已发放';
    var text = reward.description || reward.message || reward.text || reward.name || reward.reward || '';
    if (text) return String(text);
    if (reward.amount) return String(reward.amount);
    return '奖励已发放';
  }

  function rewardIcon(reward) {
    var text = rewardText(reward);
    if (/积分/.test(text)) return '💎';
    if (/卡密|码/.test(text)) return '🎟️';
    if (/刮刮|卡/.test(text)) return '🎫';
    if (/会员|VIP/i.test(text)) return '👑';
    return '🎁';
  }

  function showRewards(rewards) {
    var list = $('rewardList');
    if (!list) return;
    list.textContent = '';
    rewards.forEach(function (reward) {
      var row = document.createElement('div');
      row.className = 'reward-row';
      var icon = document.createElement('span');
      icon.className = 'reward-icon';
      icon.textContent = rewardIcon(reward);
      var text = document.createElement('span');
      text.textContent = rewardText(reward);
      row.appendChild(icon);
      row.appendChild(text);
      list.appendChild(row);
    });
    openModal('attendanceRewardModal');
  }

  function renderMilestones(data) {
    var summary = $('attendanceMilestoneSummary');
    var tracks = $('attendanceMilestoneTracks');
    if (!summary || !tracks) return;

    var segments = [
      '累计签到 ' + readNumber(data.totalDays, 0) + ' 天',
      '连续签到 ' + readNumber(data.consecutiveDays, 0) + ' 天'
    ];
    if (data.scratchRemainingThisMonth !== undefined && data.scratchMonthlyLimit !== undefined) {
      segments.push('本月刮刮乐剩余 ' + data.scratchRemainingThisMonth + '/' + data.scratchMonthlyLimit + ' 张');
    }
    summary.textContent = segments.join(' · ');
    tracks.textContent = '';

    var list = Array.isArray(data.tracks) ? data.tracks : [];
    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'empty-state';
      empty.textContent = '暂无里程碑数据';
      tracks.appendChild(empty);
      return;
    }

    list.forEach(function (track) {
      var box = document.createElement('div');
      box.className = 'milestone-track';

      var head = document.createElement('div');
      head.className = 'milestone-track-head';
      var name = document.createElement('span');
      name.className = 'track-name';
      name.textContent = track.type === 'consecutive' ? '🔥 连续签到' : '📅 累计签到';
      var meta = document.createElement('span');
      meta.className = 'track-meta';
      var cycle = readNumber(track.cycle, 0);
      var days = readNumber(track.days, 0);
      var metaBits = [];
      if (cycle > 0) metaBits.push('第 ' + cycle + ' 周期');
      if (days > 0) metaBits.push('当前 ' + days + ' 天');
      meta.textContent = metaBits.join(' · ') || '成长进度';
      head.appendChild(name);
      head.appendChild(meta);
      box.appendChild(head);

      var ul = document.createElement('ul');
      ul.className = 'milestone-list';
      var items = Array.isArray(track.items) ? track.items : [];
      if (!items.length) {
        var none = document.createElement('li');
        none.className = 'milestone-item';
        none.textContent = '本周期里程碑已全部达成，等待下一周期';
        ul.appendChild(none);
      }

      var unclaimed = items.filter(function (item) {
        return !item.claimed && readNumber(item.daysLeft, 0) > 0;
      });
      var nearest = unclaimed.length
        ? unclaimed.reduce(function (min, item) {
          return Math.min(min, readNumber(item.daysLeft, Infinity));
        }, Infinity)
        : Infinity;

      items.forEach(function (item) {
        var li = document.createElement('li');
        li.className = 'milestone-item';
        var daysLeft = readNumber(item.daysLeft, 0);

        var day = document.createElement('span');
        day.className = 'mi-day';
        day.textContent = '第 ' + readNumber(item.milestoneDay, 0) + ' 天';

        var status = document.createElement('span');
        status.className = 'mi-status';

        if (item.claimed) {
          li.classList.add('is-claimed');
          status.textContent = '已领取';
        } else if (daysLeft <= 0) {
          li.classList.add('is-done');
          status.textContent = '已达成';
        } else {
          status.textContent = '还差 ' + daysLeft + ' 天';
          if (daysLeft === nearest) li.classList.add('is-next');
        }

        var reward = document.createElement('span');
        reward.className = 'mi-reward';
        if (item.rewardPreview) {
          reward.textContent = '奖励：' + item.rewardPreview;
        } else if (item.claimed) {
          reward.textContent = '奖励已领取';
        } else if (daysLeft <= 0) {
          reward.textContent = '已达成，奖励按规则发放';
        } else {
          reward.textContent = '达成后自动发放奖励';
        }

        li.appendChild(day);
        li.appendChild(status);
        li.appendChild(reward);
        ul.appendChild(li);
      });

      box.appendChild(ul);
      tracks.appendChild(box);
    });
  }

  async function showMilestones() {
    var modal = $('attendanceMilestoneModal');
    if (!modal) return;
    var summary = $('attendanceMilestoneSummary');
    var tracks = $('attendanceMilestoneTracks');
    if (summary) summary.textContent = '正在加载签到里程碑…';
    if (tracks) tracks.textContent = '';
    openModal('attendanceMilestoneModal');

    try {
      var data = await api('/api/attendance/milestones');
      renderMilestones(data || {});
    } catch (err) {
      if (summary) summary.textContent = '里程碑加载失败：' + (err.message || '请稍后重试');
    }
  }

  /* ------------------------------------------------------------------ */
  /* 10. 公告                                                            */
  /* ------------------------------------------------------------------ */
  function linkifyAnnouncement(content) {
    var text = String(content == null ? '' : content);
    var urlRe = /https?:\/\/[^\s<>"']+/g;
    var out = '';
    var last = 0;
    var match;
    while ((match = urlRe.exec(text)) !== null) {
      out += esc(text.slice(last, match.index)).replace(/\n/g, '<br>');
      var href = esc(match[0]);
      out += '<a href="' + href + '" target="_blank" rel="noopener noreferrer">' + href + '</a>';
      last = match.index + match[0].length;
    }
    out += esc(text.slice(last)).replace(/\n/g, '<br>');
    return out;
  }

  function setAnnouncementCollapsed(collapsed) {
    state.announcementCollapsed = !!collapsed;
    safeSetItem('announcement_collapsed', String(state.announcementCollapsed));
    var list = $('announcementList');
    var btn = $('toggleAnnouncementBtn');
    if (list) list.classList.toggle('collapsed', state.announcementCollapsed);
    if (btn) btn.setAttribute('aria-expanded', String(!state.announcementCollapsed));
  }

  async function loadAnnouncements() {
    var section = $('announcementSection');
    var list = $('announcementList');
    if (!section || !list) return;

    var data;
    try {
      data = await api('/api/announcements');
    } catch (err) {
      section.hidden = true;
      return;
    }

    var items = data && Array.isArray(data.announcements) ? data.announcements : [];
    if (!items.length) {
      section.hidden = true;
      return;
    }

    section.hidden = false;
    list.textContent = '';
    items.forEach(function (announcement) {
      var item = document.createElement('div');
      item.className = 'announcement-item';
      var type = String(announcement.type || 'info').toLowerCase();
      if (type === 'error') type = 'danger';
      if (/^(info|success|warning|danger)$/.test(type)) item.classList.add(type);
      if (announcement.is_sticky) item.classList.add('sticky');

      var title = document.createElement('div');
      title.className = 'announcement-title';
      if (announcement.is_sticky) {
        var pin = document.createElement('span');
        pin.textContent = '📌';
        title.appendChild(pin);
      }
      var titleText = document.createElement('span');
      titleText.textContent = announcement.title || '系统公告';
      title.appendChild(titleText);

      var content = document.createElement('div');
      content.className = 'announcement-content';
      content.innerHTML = linkifyAnnouncement(announcement.content || '');

      var time = document.createElement('span');
      time.className = 'announcement-time';
      time.textContent = formatDateTime(announcement.created_at);

      item.appendChild(title);
      item.appendChild(content);
      if (time.textContent) item.appendChild(time);
      list.appendChild(item);
    });

    setAnnouncementCollapsed(state.announcementCollapsed);
  }

  /* ------------------------------------------------------------------ */
  /* 11. 邮箱红点与加成状态                                               */
  /* ------------------------------------------------------------------ */
  function applyMailBadge(count) {
    var badge = $('mailBadge');
    var link = $('mailLink');
    var total = readNumber(count, 0);
    if (badge) {
      badge.textContent = total > 99 ? '99+' : String(total);
      badge.hidden = total <= 0;
    }
    if (link) link.classList.toggle('has-mail', total > 0);
  }

  async function claimDailyBonus() {
    var btn = $('claimDailyBonusBtn');
    if (!btn || btn.disabled) return;
    var label = btn.textContent;
    btn.disabled = true;
    btn.textContent = '领取中…';
    try {
      var data = await api('/api/claim-daily-bonus', { method: 'POST', body: '{}' });
      toast(data.message || '奖励已领取，卡密已放入背包', 'success');
      var section = $('dailyBonusSection');
      if (section) section.hidden = true;
      await loadMailBadge();
    } catch (err) {
      toast(err.message || '领取失败，请稍后重试', 'error');
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  async function loadMailBadge() {
    var data = await api('/api/mail/list');
    var total = readNumber(data.total, 0);
    if (!total && Array.isArray(data.attachments)) total = data.attachments.length;
    applyMailBadge(total);
  }

  function applyBoostStatus(data) {
    var box = $('boostIndicator');
    var timer = $('boostTimer');
    if (!box || !timer) return;
    if (state.boostTimer) {
      window.clearInterval(state.boostTimer);
      state.boostTimer = null;
    }
    var seconds = readNumber(data && data.boostExpiresIn, 0);
    if (!data || !data.boostActive || seconds <= 0) {
      box.hidden = true;
      return;
    }
    box.hidden = false;
    box.title = data.boostType ? String(data.boostType) : '高级加成进行中';
    var end = Date.now() + seconds * 1000;
    var tick = function () {
      var left = end - Date.now();
      if (left <= 0) {
        window.clearInterval(state.boostTimer);
        state.boostTimer = null;
        box.hidden = true;
        return;
      }
      timer.textContent = formatClock(left);
    };
    tick();
    state.boostTimer = window.setInterval(tick, 1000);
  }

  async function loadBoostStatus() {
    var data = await api('/api/get-boost-status');
    applyBoostStatus(data || {});
  }

  /* ------------------------------------------------------------------ */
  /* 12. 注销账号                                                        */
  /* ------------------------------------------------------------------ */
  function resetSendCodeButton() {
    var btn = $('sendCancelEmailCodeBtn');
    if (!btn) return;
    btn.disabled = false;
    btn.textContent = '发送验证码';
  }

  function stopCancelCountdown() {
    if (state.cancelTimer) {
      window.clearInterval(state.cancelTimer);
      state.cancelTimer = null;
    }
    state.cancelLeft = 0;
  }

  function startCancelCountdown(seconds) {
    stopCancelCountdown();
    var btn = $('sendCancelEmailCodeBtn');
    var note = $('cancelEmailCountdown');
    state.cancelLeft = Math.max(1, seconds);
    if (btn) btn.disabled = true;
    var tick = function () {
      if (state.cancelLeft <= 0) {
        stopCancelCountdown();
        resetSendCodeButton();
        if (note) note.textContent = '';
        return;
      }
      if (btn) btn.textContent = state.cancelLeft + ' 秒后重发';
      if (note) note.textContent = '验证码 5 分钟内有效，请留意垃圾邮件箱';
      state.cancelLeft -= 1;
    };
    tick();
    state.cancelTimer = window.setInterval(tick, 1000);
  }

  function openCancellationModal() {
    var modal = $('cancellationModal');
    if (!modal) return;
    var emailInput = $('cancelEmailInput');
    if (emailInput) emailInput.value = state.userEmail || '';
    var codeInput = $('cancelEmailCode');
    if (codeInput) codeInput.value = '';
    var promise = $('promiseCheckbox');
    if (promise) promise.checked = false;
    setFormMessage('', '');
    var confirmBtn = $('confirmCancellationBtn');
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.textContent = '确认注销（邮箱验证）';
    }
    var note = $('cancelEmailCountdown');
    if (note) note.textContent = '';
    stopCancelCountdown();
    resetSendCodeButton();
    openModal('cancellationModal');
    if (emailInput) {
      window.setTimeout(function () {
        emailInput.focus();
      }, 80);
    }
  }

  async function sendCancelCode() {
    var email = String(($('cancelEmailInput') || {}).value || '').trim();
    if (!EMAIL_RE.test(email)) {
      setFormMessage('请输入正确的邮箱地址', 'error');
      return;
    }
    if (state.cancelTimer) return;

    var btn = $('sendCancelEmailCodeBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '发送中…';
    }

    try {
      var data = await api('/api/send-verification-code', {
        method: 'POST',
        body: JSON.stringify({ email: email, purpose: '注销' })
      });
      setFormMessage(data.message || '验证码已发送，请查收邮箱', 'success');
      startCancelCountdown(60);
    } catch (err) {
      setFormMessage(err.message || '验证码发送失败，请稍后重试', 'error');
      resetSendCodeButton();
    }
  }

  async function confirmCancellation() {
    var email = String(($('cancelEmailInput') || {}).value || '').trim();
    var code = String(($('cancelEmailCode') || {}).value || '').trim();
    var promise = $('promiseCheckbox');

    if (!EMAIL_RE.test(email)) {
      setFormMessage('请输入账号绑定的邮箱地址', 'error');
      return;
    }
    if (!/^\d{6}$/.test(code)) {
      setFormMessage('请输入 6 位数字邮箱验证码', 'error');
      return;
    }
    if (!promise || !promise.checked) {
      setFormMessage('请先勾选确认条款', 'error');
      return;
    }

    var btn = $('confirmCancellationBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = '注销中…';
    }
    setFormMessage('', '');

    try {
      var data = await api('/api/account/cancel', {
        method: 'POST',
        body: JSON.stringify({
          email: email,
          verification_code: code,
          promise_agreed: true
        })
      });
      setFormMessage(data.message || '账号已注销，感谢您的使用', 'success');
      clearAuthCookies();
      stopAllTimers();
      window.setTimeout(function () {
        window.location.href = '/login.html';
      }, 1600);
    } catch (err) {
      setFormMessage(err.message || '注销失败，请稍后重试', 'error');
      if (btn) {
        btn.disabled = false;
        btn.textContent = '确认注销（邮箱验证）';
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /* 13. 弹窗与加载层                                                    */
  /* ------------------------------------------------------------------ */
  function syncModalLock() {
    var open = document.querySelector('.modal:not([hidden])');
    document.body.classList.toggle('modal-open', !!open);
  }

  function openModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    syncModalLock();
    var target = modal.querySelector('input, .modal-x, .btn');
    if (target) {
      window.setTimeout(function () {
        try {
          target.focus();
        } catch (err) {
          /* 忽略 */
        }
      }, 60);
    }
  }

  function closeModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    syncModalLock();
    if (id === 'cancellationModal') {
      stopCancelCountdown();
      resetSendCodeButton();
    }
  }

  function closeTopModal() {
    var open = document.querySelectorAll('.modal:not([hidden])');
    if (!open.length) return;
    var modal = open[open.length - 1];
    closeModal(modal.id);
  }

  function setBootMessage(title, sub) {
    var t = $('bootTitle');
    var s = $('bootSub');
    if (t) t.textContent = title;
    if (s) s.textContent = sub;
  }

  function showBoot() {
    var boot = $('bootScreen');
    if (!boot) return;
    boot.hidden = false;
    boot.classList.remove('is-hidden', 'is-error');
    var spinner = $('bootSpinner');
    if (spinner) spinner.hidden = false;
    var retry = $('bootRetryBtn');
    if (retry) retry.hidden = true;
    setBootMessage('正在载入主控台…', '校验登录状态与账户信息');
  }

  function hideBoot() {
    var boot = $('bootScreen');
    if (!boot) return;
    boot.classList.add('is-hidden');
    window.setTimeout(function () {
      if (boot.classList.contains('is-hidden')) boot.hidden = true;
    }, 380);
  }

  function showBootError(message) {
    var boot = $('bootScreen');
    if (!boot) return;
    boot.hidden = false;
    boot.classList.add('is-error');
    boot.classList.remove('is-hidden');
    var spinner = $('bootSpinner');
    if (spinner) spinner.hidden = true;
    var retry = $('bootRetryBtn');
    if (retry) retry.hidden = false;
    setBootMessage('暂时无法载入主控台', message);
  }

  /* ------------------------------------------------------------------ */
  /* 14. 定时器收尾                                                      */
  /* ------------------------------------------------------------------ */
  function stopAllTimers() {
    if (state.cooldownTimer) window.clearInterval(state.cooldownTimer);
    state.cooldownTimer = null;
    state.cooldownEnd = 0;
    if (state.boostTimer) window.clearInterval(state.boostTimer);
    state.boostTimer = null;
    if (state.mailTimer) window.clearInterval(state.mailTimer);
    state.mailTimer = null;
    stopCancelCountdown();
    clearAttendanceToken();
  }

  function startPolling() {
    if (state.mailTimer) return;
    state.mailTimer = window.setInterval(function () {
      if (document.hidden) return;
      loadMailBadge().catch(function () { /* 轮询失败静默 */ });
    }, MAIL_POLL_MS);
  }

  function clearAuthCookies() {
    try {
      document.cookie = 'csrf_token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict; Secure';
    } catch (err) {
      /* 忽略 */
    }
    state.csrf = null;
    state.csrfAt = 0;
  }

  /* ------------------------------------------------------------------ */
  /* 15. 启动与鉴权                                                      */
  /* ------------------------------------------------------------------ */
  async function bootstrap() {
    if (state.booting) return;
    state.booting = true;
    showBoot();

    try {
      var data = await api('/api/check-auth');
      if (!data || !data.authenticated) {
        window.location.replace('/login.html');
        return;
      }

      state.user = data.username || '';
      state.userEmail = data.email || '';
      state.verified = !!data.isVerified;
      renderAccount(data);
      if (data.totalPoints !== undefined) setPoints(data.totalPoints);
      setDailyEarned(data.dailyEarnedPoints || 0);

      var warn = $('identityWarning');
      var main = $('mainContent');

      if (!state.verified) {
        if (warn) warn.hidden = false;
        if (main) main.hidden = true;
        hideBoot();
        return;
      }

      if (warn) warn.hidden = true;
      if (main) main.hidden = false;

      await Promise.allSettled([
        refreshPoints(),
        loadRecords(),
        loadMailBadge(),
        loadBoostStatus(),
        loadAnnouncements()
      ]);

      if (data.dailyBonusCode) showDailyBonus();
      startPolling();
      hideBoot();
    } catch (err) {
      if (err.status === 401 || /登录|踢|kicked/i.test(err.message || '')) {
        window.location.replace('/login.html');
        return;
      }
      showBootError(err.message || '网络异常，请稍后重试');
    } finally {
      state.booting = false;
    }
  }

  async function refreshAll() {
    var btn = $('refreshBtn');
    if (btn) btn.classList.add('spinning');
    try {
      await Promise.all([refreshPoints(), loadRecords(), loadMailBadge()]);
      toast('数据已更新', 'success');
    } catch (err) {
      toast(err.message || '刷新失败，请稍后重试', 'error');
    } finally {
      window.setTimeout(function () {
        if (btn) btn.classList.remove('spinning');
      }, 500);
    }
  }

  async function handleLogout() {
    var btn = $('logoutBtn');
    if (btn) btn.disabled = true;
    try {
      await api('/api/logout', { method: 'POST', body: '{}' });
    } catch (err) {
      /* 退出失败也继续清理本地状态 */
    }
    stopAllTimers();
    clearAuthCookies();
    window.location.href = '/login.html';
  }

  /* ------------------------------------------------------------------ */
  /* 16. 事件绑定                                                        */
  /* ------------------------------------------------------------------ */
  function bindEvents() {
    var generateBtn = $('generateBtn');
    if (generateBtn) generateBtn.addEventListener('click', generatePhone);

    var verifyForm = $('verifyForm');
    if (verifyForm) verifyForm.addEventListener('submit', verifyAuthCode);

    var authCodeInput = $('authCodeInput');
    if (authCodeInput) {
      authCodeInput.addEventListener('input', onAuthCodeInput);
    }

    var attendanceBtn = $('attendanceBtn');
    if (attendanceBtn) attendanceBtn.addEventListener('click', handleAttendance);

    var milestoneBtn = $('attendanceMilestoneBtn');
    if (milestoneBtn) milestoneBtn.addEventListener('click', showMilestones);

    var claimBtn = $('claimDailyBonusBtn');
    if (claimBtn) claimBtn.addEventListener('click', claimDailyBonus);

    var toggleBtn = $('toggleAnnouncementBtn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', function () {
        setAnnouncementCollapsed(!state.announcementCollapsed);
      });
    }

    var logoutBtn = $('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', handleLogout);

    var cancelBtn = $('cancellationBtn');
    if (cancelBtn) cancelBtn.addEventListener('click', openCancellationModal);

    var closeCancel = $('closeCancellationModal');
    if (closeCancel) {
      closeCancel.addEventListener('click', function () {
        closeModal('cancellationModal');
      });
    }

    var sendCodeBtn = $('sendCancelEmailCodeBtn');
    if (sendCodeBtn) sendCodeBtn.addEventListener('click', sendCancelCode);

    var confirmBtn = $('confirmCancellationBtn');
    if (confirmBtn) confirmBtn.addEventListener('click', confirmCancellation);

    var refreshBtn = $('refreshBtn');
    if (refreshBtn) refreshBtn.addEventListener('click', refreshAll);

    var retryBtn = $('bootRetryBtn');
    if (retryBtn) retryBtn.addEventListener('click', bootstrap);

    document.addEventListener('click', function (event) {
      var closer = event.target.closest('[data-close]');
      if (closer) {
        closeModal(closer.getAttribute('data-close'));
        return;
      }
      if (event.target.classList && event.target.classList.contains('modal')) {
        closeModal(event.target.id);
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closeTopModal();
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        loadMailBadge().catch(function () { /* 静默 */ });
      }
    });

    var promise = $('promiseCheckbox');
    if (promise) {
      promise.addEventListener('change', function () {
        if (promise.checked) setFormMessage('', '');
      });
    }
  }

  function init() {
    state.announcementCollapsed = safeGetItem('announcement_collapsed') === 'true';
    var list = $('announcementList');
    var btn = $('toggleAnnouncementBtn');
    if (list) list.classList.toggle('collapsed', state.announcementCollapsed);
    if (btn) btn.setAttribute('aria-expanded', String(!state.announcementCollapsed));

    bindEvents();
    bootstrap();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
