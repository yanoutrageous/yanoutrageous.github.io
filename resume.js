// Keep direct links to the former full-screen showcase working.
function followLegacyLink() {
  if (['#ferry','#harbor','#ashtail','#archive','#notes','#about'].includes(location.hash)) {
    location.replace('showcase.html' + location.hash);
  }
}
followLegacyLink();
window.addEventListener('hashchange', followLegacyLink);

const player = document.querySelector('dialog');
const media = document.querySelector('#media');
for (const link of document.querySelectorAll('[data-open]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || !player.showModal) return;
    event.preventDefault();
    const video = link.pathname.endsWith('.mp4');
    const node = document.createElement(video ? 'video' : 'iframe');
    node.src = link.href;
    node.title = link.dataset.open;
    if (video) {
      node.controls = true;
      node.playsInline = true;
    } else {
      node.allowFullscreen = true;
    }
    player.querySelector('strong').textContent = node.title;
    player.querySelector('span').textContent = link.dataset.tip || '';
    player.querySelector('a').href = link.href;
    media.replaceChildren(node);
    player.showModal();
    if (video) node.play().catch(() => {});
    else node.focus();
  });
}
player.querySelector('button').onclick = () => player.close();
player.onclose = () => media.replaceChildren();

const board = document.querySelector('#board');
const answer = document.querySelector('#answer');
const retry = document.querySelector('#retry');
const moves = document.querySelectorAll('[data-ship]');
const start = [board.src, board.alt, answer.textContent];
// These are snapshots of the sample board after each move, checked in the solver.
const outcomes = {
  1: ['art/open.png', '1 号船上移后的棋盘', '航道打开了。1 号船向上移动，剩下 7 步可以清场。'],
  3: ['art/blocked.png', '3 号船左移后的棋盘', '陷入死局。3 号船向左停下后，剩下的船无法全部离场。']
};
function showMove(ship) {
  const [src, alt, text] = outcomes[ship] || start;
  board.src = src;
  board.alt = alt;
  answer.textContent = text;
  moves.forEach(button => button.setAttribute('aria-pressed', button.dataset.ship === ship));
  retry.disabled = !ship;
}
moves.forEach(button => button.onclick = () => showMove(button.dataset.ship));
retry.onclick = () => { showMove(null); moves[0].focus(); };
