const rows = [...document.querySelectorAll('.listing li')];
const poster = document.querySelector('.poster');
const image = poster.querySelector('img');
const title = poster.querySelector('h2');
function preview(row) {
  poster.hidden = !row;
  for (const r of rows) r.classList.toggle('selected', r === row);
  if (!row) return;
  const {cover, look, role, summary} = row.dataset;
  const link = row.querySelector('.entry');
  const src = '../art/' + cover;
  if (image.getAttribute('src') !== src) image.src = src;
  image.parentNode.className = 'still ' + look;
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
  const params = new URLSearchParams(location.search);
  let cat = tabs.some(t => t.dataset.id === params.get('c')) ? params.get('c') : '0';
  const reset = document.querySelector('#reset');
  const compact = text => text.normalize('NFKC').toLowerCase().replace(/×/g,'x').replace(/[\s·❀,()]/g,'');
  function update() {
    const words = query.value.trim().split(/\s+/).map(compact);
    for (const row of rows) {
      const label = compact([row.textContent, row.dataset.role, row.dataset.summary, row.dataset.text].join(' '));
      row.hidden = (cat !== '0' && cat !== row.dataset.cat) || !words.every(word => label.includes(word));
    }
    const visible = rows.filter(row => !row.hidden);
    preview(visible[0]);
    tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.id === cat));
    document.querySelector('#amount').textContent = visible.length + ' 项';
    reset.hidden = !query.value;
    document.querySelector('#empty').hidden = !!visible.length;
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      if (cat === '0') url.searchParams.delete('c');
      else url.searchParams.set('c', cat);
      if (query.value) url.searchParams.set('q', query.value);
      else url.searchParams.delete('q');
      history.replaceState(null, '', url);
    }
  }
  query.value = params.get('q') || '';
  tabs.forEach(t => t.onclick = () => { cat = t.dataset.id; update(); });
  query.oninput = update;
  reset.onclick = () => { query.value = ''; update(); query.focus(); };
  document.querySelector('#clear').onclick = () => { cat = '0'; reset.click(); };
  update();
}
