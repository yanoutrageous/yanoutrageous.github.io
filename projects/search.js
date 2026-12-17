const rows = [...document.querySelectorAll('.listing li')];
const poster = document.querySelector('.poster');
let still = poster.querySelector('.still');
const title = poster.querySelector('h2');
function preview(row) {
  poster.hidden = !row;
  for (const r of rows) r.classList.toggle('selected', r === row);
  if (!row) return;
  const {cover, look, role, summary} = row.dataset;
  const link = row.querySelector('.entry');
  const src = '../art/' + cover;
  if (innerWidth <= 800) {
    still.firstElementChild.loading = 'lazy';
    still.firstElementChild.src = src;
    still.className = 'still ' + look;
  } else if (still.firstElementChild.getAttribute('src') !== src) {
    still = document.createElement('div');
    still.className = 'still ' + look;
    const image = new Image();
    image.alt = '';
    image.src = src;
    still.append(image);
    replacePicture(poster, '.still', still);
    if (canAnimate.matches) title.parentNode.animate({opacity:[.62,1]},200);
  }
  poster.href = link.getAttribute('href');
  title.textContent = link.querySelector('b').textContent;
  poster.querySelector('small').textContent = role;
  poster.querySelector('p').textContent = summary;
}
for (const row of rows) {
  row.addEventListener('mouseenter', () => {
    if (matchMedia('(min-width:801px) and (hover:hover)').matches) preview(row);
  });
  row.addEventListener('focusin', () => { if (innerWidth > 800) preview(row); });
}

const query = document.querySelector('#query');
if (!query) preview(rows[0]);
else {
  const tabs = [...document.querySelectorAll('.filters button')];
  const alignFilter = movingLine(document.querySelector('.filters'));
  const params = new URLSearchParams(location.search);
  let cat = tabs.some(t => t.dataset.id === params.get('c')) ? params.get('c') : '0';
  const reset = document.querySelector('#reset');
  const compact = text => text.normalize('NFKC').toLowerCase().replace(/×/g,'x').replace(/[\s·❀,()]/g,'');
  function update(switching = false) {
    const words = query.value.trim().split(/\s+/).map(compact);
    for (const row of rows) {
      const label = compact([row.textContent, row.dataset.role, row.dataset.summary, row.dataset.text].join(' '));
      row.hidden = (cat !== '0' && cat !== row.dataset.cat) || !words.every(word => label.includes(word));
    }
    const visible = rows.filter(row => !row.hidden);
    preview(visible[0]);
    if (switching && canAnimate.matches) visible.forEach((row,i) => {
      row.animate({opacity:[.45,1],translate:['0 7px','0']}, {duration:230,delay:Math.min(i,4)*19,fill:'backwards',easing:'ease-out'});
    });
    tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.id === cat));
    alignFilter();
    document.querySelector('#amount').textContent = visible.length + ' 项';
    reset.hidden = !query.value;
    document.querySelector('#empty').hidden = !!visible.length;
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (cat === '0') url.searchParams.delete('c');
      else url.searchParams.set('c', cat);
      if (query.value) url.searchParams.set('q', query.value);
      else url.searchParams.delete('q');
      if (url.href !== location.href) rememberLocation(url);
    }
  }
  query.value = params.get('q') || '';
  tabs.forEach(t => t.onclick = () => {
    if (cat === t.dataset.id) return;
    cat = t.dataset.id;
    update(true);
  });
  query.oninput = () => update();
  reset.onclick = () => { query.value = ''; update(); query.focus(); };
  document.querySelector('#clear').onclick = () => { cat = '0'; reset.click(); };
  update();
}
