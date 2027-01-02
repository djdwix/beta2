(function(){
  'use strict';

  AC.actions['nav'] = function(el){
    const view = el.getAttribute('data-view') || 'lobby';
    document.getElementById('side').classList.remove('open');
    document.getElementById('scrim').classList.remove('open');
    AC.go(view);
  };
  AC.actions['menu'] = function(){
    document.getElementById('side').classList.add('open');
    document.getElementById('scrim').classList.add('open');
  };
  AC.actions['menu-close'] = function(){
    document.getElementById('side').classList.remove('open');
    document.getElementById('scrim').classList.remove('open');
  };
  AC.actions['overlay-close'] = function(){
    AC.closeOverlay();
  };

  document.addEventListener('click', function(e){
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.getAttribute('data-act');
    if (!act || !AC.actions[act]) return;
    if (el.hasAttribute('disabled')) return;
    if (el.tagName === 'A' || el.tagName === 'BUTTON') e.preventDefault();
    AC.actions[act](el, e);
  });

  let searchTimer = null;
  document.addEventListener('input', function(e){
    const el = e.target;
    if (el.getAttribute('data-input') === 'game-search') {
      AC.filter.q = el.value || '';
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function(){
        if (AC.state.view !== 'games') return;
        AC.views.games();
        const box = document.getElementById('gameSearch');
        if (box) {
          box.focus();
          box.setSelectionRange(box.value.length, box.value.length);
        }
      }, 180);
    }
    if (el.getAttribute('data-input') === 'ex-amount' && AC.updateExPreview) {
      AC.updateExPreview();
    }
  });

  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape') {
      AC.closeOverlay();
      document.getElementById('side').classList.remove('open');
      document.getElementById('scrim').classList.remove('open');
    }
  });

  const baseRoute = AC.route;
  AC.route = function(){
    const raw = (location.hash || '#/lobby').replace(/^#\/?/, '');
    if (raw.indexOf('play/') === 0) {
      const id = raw.slice(5);
      AC.closeStage();
      baseRoute();
      if (AC.gameById(id)) {
        AC.setMeta('games');
        AC.openStage(id);
      }
      return;
    }
    AC.closeStage();
    baseRoute();
  };

  window.addEventListener('hashchange', function(){
    AC.route();
  });

  AC.boot = async function(){
    AC.renderNav();
    AC.stars();
    if (!location.hash) {
      history.replaceState(null, '', '#/lobby');
    }
    try {
      await AC.loadCore();
    } catch (e) {
      AC.toast(e.message || '数据加载失败', 'err');
    }
    await AC.route();
  };

  AC.boot();
})();
