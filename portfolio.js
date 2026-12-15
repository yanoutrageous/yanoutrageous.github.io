const all=s=>Array.from(document.querySelectorAll(s));
const tabs=all('.rail button'),scenes=all('.scene');
tabs.forEach((tab,i)=>{
 tab.onclick=()=>{
  scenes.forEach((scene,j)=>{
   const active=i===j;
   tabs[j].setAttribute('aria-pressed',active);
   if(active)scene.querySelectorAll('[data-src]').forEach(img=>{img.src=img.dataset.src;delete img.dataset.src});
   scene.hidden=!active;
  });
 };
 tab.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();
  const next=tabs[(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length];
  next.focus();next.click();
 };
});
const modal=document.querySelector('dialog'),media=document.querySelector('#media');
function openMedia(element){
 media.replaceChildren(element);
 modal.showModal();
}
modal.onclose=()=>media.replaceChildren();
document.querySelector('#close').onclick=()=>modal.close();
modal.onclick=e=>{if(e.target===modal)modal.close()};
all('[data-film]').forEach(link=>link.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();
 const video=document.createElement('video');
 video.src='reels/'+link.dataset.film+'.mp4';
 video.controls=true;video.playsInline=true;
 openMedia(video);video.play().catch(()=>{});
});
const galleries={
 ferry:[['ferry-7','切界 · 队伍首尾互换'],['ferry-9','水月虚桥 · 断桥的缺口在另一界接上'],['ferry-5','四季 · 同一座院子里的四个季节'],['ferry-2','序章 · 忘川河岸']],
 ashtail:[['pcboot','M3.15 · 矿井入口与第一次委托'],['pcnext','Windows 实机 · 用已标记的雷房排除风险'],['mobfield','Windows 触屏预览 · 左侧移动，右侧攻击']],
 maps:[
 ['map-3','籽岷 · 30 人新春螺旋跑酷 · 2019.08.28','https://www.bilibili.com/video/BV164411z7bX/'],
 ['map-4','蠢蠢-春天下的两条虫 · 肤肤浅浅大冒险 · 2020.06.20','https://www.bilibili.com/video/BV1kf4y1y7J1/'],
 ['map-1','薄海纸鱼 · 我到底经历了什么才会玩这张地图 · 2017.08.30','https://v.youku.com/v_show/id_XMzAwMTkzODIwNA==.html'],
 ['map-2','薄海纸鱼 · 一张没上过学就通不了关的地图 · 2018.02.07','https://v.youku.com/v_show/id_XMzM4NjI5NzcyNA==.html']]
};
all('[data-gallery]').forEach(box=>{
 const gallery=galleries[box.dataset.gallery],image=box.querySelector('img');
 const controls=document.createElement('div');
 controls.className='captions';
 controls.innerHTML='<span aria-live="polite"></span><button aria-label="上一张">←</button><button aria-label="下一张">→</button>';
 box.append(controls);
 let i=0;
 function show(n){
  i=(n+gallery.length)%gallery.length;
  const [name,caption,url]=gallery[i];
  image.src='art/'+name+'.jpg';image.alt=caption;
  controls.firstElementChild.textContent=(i+1)+' / '+gallery.length+'　'+caption;
  if(url)document.querySelector('#source').href=url;
 }
 controls.children[1].onclick=()=>show(i-1);
 controls.children[2].onclick=()=>show(i+1);
 box.querySelector('.zoom').onclick=()=>{const preview=new Image();preview.alt=image.alt;preview.src=image.src;openMedia(preview)};
 show(0);
});
all('a[href^="play/"],a[href$=".pdf"],a[href^="https://"]').forEach(link=>{link.target='_blank';link.rel='noopener noreferrer'});

