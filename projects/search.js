const rows = [...document.querySelectorAll('.listing li')];
const tabs = [...document.querySelectorAll('.filters button')];
const query = document.querySelector('#query');
const params = new URLSearchParams(location.search);
let cat = tabs.some(t => t.dataset.id === params.get('c')) ? params.get('c') : '0';
query.value = params.get('q') || '';
function update() {
  const words = query.value.toLowerCase().trim().split(/\s+/);
  let count = 0;
  for (const row of rows) {
    const label = row.dataset.text.toLowerCase();
    row.hidden = (cat !== '0' && cat !== row.dataset.cat) || !words.every(word => label.includes(word));
    if (!row.hidden) count++;
  }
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
tabs.forEach(t => t.onclick = () => { cat = t.dataset.id; update(); });
query.oninput = update;
function resetQuery() { query.value = ''; update(); query.focus(); }
document.querySelector('#reset').onclick = resetQuery;
document.querySelector('#clear').onclick = () => { cat = '0'; resetQuery(); };
update();
