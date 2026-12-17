// Chapters also work as ordinary in-page links when scripts are unavailable.
(() => {
  const notebook = document.querySelector('.sketch');
  const links = [...notebook.querySelectorAll('.leaves a')];
  const leaves = [...notebook.querySelectorAll('.leaf')];
  const align = movingLine(notebook.querySelector('.leaves'));
  function show(hash, animate = true) {
    const i = Math.max(0, links.findIndex(a => a.hash === hash));
    links.forEach((a, n) => {
      if (i === n) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
    });
    const page = leaves[i];
    if (!animate && !i) page.querySelector('img').loading = 'eager';
    const stack = page.parentElement;
    const from = animate ? stack.getBoundingClientRect().height : 0;
    showPanel(leaves, page, animate);
    align();
    if (animate && canAnimate.matches) {
      const to = page.offsetHeight;
      if (Math.abs(from - to) > 1) {
        stack.animate({height:[from+'px',to+'px']}, {duration:320, easing:'cubic-bezier(.2,.6,.2,1)'});
      }
    }
  }
  function select(i) {
    const link = links[(i + links.length) % links.length];
    show(link.hash);
    if (location.hash !== link.hash) rememberLocation(link.hash);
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
  show(location.hash, false);
  window.addEventListener('hashchange', () => {
    if (!location.hash || links.some(a => a.hash === location.hash)) show(location.hash);
  });
  let touch;
  notebook.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 && !e.target.closest('.plot,.tiles,.leaves,input,.takes,.crossing') ? e.touches[0] : null;
  }, {passive:true});
  notebook.addEventListener('touchcancel', () => touch = null, {passive:true});
  notebook.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = touch.clientX - e.changedTouches[0].clientX;
    const dy = touch.clientY - e.changedTouches[0].clientY;
    if (Math.abs(dx) > 58 && Math.abs(dx) > Math.abs(dy)*1.7) {
      select(links.findIndex(link => link.hasAttribute("aria-current")) + Math.sign(dx));
    }
    touch = null;
  }, {passive:true});

  // The two key prompts appear in the captured game frames.
  document.addEventListener('keydown', e => {
    if (e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey ||
        document.querySelector('dialog[open]') || e.target.closest('input, textarea, [contenteditable]')) return;
    const active = notebook.querySelector('.leaf:not([hidden]):not([inert])');
    if (!active || active.querySelector('.clip.playing')) return;
    const scene = active.querySelector('.study')?.getBoundingClientRect();
    if (!scene || scene.bottom < 0 || scene.top > innerHeight) return;
    if (e.code === 'Space' && active.id === 'reverse' && (e.target === document.body || e.target.closest('.leaves'))) {
      e.preventDefault();
      active.querySelector('.takes [aria-pressed=false]').click();
    }
    if (e.key.toLowerCase() === 'z' && active.id === 'trail' && active.querySelector('[data-second][aria-pressed=true]')) {
      e.preventDefault();
      active.querySelector('[data-back]').click();
    }
  });

  // The full reel stays dormant until play. An action can return to its still at any time.
  for (const btn of notebook.querySelectorAll('.clip')) {
    const first = Number(btn.dataset.in), end = Number(btn.dataset.out);
    const cue = btn.querySelector('.clip-cue span');
    let still = btn.querySelector('img');
    const original = {alt:still.alt, label:cue.textContent};
    let video, pick, misses = 0;

    function state(label, playing = false) {
      btn.classList.toggle('playing', playing);
      cue.textContent = label;
      btn.setAttribute('aria-label', label + ' · ' + still.alt);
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
        if (v.paused) return;
        btn.classList.add('watching');
        state('暂停', true);
        cancelAnimationFrame(timer);
        stopAtCut();
      });
      v.addEventListener('pause', () => {
        if (!v.paused || v.error) return;
        if (btn.classList.contains('watching')) state(v.currentTime >= end - .15 ? '重播' : '继续');
        else state(original.label);
      });
      v.addEventListener('error', () => {
        btn.classList.remove('watching');
        state('打开完整实机');
      });
      btn.append(v);
      return v;
    }
    btn.addEventListener('click', () => {
      btn.querySelector('.action-take')?.pause();
      if (!video) video = createClip();
      if (video.error) {
        const film = document.querySelector('a[data-open][href="' + btn.dataset.reel + '"]');
        film.click();
        return;
      }
      if (!video.paused) { video.pause(); return; }
      if (video.readyState && (video.currentTime < first || video.currentTime >= end - .15)) video.currentTime = first;
      state('载入中…');
      video.play().catch(error => {
        if (error.name !== 'AbortError') state(video.error ? '打开完整实机' : '重新播放');
      });
    });

    const panel = btn.parentElement;
    const controls = panel.querySelector('.takes');
    if (!controls) continue;
    controls.hidden = false;
    if (panel.querySelector('.crossing, .lesson')) still.hidden = true;
    const back = controls.querySelector('[data-back]');
    function stop() {
      video?.pause();
      btn.classList.remove('watching');
      const cut = btn.querySelector('.action-take');
      cut?.pause();
      cut?.remove();
      state(video?.error ? '打开完整实机' : original.label);
    }
    controls.addEventListener('click', e => {
      const button = e.target.closest('button');
      if (!button) return;
      const watching = btn.classList.contains('watching');
      stop();
      if (!button.dataset.still) return;
      const {still:src,alt,caption:copy,replay} = button.dataset;
      const again = button.dataset.second && misses > 0;
      const was = controls.querySelector('[aria-pressed=true]');
      const undo = button === back && was?.dataset.second;
      const motion = undo ? back.dataset.back : again ? button.dataset.secondReplay : replay;
      if (back) {
        back.textContent = button.dataset.second ? 'Z 回退' : '重选';
        back.hidden = button === back;
      }
      const outcome = button.classList.contains('outcome');
      if (outcome && document.activeElement === button) was?.focus({preventScroll:true});
      if (!outcome) controls.querySelectorAll('[aria-pressed]').forEach(el => el.setAttribute('aria-pressed',el === button));
      const image = new Image();
      pick = image;
      image.src = again ? button.dataset.second : src;
      image.alt = again ? '第二次停步，孩子说「我一走开，花就暗了。」' : alt || original.alt;
      const message = again ? '第二次，孩子才开口。我想给玩家留一次自己发现的机会。' : copy;
      const repeat = button === was && (watching || panel.closest('#reverse'));
      const play = motion && canAnimate.matches && !repeat;
      let take, limit;
      const ready = image.decode().then(() => true, () => false);

      // The reader sees the consequence of a move before the explanation.
      async function finish() {
        clearTimeout(limit);
        const loaded = await ready;
        if (pick !== image || still === image) return;
        if (loaded) {
          if (button.dataset.second) misses++;
          still = image;
          replacePicture(btn, 'img', still, !take?.classList.contains('ready') && !!panel.offsetWidth);
          if (!btn.classList.contains('watching')) state(video?.error ? '打开完整实机' : original.label);
          caption(btn, null, message);
        } else {
          controls.querySelectorAll('[aria-pressed]').forEach(el => el.setAttribute('aria-pressed', el === was));
          caption(btn, null, '这幅画面未能载入。可以再试一次，或播放实机片段。');
        }
        take?.remove();
      }
      if (!play) { finish(); return; }
      take = document.createElement('video');
      take.muted = true;
      take.playsInline = true;
      take.className = 'action-take';
      take.src = motion;
      take.onplaying = () => {
        if (take.paused) return;
        clearTimeout(limit);
        take.classList.add('ready');
      };
      take.onpause = take.onended = take.onerror = finish;
      // A blocked or stalled short clip falls back to the actual last frame.
      limit = setTimeout(finish, 3000);
      take.onwaiting = () => {
        clearTimeout(limit);
        limit = setTimeout(finish, 3000);
      };
      btn.append(take);
      take.play().catch(finish);
    });

    for (const mode of controls.querySelectorAll('[data-lesson]')) {
      mode.addEventListener('click', () => {
        const detail = panel.parentNode.querySelector('details');
        const summary = detail.querySelector('summary');
        const reason = detail.querySelector('p').firstChild;
        summary.dataset.full ||= summary.textContent;
        detail.dataset.full ||= reason.data;
        if (mode.dataset.lesson === 'first') {
          caption(btn,'第一趟，只带一件回来','第一次出勤，地图缩到六间，雷也标好了。往右开箱，还是往下打怪？两条路都能回到信标。');
          summary.textContent = '为什么先把旗插好？';
          reason.data = '完整教学里，每种房间都得见一遍。第一次出勤，我更在意让人走完一趟。先替他标出危险，把选择留在宝箱和怪物之间。';
        } else {
          caption(btn);
          summary.textContent = summary.dataset.full;
          reason.data = detail.dataset.full;
        }
      });
    }
    const crossing = panel.querySelector('.crossing');
    if (crossing) {
      crossing.hidden = false;
      const slider = crossing.querySelector('input');
      function compare(value) {
        slider.value = value;
        crossing.style.setProperty('--divide', value + '%');
        crossing.classList.toggle('edge', Number(value) === 0 || Number(value) === 100);
        slider.setAttribute('aria-valuetext', '青白 ' + value + '%，朱红 ' + (100-value) + '%');
        for (const mode of controls.children) mode.setAttribute('aria-pressed', mode.dataset.cut === String(value));
      }
      slider.onpointerdown = () => crossing.classList.add('dragging');
      slider.onchange = slider.onpointercancel = slider.onpointerup = () => crossing.classList.remove('dragging');
      slider.oninput = () => compare(slider.value);
      for (const mode of controls.children) mode.onclick = () => compare(mode.dataset.cut);
      compare(slider.value);
    }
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
    const nextTitle = title || heading.dataset.initial;
    if (canAnimate.matches) {
      if (heading.textContent !== nextTitle) heading.animate({opacity:[.5,1]},200);
      paragraph.animate({opacity:[.4,1],translate:['0 4px','0']},220);
    }
    heading.textContent = nextTitle;
    if (copy) paragraph.textContent = copy;
    else paragraph.innerHTML = paragraph.dataset.initial;
  }
  const timingNotes = [
    null,
    '多放一个出口，平均能早约 17 间房找到退路。矿井还是一样大，可你已经能自己决定要不要继续搜。',
    '2,000 次模拟里，有 503 次在前十间就发现了出口。选择来得早，找不到路的紧张也会更早散去。'
  ];
  notebook.querySelectorAll('.config button').forEach((button,i) => {
    button.addEventListener('click', () => caption(button, null, timingNotes[i]));
  });
  const rooms = {
    one:['角落的 1','左上角只挨着三间矿室。宝箱和中心都看清了，唯一的雷，只能在它右手边。'],
    mine:['插了旗，雷还在','旗子帮人记住判断，走进去照样会受伤。中间写着 2，光标出这里还不够。'],
    exit:['明明只差一步','右上角就是出口，偏偏不能斜走。上门有雷，右门有怪。先去左边开箱，又得多走几步？'],
    box:['左边有个箱子','「箱子归你，风险也归你。」伸手拿一下，就得原路回来。从中间到信标，两步变成四步，怪物还在等你。'],
    two:[],
    foe:['这间确实没雷','数字只管雷房，怪物不在它的账上。右边是去信标的近路，赶时间的人也得看看自己还剩多少血。'],
    desk:['走进左下角，再回头','躲开两面旗，去一趟工作台再撤离，最短也得走六步。开过的宝箱，回程还得再路过一次。'],
    end:['两面旗，正好','如果上下两间都判对了，中间的 2 就用完了。左右都能走，哪边更值得走？'],
    corner:['这只怪物算不算？','右下角的 1，指向左边插旗的那一间。再凶的怪物也不会让这个数字变成 2。']
  };
  // The numbers see eight neighbours, but the miner can only cross shared walls.
  const routes = {
    one:    ['M76 50H125','只剩右边'],
    mine:   ['M150 124V79','雷房'],
    end:    ['M150 177V222','雷房'],
    corner: ['M225 250H175','只剩左边'],
    box:    ['M125 134H67Q54 134 54 150T67 167H235Q250 167 250 152V78','先开箱 · 4 步'],
    desk:   ['M125 134H53Q40 134 40 147V237Q40 250 52 250T64 237V180Q64 167 77 167H235Q250 167 250 152V78','经工作台 · 6 步'],
    exit:   ['M176 150H235Q250 150 250 135V78','直奔信标 · 2 步'],
    foe:    ['M176 150H235Q250 150 250 135V78','必经怪物 · 2 步']
  };
  const tiles = notebook.querySelectorAll('[data-room]');
  for (const tile of tiles) tile.onclick = () => {
    tiles.forEach(t => t.setAttribute('aria-pressed', tile === t));
    const id = tile.dataset.room;
    const [d,label] = routes[id] || ['', '点一间矿室'];
    const line = notebook.querySelector('.footsteps path');
    line.setAttribute('d', d);
    notebook.querySelector('.mine-map .tap').textContent = label;
    if (d && canAnimate.matches) line.animate({strokeDashoffset:[1,0]}, {duration:440,easing:'ease-out'});
    caption(tile, ...rooms[id]);
  };
  const vault = notebook.querySelector('.vault');
  for (const button of notebook.querySelectorAll('[data-cash]')) button.onclick = () => {
    const cash = button.dataset.cash === 'claim';
    for (const other of button.parentNode.children) other.setAttribute('aria-pressed', button === other);
    vault.classList.toggle('claimed', cash);
    vault.querySelectorAll('b').forEach((number,i) => {
      number.textContent = cash ? [0,120][i] : [50,0][i];
      if (canAnimate.matches) number.animate({opacity:[.5,1],translate:['0 5px','0']},240);
    });
    if (cash) caption(button,'120 黑币又上路了','多拿 20 黑币，保底的 50 金币就得还回去。现在，得把这笔钱带到出口。');
    else caption(button);
  };

  const bag = notebook.querySelector('.pack');
  if (bag) {
    const items = [...bag.querySelectorAll('button')];
    const [weight, value] = bag.querySelectorAll('.weight b');
    const status = bag.querySelector('[role=status]');
    const meter = bag.querySelector('.capacity');
    for (const item of items) item.onclick = () => {
      const taking = item.getAttribute('aria-pressed') === 'false';
      const mass = Number(item.querySelector('i').textContent);
      const available = 20 - Number(weight.textContent);
      if (taking && mass > available) {
        status.textContent = '还差 ' + (mass-available) + ' 点空间，先取出一件';
        if (canAnimate.matches) item.animate({translate:['0','-3px','3px','0']},210);
        return;
      }
      item.setAttribute('aria-pressed',taking);
      const selected = items.filter(b => b.getAttribute('aria-pressed') === 'true');
      const sum = key => selected.reduce((n,b) => n + Number(b.querySelector(key).textContent),0);
      const w = sum('i'), v = sum('b');
      weight.textContent = w;
      value.textContent = v;
      meter.style.setProperty('--weight', w/20);
      status.textContent = w === 20 ? (v > 60 ? '一样重，多带回 ' + (v-60) : '背包已满，点一下取出') : '还能装 ' + (20-w) + ' 点重量';
      if (v > 60) caption(item,'同样的重量，多带回 12','按重量定价，捡什么都一样。差得太多，每开一次箱又要算一遍。我想把这道选择留到背包快满的时候。');
      else caption(item);
    };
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
