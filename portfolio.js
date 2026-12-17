// Chapters also work as ordinary in-page links when scripts are unavailable.
(() => {
  const notebook = document.querySelector('.sketch');
  const links = [...notebook.querySelectorAll('.leaves a')];
  const leaves = [...notebook.querySelectorAll('.leaf')];
  function show(hash) {
    const i = Math.max(0, links.findIndex(a => a.hash === hash));
    links.forEach((a, n) => {
      if (i === n) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
    leaves.forEach((leaf, n) => {
      leaf.hidden = i !== n;
      if (leaf.hidden) leaf.querySelector('video')?.pause();
    });
  }
  function select(i) {
    const link = links[(i + links.length) % links.length];
    show(link.hash);
    if (location.protocol === 'file:' || location.hash === link.hash) return;
    // WebKit can throttle history during rapid chapter changes. Keep reading usable.
    try { history.replaceState(null, '', link.hash); }
    catch (error) { if (error.name !== 'SecurityError') throw error; }
  }
  links.forEach((a, i) => {
    a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      select(i);
    });
    a.onkeydown = e => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
      e.preventDefault();
      const next = e.key === 'Home' ? 0 : e.key === 'End' ? links.length - 1 : i + (e.key === 'ArrowLeft' ? -1 : 1);
      select(next);
      notebook.querySelector('[aria-current]').focus({preventScroll:true});
    };
  });
  show(location.hash);
  window.addEventListener('hashchange', () => show(location.hash));
  let touch;
  notebook.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !e.target.closest('.plot,.tiles,.leaves') ? e.touches[0] : null;
  }, {passive:true});
  notebook.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = touch.clientX - e.changedTouches[0].clientX;
    const dy = touch.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy)*1.7) {
      select(leaves.findIndex(leaf => !leaf.hidden) + Math.sign(dx));
    }
    touch = null;
  }, {passive:true});

  // Use one range of the published recording for each scene. Nothing streams until play.
  for (const btn of notebook.querySelectorAll('.clip')) {
    const first = Number(btn.dataset.in), end = Number(btn.dataset.out);
    const cue = btn.querySelector('.clip-cue span');
    const name = btn.querySelector('img').alt;
    let video;
    function state(label, playing = false) {
      btn.classList.toggle('playing', playing);
      cue.textContent = label;
      btn.setAttribute('aria-label', label + ' · ' + name);
    }
    function createClip() {
      const v = document.createElement('video');
      v.playsInline = true;
      v.muted = true;
      // A plain MP4 URL also works in WebKit builds that reject temporal fragments.
      v.addEventListener('loadedmetadata', () => { v.currentTime = first; }, {once:true});
      v.src = btn.dataset.reel;
      let timer;
      function stopAtCut() {
        if (v.paused) return;
        if (v.currentTime >= end - .025) v.pause();
        else timer = requestAnimationFrame(stopAtCut);
      }
      v.addEventListener('timeupdate', () => {
        if (v.currentTime >= end && !v.paused) v.pause();
      });
      v.addEventListener('playing', () => {
        state('暂停', true);
        cancelAnimationFrame(timer);
        stopAtCut();
      });
      v.addEventListener('pause', () => {
        if (!v.error) state(v.currentTime >= end - .15 ? '重播' : '继续');
      });
      v.addEventListener('error', () => {
        v.hidden = true;
        state('打开完整实机');
      });
      btn.append(v);
      return v;
    }
    btn.addEventListener('click', () => {
      if (!video) video = createClip();
      if (video.error) {
        document.querySelector('.film').click();
        return;
      }
      if (!video.paused) { video.pause(); return; }
      if (video.readyState && (video.currentTime < first || video.currentTime >= end - .15)) video.currentTime = first;
      state('载入中…');
      video.play().catch(error => {
        if (error.name !== 'AbortError') state(video.error ? '打开完整实机' : '重新播放');
      });
    });
  }

  function caption(el, title, copy) {
    const text = el.closest('.leaf').querySelector('.writing');
    const heading = text.querySelector('h2');
    const paragraph = text.querySelector('p');
    if (!heading.dataset.initial) {
      heading.dataset.initial = heading.textContent;
      paragraph.dataset.initial = paragraph.innerHTML;
      text.setAttribute('aria-live', 'polite');
    }
    heading.textContent = title || heading.dataset.initial;
    if (copy) paragraph.textContent = copy;
    else paragraph.innerHTML = paragraph.dataset.initial;
  }
  const rooms = {
    one:['角落的 1','左上角只挨着三间矿室。宝箱和中心都看清了，唯一的雷，只能在它右手边。'],
    mine:['插了旗，雷还在','旗子帮人记住判断，走进去照样会受伤。中间写着 2，光标出这里还不够。'],
    exit:['明明只差一步','右上角的信标伸手可及，可门只开在四面。上边有雷，从右边绕就得先过怪物这一关。'],
    box:['左边有个箱子','「箱子归你，风险也归你。」调度台 A-7 说得轻巧。多拿一件失物，回信标的路也就多走一段。'],
    two:[],
    foe:['这间确实没雷','数字只管雷房，怪物不在它的账上。右边是去信标的近路，赶时间的人也得看看自己还剩多少血。'],
    desk:['走进左下角，再回头','从这里到信标，得走回宝箱，再穿过中间的矿室。把来路也算进去，才知道这一趟要走多远。'],
    end:['两面旗，正好','如果上下两间都判对了，中间的 2 就用完了。左右都能走，哪边更值得走？'],
    corner:['这只怪物算不算？','右下角的 1，指向左边插旗的那一间。再凶的怪物也不会让这个数字变成 2。']
  };
  const tiles = notebook.querySelectorAll('[data-room]');
  for (const tile of tiles) tile.onclick = () => {
    tiles.forEach(t => t.setAttribute('aria-pressed', tile === t));
    caption(tile, ...rooms[tile.dataset.room]);
  };
  const trade = notebook.querySelector('.trade');
  if (trade) trade.onclick = () => {
    const chest = trade.getAttribute('aria-pressed') === 'false';
    trade.setAttribute('aria-pressed', chest);
    trade.querySelectorAll('img').forEach((image,i) => image.hidden = i !== Number(chest));
    trade.querySelector('span').textContent = chest ? '回到信标' : '再开一个箱子';
    if (chest) caption(trade,'箱子到手，该往回走了？','眼前的东西已经进了背包，还没进仓库。我想让玩家在拾取之后，再算一次回去的路有多长。');
    else caption(trade);
  };
  const relic = notebook.querySelector('.relic');
  if (relic) relic.onclick = () => {
    const open = relic.getAttribute('aria-expanded') === 'false';
    relic.setAttribute('aria-expanded', open);
    relic.querySelector('span').textContent = open ? '翻回扉页' : '翻到最后一页';
    if (open) caption(relic,'出发前，请务必记住来时的路。','返程路线原载于《活页图》最后一页。');
    else caption(relic);
  };
  const paths = notebook.querySelectorAll('[data-path]');
  for (const btn of paths) btn.onclick = () => {
    paths.forEach(t => t.setAttribute('aria-pressed',btn === t));
    const image = btn.closest('.choose').querySelector('img');
    image.src = '../art/' + btn.dataset.path + '.png';
    if (btn.dataset.path === 'open') {
      image.alt = '1 号上移，8 号船左侧航道畅通';
      caption(btn,'还能走，最短 7 步','1 号向上挪了一格，底部的 8 号就能直接离港。右侧这几艘船还有彼此让路的余地。');
    } else {
      image.alt = '3 号左移，求解器判定无解';
      caption(btn,'能动，也会是死局','3 号往左一停，挡住了 6 号。2、6、3、1 号首尾相堵，哪一艘都出不去。');
    }
  };
})();
