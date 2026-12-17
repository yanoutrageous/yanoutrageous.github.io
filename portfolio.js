const one = (s,root=document)=>root.querySelector(s);
const all = s=>[...document.querySelectorAll(s)];
const scenes=all('.scene'), tabs=all('.rail button');
const reader=one('#reader'), player=one('#player'), media=one('#media');
let current=0, page=0;
const stories=[
 [
  ['ferry-2.jpg','移动','人越多，路越短？','走过的格子会被队友占住。领队每迈一步，最后一个人就让出一格。过窄路前，你得先看队尾。'],
  ['ferry-5.jpg','四季后院','让整支队伍成为一座桥','两簇彼岸花要同时亮起。把队伍拉开，留一个人在起点，再想办法走到另一端。'],
  ['ferry-9.jpg','切界','桥接上了，谁先走？','空格让断桥恢复，也会让队尾变成领队。想从桥头迈出去，就得在切界之前，把最后一个人留在桥头。']
 ],
 [
  ['pcboot.jpg','首次出勤','六间房，一次撤离','先把地图缩到 3 × 2。让玩家经历一次观察、标记、带回物资的完整过程，再扩大探索范围。'],
  ['pcnext.jpg','读雷数','「1」能排除几扇门？','数字表示相邻八格中的雷房总数。左下角已经确认一间雷房，眼前的右门和下门就都能走。'],
  ['mobfield.jpg','风险与收益','再开一扇门吗？','背包越满，继续搜刮的代价越大。我模拟了每张地图的 2,000 个随机种子，记录找到出口前走过的房间数，用出口密度调节第一次撤离选择出现的时机。']
 ],
 [
  ['choice.png','自制关卡 · 错船','第一步，你动哪艘船？','能直接离场的船已经开走。船沿箭头方向滑行，遇到别的船就停下。试试下面两种走法，看看哪一种还能清空棋盘。'],
  ['blocked.png','3 号船先走','这条航道被堵住了','3 号船向左滑行后停下，剩余船只互相挡路。求解器检查了这个局面，已经没有通关路线。'],
  ['open.png','1 号船先走','还有 7 步就能清场','1 号船向上移动，给底部的 8 号船让出了通道。求解器从这里找到了一条 7 步路线。']
 ]
];
function select(i,update=true){
 current=(i+scenes.length)%scenes.length;
 scenes.forEach((s,j)=>{
   s.hidden=j!==current;
   tabs[j].setAttribute('aria-pressed',j===current);
   const img=one('[data-src]',s);
   if(!s.hidden&&img){img.src=img.dataset.src;delete img.dataset.src}
 });
 one('.embers').hidden=current!==0;
 if(update&&location.protocol!=='file:')history.replaceState(null,'','#'+scenes[current].id);
}
function route(){
 const id=location.hash.slice(1);
 const old={archive:'index',about:'experience',notes:'index'};
 if(Object.hasOwn(old,id))return location.replace('projects/'+old[id]+'.html');
 select(Math.max(0,scenes.findIndex(s=>s.id===id)),false);
}
window.addEventListener('hashchange',route);
tabs.forEach((t,i)=>t.onclick=()=>select(i));
all('.stepper button').forEach((t,i)=>t.onclick=()=>select(current+(i?1:-1)));
for(let i=0;i<19;i++){
 const spark=document.createElement('i');
 spark.style.cssText='left:'+(12+i*17%74)+'%;top:'+(58+i*11%30)+'%;animation-delay:-'+i*1.5+'s;animation-duration:'+(8+i%7)+'s';
 one('.embers').append(spark);
}
function explain(n){
 page=(n+3)%3;
 const [file,k,title,text]=stories[current][page];
 const img=one('#illustration');
 img.src='art/'+file;
 img.alt=k;
 one('.note small').textContent=k;
 one('.note h2').textContent=title;
 one('.note p').textContent=text;
 const choices=one('.choices');
 choices.replaceChildren();
 one('.turn').hidden=current===2;
 one('.turn span').textContent=(page+1)+' / 3';
 function option(label,fn){
  const b=document.createElement('button');
  b.textContent=label;b.onclick=fn;choices.append(b);
 }
 if(current===2){
  if(!page){option('先动 1 号',()=>explain(2));option('先动 3 号',()=>explain(1))}
  else{option('重新选择',()=>explain(0));option('打开工作台',()=>one('.harbor [data-play]').click())}
 }else if(page===2)option(current?'看实机':'进入游戏',()=>one('[data-play]',scenes[current]).click());
 if(reader.open){reader.scrollTop=0;if(current===2)one('.choices button').focus({preventScroll:true})}
}
all('.turn button').forEach((b,i)=>b.onclick=()=>explain(page+(i?1:-1)));
all('[data-note]').forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();
 one('#subject').textContent=tabs[i].textContent;
 one('#deep').href=a.href;
 explain(0);reader.showModal();reader.scrollTop=0;
});
all('[data-play]').forEach((a,i)=>a.onclick=e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();
 const node=document.createElement(i===1?'video':'iframe');
 node.title=tabs[i].textContent;
 node.src=a.href;
 if(i===1){node.controls=true;node.playsInline=true}
 else node.allowFullscreen=true;
 one('strong',player).textContent=node.title;
 one('.tip').textContent=['方向键移动　·　空格切界　·　Z 回退','体素版 M3.15　·　20 秒','5 个自制示例　·　切换至「试玩」开始操作'][i];
 one('a',player).href=a.href;
 media.replaceChildren(node);player.showModal();
 if(i===1)node.play().catch(()=>{});
 else node.focus();
});
player.onclose=()=>media.replaceChildren();
all('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
reader.onclick=e=>{if(e.target===reader)reader.close()};
document.addEventListener('keydown',e=>{
 if(player.open||e.altKey||e.metaKey||e.ctrlKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 const dir=e.key==='ArrowLeft'?-1:1;
 if(reader.open){if(current!==2)explain(page+dir);return}
 select(current+dir);if(tabs.includes(document.activeElement))tabs[current].focus();
});
function swipe(node,handler){
 let start;
 node.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
 node.addEventListener('touchend',e=>{
  if(!start)return;
  const end=e.changedTouches[0],x=start.clientX-end.clientX;
  if(Math.abs(x)>55&&Math.abs(x)>Math.abs(start.clientY-end.clientY)*1.6)handler(Math.sign(x));
  start=null;
 });
}
swipe(one('main'),dir=>select(current+dir));
swipe(one('.spread'),dir=>{if(current!==2)explain(page+dir)});
one('.hint').textContent=matchMedia('(pointer:coarse)').matches?'左右滑动切换作品':'切换作品';
route();

if (new URLSearchParams(location.search).get('note') === '1') {
  one('[data-note]',scenes[current]).click();
  history.replaceState(null, '', location.pathname + location.hash);
}
