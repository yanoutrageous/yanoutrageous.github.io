(() => {
  const cover = document.querySelector('.cover');
  const buttons = [...cover.querySelectorAll('[data-show]')];
  const titles = [...cover.querySelectorAll('.feature [data-scene]')];
  const scenes = [...cover.querySelectorAll('.visual [data-scene]')];
  const alignRail = movingLine(cover.querySelector('.rail'));
  const names = buttons.map(b => b.dataset.show);
  const focusMode = document.body.classList.contains('showcase');

  function select(name, remember = true) {
    if (!names.includes(name)) name = focusMode ? 'ferry' : 'ashtail';
    cover.dataset.world = name;
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.show === name));
    for (const panels of [titles, scenes]) {
      showPanel(panels, panels.find(scene => scene.dataset.scene === name), remember);
    }
    alignRail();
    if (!remember || location.protocol === 'file:') return;
    const url = new URL(location.href);
    if (focusMode) url.hash = name;
    else {
      url.hash = '';
      if (name === 'ashtail') url.searchParams.delete('work');
      else url.searchParams.set('work', name);
    }
    rememberLocation(url);
  }

  function route() {
    const hash = location.hash.slice(1);
    const old = {archive:'index', about:'experience', 'about-me':'experience', notes:'index', graytail:'graytail', internship:'ship-jam'};
    if (!focusMode && ['board','retry','answer'].includes(hash)) {
      select('harbor');
      return;
    }
    if (Object.hasOwn(old,hash)) {
      location.replace('projects/' + old[hash] + '.html');
      return;
    }
    if (focusMode && new URLSearchParams(location.search).get('note') === '1') {
      const page = {ashtail:'graytail',harbor:'ship-jam',ferry:'ferry'};
      location.replace('projects/' + (Object.hasOwn(page,hash) ? page[hash] : 'ferry') + '.html#notes');
      return;
    }
    if (!focusMode && names.includes(hash)) {
      location.replace('showcase.html' + location.search + location.hash);
      return;
    }
    select(focusMode ? hash : new URLSearchParams(location.search).get('work'), false);
  }
  route();
  window.addEventListener('hashchange', route);
  buttons.forEach(button => button.addEventListener('click', () => select(button.dataset.show)));
  function step(direction) {
    const i = (names.indexOf(cover.dataset.world) + direction + names.length) % names.length;
    select(names[i]);
    if (buttons.includes(document.activeElement)) buttons[i].focus({preventScroll:true});
  }
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector('dialog[open]')) return;
    if (cover.getBoundingClientRect().bottom < innerHeight * .55) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let start;
  cover.addEventListener('touchstart', e => {
    start = e.touches.length === 1 && !e.target.closest('.board') ? e.touches[0] : null;
  }, {passive:true});
  cover.addEventListener('touchend', e => {
    if (!start) return;
    const end = e.changedTouches[0], dx = start.clientX - end.clientX;
    if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(start.clientY - end.clientY) * 1.6) step(Math.sign(dx));
    start = null;
  }, {passive:true});

  cover.addEventListener('touchcancel', () => start = null, {passive:true});

  const sparks = cover.querySelector('.sparks');
  for (let i = 1; i < 30; i++) {
    const dust = document.createElement('i');
    dust.style.cssText = `--s:${i*i%5+1}px;--time:${6+i%7}s;left:${i*37%83+6}%;top:${i*i*29%74+7}%;animation-delay:-${i*1.7}s`;
    sparks.append(dust);
  }
})();
