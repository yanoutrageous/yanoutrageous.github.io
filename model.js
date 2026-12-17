// Public model: 结构模型 M9:M7, counts in 引擎样本 J4005:J10004 grouped every five rooms.
(() => {
  const samples = [
    [51.756, [72,97,88,95,123,88,104,111,92,91,100,111,102,93,106,123,106,88,99,111]],
    [34.3315, [162,182,164,171,190,126,145,145,114,92,93,100,75,60,49,55,36,19,18,4]],
    [26.275, [234,269,222,210,206,145,139,140,101,75,69,53,41,37,23,18,11,4,3,0]]
  ];
  const model = document.querySelector('.distribution');
  const tabs = model.querySelectorAll('button');
  const chart = model.querySelector('.plot');
  const info = model.querySelector('.bin-info');
  const legend = info.textContent;
  const bars = samples[0][1].map((_, i) => {
    const bar = document.createElement('button');
    bar.tabIndex = i === 0 ? 0 : -1;
    bar.onfocus = bar.onpointerenter = bar.onclick = () => info.textContent = bar.getAttribute('aria-label');
    bar.onkeydown = e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? bars.length - 1 : i + (e.key === 'ArrowLeft' ? -1 : 1);
      bars[j]?.focus({preventScroll:true});
    };
    chart.append(bar);
    return bar;
  });
  function display(index) {
    const [mean, bins] = samples[index];
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', i === index));
    model.querySelector('.measure strong').textContent = mean.toFixed(1);
    chart.style.setProperty('--mean',mean + '%');
    info.textContent = legend;
    bars.forEach((bar, i) => {
      bar.style.setProperty('--h', bins[i]/3 + '%');
      const text = `${i*5+1}–${i*5+5} 间 · ${bins[i]} 次`;
      bar.setAttribute('aria-label', text);
    });
  }
  chart.onpointerleave = e => {
    if (e.pointerType === 'mouse') info.textContent = legend;
  };
  chart.onfocusout = () => info.textContent = legend;
  tabs.forEach((tab, i) => tab.onclick = () => display(i));
  display(0);
})();

// The maps use the room coordinates of the two M3.15 exercises.
// A shortest route from one corner to the other only goes east or south.
(() => {
  const lesson = document.querySelector('.lesson');
  const plan = lesson.querySelector('.plan');
  const path = lesson.querySelector('input');
  const modes = [...document.querySelectorAll('[data-lesson]')];
  const full = ['start','2','spike','trader','monster',
                '2','spike','altar','monster','chest',
                'spike','dice','monster','chest','1',
                'trap','monster','chest','spike','1',
                'monster','chest','1','1','exit'];
  const first = ['start','1','chest','flag','monster','exit'];
  const titles = {start:'起点',spike:'雷房',trader:'旅商',altar:'祭坛',dice:'赌徒',trap:'机关',monster:'战斗',chest:'宝箱',exit:'撤离',flag:'已标雷房'};
  const other = document.querySelector('.another');
  const routes = [];
  function visit(x, y, seen) {
    const steps = [...seen,y*5+x];
    if (x === 4 && y === 4) routes.push(steps);
    if (x < 4) visit(x+1,y,steps);
    if (y < 4) visit(x,y+1,steps);
  }
  visit(0,0,[]);
  let training = true;
  let route = 0;
  let drill = 0;
  function draw() {
    const rooms = training ? full : first;
    const indices = training ? routes[route] : (drill ? [0,1,4,5] : [0,1,2,5]);
    const width = training ? 5 : 3;
    const event = titles[rooms[indices[3]]];
    const twice = training && indices.includes(18);
    plan.setAttribute('aria-label', indices.map(i => titles[rooms[i]] || '数字 '+rooms[i]).join('，'));
    const outline = lesson.querySelector('.course');
    outline.textContent = training ? event + ' · ' + (twice ? '踩雷两次' : '踩雷一次') : (drill ? '下门 · 战斗' : '右门 · 宝箱');
    other.textContent = training ? (twice ? '绕开它' : '再踩一颗') : (drill ? '改走右门' : '改走下门');
    path.value = route+1;
    lesson.querySelector('b').textContent = route+1;
    for (const [i,cell] of [...plan.children].entries()) {
      const step = indices.indexOf(i);
      cell.classList.toggle('visited', step >= 0);
      const direction = indices[step+1]-i;
      cell.classList.toggle('east', step >= 0 && direction === 1);
      cell.classList.toggle('south', step >= 0 && direction === width);
    }
  }
  function setup(large) {
    training = large;
    modes.forEach((mode,i) => mode.setAttribute('aria-pressed', i === Number(!large)));
    lesson.classList.toggle('short', !training);
    lesson.querySelector('.lesson-size').textContent = training ? '5 × 5 教学' : '3 × 2 出勤';
    lesson.querySelector('.routes').hidden = !training;
    plan.replaceChildren(...(training ? full : first).map(room => {
      const cell = document.createElement('span');
      cell.className = 'room ' + (titles[room] ? room : 'digit');
      if (titles[room]) {
        // Keep the room readable even before its original pixel icon arrives.
        const icon = new Image();
        icon.alt = '';
        icon.loading = 'lazy';
        cell.dataset.symbol = room === 'flag' ? '旗' : titles[room][0];
        icon.onload = () => delete cell.dataset.symbol;
        icon.src = '../art/' + (room === 'start' ? 'miner' : room) + '.png';
        cell.append(icon);
      } else cell.textContent = room;
      return cell;
    }));
    draw();
  }
  path.oninput = () => {
    route = Number(path.value)-1;
    draw();
  };
  other.onclick = () => {
    if (training) {
      // Change the last fork possible, so the player can see the cost of the second mine.
      const current = routes[route];
      let best = 0;
      routes.forEach((steps,i) => {
        if (steps.includes(18) === current.includes(18)) return;
        const fork = steps.findIndex((room,n) => room !== current[n]);
        if (fork > best) { best = fork; route = i; }
      });
    } else drill = 1-drill;
    draw();
  };
  modes.forEach((mode,i) => mode.onclick = () => setup(i === 0));
  lesson.hidden = false;
  setup(true);
})();
