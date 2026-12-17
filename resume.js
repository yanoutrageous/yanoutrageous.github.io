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
