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
