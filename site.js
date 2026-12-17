// If a second click interrupts a transition, keep the picture that is actually visible.
const canAnimate = matchMedia('(prefers-reduced-motion: no-preference)');
function showPanel(panels, next, animate = true) {
  if (animate && !next.hidden && !next.inert) return;
  if (!animate) {
    panels.forEach(p => { p.hidden = p !== next; p.inert = false; p.removeAttribute('data-loading'); });
    return;
  }
  const visible = panels.filter(p => !p.hidden);
  const old = visible.sort((a,b) => getComputedStyle(b).opacity - getComputedStyle(a).opacity)[0];
  const cross = old && old !== next && canAnimate.matches;
  for (const panel of panels) {
    for (const a of panel.getAnimations({subtree:true})) {
      if (a.id === 'panel' && (a.effect.target === panel || a.effect.target.matches('.writing, .takes, .clip-cue, .reel'))) a.cancel();
    }
    panel.removeAttribute('data-loading');
    panel.inert = Boolean(cross && panel === old);
    panel.hidden = !panel.inert && panel !== next;
    if (panel !== next) panel.querySelectorAll('video').forEach(v => v.pause());
  }
  if (!cross) return;

  // Pictures dissolve together. Let the previous words disappear before the next line arrives.
  const timing = {id:'panel', duration:330, easing:'cubic-bezier(.42,0,.27,1)', fill:'both'};
  const out = [1,0,0], into = [0,0,1];
  const words = next.matches('.feature > section, .chapters > section');
  const exit = old.animate({opacity:words ? out : [1,0]}, timing);
  const enter = next.animate({opacity:words ? into : [0,1]}, timing);
  const fades = [exit, enter];
  for (const page of [old, next]) {
    for (const text of page.querySelectorAll('.writing, .takes, .clip-cue, .reel')) {
      fades.push(text.animate({opacity:page === old ? out : into}, timing));
    }
  }
  exit.onfinish = () => {
    if (exit.playState !== 'finished') return;
    old.hidden = true;
    old.inert = false;
    fades.forEach(a => a.cancel());
  };
  const images = next.matches('img') ? [next] : [...next.querySelectorAll('img:not([hidden])')];
  const loading = images.filter(image => !image.complete && image.getClientRects().length);
  if (loading.length) {
    next.setAttribute('data-loading', '');
    fades.forEach(a => { a.pause(); a.currentTime = 0; });
    const start = () => {
      clearTimeout(limit);
      if (enter.playState !== 'paused') return;
      next.removeAttribute('data-loading');
      fades.forEach(a => a.play());
    };
    const limit = setTimeout(start, 1800);
    Promise.allSettled(loading.map(image => {
      image.loading = 'eager';
      return image.decode();
    })).then(start);
  }
  return exit;
}

function replacePicture(parent, selector, next, animate = true) {
  const previous = [...parent.querySelectorAll(selector)];
  next.hidden = true;
  parent.prepend(next);
  const fade = showPanel([...previous, next], next, animate);
  for (const old of previous) {
    if (old.hidden) old.remove();
    else fade.addEventListener('finish', () => old.remove());
  }
}

// A local copy or a browser limiting history updates must still allow switching.
function rememberLocation(url, push = false) {
  if (location.protocol === 'file:') return;
  try {
    if (push) history.pushState(null, '', url);
    else history.replaceState(null, '', url);
  } catch (error) {
    if (error.name !== 'SecurityError') throw error;
  }
}

// Claim a deliberate horizontal swipe only. Leave links, vertical scroll and zoom to the browser.
function swipePages(area, exclude, step) {
  let start;
  area.addEventListener('touchstart', e => {
    const canSwipe = e.touches.length === 1 && !(window.visualViewport?.scale > 1) && !e.target.closest(exclude);
    start = canSwipe ? e.touches[0] : null;
  }, {passive:true});
  area.addEventListener('touchmove', e => {
    if (!start) return;
    const dx = Math.abs(start.clientX - e.touches[0].clientX);
    const dy = Math.abs(start.clientY - e.touches[0].clientY);
    if (dy > 10 && dy > dx) start = null;
    else if (dx > 8 && dx > dy * 1.6 && e.cancelable) e.preventDefault();
  }, {passive:false});
  area.addEventListener('touchcancel', () => start = null, {passive:true});
  area.addEventListener('touchend', e => {
    if (!start) return;
    const dx = start.clientX - e.changedTouches[0].clientX;
    const dy = start.clientY - e.changedTouches[0].clientY;
    start = null;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy)*1.65) step(Math.sign(dx));
  }, {passive:true});
}

// A shared underline travels with the active item, even after the font or viewport changes.
function movingLine(nav) {
  const update = () => {
    const active = nav.querySelector('[aria-current="step"],[aria-pressed=true]');
    if (!active) return;
    nav.style.setProperty('--x', active.offsetLeft + 'px');
    nav.style.setProperty('--w', active.offsetWidth + 'px');
  };
  new ResizeObserver(update).observe(nav);
  return update;
}

// Links remain usable without JavaScript and with the browser's open-in-new-tab shortcuts.
(() => {
  const player = document.createElement('dialog');
  player.id = 'player';
  player.setAttribute('aria-labelledby', 'player-title');
  player.innerHTML = `<div class="player-head">
    <strong id="player-title"></strong><span class="tip"></span>
    <a target="_blank" rel="noopener">新窗口打开 ↗</a>
    <button type="button" aria-label="退出体验" data-close>×</button>
  </div><div id="media"></div>`;
  if (!player.showModal) return;
  const media = player.querySelector('#media');
  player.querySelector('button').onclick = () => player.close();
  // Fit the two fixed-size prototypes inside the player without changing their source.
  const fit = new ResizeObserver(() => {
    const frame = media.querySelector('iframe[data-layout]');
    if (!frame) return;
    const space = frame.dataset.layout === 'space';
    const {clientWidth:w, clientHeight:h} = media;
    const turn = !space && w < 760 && h > w * 1.2;
    const scale = Math.min((turn ? h : w) / frame.offsetWidth, (turn ? w : h) / frame.offsetHeight, 1.2);
    frame.style.transform = 'translate(-50%, -50%) rotate(' + (turn ? 90 : 0) + 'deg) scale(' + scale + ')';
  });
  player.addEventListener('close', () => {
    if (player.open) return;
    fit.disconnect();
    media.replaceChildren();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-open]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    document.querySelectorAll('video').forEach(video => video.pause());
    const video = link.pathname.endsWith('.mp4');
    const node = document.createElement(video ? 'video' : 'iframe');
    const loading = document.createElement('span');
    loading.className = 'loading';
    loading.setAttribute('role', 'status');
    loading.textContent = video ? '正在载入实机录像…' : '正在载入' + link.dataset.open + '…';
    player.querySelector('strong').textContent = node.title = link.dataset.open;
    player.querySelector('.tip').textContent = link.dataset.tip || '';
    player.querySelector('a').href = link.href;
    node.addEventListener('error', () => { loading.textContent = '载入失败，请在新窗口重试。'; });
    function ready() {
      if (canAnimate.matches) loading.animate({opacity:[1,0]}, 180).onfinish = () => loading.remove();
      else loading.remove();
    }
    if (video) {
      node.controls = true;
      node.playsInline = true;
      node.addEventListener('loadeddata', ready, {once:true});
    } else {
      node.allowFullscreen = true;
      const fixed = link.pathname.match(/\/(compass|space)\.html$/);
      if (fixed) node.dataset.layout = fixed[1];
      node.addEventListener('load', () => {
        if (!node.isConnected) return;
        ready();
        node.focus();
        // Escape opens settings or skips a cutscene in the ferry game.
        if (link.pathname.endsWith('/ferry.html') || !node.contentDocument) return;
        node.contentWindow.addEventListener('keydown', event => {
          if (event.key === 'Escape' && !event.defaultPrevented && !document.fullscreenElement && player.open) player.close();
        });
      });
    }
    node.src = link.href;
    if (!player.isConnected) document.body.append(player);
    media.replaceChildren(node, loading);
    player.showModal();
    if (node.dataset.layout) fit.observe(media);
    if (video) node.play().catch(() => { if (!node.error) loading.remove(); });
  });
})();
