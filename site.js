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
    if (video) {
      node.controls = true;
      node.playsInline = true;
      node.addEventListener('loadeddata', () => loading.remove(), {once:true});
    } else {
      node.allowFullscreen = true;
      const fixed = link.pathname.match(/\/(compass|space)\.html$/);
      if (fixed) node.dataset.layout = fixed[1];
      node.addEventListener('load', () => {
        loading.remove();
        if (!node.isConnected) return;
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
