AC.games = {};
AC.gs = {};
AC.cleanups = [];
AC.inputs = AC.inputs || {};
AC.currentGame = null;

AC.addCleanup = function(fn){ AC.cleanups.push(fn); };
AC.runCleanups = function(){
  AC.cleanups.forEach(function(fn){ try { fn(); } catch (e) {} });
  AC.cleanups = [];
};
AC.playsLeft = function(){
  const s = AC.state.stats || {};
  return Number(s.remaining_plays || 0);
};
AC.updatePlaysPill = function(){
  const el = document.getElementById('playsLeft');
  if (!el) return;
  el.textContent = '剩余 ' + AC.playsLeft() + ' / ' + Number((AC.state.stats || {}).max_plays || 0) + ' 次';
};
AC.stageShell = function(g){
  return '<div class="stage" id="gameStage"><div class="stage-head">'
    + '<button class="btn ghost sm" data-act="close-stage">' + AC.icon('back') + ' 返回</button>'
    + '<span class="sh-ico">' + g.emoji + '</span>'
    + '<div><b>' + AC.esc(g.name) + '</b><small>' + AC.esc(g.rule) + '</small></div>'
    + '<div class="sh-right"><span class="plays-pill" id="playsLeft"></span></div>'
    + '</div><div class="stage-body"><div class="stage-inner" id="stageInner"></div></div></div>';
};
AC.openStage = function(id){
  const g = AC.gameById(id);
  if (!g) { AC.toast('游戏不存在', 'err'); return; }
  AC.runCleanups();
  AC.gs = {};
  AC.currentGame = id;
  const old = document.getElementById('gameStage');
  if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', AC.stageShell(g));
  document.body.style.overflow = 'hidden';
  AC.updatePlaysPill();
  if (!AC.isUnlocked(id)) {
    document.getElementById('stageInner').innerHTML = '<div class="game-panel" style="text-align:center;padding:44px 24px"><div style="font-size:52px">🔒</div><h2 style="margin:14px 0 6px">' + AC.esc(AC.memberLabel(id)) + '专属游戏</h2><p style="color:var(--mut);font-size:12.5px">开通对应会员后即可解锁 ' + AC.esc(g.name) + '，同时获得每日次数、G币加成与掉落倍率提升。</p><div style="display:flex;gap:9px;justify-content:center;margin-top:20px"><button class="btn gold" data-act="stage-member">查看会员</button><button class="btn ghost" data-act="close-stage">返回大厅</button></div></div>';
    return;
  }
  AC.games[id].render(g);
};
AC.closeStage = function(){
  AC.runCleanups();
  const el = document.getElementById('gameStage');
  if (el) el.remove();
  document.body.style.overflow = '';
  AC.currentGame = null;
};
AC.stageReplay = function(){
  const id = AC.currentGame;
  if (id) AC.openStage(id);
};
AC.outcome = function(res, opts){
  const o = opts || {};
  const drops = res.drops || [];
  const sr = res.season_result;
  const won = !!res.won;
  const exists = document.querySelector('#gameStage .outcome');
  if (exists) exists.remove();
  const chips = drops.map(function(d){
    return '<span class="drop-chip">' + AC.esc((d.card && d.card.emoji) || '🎁') + ' ' + AC.esc(d.message || d.name || '掉落') + '</span>';
  }).join('');
  const node = document.createElement('div');
  node.className = 'outcome';
  node.innerHTML = '<div class="outcome-card">'
    + '<div class="oc-icon">' + (won ? '🏆' : '💫') + '</div>'
    + '<div class="oc-title">' + AC.esc(res.message || (won ? '本局获胜' : '本局结束')) + '</div>'
    + '<div class="oc-sub">' + AC.esc(o.sub || '') + '</div>'
    + '<div class="oc-reward"><div class="g"><small>G币</small><b>' + (Number(res.points_earned || 0) > 0 ? '+' : '') + Number(res.points_earned || 0) + '</b></div>'
    + '<div><small>连胜</small><b>' + Number(res.win_streak || 0) + '</b></div>'
    + '<div><small>赛季分</small><b>' + (sr ? '+' + sr.score_added : '0') + '</b></div></div>'
    + (chips ? '<div class="oc-drops">' + chips + '</div>' : '')
    + (res.bonus_message ? '<p style="font-size:11.5px;color:var(--mint);margin:0 0 12px">' + AC.esc(res.bonus_message) + '</p>' : '')
    + (sr && sr.rank_changed ? '<p style="font-size:11.5px;color:var(--gold);margin:0 0 12px">段位晋升 · ' + AC.esc(sr.new_rank.name) + '</p>' : '')
    + '<div class="oc-actions"><button class="btn ghost" data-act="stage-close-outcome">返回大厅</button><button class="btn primary" data-act="stage-replay">再来一局</button></div>'
    + '</div>';
  document.getElementById('gameStage').appendChild(node);
  if (won) AC.confetti();
  AC.refreshStats().then(function(){ AC.updatePlaysPill(); });
};
AC.play = async function(id, body){
  const res = await AC.post('/api/game/play/' + id, body || {});
  if (res && res.success === false) throw new Error(res.error || '本局未能开始');
  const patch = {};
  if (res.remaining_plays !== undefined && res.remaining_plays !== null) patch.remaining_plays = res.remaining_plays;
  if (res.max_plays !== undefined && res.max_plays !== null) patch.max_plays = res.max_plays;
  AC.state.stats = Object.assign({}, AC.state.stats || {}, patch);
  AC.updatePlaysPill();
  return res;
};
AC.gp = function(title, sub, body){
  return '<div class="game-panel"><div class="gp-head"><div><h2>' + AC.esc(title) + '</h2><p>' + AC.esc(sub) + '</p></div><span class="plays-pill">一局消耗 1 次机会</span></div>' + body + '</div>';
};
AC.dieFace = function(v){
  const map = {1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  const on = map[v] || [];
  let h = '';
  for (let i = 0; i < 9; i++) h += '<i class="' + (on.indexOf(i) >= 0 ? 'on' : '') + '"></i>';
  return h;
};
AC.dieHtml = function(v){ return '<div class="die">' + AC.dieFace(v) + '</div>'; };

AC.setStage = function(html){ document.getElementById('stageInner').innerHTML = html; };
AC.$ = function(sel){ return document.querySelector('#stageInner ' + sel); };
AC.on = function(sel, evt, fn){ const el = AC.$(sel); if (el) el.addEventListener(evt, fn); };
AC.btnBusy = function(btn, on){
  if (!btn) return;
  btn.disabled = !!on;
  btn.style.opacity = on ? '.55' : '';
};
AC.stageError = function(err){
  AC.setStage('<div class="game-panel" style="text-align:center;padding:36px 20px"><div style="font-size:44px">⚠️</div><h2 style="margin:12px 0 6px">本局没有开始</h2><p style="color:var(--mut);font-size:12.5px">' + AC.esc(err && err.message || '请求失败，请稍后重试') + '</p><div style="display:flex;gap:9px;justify-content:center;margin-top:18px"><button class="btn ghost" data-act="close-stage">返回</button><button class="btn primary" id="stageRetry">重试</button></div></div>');
  AC.on('#stageRetry', 'click', function(){ AC.openStage(AC.currentGame); });
};
AC.result = function(res, sub){ AC.outcome(res, {sub:sub}); };
AC.memberLock = function(tier){
  AC.setStage('<div class="game-panel" style="text-align:center;padding:44px 24px"><div style="font-size:52px">🔒</div><h2 style="margin:14px 0 6px">' + AC.esc(tier || '会员') + '专属游戏</h2><p style="color:var(--mut);font-size:12.5px">开通对应会员后解锁本游戏，并享受每日次数、G币加成与掉落倍率。</p><div style="display:flex;gap:9px;justify-content:center;margin-top:20px"><button class="btn gold" data-act="stage-member">查看会员</button><button class="btn ghost" data-act="close-stage">返回大厅</button></div></div>');
};

AC.games.dice = {render:function(g){
  const st = {bet:'high', value:7, busy:false, reroll:false};
  AC.gs = st;
  AC.setStage(AC.gp(g.name, '三颗骰子比大小，豹子通吃并触发双倍奖励', ''
    + '<div class="dice-arena">'
    + '<div class="dice-side"><small>你</small><div class="dice-set" id="pDice">' + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + '</div><b id="pTotal">—</b></div>'
    + '<div class="vs">VS</div>'
    + '<div class="dice-side"><small>对手</small><div class="dice-set" id="aDice">' + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + '</div><b id="aTotal">—</b></div>'
    + '</div>'
    + '<div class="bet-row">'
    + '<div class="bet on" data-bet="high"><b>大</b><small>点数高于对手</small></div>'
    + '<div class="bet" data-bet="low"><b>小</b><small>点数低于对手</small></div>'
    + '<div class="bet" data-bet="odd"><b>单</b><small>点数和为奇数</small></div>'
    + '<div class="bet" data-bet="even"><b>双</b><small>点数和为偶数</small></div>'
    + '<div class="bet" data-bet="triple"><b>豹子</b><small>三颗同点 · 双倍</small></div>'
    + '</div>'
    + '<div class="bet-row"><div class="bet" style="cursor:default;text-align:left;min-width:100%"><b style="font-size:12px">特殊下注</b><small>押大/小球点总和（4–17），高于或低于阈值即赢</small></div></div>'
    + '<div style="display:flex;gap:8px;align-items:center"><input id="diceThreshold" type="number" min="4" max="17" value="10" class="num-input" style="font-size:15px;padding:10px;max-width:110px"><button class="btn ghost sm" data-combo="over">押大点数和</button><button class="btn ghost sm" data-combo="under">押小点数和</button></div>'
    + '<div class="game-msg" id="diceMsg">选择下注项，然后掷骰。</div>'
    + '<div style="display:flex;gap:9px;margin-top:14px"><button class="btn primary" id="diceRoll" style="flex:1">掷骰开始</button></div>'
  ));
  let pendingBet = null;
  AC.$$ = AC.$$ || function(sel){ return Array.prototype.slice.call(document.querySelectorAll('#stageInner ' + sel)); };
  AC.$$('.bet[data-bet]').forEach(function(el){
    el.addEventListener('click', function(){
      AC.$$('.bet[data-bet]').forEach(function(x){ x.classList.remove('on'); });
      el.classList.add('on');
      st.bet = el.getAttribute('data-bet');
      st.value = st.bet === 'over' || st.bet === 'under' ? Number(document.getElementById('diceThreshold').value) : 7;
    });
  });
  AC.$$('[data-combo]').forEach(function(el){
    el.addEventListener('click', function(){
      st.bet = el.getAttribute('data-combo');
      st.value = Math.max(4, Math.min(17, Number(document.getElementById('diceThreshold').value) || 10));
      AC.$$('.bet[data-bet]').forEach(function(x){ x.classList.remove('on'); });
      document.getElementById('diceMsg').textContent = '已选择' + (st.bet === 'over' ? '大点数和' : '小点数和') + '，阈值 ' + st.value;
    });
  });
  AC.on('#diceRoll', 'click', async function(){
    if (st.busy) return;
    st.busy = true;
    const btn = document.getElementById('diceRoll');
    AC.btnBusy(btn, true);
    AC.addCleanup(function(){ AC.btnBusy(btn, false); });
    const msg = document.getElementById('diceMsg');
    msg.textContent = '骰子滚动中…';
    let ticks = 0;
    const timer = setInterval(function(){
      ticks++;
      let ph = '', ah = '';
      for (let i = 0; i < 3; i++) { ph += AC.dieHtml(1 + Math.floor(Math.random() * 6)); ah += AC.dieHtml(1 + Math.floor(Math.random() * 6)); }
      document.getElementById('pDice').innerHTML = ph;
      document.getElementById('aDice').innerHTML = ah;
    }, 80);
    AC.addCleanup(function(){ clearInterval(timer); });
    try {
      const res = await AC.play('dice', {bet_type: st.bet, bet_value: st.value});
      await new Promise(function(r){ setTimeout(r, 700); });
      clearInterval(timer);
      document.getElementById('pDice').innerHTML = res.player_dice.map(AC.dieHtml).join('');
      document.getElementById('aDice').innerHTML = res.ai_dice.map(AC.dieHtml).join('');
      document.getElementById('pTotal').textContent = res.player_total;
      document.getElementById('aTotal').textContent = res.ai_total;
      msg.textContent = res.message + (res.is_triple ? ' 豹子！' : '') + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 650); });
      AC.result(res, '你 ' + res.player_total + ' 点 · 对手 ' + res.ai_total + ' 点');
    } catch (e) { clearInterval(timer); AC.stageError(e); }
  });
}};

AC.cardHtml = function(v){
  const label = v === 11 ? 'A' : String(v);
  return '<div class="pcard"><span>' + label + '</span><small>' + (v === 11 ? '11/1' : '') + '</small></div>';
};
AC.handHtml = function(hand, hideSecond){
  return hand.map(function(v, i){ return (hideSecond && i === 1) ? '<div class="pcard back">?</div>' : AC.cardHtml(v); }).join('');
};

AC.games.blackjack = {render:function(g){
  const st = {double:false, insurance:false, busy:false};
  AC.gs = st;
  AC.setStage(AC.gp(g.name, '靠近 21 点但不爆牌，庄家 17 点停牌', ''
    + '<div class="dice-arena" style="grid-template-columns:1fr;gap:16px">'
    + '<div><div class="hand-total">庄家 <b id="bjDealerTotal">—</b></div><div class="hand" id="bjDealer">' + AC.handHtml([0, 0], true) + '</div></div>'
    + '<div style="height:1px;background:var(--line)"></div>'
    + '<div><div class="hand-total">你 <b id="bjPlayerTotal">—</b></div><div class="hand" id="bjPlayer">' + AC.handHtml([0, 0], true) + '</div></div>'
    + '</div>'
    + '<div style="display:flex;gap:9px;margin:16px 0"><button class="bet" id="bjDouble" style="text-align:center"><b>双倍下注</b><small>消耗双倍道具 · 胜利翻倍</small></button><button class="bet" id="bjInsurance" style="text-align:center"><b>购买保险</b><small>庄家明牌 A 时赔付</small></button></div>'
    + '<div class="game-msg" id="bjMsg">点击发牌，系统会自动补牌到庄家 17 点。</div>'
    + '<button class="btn primary" id="bjDeal" style="width:100%;margin-top:12px">发牌</button>'
  ));
  AC.on('#bjDouble', 'click', function(){ st.double = !st.double; this.classList.toggle('on', st.double); });
  AC.on('#bjInsurance', 'click', function(){ st.insurance = !st.insurance; this.classList.toggle('on', st.insurance); });
  AC.on('#bjDeal', 'click', async function(){
    if (st.busy) return;
    st.busy = true;
    AC.btnBusy(this, true);
    document.getElementById('bjMsg').textContent = '正在发牌…';
    try {
      const res = await AC.play('blackjack', {double: st.double, insurance: st.insurance});
      AC.btnBusy(this, false);
      document.getElementById('bjDealer').innerHTML = AC.handHtml(res.dealer_hand, false);
      document.getElementById('bjPlayer').innerHTML = AC.handHtml(res.player_hand, false);
      document.getElementById('bjDealerTotal').textContent = res.dealer_total;
      document.getElementById('bjPlayerTotal').textContent = res.player_total;
      document.getElementById('bjMsg').textContent = res.message + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 900); });
      const extra = (st.double ? ' · 双倍' : '') + (res.insurance_won ? ' · 保险理赔' : '');
      AC.result(res, '你 ' + res.player_total + ' 点 · 庄家 ' + res.dealer_total + ' 点' + extra);
    } catch (e) { AC.stageError(e); }
  });
}};

AC.games.guess_number = {render:function(g){
  const st = {difficulty:'normal', range:'1–100', max:7, attempts:0, hints:[], busy:false, active:true};
  AC.gs = st;
  function shell(){
    AC.setStage(AC.gp(g.name, '根据提示逐步缩小范围，用最少次数命中答案', ''
      + '<div style="display:flex;gap:8px;margin-bottom:14px">'
      + '<button class="bet ' + (st.difficulty === 'easy' ? 'on' : '') + '" data-diff="easy"><b>简单</b><small>1–50 · 7 次</small></button>'
      + '<button class="bet ' + (st.difficulty === 'normal' ? 'on' : '') + '" data-diff="normal"><b>普通</b><small>1–100 · 7 次</small></button>'
      + '<button class="bet ' + (st.difficulty === 'hard' ? 'on' : '') + '" data-diff="hard"><b>困难</b><small>1–200 · 8 次</small></button>'
      + '</div>'
      + '<div class="range-display" id="guessRange">' + st.range + '</div>'
      + '<div class="hand-total" style="margin-bottom:10px">剩余 <b id="guessLeft">' + (st.max - st.attempts) + '</b> 次 · 已猜 <b id="guessUsed">' + st.attempts + '</b> 次</div>'
      + '<input class="num-input" id="guessInput" type="number" inputmode="numeric" placeholder="输入数字">'
      + '<div class="hint-log" id="guessHints">' + st.hints.map(function(h){ return '<span class="hint ' + (h.indexOf('太小') >= 0 ? 'up' : 'down') + '">' + AC.esc(h) + '</span>'; }).join('') + '</div>'
      + '<div class="game-msg" id="guessMsg">' + (st.active ? '输入数字后提交。' : '本局已结束。') + '</div>'
      + '<button class="btn primary" id="guessSubmit" style="width:100%;margin-top:12px">' + (st.active ? '提交猜测' : '再来一局') + '</button>'
    ));
    AC.$$('.bet[data-diff]').forEach(function(el){
      el.addEventListener('click', function(){
        if (st.busy) return;
        st.difficulty = el.getAttribute('data-diff');
        start();
      });
    });
    const input = document.getElementById('guessInput');
    if (input) input.addEventListener('keydown', function(e){ if (e.key === 'Enter') submit(); });
    AC.on('#guessSubmit', 'click', submit);
  }
  async function start(){
    st.attempts = 0; st.hints = []; st.busy = true;
    try {
      const res = await AC.play('guess_number', {difficulty: st.difficulty});
      st.max = res.max_attempts;
      st.range = res.range_min + '–' + res.range_max;
      st.active = true;
      st.busy = false;
      shell();
      document.getElementById('guessMsg').textContent = res.message;
    } catch (e) { st.busy = false; AC.stageError(e); }
  }
  async function submit(){
    if (st.busy) return;
    if (!st.active) { start(); return; }
    const input = document.getElementById('guessInput');
    const val = Number(input && input.value);
    if (!val || val < 1 || val > Number(st.range.split('–')[1])) { AC.toast('请输入范围内的数字', 'err'); return; }
    st.busy = true;
    const btn = document.getElementById('guessSubmit');
    AC.btnBusy(btn, true);
    try {
      const res = await AC.play('guess_number', {guess: val, difficulty: st.difficulty});
      st.attempts = res.attempts;
      if (res.game_over) {
        st.active = false;
        AC.btnBusy(btn, false);
        document.getElementById('guessRange').textContent = String(res.secret);
        document.getElementById('guessMsg').textContent = res.message;
        await new Promise(function(r){ setTimeout(r, 700); });
        AC.result(res, res.won ? '用了 ' + res.attempts + ' 次猜中' : '答案是 ' + res.secret);
        return;
      }
      st.hints.push(res.hint);
      document.getElementById('guessRange').textContent = (val + (res.hint.indexOf('太小') >= 0 ? ' 以上' : ' 以下'));
      document.getElementById('guessUsed').textContent = res.attempts;
      document.getElementById('guessLeft').textContent = res.remaining_attempts;
      document.getElementById('guessHints').innerHTML = st.hints.map(function(h){ return '<span class="hint ' + (h.indexOf('太小') >= 0 ? 'up' : 'down') + '">' + AC.esc(h) + '</span>'; }).join('');
      document.getElementById('guessMsg').textContent = res.message;
      input.value = '';
      input.focus();
      AC.btnBusy(btn, false);
    } catch (e) { AC.stageError(e); }
  }
  start();
}};

AC.games.rock_paper_scissors = {render:function(g){
  const st = {player:0, ai:0, round:0, history:[], busy:false, over:false};
  AC.gs = st;
  AC.setStage(AC.gp(g.name, '先赢下 3 局者获胜，最多 10 轮', ''
    + '<div class="rps-arena"><div><div class="big" id="rpsPlayer">🪨</div><b>你</b><div class="hand-total" style="margin-top:4px"><b id="rpsPw">0</b> 分</div></div>'
    + '<div><div class="big" id="rpsAi">❔</div><b>对手</b><div class="hand-total" style="margin-top:4px"><b id="rpsAw">0</b> 分</div></div></div>'
    + '<div class="round-log" id="rpsLog"><div><span>等待开局</span><span>0 : 0</span></div></div>'
    + '<div class="game-msg" id="rpsMsg">选择你的出拳。</div>'
    + '<div class="rps-choices"><button data-move="rock"><span>🪨</span>石头</button><button data-move="paper"><span>📄</span>布</button><button data-move="scissors"><span>✂️</span>剪刀</button></div>'
  ));
  AC.$$('[data-move]').forEach(function(btn){
    btn.addEventListener('click', async function(){
      if (st.busy || st.over) return;
      st.busy = true;
      const move = btn.getAttribute('data-move');
      document.getElementById('rpsPlayer').textContent = move === 'rock' ? '🪨' : move === 'paper' ? '📄' : '✂️';
      document.getElementById('rpsAi').textContent = '❔';
      document.getElementById('rpsMsg').textContent = '对手出拳中…';
      try {
        const res = await AC.play('rock_paper_scissors', {move: move});
        document.getElementById('rpsAi').textContent = res.ai_emoji;
        document.getElementById('rpsPlayer').textContent = res.player_emoji;
        if (res.game_over) {
          st.over = true;
          document.getElementById('rpsPw').textContent = res.player_wins;
          document.getElementById('rpsAw').textContent = res.ai_wins;
          document.getElementById('rpsMsg').textContent = res.message;
          AC.updatePlaysPill();
          await new Promise(function(r){ setTimeout(r, 800); });
          AC.result(res, '最终比分 ' + res.player_wins + ' : ' + res.ai_wins);
          return;
        }
        st.round = res.rounds_played;
        st.history.unshift(res);
        document.getElementById('rpsPw').textContent = res.player_wins;
        document.getElementById('rpsAw').textContent = res.ai_wins;
        document.getElementById('rpsLog').innerHTML = st.history.map(function(r){
          return '<div><span>第 ' + r.rounds_played + ' 轮 · 你' + AC.esc(r.player_name) + ' / 对手' + AC.esc(r.ai_name) + '</span><span style="color:' + (r.result === 'win' ? 'var(--mint)' : r.result === 'lose' ? 'var(--rose)' : 'var(--mut)') + '">' + AC.esc(r.round_result) + '</span></div>';
        }).join('') + '<div><span>当前比分</span><span>' + res.player_wins + ' : ' + res.ai_wins + '</span></div>';
        document.getElementById('rpsMsg').textContent = res.message;
        st.busy = false;
      } catch (e) { st.busy = false; AC.stageError(e); }
    });
  });
  AC.play('rock_paper_scissors', {}).catch(function(e){ AC.stageError(e); });
}};

AC.games.roulette = {render:function(g){
  const reds = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  const st = {bet:'red', value:0, combo:null, busy:false};
  AC.gs = st;
  let board = '<div class="roulette-board">';
  board += '<button class="' + (reds.indexOf(0) >= 0 ? 'rn-red' : 'rn-green') + '" data-num="0" style="grid-column:span 3">0</button>';
  for (let i = 1; i <= 36; i++) board += '<button class="' + (reds.indexOf(i) >= 0 ? 'rn-red' : 'rn-black') + '" data-num="' + i + '">' + i + '</button>';
  board += '</div>';
  AC.setStage(AC.gp(g.name, '压号码 36 倍，红黑单双大小 2 倍，组合注 4 倍', ''
    + '<div class="roulette-result" id="rlResult" style="background:#1f2937">—</div>'
    + '<div class="bet-row" style="margin-top:16px">'
    + '<div class="bet on" data-side="red"><b>红</b><small>2 倍</small></div>'
    + '<div class="bet" data-side="black"><b>黑</b><small>2 倍</small></div>'
    + '<div class="bet" data-side="odd"><b>单</b><small>2 倍</small></div>'
    + '<div class="bet" data-side="even"><b>双</b><small>2 倍</small></div>'
    + '<div class="bet" data-side="high"><b>大</b><small>19–36</small></div>'
    + '<div class="bet" data-side="low"><b>小</b><small>1–18</small></div>'
    + '</div>'
    + board
    + '<div class="bet-row"><div class="bet" data-combo="red_high"><b>红大</b><small>4 倍</small></div><div class="bet" data-combo="red_low"><b>红小</b><small>4 倍</small></div><div class="bet" data-combo="black_high"><b>黑大</b><small>4 倍</small></div><div class="bet" data-combo="black_low"><b>黑小</b><small>4 倍</small></div><div class="bet" data-combo="red_even"><b>红双</b><small>4 倍</small></div><div class="bet" data-combo="red_odd"><b>红单</b><small>4 倍</small></div><div class="bet" data-combo="black_even"><b>黑双</b><small>4 倍</small></div><div class="bet" data-combo="black_odd"><b>黑单</b><small>4 倍</small></div></div>'
    + '<div class="game-msg" id="rlMsg">选择下注区域，或直接点号码。</div>'
    + '<button class="btn primary" id="rlSpin" style="width:100%;margin-top:12px">转动轮盘</button>'
  ));
  function clearOn(){ AC.$$('.bet').forEach(function(x){ x.classList.remove('on'); }); }
  AC.$$('[data-side]').forEach(function(el){
    el.addEventListener('click', function(){ clearOn(); el.classList.add('on'); st.bet = el.getAttribute('data-side'); st.combo = null; st.value = 0; });
  });
  AC.$$('[data-combo]').forEach(function(el){
    el.addEventListener('click', function(){ clearOn(); el.classList.add('on'); st.bet = 'combo'; st.combo = el.getAttribute('data-combo'); });
  });
  AC.$$('[data-num]').forEach(function(el){
    el.addEventListener('click', function(){ AC.$$('[data-num]').forEach(function(x){ x.classList.remove('on'); }); el.classList.add('on'); st.bet = 'number'; st.value = Number(el.getAttribute('data-num')); st.combo = null; });
  });
  AC.on('#rlSpin', 'click', async function(){
    if (st.busy) return;
    st.busy = true;
    AC.btnBusy(this, true);
    const msg = document.getElementById('rlMsg');
    const out = document.getElementById('rlResult');
    msg.textContent = '轮盘旋转中…';
    let ticks = 0;
    const timer = setInterval(function(){
      ticks++;
      const n = Math.floor(Math.random() * 37);
      out.textContent = n;
      out.style.background = n === 0 ? '#047857' : (reds.indexOf(n) >= 0 ? '#b91c1c' : '#1f2937');
    }, 70);
    AC.addCleanup(function(){ clearInterval(timer); });
    try {
      const res = await AC.play('roulette', {bet_type: st.bet, bet_value: st.value, bet_combo: st.combo ? {type: st.combo} : null});
      clearInterval(timer);
      out.textContent = res.result;
      out.style.background = res.result === 0 ? '#047857' : (reds.indexOf(res.result) >= 0 ? '#b91c1c' : '#1f2937');
      out.style.borderColor = res.won ? 'var(--gold)' : 'rgba(255,255,255,.2)';
      msg.textContent = res.message + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 850); });
      AC.result(res, '开出 ' + res.result + ' · ' + (res.win_desc || '未命中'));
    } catch (e) { clearInterval(timer); AC.stageError(e); }
  });
}};

AC.games.whack_mole = {render:function(g){
  const st = {hits:0, bombs:0, score:0, running:false, duration:30, timeLeft:30, activeHole:-1, difficulty:'normal', ended:false};
  AC.gs = st;
  function holes(){
    let h = '';
    for (let i = 0; i < 9; i++) h += '<div class="hole" data-hole="' + i + '"><span class="mole">🐹</span></div>';
    return h;
  }
  AC.setStage(AC.gp(g.name, '在限定时间内敲击地鼠，避开炸弹，得分越高奖励越多', ''
    + '<div style="display:flex;gap:8px;margin-bottom:12px"><button class="bet on" data-whack-diff="normal"><b>普通</b><small>30 秒</small></button><button class="bet" data-whack-diff="easy"><b>轻松</b><small>45 秒</small></button><button class="bet" data-whack-diff="hard"><b>困难</b><small>30 秒 · 高倍</small></button></div>'
    + '<div class="whack-hud"><span>得分 <b id="whackScore" style="color:var(--gold)">0</b></span><span>命中 <b id="whackHits">0</b> · 炸弹 <b id="whackBombs">0</b></span><span>剩余 <b id="whackTime">' + st.duration + '</b>s</span></div>'
    + '<div class="timer-bar"><i id="whackBar" style="width:100%"></i></div>'
    + '<div class="whack-board" id="whackBoard">' + holes() + '</div>'
    + '<div class="game-msg" id="whackMsg">点击开始，炸弹会伪装成红色地鼠。</div>'
    + '<button class="btn primary" id="whackStart" style="width:100%;margin-top:12px">开始游戏</button>'
  ));
  AC.$$('[data-whack-diff]').forEach(function(el){
    el.addEventListener('click', function(){ AC.$$('[data-whack-diff]').forEach(function(x){ x.classList.remove('on'); }); el.classList.add('on'); st.difficulty = el.getAttribute('data-whack-diff'); });
  });
  let spawnTimer = null, tickTimer = null;
  function stopTimers(){ clearInterval(spawnTimer); clearInterval(tickTimer); }
  AC.addCleanup(stopTimers);
  function spawn(){
    const holeEls = AC.$$('.hole');
    holeEls.forEach(function(h){ h.classList.remove('up', 'bomb'); });
    const idx = Math.floor(Math.random() * 9);
    const bomb = Math.random() < 0.22;
    const el = holeEls[idx];
    el.classList.add('up');
    if (bomb) { el.classList.add('bomb'); el.querySelector('.mole').textContent = '💣'; }
    else el.querySelector('.mole').textContent = '🐹';
    st.activeHole = idx;
  }
  AC.$$('.hole').forEach(function(h){
    h.addEventListener('click', function(){
      if (!st.running) return;
      if (h.classList.contains('up')) {
        if (h.classList.contains('bomb')) { st.bombs++; st.score = Math.max(0, st.hits - st.bombs * 2); }
        else { st.hits++; st.score = Math.max(0, st.hits - st.bombs * 2); }
        h.classList.remove('up');
        document.getElementById('whackScore').textContent = st.score;
        document.getElementById('whackHits').textContent = st.hits;
        document.getElementById('whackBombs').textContent = st.bombs;
      }
    });
  });
  AC.on('#whackStart', 'click', async function(){
    if (st.running) return;
    this.disabled = true;
    try {
      const res = await AC.play('whack_mole', {action: 'start', difficulty: st.difficulty});
      st.duration = res.duration || 30;
      st.timeLeft = st.duration;
      st.running = true;
      document.getElementById('whackMsg').textContent = res.message;
      document.getElementById('whackTime').textContent = st.timeLeft;
      spawn();
      spawnTimer = setInterval(spawn, st.difficulty === 'hard' ? 380 : 620);
      tickTimer = setInterval(function(){
        st.timeLeft--;
        document.getElementById('whackTime').textContent = Math.max(0, st.timeLeft);
        document.getElementById('whackBar').style.width = Math.max(0, st.timeLeft / st.duration * 100) + '%';
        if (st.timeLeft <= 0) { stopTimers(); finish(); }
      }, 1000);
    } catch (e) { AC.stageError(e); }
  });
  async function finish(){
    if (st.ended) return;
    st.ended = true;
    st.running = false;
    AC.$$('.hole').forEach(function(h){ h.classList.remove('up', 'bomb'); });
    document.getElementById('whackMsg').textContent = '正在结算…';
    try {
      const res = await AC.play('whack_mole', {action: 'finish', score: st.score, hits: st.hits, bombs: st.bombs});
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 600); });
      AC.result(res, '打中 ' + res.hits + ' 只 · 炸弹 ' + res.bombs + ' 个');
    } catch (e) { AC.stageError(e); }
  }
}};

AC.wheelSegments = [
  {label:'谢谢参与', color:'#4b5563'}, {label:'x1', color:'#6b7280'}, {label:'x2', color:'#10b981'}, {label:'x3', color:'#3b82f6'},
  {label:'x5', color:'#8b5cf6'}, {label:'x8', color:'#f59e0b'}, {label:'x10', color:'#ef4444'}, {label:'x20', color:'#ec4899'}
];
AC.games.lucky_wheel = {render:function(g){
  const st = {spinning:false};
  AC.gs = st;
  const segs = AC.wheelSegments;
  const step = 360 / segs.length;
  let gradient = segs.map(function(s, i){ return s.color + ' ' + (i * step) + 'deg ' + ((i + 1) * step) + 'deg'; }).join(',');
  AC.setStage(AC.gp(g.name, '黄金会员及以上专属，转出 1–20 倍奖励', ''
    + '<div class="wheel-wrap"><div class="wheel-pin">▼</div><div class="wheel" id="wheel" style="background:conic-gradient(' + gradient + ')"></div><div class="wheel-label"><b id="wheelCenter">GO</b></div></div>'
    + '<div class="game-msg" id="wheelMsg">点击下方按钮转动转盘。</div>'
    + '<button class="btn gold" id="wheelSpin" style="width:100%;margin-top:12px">转动转盘</button>'
  ));
  AC.on('#wheelSpin', 'click', async function(){
    if (st.spinning) return;
    st.spinning = true;
    AC.btnBusy(this, true);
    try {
      const res = await AC.play('lucky_wheel', {});
      const idx = res.selected_index;
      const wheel = document.getElementById('wheel');
      wheel.style.transform = 'rotate(' + (1800 + (360 - (idx * step + step / 2))) + 'deg)';
      document.getElementById('wheelCenter').textContent = res.label;
      document.getElementById('wheelMsg').textContent = res.message + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 4800); });
      AC.result(res, '转盘停在 ' + res.label);
    } catch (e) { AC.stageError(e); }
  });
}};

AC.games.memory_cards = {render:function(g){
  const st = {cards:[], flipped:[], matched:[], moves:0, grid:16, busy:false, difficulty:'normal', won:false};
  AC.gs = st;
  function board(){
    let h = '<div class="mem-board' + (st.grid === 24 ? ' hard' : '') + '" id="memBoard">';
    for (let i = 0; i < st.cards.length; i++) {
      const up = st.flipped.indexOf(i) >= 0 || st.matched.indexOf(i) >= 0;
      const matched = st.matched.indexOf(i) >= 0;
      h += '<div class="mcard ' + (up ? 'up' : 'down') + (matched ? ' matched' : '') + '" data-idx="' + i + '"><div class="inner"><div class="back">?</div><div class="face">' + st.cards[i] + '</div></div></div>';
    }
    return h + '</div>';
  }
  AC.setStage(AC.gp(g.name, '翻开两张相同的水果牌，全部配对即获胜', ''
    + '<div style="display:flex;gap:8px;margin-bottom:10px"><button class="bet on" data-mem-diff="normal"><b>普通</b><small>16 张</small></button><button class="bet" data-mem-diff="hard"><b>困难</b><small>24 张 · 1.8 倍</small></button></div>'
    + '<div class="hand-total">步数 <b id="memMoves">0</b> · 已配对 <b id="memPairs">0</b> / <b id="memTotal">8</b></div>'
    + '<div id="memWrap"></div>'
    + '<div class="game-msg" id="memMsg">点击卡片开始配对。</div>'
    + '<button class="btn primary" id="memRestart" style="width:100%;margin-top:12px">重新开始</button>'
  ));
  function paint(){
    document.getElementById('memWrap').innerHTML = board();
    document.getElementById('memMoves').textContent = st.moves;
    document.getElementById('memPairs').textContent = st.matched.length / 2;
    document.getElementById('memTotal').textContent = st.grid / 2;
    AC.$$('.mcard').forEach(function(el){
      el.addEventListener('click', function(){ flip(Number(el.getAttribute('data-idx'))); });
    });
  }
  async function start(){
    st.busy = true;
    try {
      const res = await AC.play('memory_cards', {action:'start', difficulty: st.difficulty});
      st.cards = res.cards;
      st.grid = res.grid_size;
      st.flipped = []; st.matched = []; st.moves = 0; st.won = false;
      paint();
      document.getElementById('memMsg').textContent = res.message;
      st.busy = false;
    } catch (e) { AC.stageError(e); }
  }
  async function flip(idx){
    if (st.busy || st.won || st.flipped.indexOf(idx) >= 0 || st.matched.indexOf(idx) >= 0) return;
    st.busy = true;
    try {
      const res = await AC.play('memory_cards', {action:'flip', index: idx});
      st.flipped = res.flipped || [];
      st.matched = res.matched || st.matched;
      st.moves = res.moves || st.moves;
      st.busy = false;
      paint();
      document.getElementById('memMsg').textContent = res.game_over ? res.message : (res.is_match ? '配对成功！' : '记住位置，再试一次。');
      if (res.game_over) {
        st.won = true;
        AC.updatePlaysPill();
        await new Promise(function(r){ setTimeout(r, 700); });
        AC.result(res, '用了 ' + res.moves + ' 步完成');
      }
    } catch (e) { st.busy = false; AC.stageError(e); }
  }
  AC.$$('[data-mem-diff]').forEach(function(el){
    el.addEventListener('click', function(){ AC.$$('[data-mem-diff]').forEach(function(x){ x.classList.remove('on'); }); el.classList.add('on'); st.difficulty = el.getAttribute('data-mem-diff'); start(); });
  });
  AC.on('#memRestart', 'click', start);
  start();
}};

AC.games.dice_royale = {render:function(g){
  AC.setStage(AC.gp(g.name, '五颗骰子比点数，出现三枚同点触发皇家骰双倍', ''
    + '<div class="dice-arena" style="grid-template-columns:1fr;gap:12px"><div class="dice-side"><small>你的五骰</small><div class="dice-set" id="royalP">' + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + '</div><b id="royalPScore">—</b></div>'
    + '<div style="height:1px;background:var(--line)"></div>'
    + '<div class="dice-side"><small>对手五骰</small><div class="dice-set" id="royalA">' + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + AC.dieHtml(1) + '</div><b id="royalAScore">—</b></div></div>'
    + '<div class="game-msg" id="royalMsg">点击掷骰，五颗骰子的点数直接兑换分数。</div>'
    + '<button class="btn gold" id="royalRoll" style="width:100%;margin-top:12px">掷骰对决</button>'
  ));
  AC.on('#royalRoll', 'click', async function(){
    AC.btnBusy(this, true);
    const msg = document.getElementById('royalMsg');
    msg.textContent = '骰子滚动中…';
    let ticks = 0;
    const timer = setInterval(function(){
      ticks++;
      let p = '', a = '';
      for (let i = 0; i < 5; i++) { p += AC.dieHtml(1 + Math.floor(Math.random() * 6)); a += AC.dieHtml(1 + Math.floor(Math.random() * 6)); }
      document.getElementById('royalP').innerHTML = p;
      document.getElementById('royalA').innerHTML = a;
    }, 70);
    AC.addCleanup(function(){ clearInterval(timer); });
    try {
      const res = await AC.play('dice_royale', {});
      await new Promise(function(r){ setTimeout(r, 800); });
      clearInterval(timer);
      document.getElementById('royalP').innerHTML = res.player_dice.map(AC.dieHtml).join('');
      document.getElementById('royalA').innerHTML = res.ai_dice.map(AC.dieHtml).join('');
      document.getElementById('royalPScore').textContent = res.player_score + ' 分';
      document.getElementById('royalAScore').textContent = res.ai_score + ' 分';
      msg.textContent = res.message + (res.is_royal ? ' 皇家骰！' : '') + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 700); });
      AC.result(res, '你 ' + res.player_score + ' 分 · 对手 ' + res.ai_score + ' 分');
    } catch (e) { clearInterval(timer); AC.stageError(e); }
  });
}};

AC.games.blackjack_tournament = {render:function(g){
  AC.setStage(AC.gp(g.name, '连续三局 21 点，赢下至少两局，全胜再翻倍', ''
    + '<div id="tourRounds" style="display:grid;gap:9px;margin-bottom:14px"><div class="card" style="padding:14px;color:var(--mut);font-size:12px">点击开始，系统会自动完成三局对局。</div></div>'
    + '<div class="game-msg" id="tourMsg">锦标赛为一次结算，三局结果会依次展示。</div>'
    + '<button class="btn gold" id="tourStart" style="width:100%;margin-top:12px">开始锦标赛</button>'
  ));
  AC.on('#tourStart', 'click', async function(){
    AC.btnBusy(this, true);
    document.getElementById('tourMsg').textContent = '正在发牌…';
    try {
      const res = await AC.play('blackjack_tournament', {});
      const rows = (res.rounds_detail || []).map(function(r){
        return '<div class="card" style="padding:12px 14px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:12px">第 ' + r.round + ' 局</span><span style="font-size:12px;color:var(--mut)">你 ' + r.player + ' · 庄家 ' + r.dealer + '</span><b style="font-size:12px;color:' + (r.won ? 'var(--mint)' : 'var(--rose)') + '">' + (r.won ? '胜' : '负') + '</b></div>';
      }).join('');
      document.getElementById('tourRounds').innerHTML = rows;
      document.getElementById('tourMsg').textContent = res.message + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 900); });
      AC.result(res, '三局 ' + res.wins + ' 胜' + (res.won_all ? ' · 全胜翻倍' : ''));
    } catch (e) { AC.stageError(e); }
  });
}};

AC.games.treasure_hunt = {render:function(g){
  const st = {grid:null, opened:0, score:0, busy:false, done:false};
  AC.gs = st;
  function gridHtml(){
    let h = '<div class="treasure-grid" id="tGrid">';
    for (let i = 0; i < 9; i++) h += '<div class="tcell" data-t="' + i + '">❔</div>';
    return h + '</div>';
  }
  AC.setStage(AC.gp(g.name, '至尊会员专属，九宫格中找出至少 3 个宝藏', ''
    + gridHtml()
    + '<div class="hand-total">已找到 <b id="tFound">0</b> 个宝藏 · 炸弹 <b id="tBomb">0</b> 个</div>'
    + '<div class="game-msg" id="tMsg">点击格子探索，或一键翻开全部。</div>'
    + '<button class="btn gold" id="tReveal" style="width:100%;margin-top:12px">探索九宫格</button>'
  ));
  function reveal(idx){
    if (st.done) return;
    const cell = document.querySelector('.tcell[data-t="' + idx + '"]');
    if (!cell || cell.classList.contains('rev')) return;
    const kind = st.grid[idx];
    cell.classList.add('rev');
    if (kind === 'treasure') { cell.classList.add('rev'); cell.textContent = '💎'; st.score++; }
    else if (kind === 'bomb') { cell.classList.add('bomb'); cell.textContent = '💥'; }
    else cell.textContent = '·';
    document.getElementById('tFound').textContent = st.score;
    document.getElementById('tBomb').textContent = st.grid.filter(function(v, i){ return v === 'bomb' && document.querySelector('.tcell[data-t="' + i + '"]').classList.contains('rev'); }).length;
  }
  AC.$$('.tcell').forEach(function(el){
    el.addEventListener('click', function(){ if (!st.grid) return; reveal(Number(el.getAttribute('data-t'))); });
  });
  AC.on('#tReveal', 'click', async function(){
    if (st.busy || st.done) return;
    st.busy = true;
    AC.btnBusy(this, true);
    document.getElementById('tMsg').textContent = '正在扫描迷宫…';
    try {
      const res = await AC.play('treasure_hunt', {});
      st.grid = res.grid;
      for (let i = 0; i < 9; i++) setTimeout(function(n){ return function(){ reveal(n); }; }(i), i * 120);
      await new Promise(function(r){ setTimeout(r, 1300); });
      st.done = true;
      document.getElementById('tMsg').textContent = res.message + ' 本局 ' + (res.points_earned >= 0 ? '+' : '') + res.points_earned + ' G币';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 700); });
      AC.result(res, '找到 ' + res.treasures + ' 个宝藏 · ' + res.bombs + ' 个炸弹');
    } catch (e) { AC.stageError(e); }
  });
}};

AC.games.boss_battle = {render:function(g){
  AC.setStage(AC.gp(g.name, '至尊会员专属，20 回合内击败 150 HP 的 BOSS', ''
    + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:8px"><div><small style="font-size:10px;color:var(--dim);letter-spacing:.14em">BOSS HP</small><div class="hpbar enemy"><i id="bossHp" style="width:100%"></i></div></div><div><small style="font-size:10px;color:var(--dim);letter-spacing:.14em">你的 HP</small><div class="hpbar player"><i id="playerHp" style="width:100%"></i></div></div></div>'
    + '<div class="combat-log" id="bossLog"><div>等待挑战开始…</div></div>'
    + '<div class="game-msg" id="bossMsg">点击挑战，战斗会自动进行。</div>'
    + '<button class="btn gold" id="bossStart" style="width:100%;margin-top:12px">挑战 BOSS</button>'
  ));
  AC.on('#bossStart', 'click', async function(){
    AC.btnBusy(this, true);
    document.getElementById('bossMsg').textContent = '战斗中…';
    try {
      const res = await AC.play('boss_battle', {});
      document.getElementById('bossHp').style.width = Math.max(0, res.boss_hp / 150 * 100) + '%';
      document.getElementById('playerHp').style.width = Math.max(0, res.player_hp / 100 * 100) + '%';
      document.getElementById('bossLog').innerHTML = res.combat_log.map(function(line){ return '<div>' + AC.esc(line) + '</div>'; }).join('');
      document.getElementById('bossMsg').textContent = res.message + ' 造成 ' + res.damage_dealt + ' 伤害 · ' + res.turns + ' 回合';
      AC.updatePlaysPill();
      await new Promise(function(r){ setTimeout(r, 800); });
      AC.result(res, '造成 ' + res.damage_dealt + ' 伤害 · BOSS 剩余 ' + res.boss_hp + ' HP');
    } catch (e) { AC.stageError(e); }
  });
}};

AC.actions['open-game'] = function(el){
  const id = el.getAttribute('data-game');
  if (!id) return;
  if (location.hash !== '#/play/' + id) location.hash = '#/play/' + id;
  else AC.openStage(id);
};
AC.actions['close-stage'] = function(){ AC.closeStage(); if (location.hash.indexOf('#/play/') === 0) location.hash = '#/lobby'; };
AC.actions['stage-member'] = function(){ AC.closeStage(); AC.go('member'); };
AC.actions['stage-close-outcome'] = function(){
  const o = document.querySelector('#gameStage .outcome');
  if (o) o.remove();
  AC.closeStage();
  AC.go('lobby');
};
AC.actions['stage-replay'] = function(){
  const o = document.querySelector('#gameStage .outcome');
  if (o) o.remove();
  AC.stageReplay();
};
