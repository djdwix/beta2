AC.actions = {};
AC.views = {};
AC.filter = {cat:'all', q:''};

AC.section = function(title, sub, right){
  return '<div class="sec-head"><div><h3>' + AC.esc(title) + '</h3>' + (sub ? '<p>' + AC.esc(sub) + '</p>' : '') + '</div>' + (right || '') + '</div>';
};
AC.empty = function(text, icon){
  return '<div class="empty"><b>' + (icon || '✦') + '</b>' + AC.esc(text || '暂无数据') + '</div>';
};
AC.loading = function(n){
  let h = '<div class="loading-grid">';
  for (let i = 0; i < (n || 4); i++) h += '<div class="skeleton" style="height:170px"></div>';
  return h + '</div>';
};
AC.dailyCheckin = function(){
  const d = (AC.state.dashboard || {}).checkin || {};
  const days = Number(d.consecutive_days || 0);
  const claimed = !!d.claimed_today;
  return {
    title: '每日签到', icon: '📅',
    desc: claimed ? ('已连续签到 ' + days + ' 天，明日再来') : ('连续签到 ' + days + ' 天，今日可领 10 G币'),
    state: claimed ? '已签到' : '可领取',
    stateCls: claimed ? 'done' : 'ready',
    action: claimed ? '' : 'daily-checkin',
    label: claimed ? '已领取' : '立即签到'
  };
};
AC.gameCard = function(g, opts){
  const o = opts || {};
  const unlocked = AC.isUnlocked(g.id);
  const server = AC.serverGame(g.id);
  const plays = AC.state.stats ? (AC.state.stats.remaining_plays || 0) : 0;
  const lockedOverlay = unlocked ? '' : '<div class="gc-lock">' + AC.icon('lock') + '<span>' + AC.memberLabel(g.id) + '解锁</span><small>开通会员即可游玩</small></div>';
  return '<article class="game-card' + (unlocked ? '' : ' locked') + '" ' + (o.attr || '') + ' data-act="open-game" data-game="' + AC.esc(g.id) + '">' +
    '<div class="gc-art">' +
      '<img src="assets/covers/' + AC.esc(g.id) + '.svg" alt="" loading="lazy">' +
      '<span class="gc-badge ' + (g.cat === 'member' ? (unlocked ? '' : 'lock') : (g.tag === '人气' || g.tag === '高倍' ? 'hot' : '')) + '">' + AC.esc(g.cat === 'member' ? AC.memberLabel(g.id) : (g.tag || '经典')) + '</span>' +
      '<span class="gc-emoji">' + g.emoji + '</span>' +
    '</div>' +
    '<div class="gc-body"><b>' + AC.esc(g.name) + '</b><p>' + AC.esc(g.desc) + '</p>' +
      '<div class="gc-meta"><span>' + (server ? (plays > 0 ? ('剩余 ' + plays + ' 次') : '今日次数已用完') : '未解锁') + '</span><b>' + g.min + '–' + g.max + ' G币</b></div>' +
    '</div>' + lockedOverlay + '</article>';
};
AC.memberBanner = function(){
  const m = AC.state.member || {};
  const is = !!m.is_member;
  let title, sub, btn;
  if (is) {
    title = m.tier_name + '会员 · 每日 ' + m.max_plays + ' 次游戏';
    sub = '获胜 G币 +' + Math.round(m.bonus_rate || 0) + '%，专属游戏与掉落加成已生效';
    btn = '<button class="btn ghost sm" data-act="nav" data-view="member">管理会员</button>';
  } else {
    title = '解锁会员专属内容';
    sub = '每日次数翻倍、G币加成、12 款游戏与赛季加速';
    btn = '<button class="btn gold sm" data-act="nav" data-view="member">查看会员</button>';
  }
  return '<div class="member-banner"><div class="mb-crown">' + (is ? '👑' : '✦') + '</div><div><b>' + AC.esc(title) + '</b><small>' + AC.esc(sub) + '</small></div><div style="margin-left:auto">' + btn + '</div></div>';
};
AC.views.lobby = async function(){
  const view = document.getElementById('view');
  if (AC.state.loading) {
    view.innerHTML = AC.loading(8);
    return;
  }
  const s = AC.state.stats || {};
  const season = AC.state.season || {};
  const rank = season.current_rank || {};
  const g = s.gcoins || AC.state.gcoin || {};
  const daily = AC.dailyCheckin();
  const dfw = (AC.state.dashboard || {}).daily_first_win || {};
  const chests = (AC.state.dashboard || {}).chests || {};
  const bonus = (AC.state.dashboard || {}).daily_bonus || {};
  const availableGames = AC.catalog.filter(function(x){ return AC.isUnlocked(x.id); });
  const featured = ['roulette','whack_mole','dice','blackjack','lucky_wheel'].map(AC.gameById).filter(Boolean);
  const winRate = Number(s.win_rate || 0);
  const opens = Number(chests.opened_count || 0);
  const totalChests = Number(chests.total_count || 5);
  const chestReady = (chests.chests || []).filter(function(c){ return c.unlocked && !c.opened; });
  const dfwState = dfw.claimed ? '已领取' : (dfw.available ? '可领取' : '待获胜');
  const dfwCls = dfw.claimed ? 'done' : (dfw.available ? 'ready' : '');
  view.innerHTML =
    '<section class="hero">' +
      '<div class="hero-copy">' +
        '<span class="eyebrow">' + AC.icon('spark') + ' SEASON ' + AC.esc(season.season_number || 'S3') + ' · ' + AC.esc(rank.name || '启程') + '</span>' +
        '<h2>今晚，<em>星穹为你亮起</em></h2>' +
        '<p>12 款游戏、4 档会员、持续 90 天的赛季旅程。每一局都在积累段位、G币与限定卡牌，找到属于你的节奏。</p>' +
        '<div class="hero-actions"><button class="btn primary lg" data-act="open-game" data-game="' + (availableGames[0] ? availableGames[0].id : 'dice') + '">' + AC.icon('play') + ' 开始今日挑战</button><button class="btn ghost lg" data-act="nav" data-view="games">浏览全部游戏 ' + AC.icon('arrow') + '</button></div>' +
        '<div class="hero-stats">' +
          '<div class="hero-stat"><b>' + Number(s.today_plays || 0) + '<span style="font-size:10px;color:var(--dim)">/' + Number(s.max_plays || 0) + '</span></b><span>TODAY PLAYS</span></div>' +
          '<div class="hero-stat"><b>' + Number((s.win_streak && s.win_streak.current_win) || 0) + '</b><span>WIN STREAK</span></div>' +
          '<div class="hero-stat"><b>' + winRate.toFixed(0) + '%</b><span>WIN RATE</span></div>' +
          '<div class="hero-stat"><b style="color:var(--gold)">' + AC.fmt(g.balance || 0) + '</b><span>G-COIN</span></div>' +
        '</div>' +
      '</div>' +
    '</section>' +
    AC.section('今日福利', '签到、首胜、宝箱与转盘，每天四次白拿 G币的机会', '<button class="btn text" data-act="nav" data-view="welfare">全部福利 ' + AC.icon('chevron') + '</button>') +
    '<div class="grid g4 daily">' +
      '<div class="card daily-card card-glow" style="--glow:rgba(94,234,212,.3)" data-act="' + (daily.action || 'nav') + '" ' + (daily.action ? '' : 'data-view="welfare"') + '>' +
        '<div class="dc-top"><div class="dc-ico">' + daily.icon + '</div><div><b>' + daily.title + '</b><small>连续 ' + Number((AC.state.dashboard || {}).checkin && (AC.state.dashboard || {}).checkin.consecutive_days || 0) + ' 天</small></div><span class="dc-state ' + daily.stateCls + '">' + daily.state + '</span></div>' +
        '<p class="dc-desc">' + AC.esc(daily.desc) + '</p>' +
        '<div class="dc-bottom"><span class="dc-num">+10 G币</span><button class="btn sm ' + (daily.action ? 'cyan' : 'ghost') + '" ' + (daily.action ? 'data-act="' + daily.action + '"' : 'disabled') + '>' + daily.label + '</button></div>' +
      '</div>' +
      '<div class="card daily-card card-glow" style="--glow:rgba(251,191,36,.28)">' +
        '<div class="dc-top"><div class="dc-ico">🏅</div><div><b>每日首胜</b><small>赢下今天第一局</small></div><span class="dc-state ' + dfwCls + '">' + dfwState + '</span></div>' +
        '<p class="dc-desc">今日已胜 ' + Number(dfw.today_wins || s.today_wins || 0) + ' 局，再赢一局即可领取额外奖励。</p>' +
        '<div class="dc-bottom"><span class="dc-num">+20 G币</span><button class="btn sm ' + (dfw.available ? 'gold' : 'ghost') + '" data-act="daily-firstwin" ' + (dfw.available ? '' : 'disabled') + '>' + (dfw.claimed ? '已领取' : (dfw.available ? '领取' : '待获胜')) + '</button></div>' +
      '</div>' +
      '<div class="card daily-card card-glow" style="--glow:rgba(139,92,246,.32)">' +
        '<div class="dc-top"><div class="dc-ico">🎁</div><div><b>对局宝箱</b><small>每完成 3 局解锁一档</small></div><span class="dc-state ' + (chestReady.length ? 'ready' : '') + '">' + opens + '/' + totalChests + '</span></div>' +
        '<p class="dc-desc">' + (chestReady.length ? ('有 ' + chestReady.length + ' 个宝箱可开启，最高 600 G币') : ('今日已完成 ' + Number(chests.today_plays || 0) + ' 局，继续累积对局')) + '</p>' +
        '<div class="dc-bottom"><span class="dc-num">' + (chestReady.length ? '可开启' : '进行中') + '</span><button class="btn sm ' + (chestReady.length ? 'primary' : 'ghost') + '" data-act="daily-chest" ' + (chestReady.length ? '' : 'disabled') + '>' + (chestReady.length ? '开宝箱' : '未解锁') + '</button></div>' +
      '</div>' +
      '<div class="card daily-card card-glow" style="--glow:rgba(251,113,133,.28)">' +
        '<div class="dc-top"><div class="dc-ico">🎡</div><div><b>每日好运</b><small>免费转一次命运轮盘</small></div><span class="dc-state ' + (bonus.can_spin ? 'ready' : 'done') + '">' + (bonus.can_spin ? '可转动' : '明日再来') + '</span></div>' +
        '<p class="dc-desc">' + (bonus.can_spin ? ('剩余 ' + Number(bonus.remaining_spins || 1) + ' 次机会，最高 150 G币') : '今日机会已用完，会员可获得额外次数') + '</p>' +
        '<div class="dc-bottom"><span class="dc-num">最高 150 G币</span><button class="btn sm ' + (bonus.can_spin ? 'primary' : 'ghost') + '" data-act="daily-bonus" ' + (bonus.can_spin ? '' : 'disabled') + '>' + (bonus.can_spin ? '转动' : '已使用') + '</button></div>' +
      '</div>' +
    '</div>' +
    AC.section('编辑精选', '今天最值得玩的五款，随时开局', '<button class="btn text" data-act="nav" data-view="games">全部游戏 ' + AC.icon('chevron') + '</button>') +
    '<div class="gs-row">' + featured.map(function(x){ return AC.gameCard(x); }).join('') + '</div>' +
    '<div class="grid g2" style="margin-top:34px">' +
      '<div class="season-panel">' +
        '<div style="position:relative;z-index:2">' +
          '<span class="rank-badge">' + AC.esc(rank.icon || '✦') + ' 当前段位 · ' + AC.esc(rank.name || '启程') + '</span>' +
          '<div class="score-big">' + AC.fmt2(season.score || 0) + '<small>赛季分</small></div>' +
          '<p style="font-size:11.5px;color:var(--mut);margin:0">' + (season.next_rank ? ('距离 ' + AC.esc(season.next_rank.name) + ' 还差 ' + AC.fmt2(Math.max(0, Number(season.next_rank.min_score || 0) - Number(season.score || 0))) + ' 分') : '你已抵达本赛季最高段位') + '</p>' +
          '<div class="rank-rail">' + (season.all_ranks || []).map(function(r){ return '<i class="rank-node ' + (Number(season.score || 0) >= Number(r.min_score || 0) ? 'on' : '') + '"></i>'; }).join('') + '</div>' +
          '<div style="margin-top:20px"><button class="btn ghost sm" data-act="nav" data-view="season">查看赛季旅程 ' + AC.icon('arrow') + '</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:12px">' +
        '<span class="eyebrow" style="align-self:flex-start">' + AC.icon('cards') + ' COLLECTION</span>' +
        '<h3 style="margin:0;font-size:22px">卡牌收藏进度</h3>' +
        '<p style="margin:0;color:var(--mut);font-size:12px;line-height:1.75">对局会掉落限定卡牌，集齐整套可解锁额外 G币与赛季分。</p>' +
        '<div style="display:flex;gap:10px;margin-top:8px"><button class="btn primary" data-act="nav" data-view="collection">打开收藏册</button><button class="btn ghost" data-act="nav" data-view="profile">查看成就</button></div>' +
      '</div>' +
    '</div>' +
    AC.memberBanner();
};
AC.views.games = async function(){
  const view = document.getElementById('view');
  const list = AC.catalog.filter(function(g){
    const catOk = AC.filter.cat === 'all' || (AC.filter.cat === 'unlocked' ? AC.isUnlocked(g.id) : g.cat === AC.filter.cat);
    const q = AC.filter.q.trim().toLowerCase();
    const qOk = !q || g.name.toLowerCase().indexOf(q) >= 0 || g.desc.toLowerCase().indexOf(q) >= 0;
    return catOk && qOk;
  });
  view.innerHTML =
    '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:18px">' +
      '<div class="pill-tabs">' +
        ['all:全部','classic:经典','member:会员专属','unlocked:已解锁'].map(function(pair){
          const k = pair.split(':')[0], label = pair.split(':')[1];
          return '<button class="pill ' + (AC.filter.cat === k ? 'on' : '') + '" data-act="games-filter" data-cat="' + k + '">' + label + '</button>';
        }).join('') +
      '</div>' +
      '<div class="search" style="margin-left:auto">' + AC.icon('search') + '<input id="gameSearch" placeholder="搜索游戏 / 玩法" value="' + AC.esc(AC.filter.q) + '" data-input="game-search"></div>' +
    '</div>' +
    '<div class="game-grid" id="gameGrid">' + (list.length ? list.map(function(g){ return AC.gameCard(g); }).join('') : AC.empty('没有找到匹配的游戏', '🔍')) + '</div>' +
    '<div class="grid g2" style="margin-top:26px">' +
      '<div class="card card-glow" style="--glow:rgba(94,234,212,.24)"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:24px">🎲</span><b style="font-size:15px">新手提示</b></div><p style="font-size:12px;color:var(--mut);line-height:1.8;margin:10px 0 0">每局游戏消耗 1 次今日次数。普通玩家每日 5 次，普通会员 10 次，黄金 15 次，钻石 50 次，至尊 80 次；护身符触发时不扣次数。</p></div>' +
      '<div class="card card-glow" style="--glow:rgba(251,191,36,.24)"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:24px">🏆</span><b style="font-size:15px">奖励规则</b></div><p style="font-size:12px;color:var(--mut);line-height:1.8;margin:10px 0 0">获胜获得 G币并累积赛季分，连败 3 局会触发安慰奖励。会员加成、道具与卡牌效果会在结算时叠加。</p></div>' +
    '</div>' +
    AC.memberBanner();
};

AC.post = function(path, body){
  return AC.api(path, {method:'POST', body:body || {}});
};
AC.actionBusy = false;
AC.run = async function(task, okMsg){
  if (AC.actionBusy) return null;
  AC.actionBusy = true;
  try {
    const res = await task();
    if (okMsg) AC.toast(okMsg, 'ok');
    await AC.refreshStats();
    await AC.route();
    return res;
  } catch (e) {
    AC.toast(e.message || '操作失败', 'err');
    return null;
  } finally {
    AC.actionBusy = false;
  }
};
AC.dayLabel = function(ts){
  if (!ts) return '—';
  const d = new Date(Number(ts));
  if (isNaN(d.getTime())) return '—';
  return (d.getMonth() + 1) + '月' + d.getDate() + '日';
};
AC.gameName = function(id){
  const g = (AC.catalog || []).find(function(x){ return x.id === id; });
  return g ? g.name : id;
};
AC.rarityClass = function(r){
  return r === 'legendary' ? 'legendary' : (r === 'epic' ? 'epic' : (r === 'rare' ? 'rare' : 'common'));
};

AC.views.season = async function(){
  const view = document.getElementById('view');
  view.innerHTML = AC.loading(4);
  const results = await Promise.allSettled([AC.api('/api/game/season/status'), AC.api('/api/game/season/tasks')]);
  const season = results[0].status === 'fulfilled' ? results[0].value : (AC.state.season || {});
  const tasksData = results[1].status === 'fulfilled' ? results[1].value : {tasks:[], completed_count:0, total_count:0};
  AC.state.season = season;
  const rank = season.current_rank || {};
  const next = season.next_rank;
  const score = Number(season.score || 0);
  const progress = Number(season.progress || 0);
  const claimed = season.milestones_claimed || [];
  const tasks = tasksData.tasks || [];
  const ready = tasks.filter(function(t){ return t.progress >= t.target && !t.claimed; });
  const rankRows = (season.all_ranks || []).map(function(r){
    const current = rank.id === r.id;
    const isClaimed = claimed.indexOf(r.id) >= 0;
    const isAvailable = (season.available_milestones || []).some(function(m){ return m.rank_id === r.id; });
    let right = '<div class="rr"><b>' + AC.fmt2(r.min_score) + ' 分</b><small>达到即晋级</small></div>';
    if (isClaimed) right = '<div class="rr"><b style="color:var(--mint)">已领取</b><small>段位奖励</small></div>';
    else if (isAvailable) right = '<button class="btn gold sm" data-act="season-milestone" data-rank="' + AC.esc(r.id) + '">领 ' + AC.fmt(r.milestone_gcoin_min) + '–' + AC.fmt(r.milestone_gcoin_max) + '</button>';
    else right = '<div class="rr"><b>' + AC.fmt(r.milestone_gcoin_min) + '–' + AC.fmt(r.milestone_gcoin_max) + '</b><small>G币奖励</small></div>';
    return '<div class="rank-row ' + (current ? 'current' : '') + '">' +
      '<div class="ri" style="color:' + AC.esc(r.color || '#fff') + '">' + AC.esc(r.icon || '✦') + '</div>' +
      '<div><b>' + AC.esc(r.name) + (current ? ' · 当前' : '') + '</b><small>赛季分 ' + AC.fmt2(r.min_score) + ' 解锁</small></div>' +
      right + '</div>';
  }).join('');
  view.innerHTML =
    '<div class="season-hero">' +
      '<div class="season-panel"><div style="position:relative;z-index:2">' +
        '<span class="rank-badge" style="color:' + AC.esc(rank.color || '#fff') + '">' + AC.esc(rank.icon || '✦') + ' 第 ' + AC.esc(String(season.season_number || '')) + ' 赛季 · ' + AC.esc(rank.name || '未定级') + '</span>' +
        '<div class="score-big">' + AC.fmt2(score) + '<small>赛季分</small></div>' +
        '<p style="font-size:11.5px;color:var(--mut);margin:0">' + (next && next.id !== rank.id ? ('距离 ' + AC.esc(next.name) + ' 还差 ' + AC.fmt2(Math.max(0, Number(next.min_score || 0) - score)) + ' 分') : (next ? ('再获得 ' + AC.fmt2(Math.max(0, Number(rank.min_score || 0) - score)) + ' 分即可晋级') : '你已抵达本赛季最高段位')) + '</p>' +
        '<div class="task-bar" style="max-width:420px"><i style="width:' + progress + '%"></i></div>' +
        '<div style="display:flex;gap:18px;margin-top:16px;flex-wrap:wrap">' +
          '<div><small style="color:var(--dim);font-size:9.5px;letter-spacing:.14em">SEASON WINDOW</small><b style="display:block;font-size:12px;margin-top:3px">' + AC.esc(season.start_date || '—') + ' → ' + AC.esc(season.end_date || '—') + '</b></div>' +
          '<div><small style="color:var(--dim);font-size:9.5px;letter-spacing:.14em">DURATION</small><b style="display:block;font-size:12px;margin-top:3px">' + Number(season.duration_days || 30) + ' 天</b></div>' +
          '<div><small style="color:var(--dim);font-size:9.5px;letter-spacing:.14em">TASKS</small><b style="display:block;font-size:12px;margin-top:3px">' + Number(tasksData.completed_count || 0) + ' / ' + Number(tasksData.total_count || 0) + '</b></div>' +
        '</div>' +
      '</div></div>' +
      '<div class="card card-glow" style="--glow:rgba(251,191,36,.26);display:flex;flex-direction:column;justify-content:center;gap:12px">' +
        '<span class="eyebrow" style="align-self:flex-start">' + AC.icon('spark') + ' RANK ROAD</span>' +
        '<h3 style="margin:0;font-size:20px">' + (next ? ('下一站 · ' + AC.esc(next.name)) : '本赛季终点已抵达') + '</h3>' +
        '<p style="margin:0;color:var(--mut);font-size:11.5px;line-height:1.8">每 10 点游戏 G币收益折算 1 点赛季分。胜利、任务和里程碑都会加速晋级。</p>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary sm" data-act="nav" data-view="games">去赚赛季分</button><button class="btn ghost sm" data-act="nav" data-view="collection">翻卡册</button></div>' +
      '</div>' +
    '</div>' +
    '<div class="grid g2" style="margin-top:22px">' +
      '<section>' + AC.section('段位与里程碑', '抵达段位即可领取一次 G币奖励') + '<div class="rank-list">' + rankRows + '</div></section>' +
      '<section>' + AC.section('赛季规则', '四条规则决定你的晋级速度') +
        '<div class="card" style="display:grid;gap:12px">' +
          '<div style="display:flex;gap:10px"><b style="color:var(--cyan)">01</b><p style="margin:0;font-size:12px;color:var(--mut);line-height:1.7">完成任意对局都会获得赛季分，失败也有安慰分，连败不会归零。</p></div>' +
          '<div style="display:flex;gap:10px"><b style="color:var(--violet)">02</b><p style="margin:0;font-size:12px;color:var(--mut);line-height:1.7">每日赛季任务在零点刷新，全部完成额外奖励 50 赛季分。</p></div>' +
          '<div style="display:flex;gap:10px"><b style="color:var(--gold)">03</b><p style="margin:0;font-size:12px;color:var(--mut);line-height:1.7">赛季结束后分数与段位重置，历史战绩会保留在下方档案中。</p></div>' +
          '<div style="display:flex;gap:10px"><b style="color:var(--mint)">04</b><p style="margin:0;font-size:12px;color:var(--mut);line-height:1.7">会员掉落倍率与赛季任务加成同时生效，至尊会员额外获得 30% 任务分。</p></div>' +
        '</div>' +
        ((season.season_history || []).length ? ('<div style="margin-top:16px"><div class="sec-head"><div><h3>历史赛季</h3></div></div>' + (season.season_history || []).map(function(h){
          const fr = h.final_rank || {};
          return '<div class="history-row"><span class="hr-res win"></span><div><b>第 ' + AC.esc(String(h.season_number || '')) + ' 赛季 · ' + AC.esc(fr.name || fr.id || '—') + '</b><small>' + AC.esc(h.end_date || h.start_date || '') + '</small></div><span class="hr-pts">' + AC.fmt2(h.final_score || 0) + ' 分</span></div>';
        }).join('') + '</div>') : '') +
      '</section>' +
    '</div>' +
    '<section style="margin-top:24px">' + AC.section('每日赛季任务', '每天刷新，全部领取额外 50 分', ready.length ? '<button class="btn gold sm" data-act="season-claim-all">一键领取 ' + ready.length + ' 项</button>' : '') +
      '<div class="grid g2">' + (tasks.length ? tasks.map(function(t){
        const done = t.progress >= t.target;
        const p = Math.min(100, Math.round(Number(t.progress || 0) / Math.max(1, Number(t.target || 1)) * 100));
        return '<div class="task-row" style="margin-bottom:0"><div class="task-ico">' + (t.type === 'win_count' ? '🏆' : (t.type === 'game_specific' ? '🎮' : '🎯')) + '</div>' +
          '<div class="task-main"><b>' + AC.esc(t.name) + '</b><small>' + Number(t.progress || 0) + ' / ' + Number(t.target || 0) + ' · ' + (done ? '已完成' : '进行中') + '</small><div class="task-bar"><i style="width:' + p + '%"></i></div></div>' +
          '<div class="task-reward"><b>+' + Number(t.score_reward || 0) + ' 分</b>' + (t.claimed ? '<button class="btn ghost sm" disabled>已领</button>' : (done ? '<button class="btn cyan sm" data-act="season-task" data-task="' + AC.esc(t.id) + '">领取</button>' : '<button class="btn ghost sm" disabled>未完成</button>')) + '</div></div>';
      }).join('') : AC.empty('今天的任务还在路上', '🌙')) + '</div>' +
    '</section>';
};
AC.views.member = async function(){
  const view = document.getElementById('view');
  if (!AC.state.tiers || !AC.state.tiers.length) {
    view.innerHTML = AC.loading(4);
    try { const d = await AC.api('/api/membership/tiers'); AC.state.tiers = d.tiers || []; } catch (e) { AC.state.tiers = []; }
  }
  const m = AC.state.member || {};
  const tiers = AC.state.tiers || [];
  const pick = function(id){ return tiers.filter(function(t){ return t.id === id; })[0]; };
  const baseTiers = ['normal','gold','diamond','supreme'].map(pick).filter(Boolean);
  const currentBase = String(m.tier || 'none').replace('_lifetime', '');
  const order = ['none','normal','gold','diamond','supreme'];
  const currentIndex = order.indexOf(currentBase);
  const active = !!m.is_member;
  const lifetime = !!m.lifetime;
  const expire = m.expire_info || {};
  const cards = baseTiers.map(function(t){
    const idx = order.indexOf(t.id);
    const isActive = active && currentBase === t.id;
    const isLower = active && idx < currentIndex;
    const canUpgrade = !active || (idx > currentIndex);
    const life = pick(t.id + '_lifetime');
    const feats = [
      '每日 ' + t.max_plays + ' 次游戏',
      '获胜 G币 +' + Math.round(t.bonus_rate) + '%',
      '掉落倍率 ×' + t.drop_multiplier,
      t.daily_task_bonus ? ('赛季任务额外 +' + t.daily_task_bonus + ' 分') : '完整赛季任务体系',
      t.id === 'supreme' ? '至尊限定 BOSS 与寻宝' : (t.exclusive_games && t.exclusive_games.length ? ('解锁 ' + t.exclusive_games.length + ' 款专属游戏') : '全部经典游戏')
    ];
    const btn = isActive ? '<button class="btn ghost" disabled>' + (lifetime ? '永久有效' : '当前等级') + '</button>' : (isLower ? '<button class="btn ghost" disabled>已是更高等级</button>' : (canUpgrade ? '<button class="btn ' + (t.id === 'supreme' ? 'gold' : 'primary') + '" data-act="member-buy" data-tier="' + t.id + '">' + (active ? '升级到' : '开通') + t.name + '</button>' : ''));
    return '<div class="tier-card ' + (isActive ? 'active' : '') + '" style="--tc:' + (t.id === 'supreme' ? 'linear-gradient(90deg,#fbbf24,#fb7185)' : (t.id === 'diamond' ? 'linear-gradient(90deg,#22d3ee,#818cf8)' : (t.id === 'gold' ? 'linear-gradient(90deg,#f59e0b,#fbbf24)' : 'linear-gradient(90deg,#8b5cf6,#5eead4)'))) + '">' +
      '<div class="tc-name">' + (t.id === 'supreme' ? '👑' : (t.id === 'diamond' ? '💎' : (t.id === 'gold' ? '🥇' : '✦'))) + ' ' + AC.esc(t.name) + (isActive ? '<em>当前</em>' : (idx === 0 ? '<em>入门</em>' : '')) + '</div>' +
      '<div class="tc-price">' + AC.fmt2(t.price) + '<small>积分 / ' + (t.duration_days) + '天</small></div>' +
      '<ul class="tc-feats">' + feats.map(function(f){ return '<li>' + AC.icon('check') + AC.esc(f) + '</li>'; }).join('') + '</ul>' +
      (t.id === 'supreme' ? '<p style="font-size:10px;color:var(--dim);margin:0">需总局数 ≥180 且胜率 >56%</p>' : '') +
      btn +
      (life && !active ? '<button class="btn text" style="width:100%" data-act="member-buy" data-tier="' + life.id + '">永久版 · ' + AC.fmt2(life.price) + ' 积分</button>' : '') +
    '</div>';
  }).join('');
  view.innerHTML =
    '<div class="season-panel">' +
      '<div style="position:relative;z-index:2">' +
        '<span class="rank-badge">' + (active ? '👑 ' + AC.esc(m.tier_name) : '✦ 尚未开通会员') + '</span>' +
        '<div class="score-big" style="font-size:40px">' + (active ? (lifetime ? '永久' : (Number(expire.days_left || 0) + ' <small>天</small>')) : '4 档 <small>会员体系</small>') + '</div>' +
        '<p style="font-size:12px;color:var(--mut);margin:0 0 14px">' + (active ? ('今日已玩 ' + Number(m.today_plays || 0) + ' / ' + Number(m.max_plays || 0) + ' 次 · G币加成 +' + Math.round(m.bonus_rate || 0) + '%') : '每日更多次数、G币加成、专属游戏、掉落与赛季任务加速。') + '</p>' +
        '<div style="display:flex;gap:9px;flex-wrap:wrap">' +
          (active && !lifetime ? '<button class="btn gold sm" data-act="member-renew">续费 ' + Number(m.renew_count || 0) + ' 次</button>' : '') +
          '<button class="btn ghost sm" data-act="nav" data-view="wallet">积分兑换 G币</button>' +
          '<button class="btn ghost sm" data-act="nav" data-view="season">查看赛季</button>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div style="margin-top:20px" class="sec-head"><div><h3>选择你的档位</h3><p>积分支付，即时生效；支持升级与续费，优惠券会自动抵扣</p></div><span style="font-size:11px;color:var(--dim)">当前积分 ' + AC.fmt(AC.state.points ? AC.state.points.totalPoints : 0) + '</span></div>' +
    '<div class="tier-grid">' + cards + '</div>' +
    '<div class="grid g2" style="margin-top:22px">' +
      '<div class="card"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:22px">🎟️</span><b>会员权益说明</b></div>' +
        '<ul style="margin:14px 0 0;padding-left:18px;font-size:12px;color:var(--mut);line-height:1.95"><li>每日次数、G币加成、掉落倍率在开局与结算时自动生效。</li><li>升级只补差价，续费按当前档位 9 折，永久会员不再扣费。</li><li>专属游戏需对应档位：黄金解锁骰子王者与幸运转盘，钻石追加记忆翻牌与 21 点锦标赛，至尊追加寻宝迷宫与 BOSS 挑战。</li><li>会员到期后专属游戏会重新上锁，已获得卡牌与成就不会回收。</li></ul></div>' +
      '<div class="card"><div style="display:flex;align-items:center;gap:10px"><span style="font-size:22px">💠</span><b>积分怎么来</b></div>' +
        '<p style="font-size:12px;color:var(--mut);line-height:1.9;margin:12px 0 0">游玩其他系统即可获得积分，也可用 G币兑换。100 G币 = 1 积分；反向兑换 1 积分 = 100 G币。会员费用优先扣除积分余额。</p>' +
        '<button class="btn ghost sm" style="margin-top:14px" data-act="nav" data-view="wallet">前往钱包</button></div>' +
    '</div>';
};

AC.views.wallet = async function(){
  const view = document.getElementById('view');
  const p = AC.state.points || {};
  const g = AC.state.gcoin || (AC.state.stats && AC.state.stats.gcoins) || {};
  const member = AC.state.member || {};
  view.innerHTML =
    '<div class="wallet-grid">' +
      '<div>' +
        '<div class="balance-card">' +
          '<div class="bal-label">G-COIN BALANCE</div>' +
          '<div class="bal-num">' + AC.fmt(g.balance || 0) + '</div>' +
          '<div class="bal-sub">游戏内通用货币 · 可用于兑换积分与收藏消耗</div>' +
          '<div class="bal-mini">' +
            '<div><small>累计获得</small><b>' + AC.fmt(g.total_earned || 0) + '</b></div>' +
            '<div><small>累计消耗</small><b>' + AC.fmt(g.total_spent || 0) + '</b></div>' +
            '<div><small>今日对局</small><b>' + Number((AC.state.stats || {}).today_plays || 0) + '</b></div>' +
          '</div>' +
        '</div>' +
        '<div class="card" style="margin-top:14px">' +
          '<div style="display:flex;align-items:center;gap:12px">' +
            '<div style="width:44px;height:44px;border-radius:13px;display:grid;place-items:center;background:rgba(129,140,248,.15);border:1px solid rgba(129,140,248,.3);font-size:21px">✦</div>' +
            '<div><small style="font-size:10px;color:var(--dim);letter-spacing:.16em">POINTS</small><b style="display:block;font-size:20px">' + AC.fmt(p.totalPoints || 0) + ' <span style="font-size:11px;color:var(--mut);font-weight:500">积分</span></b></div>' +
            '<div style="margin-left:auto;text-align:right"><small style="font-size:10px;color:var(--dim)">会员状态</small><b style="display:block;font-size:12px;color:' + (member.is_member ? 'var(--gold)' : 'var(--mut)') + '">' + AC.esc(member.is_member ? member.tier_name : '普通玩家') + '</b></div>' +
          '</div>' +
          '<p style="font-size:11.5px;color:var(--dim);line-height:1.7;margin:14px 0 0">积分用于开通会员与部分系统消费，和 G币双向兑换。会员到期不会清空积分。</p>' +
        '</div>' +
      '</div>' +
      '<div>' +
        '<div class="exchange-box">' +
          '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px"><b style="font-size:14px">货币兑换</b><span style="font-size:10.5px;color:var(--dim)">1 积分 = 100 G币</span></div>' +
          '<div class="pill-tabs" style="margin-bottom:12px">' +
            '<button class="pill on" data-act="ex-dir" data-dir="p2g">积分 → G币</button>' +
            '<button class="pill" data-act="ex-dir" data-dir="g2p">G币 → 积分</button>' +
          '</div>' +
          '<div class="ex-row"><input id="exAmount" type="number" min="1" step="1" placeholder="输入数量" data-input="ex-amount"><span id="exUnit">积分</span></div>' +
          '<div style="display:flex;align-items:center;justify-content:space-between;padding:2px 4px 10px"><span style="font-size:11px;color:var(--dim)">预计获得</span><b id="exPreview" style="font-size:15px;color:var(--gold)">—</b></div>' +
          '<div class="bet-row">' +
            [100,500,1000,5000].map(function(v){ return '<button class="bet" data-act="ex-quick" data-val="' + v + '">' + AC.fmt(v) + '</button>'; }).join('') +
          '</div>' +
          '<button class="btn primary" style="width:100%" data-act="exchange">确认兑换</button>' +
          '<p class="ex-note">兑换比例固定，实时到账；输入数量必须为正整数。积分不足或 G币不足时无法提交。</p>' +
        '</div>' +
        '<div class="card" style="margin-top:14px">' +
          '<b style="font-size:13px">G币获取速览</b>' +
          '<div style="display:grid;gap:9px;margin-top:12px">' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)"><span>每日签到</span><b style="color:var(--gold)">+10</b></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)"><span>每日首胜</span><b style="color:var(--gold)">+20</b></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)"><span>对局宝箱</span><b style="color:var(--gold)">+5 ~ +600</b></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)"><span>每日好运</span><b style="color:var(--gold)">+10 ~ +150</b></div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut)"><span>成就与升级</span><b style="color:var(--gold)">+30 / +50</b></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    '<div class="sec-head" style="margin-top:26px"><div><h3>汇率与规则</h3><p>双向兑换，固定 100 : 1</p></div></div>' +
    '<div class="grid g3">' +
      '<div class="card"><b style="font-size:13px;color:var(--cyan)">积分 → G币</b><p style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:8px 0 0">1 积分兑换 100 G币，向下取整。适合把会员余额转成游戏货币。</p></div>' +
      '<div class="card"><b style="font-size:13px;color:var(--gold)">G币 → 积分</b><p style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:8px 0 0">100 G币兑换 1 积分。适合攒会员费或补差价升级。</p></div>' +
      '<div class="card"><b style="font-size:13px;color:var(--violet)">安全提示</b><p style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:8px 0 0">所有兑换由服务端校验余额与请求签名，页面刷新后以服务端余额为准。</p></div>' +
    '</div>';
};
AC.views.welfare = async function(){
  const view = document.getElementById('view');
  const d = AC.state.dashboard || {};
  const c = d.checkin || {};
  const f = d.daily_first_win || {};
  const chests = d.chests || {};
  const bonus = d.daily_bonus || {};
  const days = Number(c.consecutive_days || 0);
  const claimed = !!c.claimed_today;
  const todayIndex = claimed ? days : days + 1;
  let ticks = '';
  for (let i = 1; i <= 7; i++) {
    const done = i <= days;
    ticks += '<div class="tick-day ' + (done ? 'done' : '') + ' ' + (i === todayIndex && !claimed ? 'current' : '') + '">' +
      (done ? '<span class="ok">✓</span>' : '') +
      '<b>' + (done ? '✓' : '+10') + '</b><small>第 ' + i + ' 天</small></div>';
  }
  const chestRows = (chests.chests || []).map(function(x){
    const open = x.opened;
    const can = x.unlocked && !open;
    return '<div class="card" style="display:flex;align-items:center;gap:12px;padding:15px">' +
      '<div class="dc-ico" style="' + (open ? 'opacity:.45' : '') + '">' + AC.esc(x.icon) + '</div>' +
      '<div style="flex:1;min-width:0"><b style="font-size:12.5px">' + AC.esc(x.name) + '</b><small style="display:block;font-size:10.5px;color:var(--dim);margin-top:3px">完成 ' + Number(x.plays) + ' 局 · ' + AC.fmt(x.gcoin_min) + '–' + AC.fmt(x.gcoin_max) + ' G币</small></div>' +
      (open ? '<span style="font-size:10.5px;color:var(--mint)">已开启</span>' : '<button class="btn ' + (can ? 'gold' : 'ghost') + ' sm" data-act="chest-open" data-plays="' + Number(x.plays) + '" ' + (can ? '' : 'disabled') + '>' + (x.unlocked ? '开启' : '未解锁') + '</button>') +
    '</div>';
  }).join('');
  view.innerHTML =
    '<div class="season-hero">' +
      '<div class="season-panel"><div style="position:relative;z-index:2">' +
        '<span class="rank-badge">🎁 今日福利中心</span>' +
        '<div class="score-big" style="font-size:38px">' + Number(days) + ' <small>连续签到天数</small></div>' +
        '<p style="font-size:12px;color:var(--mut);margin:0">今日已获得 ' + AC.fmt((AC.state.stats && AC.state.stats.today_points) || 0) + ' G币，完成的每一局都在累积宝箱进度。</p>' +
        '<div class="tick" style="margin-top:18px">' + ticks + '</div>' +
        '<div style="margin-top:16px"><button class="btn ' + (claimed ? 'ghost' : 'cyan') + '" data-act="daily-checkin" ' + (claimed ? 'disabled' : '') + '>' + (claimed ? '今日已签到' : '签到领取 10 G币') + '</button></div>' +
      '</div></div>' +
      '<div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:12px">' +
        '<span class="eyebrow" style="align-self:flex-start">' + AC.icon('gift') + ' DAILY BONUS</span>' +
        '<h3 style="margin:0;font-size:20px">' + (bonus.can_spin ? '今天的好运还在' : '今日好运已用完') + '</h3>' +
        '<p style="margin:0;color:var(--mut);font-size:11.5px;line-height:1.8">每日免费转动一次命运轮盘，最高 150 G币。钻石与至尊会员可转两次。</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:2px 0">' +
          ['10','20','30','50','80','150'].map(function(v){ return '<span class="drop-chip">💧 ' + v + '</span>'; }).join('') +
        '</div>' +
        '<button class="btn ' + (bonus.can_spin ? 'gold' : 'ghost') + '" data-act="daily-bonus" ' + (bonus.can_spin ? '' : 'disabled') + '>' + (bonus.can_spin ? ('转动命运轮盘 · 剩余 ' + Number(bonus.remaining_spins || 1) + ' 次') : '今日已完成') + '</button>' +
      '</div>' +
    '</div>' +
    '<div class="grid g2" style="margin-top:20px">' +
      '<section>' + AC.section('对局宝箱', '完成对应局数即可解锁，每档每天一次') + '<div style="display:grid;gap:9px">' + (chestRows || AC.empty('宝箱正在准备', '📦')) + '</div>' +
        '<div class="card" style="margin-top:12px;display:flex;align-items:center;justify-content:space-between;gap:10px"><div><b style="font-size:12px">今日进度 ' + Number(chests.today_plays || 0) + ' 局</b><small style="display:block;font-size:10.5px;color:var(--dim);margin-top:3px">已开启 ' + Number(chests.opened_count || 0) + ' / ' + Number(chests.total_count || 5) + ' 个宝箱</small></div><div style="font-size:26px">📦</div></div>' +
      '</section>' +
      '<section>' + AC.section('首胜与连签', '把稳定的日常变成复利') +
        '<div class="card" style="display:flex;align-items:center;gap:13px"><div class="dc-ico">🏅</div><div style="flex:1"><b style="font-size:13px">每日首胜</b><small style="display:block;font-size:10.5px;color:var(--dim);margin-top:3px">今日已胜 ' + Number(f.today_wins || 0) + ' 局</small></div><button class="btn ' + (f.available ? 'gold' : 'ghost') + ' sm" data-act="daily-firstwin" ' + (f.available ? '' : 'disabled') + '>' + (f.claimed ? '已领取' : (f.available ? '领 20 G币' : '待获胜')) + '</button></div>' +
        '<div class="card" style="margin-top:10px"><b style="font-size:13px">连续签到奖励</b><p style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:8px 0 0">每天签到 +10 G币，连续 7 天不断签可额外获得 80 G币。断签后连续天数从第 1 天重新计算。</p></div>' +
        '<div class="card" style="margin-top:10px"><b style="font-size:13px">会员加成</b><p style="font-size:11.5px;color:var(--mut);line-height:1.8;margin:8px 0 0">会员每日次数更高、G币结算加成、宝箱与掉落倍率提升。钻石及以上每日可转两次命运轮盘。</p><button class="btn ghost sm" style="margin-top:10px" data-act="nav" data-view="member">查看会员</button></div>' +
      '</section>' +
    '</div>';
};

AC.views.collection = async function(){
  const view = document.getElementById('view');
  view.innerHTML = AC.loading(4);
  let data = AC.state.collection;
  if (!data) {
    try { data = await AC.api('/api/game/collection/overview'); AC.state.collection = data; } catch (e) { data = {game_progress:{}, total_owned:0, total_count:0, progress_percent:0}; }
  }
  const sets = data.game_progress || {};
  const ids = Object.keys(sets);
  if (!ids.length) {
    view.innerHTML = AC.empty('收集册暂时为空', '🃏');
    return;
  }
  if (!AC.collectionSet || ids.indexOf(AC.collectionSet) < 0) AC.collectionSet = ids[0];
  const set = sets[AC.collectionSet];
  const pct = Math.round(Number(data.progress_percent || 0));
  const tabs = ids.map(function(id){
    const s = sets[id];
    return '<button class="pill ' + (id === AC.collectionSet ? 'on' : '') + '" data-act="collection-set" data-set="' + AC.esc(id) + '">' + AC.esc(s.icon) + ' ' + AC.esc(s.name) + ' <span style="opacity:.6">' + Number(s.owned) + '/' + Number(s.total) + '</span></button>';
  }).join('');
  const cards = (set.cards || []).map(function(c){
    return '<div class="col-card ' + (c.owned ? '' : 'miss') + '" style="--rc:' + AC.esc(c.rarity_color || '#8d95b6') + '">' +
      '<div class="cc-top"><span class="cc-emoji">' + (c.owned ? AC.esc(c.emoji) : '?') + '</span><span class="cc-rar" style="color:' + AC.esc(c.rarity_color || '#8d95b6') + '">' + AC.esc(c.rarity_name) + '</span></div>' +
      '<b>' + AC.esc(c.name) + '</b>' +
      '<small>' + (c.owned ? ('已拥有 ×' + Number(c.count || 1)) : '尚未获得') + '</small>' +
      (c.owned && Number(c.count || 0) > 1 ? '<button class="btn ghost sm" style="margin-top:8px;width:100%" data-act="collection-disen" data-game="' + AC.esc(AC.collectionSet) + '" data-card="' + AC.esc(c.id) + '">分解重复</button>' : '') +
    '</div>';
  }).join('');
  view.innerHTML =
    '<div class="season-hero">' +
      '<div class="season-panel"><div style="position:relative;z-index:2">' +
        '<span class="rank-badge">🃏 星穹收藏册</span>' +
        '<div class="score-big" style="font-size:46px">' + Number(data.total_owned || 0) + '<small>/ ' + Number(data.total_count || 0) + ' 张</small></div>' +
        '<div class="task-bar" style="max-width:420px"><i style="width:' + pct + '%"></i></div>' +
        '<p style="font-size:12px;color:var(--mut);margin:12px 0 0">集齐进度 ' + pct + '%。对局掉落、会员倍率与成就都会影响稀有卡出现概率。</p>' +
        '<div style="display:flex;gap:8px;margin-top:16px;flex-wrap:wrap"><button class="btn ghost sm" data-act="collection-disen-all">分解全部重复卡</button><button class="btn ghost sm" data-act="nav" data-view="games">去对局掉落</button></div>' +
      '</div></div>' +
      '<div class="card" style="display:flex;flex-direction:column;justify-content:center;gap:10px">' +
        '<b style="font-size:13px">稀有度</b>' +
        ['普通','稀有','史诗','传说'].map(function(n,i){
          const colors = ['#8d95b6','#5eead4','#a78bfa','#fbbf24'];
          return '<div style="display:flex;align-items:center;gap:9px;font-size:11.5px;color:var(--mut)"><i style="width:9px;height:9px;border-radius:3px;background:' + colors[i] + '"></i>' + n + '</div>';
        }).join('') +
        '<p style="font-size:10.5px;color:var(--dim);line-height:1.7;margin:4px 0 0">重复卡牌可分解为积分，收藏完整度会解锁额外赛季里程碑。</p>' +
      '</div>' +
    '</div>' +
    '<div class="pill-tabs" style="margin:20px 0 14px">' + tabs + '</div>' +
    '<div class="card" style="margin-bottom:14px;display:flex;align-items:center;gap:12px;flex-wrap:wrap">' +
      '<div class="set-top" style="flex:1"><div class="si">' + AC.esc(set.icon) + '</div><div><b>' + AC.esc(set.name) + '</b><small>' + Number(set.owned) + ' / ' + Number(set.total) + ' 张 · ' + (set.complete ? '已集齐' : '收集中') + '</small></div></div>' +
      '<div class="set-progress" style="flex:1;min-width:160px;margin:0"><i style="width:' + AC.pct(set.owned, set.total) + '%"></i></div>' +
      '<span class="dc-state ' + (set.complete ? 'ready' : '') + '">' + (set.complete ? 'COMPLETE' : 'IN PROGRESS') + '</span>' +
    '</div>' +
    '<div class="col-grid">' + cards + '</div>';
};
AC.views.profile = async function(){
  const view = document.getElementById('view');
  view.innerHTML = AC.loading(4);
  const results = await Promise.allSettled([
    AC.api('/api/game/personal-stats'),
    AC.api('/api/game/level/status'),
    AC.api('/api/game/titles/list'),
    AC.api('/api/game/achievements'),
    AC.api('/api/game/history?limit=12')
  ]);
  const ps = results[0].status === 'fulfilled' ? results[0].value : {};
  const lv = results[1].status === 'fulfilled' ? results[1].value : {};
  const titles = results[2].status === 'fulfilled' ? results[2].value : {titles:[]};
  const ach = results[3].status === 'fulfilled' ? results[3].value : {achievements:[]};
  const hist = results[4].status === 'fulfilled' ? results[4].value : {history:[]};
  AC.state.ach = ach;
  AC.state.profile = ps;
  const m = AC.state.member || {};
  const level = lv.current_level || {};
  const next = lv.next_level;
  const prog = lv.progress || {};
  const stats = ps || {};
  const allTitles = titles.titles || [];
  const chosen = allTitles.filter(function(t){ return t.is_chosen; })[0];
  const gameStats = stats.game_stats || {};
  const gsRows = Object.keys(gameStats).map(function(id){
    const x = gameStats[id] || {};
    const g = AC.gameById(id);
    return {id:id, name:g ? g.name : id, emoji:g ? g.emoji : '🎮', plays:Number(x.plays || 0), wins:Number(x.wins || 0)};
  }).filter(function(x){ return x.plays > 0; }).sort(function(a,b){ return b.plays - a.plays; });
  const readyAch = (ach.achievements || []).filter(function(a){ return a.unlocked && !a.reward_claimed; });
  const bars = [
    {label:'对局', cur:Number(prog.plays_current || 0), target:Number(prog.plays_target || 0), pct:Number(prog.plays_pct || 0)},
    {label:'胜场', cur:Number(prog.wins_current || 0), target:Number(prog.wins_target || 0), pct:Number(prog.wins_pct || 0)},
    {label:'G币收益', cur:Number(prog.points_current || 0), target:Number(prog.points_target || 0), pct:Number(prog.points_pct || 0)}
  ];
  view.innerHTML =
    '<div class="profile-head">' +
      '<div class="ph-ava">' + AC.avatarContent(ps.qq_number, (m.is_member ? (m.tier_name || '会') : '星')) + '</div>' +
      '<div class="ph-main"><b>星穹旅人 ' + (m.is_member ? '<span style="font-size:12px;color:var(--gold)">👑 ' + AC.esc(m.tier_name) + '</span>' : '') + '</b>' +
        '<p>' + AC.esc(level.icon || '🌱') + ' ' + AC.esc(level.name || '新手') + ' · Lv.' + Number(level.level || 1) + ' · 已游玩 ' + AC.fmt(stats.total_plays || 0) + ' 局</p>' +
        '<span class="ph-title">' + AC.esc(chosen ? (chosen.icon + ' ' + chosen.name) : '尚未佩戴称号') + '</span></div>' +
      '<div class="ph-stats">' +
        '<div><small>WIN RATE</small><b>' + Number(stats.win_rate || 0).toFixed(1) + '%</b></div>' +
        '<div><small>MAX STREAK</small><b>' + Number(stats.max_win_streak || 0) + '</b></div>' +
        '<div><small>SEASON</small><b style="color:var(--cyan)">' + AC.fmt2((stats.season && stats.season.score) || 0) + '</b></div>' +
      '</div>' +
    '</div>' +
    '<div class="stat-strip">' +
      '<div class="stat-box"><small>总对局</small><b>' + AC.fmt(stats.total_plays || 0) + '</b><em>胜 ' + AC.fmt(stats.total_wins || 0) + ' 场</em></div>' +
      '<div class="stat-box"><small>累计 G币</small><b style="color:var(--gold)">' + AC.fmt(stats.total_points_earned || 0) + '</b><em>来自游戏奖励</em></div>' +
      '<div class="stat-box"><small>当前连胜</small><b style="color:var(--mint)">' + Number(stats.current_win_streak || 0) + '</b><em>最高 ' + Number(stats.max_win_streak || 0) + ' 连胜</em></div>' +
      '<div class="stat-box"><small>称号</small><b>' + Number(titles.unlocked_count || 0) + '<span style="font-size:12px;color:var(--dim)">/' + Number(titles.total_count || 0) + '</span></b><em>已解锁</em></div>' +
    '</div>' +
    '<div class="grid g2">' +
      '<section>' + AC.section('成长进度', next ? ('下一等级 · ' + AC.esc(next.icon) + ' ' + AC.esc(next.name)) : '已达到最高等级') +
        '<div class="card" style="display:grid;gap:13px">' +
          bars.map(function(b){
            return '<div><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);margin-bottom:6px"><span>' + b.label + '</span><span>' + AC.fmt(b.cur) + ' / ' + AC.fmt(b.target) + '</span></div><div class="task-bar" style="margin:0"><i style="width:' + Math.min(100, b.pct) + '%"></i></div></div>';
          }).join('') +
          (next ? '' : '<p style="font-size:11px;color:var(--mint);margin:0">你已抵达成长终点，继续保持胜率与收藏。</p>') +
        '</div>' +
        '<div class="card" style="margin-top:12px"><div style="display:flex;align-items:center;gap:9px;margin-bottom:10px"><b style="font-size:13px">称号收藏</b><span style="font-size:10.5px;color:var(--dim)">点击佩戴</span></div>' +
          '<div style="display:flex;gap:7px;flex-wrap:wrap">' + (allTitles.length ? allTitles.map(function(t){
            return '<button class="pill ' + (t.is_chosen ? 'on' : '') + '" data-act="title-set" data-title="' + AC.esc(t.id) + '" ' + (t.unlocked ? '' : 'disabled') + '>' + AC.esc(t.icon) + ' ' + AC.esc(t.name) + (t.unlocked ? '' : ' 🔒') + '</button>';
          }).join('') : '<span style="font-size:11px;color:var(--dim)">暂无称号</span>') + '</div>' +
        '</div>' +
      '</section>' +
      '<section>' + AC.section('成就', readyAch.length ? '<button class="btn gold sm" data-act="ach-claim-all">领取 ' + readyAch.length + ' 项</button>' : '', '') +
        '<div class="card" style="max-height:430px;overflow:auto">' +
          ((ach.achievements || []).length ? ach.achievements.map(function(a){
            const done = a.unlocked;
            return '<div class="ach-item ' + (done ? 'done' : '') + '"><div class="ach-ico">' + AC.esc(a.icon || '🏅') + '</div><div style="flex:1;min-width:0"><b>' + AC.esc(a.name) + '</b><small>' + AC.esc(a.desc || '') + '</small>' +
              (!done ? '<div class="task-bar" style="margin-top:6px"><i style="width:' + AC.pct(a.progress, a.target) + '%"></i></div>' : '') +
              '</div>' + (a.reward_claimed ? '<span class="ach-r" style="color:var(--mint)">已领取</span>' : (done ? '<button class="btn cyan sm" data-act="ach-claim" data-ach="' + AC.esc(a.id) + '">+' + Number(a.gcoin_reward || 0) + ' 领取</button>' : '<span class="ach-r">+' + Number(a.gcoin_reward || 0) + '</span>')) + '</div>';
          }).join('') : AC.empty('暂无成就', '🏅')) +
        '</div>' +
      '</section>' +
    '</div>' +
    '<div class="grid g2" style="margin-top:22px">' +
      '<section>' + AC.section('游戏统计', '按对局次数排序') +
        '<div class="card"><div style="display:grid;gap:9px">' + (gsRows.length ? gsRows.map(function(x){
          const rate = x.plays > 0 ? Math.round(x.wins / x.plays * 100) : 0;
          return '<div style="display:flex;align-items:center;gap:10px;font-size:12px;padding:6px 0;border-bottom:1px dashed rgba(255,255,255,.05)"><span style="font-size:17px">' + AC.esc(x.emoji) + '</span><span style="flex:1">' + AC.esc(x.name) + '</span><span style="color:var(--dim);font-size:10.5px">' + x.plays + ' 局 · ' + rate + '% 胜率</span><b style="color:var(--mint);font-size:11px">' + x.wins + ' 胜</b></div>';
        }).join('') : '<div style="font-size:11.5px;color:var(--dim);padding:14px 0;text-align:center">还没有对局记录，去大厅开一局吧</div>') + '</div></div>' +
        '<div class="card" style="margin-top:12px"><div style="display:flex;align-items:center;gap:9px"><span style="font-size:20px">📜</span><b style="font-size:13px">对局记录</b></div>' +
          '<div style="margin-top:10px">' + ((hist.history || []).length ? hist.history.map(function(h){
            return '<div class="history-row"><span class="hr-res ' + (h.won ? 'win' : '') + '"></span><div style="flex:1;min-width:0"><b>' + AC.esc(h.game_name || h.game_id) + '</b><small>' + AC.esc(h.time ? AC.timeAgo(h.time) : '') + ' · ' + AC.esc(h.message || '') + '</small></div><span class="hr-pts">' + (h.won ? '+' : '') + Number(h.points_earned || 0) + '</span></div>';
          }).join('') : '<div style="font-size:11.5px;color:var(--dim);padding:12px 0">暂无记录</div>') + '</div>' +
        '</div>' +
      '</section>' +
      '<section>' + AC.section('账户与安全', '当前登录信息与余额') +
        '<div class="card" style="display:grid;gap:12px">' +
          '<div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--mut)">游戏身份</span><b>星穹旅人</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--mut)">会员等级</span><b style="color:var(--gold)">' + AC.esc(m.is_member ? m.tier_name : '普通玩家') + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--mut)">积分余额</span><b>' + AC.fmt(AC.state.points ? AC.state.points.totalPoints : 0) + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--mut)">G币余额</span><b style="color:var(--gold)">' + AC.fmt(AC.state.gcoin ? AC.state.gcoin.balance : 0) + '</b></div>' +
          '<div style="display:flex;justify-content:space-between;font-size:12px"><span style="color:var(--mut)">今日次数</span><b>' + Number((AC.state.stats || {}).remaining_plays || 0) + ' 次可用</b></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px"><span style="color:var(--mut)">QQ头像</span>' +
            (ps.qq_number ? '<b>' + AC.esc(ps.qq_number) + ' <span style="font-size:10.5px;color:var(--dim)">已绑定</span></b>' : '<button class="btn ghost sm" data-act="qq-bind">绑定QQ头像</button>') +
          '</div>' +
          '<div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap"><button class="btn ghost sm" data-act="nav" data-view="wallet">钱包</button><button class="btn ghost sm" data-act="nav" data-view="collection">收藏册</button><button class="btn ghost sm" data-act="nav" data-view="member">会员</button><a class="btn ghost sm" href="/">返回主控台</a></div>' +
        '</div>' +
      '</section>' +
    '</div>';
};

AC.exDir = 'p2g';
AC.updateExPreview = function(){
  const input = document.getElementById('exAmount');
  const out = document.getElementById('exPreview');
  const unit = document.getElementById('exUnit');
  if (!input || !out) return;
  if (unit) unit.textContent = AC.exDir === 'p2g' ? '积分' : 'G币';
  const v = Math.floor(Number(input.value || 0));
  out.textContent = v > 0 ? (AC.exDir === 'p2g' ? (Math.floor(v * 100) + ' G币') : (Math.round(v / 100 * 100) / 100 + ' 积分')) : '—';
};
AC.actions['daily-checkin'] = function(){
  AC.run(async function(){
    const r = await AC.post('/api/game/checkin/claim');
    AC.toast(r.message || '签到成功', 'ok');
    return r;
  });
};
AC.actions['daily-firstwin'] = function(){
  AC.run(async function(){
    const r = await AC.post('/api/game/daily-first-win/claim');
    AC.toast(r.message || '领取成功', 'ok');
    return r;
  });
};
AC.actions['daily-chest'] = function(){
  const d = AC.state.dashboard || {};
  const chests = (d.chests || {}).chests || [];
  AC.modal({
    title: '对局宝箱',
    body: '<p>完成指定局数即可开启，每档每天一次。</p>' + chests.map(function(x){
      const can = x.unlocked && !x.opened;
      return '<div style="display:flex;align-items:center;gap:11px;padding:11px 0;border-bottom:1px solid var(--line)"><span style="font-size:24px">' + AC.esc(x.icon) + '</span><div style="flex:1"><b style="font-size:12.5px">' + AC.esc(x.name) + '</b><small style="display:block;font-size:10.5px;color:var(--dim);margin-top:2px">' + Number(x.plays) + ' 局 · ' + AC.fmt(x.gcoin_min) + '–' + AC.fmt(x.gcoin_max) + ' G币</small></div><button class="btn ' + (can ? 'gold' : 'ghost') + ' sm" data-act="chest-open" data-plays="' + Number(x.plays) + '" ' + (can ? '' : 'disabled') + '>' + (x.opened ? '已开启' : (x.unlocked ? '开启' : '未解锁')) + '</button></div>';
    }).join(''),
    footer: '<button class="btn ghost" data-act="overlay-close">关闭</button>'
  });
};
AC.actions['chest-open'] = function(el){
  const plays = Number(el.getAttribute('data-plays'));
  AC.closeOverlay();
  AC.run(async function(){
    const r = await AC.post('/api/game/chests/open', {chest_plays: plays});
    AC.toast(r.message || '开启成功', 'ok');
    AC.confetti();
    return r;
  });
};
AC.actions['daily-bonus'] = async function(){
  if (AC.actionBusy) return;
  AC.actionBusy = true;
  try {
    const r = await AC.post('/api/game/daily-bonus/spin');
    const reward = r.reward || {};
    AC.modal({
      title: '命运轮盘',
      body: '<div style="text-align:center;padding:10px 0 4px"><div style="font-size:52px">' + AC.esc(reward.icon || '🎁') + '</div><h3 style="margin:10px 0 4px;font-size:22px">' + AC.esc(reward.name || r.message || '奖励') + '</h3><p style="margin:0">' + AC.esc(r.message || '') + '</p></div>',
      footer: '<button class="btn primary" data-act="overlay-close">收下</button>'
    });
    AC.confetti();
    await AC.refreshStats();
    await AC.route();
  } catch (e) {
    AC.toast(e.message || '抽奖失败', 'err');
  } finally {
    AC.actionBusy = false;
  }
};
AC.actions['ex-dir'] = function(el){
  AC.exDir = el.getAttribute('data-dir');
  document.querySelectorAll('[data-act="ex-dir"]').forEach(function(x){ x.classList.toggle('on', x === el); });
  AC.updateExPreview();
};
AC.actions['ex-quick'] = function(el){
  const input = document.getElementById('exAmount');
  if (!input) return;
  input.value = el.getAttribute('data-val');
  AC.updateExPreview();
};
AC.actions.exchange = function(){
  const input = document.getElementById('exAmount');
  const v = Math.floor(Number(input ? input.value : 0));
  if (!v || v <= 0) { AC.toast('请输入正整数数量', 'err'); return; }
  if (AC.actionBusy) return;
  AC.actionBusy = true;
  const path = AC.exDir === 'p2g' ? '/api/gcoin/exchange/points-to-gcoins' : '/api/gcoin/exchange/gcoins-to-points';
  const body = AC.exDir === 'p2g' ? {points: v} : {gcoins: v};
  AC.post(path, body).then(function(r){
    AC.toast(r.message || '兑换成功', 'ok');
    const p = r.new_balance != null ? r.new_balance : r.new_points_balance;
    if (p != null) AC.state.gcoin = Object.assign({}, AC.state.gcoin || {}, r.new_balance != null ? {balance: r.new_balance} : {});
    return AC.refreshStats().then(function(){ return AC.route(); });
  }).catch(function(e){
    AC.toast(e.message || '兑换失败', 'err');
  }).finally(function(){ AC.actionBusy = false; });
};
AC.actions['collection-set'] = function(el){
  AC.collectionSet = el.getAttribute('data-set');
  AC.route();
};
AC.actions['collection-disen'] = function(el){
  const gid = el.getAttribute('data-game');
  const cid = el.getAttribute('data-card');
  AC.run(async function(){
    const r = await AC.post('/api/game/collection/disenchant', {game_id: gid, card_id: cid});
    AC.toast(r.message || ('分解成功，+' + (r.points || 0) + ' 积分'), 'ok');
    AC.state.collection = null;
    return r;
  });
};
AC.actions['collection-disen-all'] = function(){
  AC.modal({
    title: '分解全部重复卡',
    body: '<p>所有重复卡牌将转换为积分，每种卡至少保留 1 张。</p><p style="font-size:11.5px;color:var(--dim)">该操作不可撤销。</p>',
    footer: '<button class="btn ghost" data-act="overlay-close">取消</button><button class="btn gold" data-act="collection-disen-all-confirm">确认分解</button>'
  });
};
AC.actions['collection-disen-all-confirm'] = function(){
  AC.closeOverlay();
  AC.run(async function(){
    const r = await AC.post('/api/game/collection/disenchant-all');
    AC.toast(r.message || ('分解完成，+' + (r.total_points || 0) + ' 积分'), 'ok');
    AC.state.collection = null;
    return r;
  });
};
AC.actions['title-set'] = function(el){
  const id = el.getAttribute('data-title');
  AC.run(async function(){
    const r = await AC.post('/api/game/titles/set', {title_id: id});
    AC.toast(r.message || '称号已佩戴', 'ok');
    return r;
  });
};
AC.actions['ach-claim'] = function(el){
  const id = el.getAttribute('data-ach');
  AC.run(async function(){
    const r = await AC.post('/api/game/achievements/claim', {achievement_id: id});
    AC.toast(r.message || '领取成功', 'ok');
    await AC.loadCore();
    return r;
  });
};
AC.actions['ach-claim-all'] = function(){
  AC.run(async function(){
    const r = await AC.post('/api/game/achievements/claim-all');
    AC.toast(r.message || '领取成功', 'ok');
    AC.confetti();
    return r;
  });
};
AC.actions['qq-bind'] = function(){
  const p = AC.state.profile || {};
  const qq = p.qq_number || (AC.state.stats && AC.state.stats.qq_number) || '';
  if (qq) { AC.toast('QQ头像已绑定，不可修改', 'err'); return; }
  AC.modal({
    title: '设置QQ头像',
    body: '<p style="margin:0 0 4px;color:var(--mut);font-size:12px;line-height:1.7">与玩家中心一致，绑定 QQ 号后使用 QQ 头像展示。绑定后不可修改，请确认号码无误。</p>' +
      '<div class="field"><span>QQ</span><input id="qqInput" inputmode="numeric" maxlength="15" placeholder="请输入 5-15 位数字" autocomplete="off"></div>',
    footer: '<button class="btn ghost" data-act="overlay-close">取消</button><button class="btn primary" data-act="qq-save">绑定</button>'
  });
  const input = document.getElementById('qqInput');
  if (input) input.focus();
};
AC.actions['qq-save'] = function(){
  const input = document.getElementById('qqInput');
  const qq = (input ? input.value : '').trim();
  if (!/^\d{5,15}$/.test(qq)) { AC.toast('请输入 5-15 位数字的 QQ 号', 'err'); return; }
  AC.closeOverlay();
  AC.run(async function(){
    await AC.api('/api/user/update-qq', {method:'POST', body:{qq_number: qq}});
    AC.toast('QQ头像绑定成功', 'ok');
    await AC.loadCore();
    return true;
  });
};
AC.actions['games-filter'] = function(el){
  AC.filter.cat = el.getAttribute('data-cat');
  AC.views.games();
};

AC.buyTier = function(tier){
  AC.api('/api/membership/coupon-check?tier=' + encodeURIComponent(tier)).then(function(c){
    const original = Number(c.original_price || 0);
    const final = Number(c.final_price || original);
    const coupon = c.best_coupon;
    AC.modal({
      title: '确认开通',
      body: '<div class="confirm-box"><div class="cb-row"><span>应付积分</span><b>' + final + '</b></div>'
        + (coupon ? '<div class="cb-row"><span>已匹配优惠券</span><b class="ok">-' + coupon.discount + '</b></div><div class="small-text">' + AC.esc(coupon.name || '会员优惠券') + '</div>' : '')
        + '<div class="small-text">积分余额 ' + (AC.state.points ? (AC.state.points.totalPoints || 0) : 0) + '，支付后立即生效。</div></div>',
      footer: '<button class="btn ghost" data-act="modal-close">取消</button><button class="btn gold" data-act="member-confirm" data-tier="' + tier + '" data-coupon="' + (coupon ? coupon.id : '') + '">确认支付 ' + final + ' 积分</button>'
    });
  }).catch(function(e){ AC.toast(e.message, 'err'); });
};
AC.actions['member-buy'] = function(el){ AC.buyTier(el.dataset.tier); };
AC.actions['member-confirm'] = function(el){
  const tier = el.dataset.tier;
  const coupon = el.dataset.coupon;
  const isUpgrade = AC.state.member && AC.state.member.is_member;
  AC.closeOverlay();
  AC.run(function(){
    return AC.post(isUpgrade ? '/api/membership/upgrade' : '/api/membership/buy', {tier: tier, coupon_id: coupon});
  }, '会员已生效');
};
AC.actions['modal-close'] = function(){ AC.closeOverlay(); };
AC.actions['member-renew'] = function(){
  AC.run(function(){ return AC.post('/api/membership/renew', {}); }, '续费成功');
};

AC.actions['season-task'] = function(el){
  const id = el.getAttribute('data-task');
  AC.run(async function(){
    const r = await AC.post('/api/game/season/tasks/claim', {task_id: id});
    AC.toast(r.message || '任务奖励已领取', 'ok');
    await AC.loadCore();
    await AC.views.season();
    return r;
  });
};
AC.actions['season-claim-all'] = function(){
  AC.run(async function(){
    const r = await AC.post('/api/game/season/tasks/claim-all', {});
    AC.toast(r.message || '已领取全部可领取任务', 'ok');
    await AC.loadCore();
    await AC.views.season();
    return r;
  });
};
AC.actions['season-milestone'] = function(el){
  const rank = el.getAttribute('data-rank');
  AC.run(async function(){
    const r = await AC.post('/api/game/season/milestone/claim', {rank_id: rank});
    AC.toast(r.message || '里程碑奖励已到账', 'ok');
    await AC.loadCore();
    await AC.views.season();
    return r;
  });
};
