// The public sample “错船” after the two direct exits (4 and 7).
// The coordinates are the upper-left cell of each two-cell boat.
(() => {
  const game = document.querySelector('.puzzle');
  const board = game.querySelector('.board');
  const status = game.querySelector('.answer');
  const retry = game.querySelector('.retry');
  const start = [
    {id:1,x:0,y:4,dx:0,dy:-1}, {id:2,x:0,y:2,dx:1,dy:0},
    {id:3,x:4,y:4,dx:-1,dy:0}, {id:5,x:4,y:2,dx:0,dy:1},
    {id:6,x:2,y:2,dx:0,dy:1}, {id:8,x:2,y:5,dx:-1,dy:0}
  ];
  function move(boats, boat) {
    const {dx,dy} = boat;
    let x = boat.x, y = boat.y;
    while (true) {
      const a = x + (dx > 0 ? 2 : dx), b = y + (dy > 0 ? 2 : dy);
      if (a < 0 || a >= 6 || b < 0 || b >= 6) return boats.filter(v => v !== boat);
      if (boats.some(v => v !== boat && a >= v.x && a <= v.x + Math.abs(v.dx) && b >= v.y && b <= v.y + Math.abs(v.dy))) break;
      x += dx;
      y += dy;
    }
    if (x === boat.x && y === boat.y) return null;
    return boats.map(v => v === boat ? {...v,x,y} : v);
  }

  // A boat can only advance. All reachable states form a small acyclic graph.
  const cache = new Map();
  function remaining(boats) {
    if (!boats.length) return 0;
    const key = boats.map(b => b.id + ':' + b.x + ',' + b.y).join('|');
    if (cache.has(key)) return cache.get(key);
    let count = Infinity;
    for (const boat of boats) {
      const next = move(boats, boat);
      if (next) count = Math.min(count, 1 + remaining(next));
    }
    cache.set(key,count);
    return count;
  }

  const nodes = start.map(boat => {
    const b = document.createElement('button');
    const dir = boat.dx ? (boat.dx > 0 ? '右' : '左') : (boat.dy > 0 ? '下' : '上');
    b.type = 'button';
    b.dataset.boat = boat.id;
    b.dataset.dir = dir;
    b.setAttribute('aria-label', boat.id + ' 号船向' + dir);
    b.innerHTML = '<span>' + boat.id + '</span><i aria-hidden="true"></i>';
    board.append(b);
    return b;
  });
  function draw(boats, last) {
    const count = remaining(boats);
    game.dataset.result = count === Infinity ? 'stuck' : count === 0 ? 'clear' : 'open';
    retry.disabled = !last;
    let message = '点一艘亮色船，遇船即停。';
    if (!count) message = '航道已清空。再来一次？';
    else if (count === Infinity) message = '死局。3 号堵住 6 号，四船互锁。';
    else if (last) message = (boats.length === 6 && last === 1 ? '8 号可以离港了。' : '') + '最少还需 ' + count + ' 步。';
    status.textContent = message;
    nodes.forEach((node, i) => {
      const boat = boats.find(v => v.id === start[i].id);
      node.hidden = !boat;
      if (!boat) return;
      node.style.left = (boat.x / 6 * 100) + '%';
      node.style.top = (boat.y / 6 * 100) + '%';
      const next = move(boats, boat);
      node.disabled = !next;
      node.classList.toggle('moved', boat.id === last);
      node.onclick = () => {
        const fromKeyboard = node.matches(':focus-visible');
        draw(next, boat.id);
        if (fromKeyboard) (board.querySelector('button:enabled:not([hidden])') || retry).focus({preventScroll:true});
      };
    });
  }
  retry.addEventListener('click', () => {
    const fromKeyboard = retry.matches(':focus-visible');
    draw(start);
    if (fromKeyboard) nodes[0].focus({preventScroll:true});
  });
  draw(start);
})();
