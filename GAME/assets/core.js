const AC = window.AC = {};
AC.state = {
  view: 'lobby',
  games: [],
  catalog: [],
  stats: null,
  points: null,
  member: null,
  season: null,
  tasks: null,
  gcoin: null,
  dashboard: null,
  tiers: [],
  coupons: [],
  supreme: null,
  collection: null,
  profile: null,
  history: null,
  achievements: null,
  titles: null,
  level: null,
  items: null,
  loading: true
};
AC.catalog = [
  {id:'dice',name:'骰子对决',emoji:'🎲',cat:'classic',tag:'人气',min:5,max:80,desc:'三骰定胜负，比大比小由你定',rule:'系统掷出双方各三枚骰子。可选择比大、比小、猜单双、猜总点数或押豹子。押中豹子奖励翻倍。'},
  {id:'blackjack',name:'二十一点',emoji:'🃏',cat:'classic',tag:'',min:10,max:110,desc:'逼近 21 点，比庄家更接近',rule:'开局各发两张牌，庄家点数小于 17 必须补牌。你的点数不超过 21 且大于庄家即获胜。洞察道具可触发保险。'},
  {id:'guess_number',name:'猜数字',emoji:'🎯',cat:'classic',tag:'',min:8,max:60,desc:'有限次数内锁定隐藏数字',rule:'系统在区间内生成一个隐藏数字，每次提交后会提示偏大或偏小。用越少的次数猜中，奖励越高。'},
  {id:'rock_paper_scissors',name:'石头剪刀布',emoji:'✊',cat:'classic',tag:'',min:3,max:25,desc:'五局三胜，与 AI 心理博弈',rule:'与 AI 进行多轮对决，先赢下 3 局者获得整场胜利。平局不计分，最多进行 10 轮。'},
  {id:'roulette',name:'极光轮盘',emoji:'🎡',cat:'classic',tag:'高倍',min:8,max:100,desc:'37 格轮盘，单号 36 倍',rule:'轮盘包含 0-36。可押单号、红黑、单双、大小或组合。单号命中 36 倍，组合命中 4 倍。'},
  {id:'whack_mole',name:'敲击地鼠',emoji:'🔨',cat:'classic',tag:'',min:8,max:50,desc:'30 秒手速挑战，避开炸弹',rule:'在限定时间内敲击冒头的地鼠，每次得分，误敲炸弹会扣分。最终按分数结算奖励。'},
  {id:'lucky_wheel',name:'幸运轮盘',emoji:'🎰',cat:'member',tag:'会员',min:5,max:80,desc:'转动命运之轮，最高 20 倍',rule:'黄金会员及以上可用。轮盘包含 1-20 倍奖励与谢谢参与，每次转动随机落点。'},
  {id:'memory_cards',name:'记忆翻牌',emoji:'🃏',cat:'member',tag:'会员',min:8,max:108,desc:'翻牌配对，步数越少奖励越高',rule:'钻石会员及以上可用。翻开两张相同的牌即可配对，全部配对完成即获胜。步数越少，奖励越高。'},
  {id:'dice_royale',name:'骰子王者',emoji:'👑',cat:'member',tag:'会员',min:30,max:240,desc:'五骰对决，皇家骰双倍',rule:'黄金会员及以上可用。双方各掷五枚骰子，按点数计分，总分高者获胜。出现三枚及以上同点触发皇家骰，奖励翻倍。'},
  {id:'blackjack_tournament',name:'21点锦标赛',emoji:'🏆',cat:'member',tag:'会员',min:50,max:400,desc:'三局两胜，全胜奖励翻倍',rule:'钻石会员及以上可用。连续进行三局 21 点对决，赢下两局即获胜，三局全胜奖励翻倍。'},
  {id:'treasure_hunt',name:'寻宝迷宫',emoji:'💎',cat:'member',tag:'会员',min:40,max:360,desc:'九宫格寻宝，避开爆炸陷阱',rule:'至尊会员专属。九宫格中藏有宝藏与炸弹，找到 3 个及以上宝藏即获胜，宝藏越多奖励越高。'},
  {id:'boss_battle',name:'BOSS 挑战',emoji:'👾',cat:'member',tag:'会员',min:60,max:600,desc:'自动战斗，击败深渊领主',rule:'至尊会员专属。你与 BOSS 轮流攻击，暴击造成 1.5 倍伤害。在 20 回合内击破 BOSS 即获胜。'}
];
AC.viewMeta = {
  lobby: {title:'游戏大厅', kicker:'GAME CENTER', icon:'home'},
  games: {title:'全部游戏', kicker:'ARCADE LIBRARY', icon:'gamepad'},
  season: {title:'星穹赛季', kicker:'SEASON PASS', icon:'trophy'},
  member: {title:'会员俱乐部', kicker:'MEMBERSHIP', icon:'crown'},
  wallet: {title:'G币钱包', kicker:'G-COIN WALLET', icon:'coin'},
  welfare: {title:'每日福利', kicker:'DAILY REWARDS', icon:'gift'},
  collection: {title:'卡牌收藏', kicker:'CARD COLLECTION', icon:'cards'},
  profile: {title:'个人中心', kicker:'PLAYER PROFILE', icon:'user'}
};
AC.nav = [
  {view:'lobby', label:'游戏大厅', icon:'home'},
  {view:'games', label:'全部游戏', icon:'gamepad'},
  {view:'season', label:'星穹赛季', icon:'trophy'},
  {view:'member', label:'会员俱乐部', icon:'crown'},
  {view:'wallet', label:'G币钱包', icon:'coin'},
  {view:'welfare', label:'每日福利', icon:'gift'},
  {view:'collection', label:'卡牌收藏', icon:'cards'},
  {view:'profile', label:'个人中心', icon:'user'}
];
AC.icons = {
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/>',
  gamepad:'<path d="M6 11h4M8 9v4"/><path d="M15.5 11.5h.01M18 10h.01"/><rect x="2" y="6" width="20" height="12" rx="5"/>',
  trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4"/><path d="M12 13v4M8 21h8M9 21v-2h6v2"/>',
  crown:'<path d="m3 7 4 3 5-6 5 6 4-3-2 12H5L3 7Z"/><path d="M6 22h12"/>',
  coin:'<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.2c0-1.1 1.1-1.8 2.5-1.8s2.5.7 2.5 1.8c0 2.7-5 1.3-5 4 0 1.1 1.1 1.8 2.5 1.8s2.5-.7 2.5-1.8"/>',
  gift:'<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M3 12h18M12 8v13"/><path d="M12 8c-1.5 0-4-.6-4-2.5C8 4 9.2 3 10.5 3 12 3 12 6 12 8Zm0 0c1.5 0 4-.6 4-2.5C16 4 14.8 3 13.5 3 12 3 12 6 12 8Z"/>',
  cards:'<rect x="7" y="3" width="12" height="16" rx="2"/><path d="M5 6H4a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1v-1"/><path d="M13 8v6M10.5 9.8c0-.9.9-1.4 2-1.4s2 .5 2 1.4c0 2-3.5 1.1-3.5 3.1 0 .9.9 1.4 2 1.4s2-.5 2-1.4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  play:'<path d="M8 5v14l11-7L8 5Z"/>',
  bolt:'<path d="M13 2 4 14h6l-1 8 9-12h-6l1-8Z"/>',
  check:'<path d="m5 13 4 4L19 7"/>',
  lock:'<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  fire:'<path d="M12 3s5 4.5 5 9a5 5 0 0 1-10 0c0-2 1-3.5 1-3.5S9 11 10.5 11c1 0 1.5-.7 1.5-1.7C12 7.5 12 3 12 3Z"/>',
  shield:'<path d="M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/>',
  chevron:'<path d="m9 5 7 7-7 7"/>',
  history:'<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/><path d="M12 8v4l3 2"/>',
  star:'<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>'
};
AC.icon = function(name, cls){
  const p = AC.icons[name] || AC.icons.spark;
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"' + (cls ? ' class="' + cls + '"' : '') + '>' + p + '</svg>';
};
AC.$$ = function(sel){ return Array.prototype.slice.call(document.querySelectorAll(sel)); };
AC.esc = function(v){
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });
};
AC.fmt = function(n, digits){
  const num = Number(n || 0);
  if (!isFinite(num)) return '0';
  if (digits != null) return num.toFixed(digits);
  if (Math.abs(num) >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (Math.abs(num) >= 10000) return (num / 1000).toFixed(1) + 'K';
  return String(Math.round(num));
};
AC.fmt2 = function(n){ return Number(n || 0).toFixed(2).replace(/\.00$/, ''); };
AC.timeAgo = function(ts){
  const t = Number(ts || 0);
  if (!t) return '';
  const d = new Date(t);
  return d.toLocaleDateString('zh-CN', {month:'2-digit', day:'2-digit'}) + ' ' + d.toLocaleTimeString('zh-CN', {hour:'2-digit', minute:'2-digit'});
};
AC.pct = function(cur, target){
  const c = Number(cur || 0), t = Number(target || 0);
  if (t <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(c / t * 100)));
};
AC.csrfPromise = null;
AC.getCsrf = function(){
  if (AC.csrfPromise) return AC.csrfPromise;
  const fromCookie = document.cookie.split('; ').find(function(x){ return x.indexOf('csrf_token=') === 0; });
  const token = fromCookie ? decodeURIComponent(fromCookie.split('=').slice(1).join('=')) : '';
  if (token) return Promise.resolve(token);
  AC.csrfPromise = fetch('/api/csrf-token', {credentials:'include'}).then(function(r){ return r.json(); }).then(function(d){
    AC.csrfPromise = null;
    return d.csrf_token || '';
  }).catch(function(){ AC.csrfPromise = null; return ''; });
  return AC.csrfPromise;
};
AC.api = async function(path, options){
  const opt = options || {};
  const method = (opt.method || 'GET').toUpperCase();
  const headers = Object.assign({}, opt.headers || {});
  const init = {method:method, credentials:'include', headers:headers};
  if (method !== 'GET' && method !== 'HEAD') {
    headers['Content-Type'] = 'application/json';
    headers['X-CSRF-Token'] = await AC.getCsrf();
    init.body = JSON.stringify(opt.body || {});
  }
  const res = await fetch(path, init);
  let data = {};
  try { data = await res.json(); } catch (e) { data = {}; }
  if (res.status === 401) {
    window.location.replace('/');
    throw new Error(data.error || '登录状态已失效');
  }
  if (res.status === 403 && data.csrf_error) {
    AC.csrfPromise = null;
    if (!opt.retried) {
      const retry = Object.assign({}, opt, {retried:true});
      return AC.api(path, retry);
    }
  }
  if (!res.ok) {
    const err = new Error(data.error || ('请求失败 ' + res.status));
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
};
AC.toast = function(message, type){
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast ' + (type || '');
  const ico = type === 'ok' ? '✅' : (type === 'err' ? '⚠️' : '✨');
  el.innerHTML = '<span class="ti">' + ico + '</span><span>' + AC.esc(message) + '</span>';
  root.appendChild(el);
  setTimeout(function(){
    el.style.transition = 'opacity .3s, transform .3s';
    el.style.opacity = '0';
    el.style.transform = 'translateY(8px)';
    setTimeout(function(){ el.remove(); }, 320);
  }, 3200);
};
AC.modal = function(opts){
  AC.closeOverlay();
  const root = document.getElementById('overlayRoot');
  const wrap = document.createElement('div');
  wrap.className = 'modal';
  wrap.setAttribute('data-overlay', 'modal');
  wrap.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><b>' + AC.esc(opts.title || '') + '</b><button class="close-x" data-act="overlay-close" aria-label="关闭">' + AC.icon('close') + '</button></div>' +
    '<div class="modal-body">' + (opts.body || '') + '</div>' +
    (opts.footer ? '<div class="modal-foot">' + opts.footer + '</div>' : '') +
    '</div>';
  wrap.addEventListener('click', function(e){
    if (e.target === wrap) AC.closeOverlay();
  });
  root.appendChild(wrap);
};
AC.closeOverlay = function(){
  const root = document.getElementById('overlayRoot');
  if (root) root.innerHTML = '';
};
AC.confetti = function(){
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.getElementById('confetti');
  if (!root) return;
  const colors = ['#5eead4','#8b5cf6','#fbbf24','#fb7185','#818cf8'];
  for (let i = 0; i < 28; i++) {
    const p = document.createElement('i');
    p.style.left = (10 + Math.random() * 80) + 'vw';
    p.style.top = '-12px';
    p.style.background = colors[i % colors.length];
    p.style.setProperty('--dx', ((Math.random() - 0.5) * 180) + 'px');
    p.style.animationDelay = (Math.random() * 0.4) + 's';
    p.style.animationDuration = (1.3 + Math.random() * 0.9) + 's';
    root.appendChild(p);
    setTimeout(function(){ p.remove(); }, 2600);
  }
};
AC.qqAvatarUrl = function(qq){
  const v = String(qq == null ? '' : qq).trim();
  if (!/^\d{5,15}$/.test(v)) return '';
  return 'https://q1.qlogo.cn/g?b=qq&nk=' + v + '&s=640';
};
AC.avatarContent = function(qq, fallback){
  const url = AC.qqAvatarUrl(qq);
  const fb = AC.esc(String(fallback == null ? '玩' : fallback).charAt(0) || '玩');
  if (!url) return fb;
  return '<img class="qq-ava" src="' + url + '" alt="QQ头像" referrerpolicy="no-referrer" data-fb="' + fb + '" onerror="this.parentNode.textContent=this.dataset.fb;this.remove()">';
};
AC.updateHeader = function(){
  const s = AC.state.stats || {};
  const g = s.gcoins || AC.state.gcoin || {};
  const points = AC.state.points || {};
  const gcoinEl = document.getElementById('gcoinVal');
  const pointsEl = document.getElementById('pointsVal');
  if (gcoinEl) gcoinEl.textContent = AC.fmt(g.balance || 0);
  if (pointsEl) pointsEl.textContent = AC.fmt(points.totalPoints != null ? points.totalPoints : 0);
  const tier = AC.state.member && AC.state.member.is_member ? (AC.state.member.tier_name || '会员') : '普通玩家';
  const sideAva = document.getElementById('sideAva');
  const sideName = document.getElementById('sideName');
  const sideTier = document.getElementById('sideTier');
  const avatarBtn = document.getElementById('avatarBtn');
  const initial = tier.charAt(0);
  const qq = (AC.state.stats && AC.state.stats.qq_number) || '';
  if (sideAva) sideAva.innerHTML = AC.avatarContent(qq, initial);
  if (avatarBtn) avatarBtn.innerHTML = AC.avatarContent(qq, initial);
  if (sideName) sideName.textContent = '星穹旅人';
  if (sideTier) sideTier.textContent = tier;
  AC.renderSideSeason();
};
AC.renderSideSeason = function(){
  const el = document.getElementById('sideSeason');
  if (!el) return;
  const s = AC.state.season;
  if (!s) return;
  const rank = s.current_rank || {};
  const next = s.next_rank;
  const progress = next ? Math.max(0, Math.min(100, Number(s.progress || 0))) : 100;
  el.innerHTML =
    '<div class="ss-top"><span>SEASON ' + AC.esc(s.season_number || '') + '</span><span>' + AC.esc(rank.icon || '✦') + '</span></div>' +
    '<b>' + AC.esc(rank.name || '未定级') + '</b>' +
    '<small>' + (next ? ('还需 ' + AC.fmt2(Math.max(0, Number(next.min_score || 0) - Number(s.score || 0))) + ' 分晋升 ' + AC.esc(next.name)) : '已达最高段位') + '</small>' +
    '<div class="bar"><i style="width:' + progress + '%"></i></div>';
};
AC.renderNav = function(){
  const nav = document.getElementById('sideNav');
  if (nav) {
    nav.innerHTML = AC.nav.map(function(n){
      return '<a class="nav-item" data-act="nav" data-view="' + n.view + '" href="#/' + n.view + '">' + AC.icon(n.icon) + '<span>' + n.label + '</span></a>';
    }).join('');
  }
  const bottom = document.getElementById('bottomNav');
  if (bottom) {
    const items = AC.nav.filter(function(n){ return ['lobby','games','season','welfare','profile'].indexOf(n.view) >= 0; });
    bottom.innerHTML = items.map(function(n){
      return '<a class="bn" data-act="nav" data-view="' + n.view + '" href="#/' + n.view + '">' + AC.icon(n.icon) + '<span>' + n.label.replace('游戏','') + '</span></a>';
    }).join('');
  }
};
AC.setActiveNav = function(view){
  document.querySelectorAll('.nav-item,.bn').forEach(function(el){
    const on = el.getAttribute('data-view') === view;
    el.classList.toggle('on', on);
  });
};
AC.setMeta = function(view){
  const m = AC.viewMeta[view] || AC.viewMeta.lobby;
  const t = document.getElementById('pageTitle');
  const k = document.getElementById('pageKicker');
  if (t) t.textContent = m.title;
  if (k) k.textContent = m.kicker;
  document.title = m.title + ' · 星穹游乐场';
  AC.setActiveNav(view);
};
AC.loadCore = async function(){
  const results = await Promise.allSettled([
    AC.api('/api/game/list'),
    AC.api('/api/game/stats'),
    AC.api('/api/get-points'),
    AC.api('/api/gcoin/balance'),
    AC.api('/api/membership/status'),
    AC.api('/api/game/season/status'),
    AC.api('/api/game/dashboard'),
    AC.api('/api/membership/tiers')
  ]);
  const val = function(i, fallback){ return results[i].status === 'fulfilled' ? results[i].value : fallback; };
  AC.state.games = val(0, {games:[]}).games || [];
  AC.state.stats = val(1, null);
  AC.state.points = val(2, null);
  AC.state.gcoin = val(3, null);
  AC.state.member = val(4, null);
  AC.state.season = val(5, null);
  AC.state.dashboard = val(6, null);
  AC.state.tiers = val(7, {tiers:[]}).tiers || [];
  AC.state.loading = false;
  AC.updateHeader();
};
AC.refreshStats = async function(){
  const results = await Promise.allSettled([
    AC.api('/api/game/stats'),
    AC.api('/api/get-points'),
    AC.api('/api/gcoin/balance'),
    AC.api('/api/game/season/status'),
    AC.api('/api/game/dashboard')
  ]);
  if (results[0].status === 'fulfilled') AC.state.stats = results[0].value;
  if (results[1].status === 'fulfilled') AC.state.points = results[1].value;
  if (results[2].status === 'fulfilled') AC.state.gcoin = results[2].value;
  if (results[3].status === 'fulfilled') AC.state.season = results[3].value;
  if (results[4].status === 'fulfilled') AC.state.dashboard = results[4].value;
  AC.updateHeader();
};
AC.gameById = function(id){
  return AC.catalog.find(function(g){ return g.id === id; });
};
AC.serverGame = function(id){
  return (AC.state.games || []).find(function(g){ return g.id === id; });
};
AC.tierRank = {none:0, normal:1, gold:2, diamond:3, supreme:4};
AC.memberReq = {lucky_wheel:2, dice_royale:2, memory_cards:3, blackjack_tournament:3, treasure_hunt:4, boss_battle:4};
AC.isUnlocked = function(id){
  const g = AC.gameById(id);
  if (!g || g.cat !== 'member') return true;
  const m = AC.state.member || {};
  const tier = String(m.tier || 'none').replace('_lifetime', '');
  return !!m.is_member && (AC.tierRank[tier] || 0) >= (AC.memberReq[id] || 1);
};
AC.memberLabel = function(id){
  const map = {
    lucky_wheel:'黄金会员', dice_royale:'黄金会员', memory_cards:'钻石会员', blackjack_tournament:'钻石会员', treasure_hunt:'至尊会员', boss_battle:'至尊会员'
  };
  return map[id] || '会员专属';
};
AC.go = function(view){
  if (location.hash === '#/' + view) {
    AC.route();
    return;
  }
  location.hash = '#/' + view;
};
AC.route = function(){
  const raw = (location.hash || '#/lobby').replace(/^#\/?/, '');
  const view = AC.viewMeta[raw] ? raw : 'lobby';
  AC.state.view = view;
  AC.setMeta(view);
  document.getElementById('side').classList.remove('open');
  document.getElementById('scrim').classList.remove('open');
  const render = AC.views && AC.views[view];
  if (render) render();
};
AC.stars = function(){
  const canvas = document.getElementById('stars');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let w = 0, h = 0, stars = [];
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resize(){
    w = canvas.width = window.innerWidth * Math.min(2, window.devicePixelRatio || 1);
    h = canvas.height = window.innerHeight * Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    const count = Math.min(140, Math.floor(window.innerWidth * window.innerHeight / 12000));
    stars = [];
    for (let i = 0; i < count; i++) {
      stars.push({x:Math.random() * w, y:Math.random() * h, r:Math.random() * 1.6 + 0.3, a:Math.random() * 0.55 + 0.1, s:Math.random() * 0.08 + 0.02});
    }
  }
  function draw(){
    ctx.clearRect(0, 0, w, h);
    stars.forEach(function(st){
      st.a += st.s * 0.01;
      const alpha = 0.22 + Math.abs(Math.sin(st.a)) * 0.5;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(200,215,255,' + alpha.toFixed(3) + ')';
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    });
    if (!reduce) requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener('resize', resize);
  draw();
};
