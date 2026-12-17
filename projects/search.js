const rows = [...document.querySelectorAll('.listing li')];
const tabs = [...document.querySelectorAll('.filters button')];
const query = document.querySelector('#query');
const params = new URLSearchParams(location.search);
let cat = tabs.some(t => t.dataset.id === params.get('c')) ? params.get('c') : '0';

function update() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const row of rows) {
    const label = row.dataset.text.toLowerCase();
    row.hidden = (cat !== '0' && cat !== row.dataset.cat) || !words.every(word => label.includes(word));
    if (!row.hidden) count++;
  }
  preview(rows.find(item=>!item.hidden));
  tabs.forEach(t => t.setAttribute('aria-pressed', t.dataset.id === cat));
  document.querySelector('#amount').textContent = '共 ' + count + ' 项';
  document.querySelector('#reset').hidden = !query.value;
  document.querySelector('#empty').hidden = count !== 0;
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    if (cat === '0') url.searchParams.delete('c');
    else url.searchParams.set('c', cat);
    if (query.value) url.searchParams.set('q', query.value);
    else url.searchParams.delete('q');
    history.replaceState(null, '', url);
  }
}
const poster = document.querySelector('.poster');
function preview(row) {
  poster.hidden = !row;
  rows.forEach(item => item.classList.toggle('selected', item === row));
  if (!row) return;
  const {cover, role, summary} = row.dataset;
  const link = row.querySelector('.entry');
  const still = poster.querySelector('.still');
  still.hidden = !cover;
  still.classList.toggle('board', cover === 'harbor.png');
  still.classList.toggle('doc', /^(bp-flow|event-sop|identity-v)/.test(cover));
  if (cover) still.querySelector('img').src = '../art/' + cover;
  poster.href = link.href;
  poster.querySelector('h2').textContent = link.querySelector('b')?.textContent || link.textContent;
  poster.querySelector('small').textContent = role;
  poster.querySelector('p').textContent = summary;
}
for (const row of rows) {
  row.addEventListener('mouseenter', () => {
    if (matchMedia('(min-width:741px) and (hover:hover)').matches) preview(row);
  });
  row.addEventListener('focusin', () => {
    if (innerWidth > 740) preview(row);
  });
}


if (query) {
  query.value = params.get('q') || '';
  tabs.forEach(t => t.onclick = () => { cat = t.dataset.id; update(); });
  query.oninput = update;
  function resetQuery() { query.value = ''; update(); query.focus(); }
  document.querySelector('#reset').onclick = resetQuery;
  document.querySelector('#clear').onclick = () => { cat = '0'; resetQuery(); };
  update();
} else preview(rows[0]);
