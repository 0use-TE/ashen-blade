import {roster} from './combat.mjs'
export const $=q=>document.querySelector(q)
export const $$=q=>[...document.querySelectorAll(q)]
export const difficulty=['入门','标准','修罗']
export const key=k=>'<kbd>'+k+'</kbd>'
export function brush(){
 let cv=document.createElement('canvas');cv.width=850;cv.height=180
 let c=cv.getContext('2d')
 const u=n=>Math.random()*n
 for(let i=0;i<4100;i++){
   const t=u(144),y=t+21,outer=Math.pow(Math.abs(t/72-1),4)
   const x0=42+(150-y)*.39-u(36)-outer*u(27)
   const x1=771-u(75)+(150-y)*.25+u(85)*outer+u(49)
   c.lineWidth=u(2.7)+.7;c.strokeStyle='rgba('+(157+u(68))+','+(21+u(19))+','+(8+u(17))+','+(.2+u(.32))+')'
   c.beginPath();c.moveTo(x0,y);c.quadraticCurveTo(331,y+3-u(14),x1,y-6+u(4));c.stroke()
 }
 c.globalCompositeOperation='destination-out'
 for(let j=0;j<1900;j++){
   const edge=Math.random()<.5,y=u(174)
   c.fillStyle='rgba(0,0,0,'+u(.47)+')'
   c.fillRect(edge?u(131):620+u(201),y,u(90),u(1.7))
 }
 for(let j=0;j<4100;j++)c.fillRect(u(850),u(174),u(16),u(1.49))
 document.body.style.setProperty('--brush','url('+cv.toDataURL()+')')
 cv.width=cv.height=165;c=cv.getContext('2d')
 for(let i=0;i<165**2;i++){let v=Math.floor(u(254));c.fillStyle='rgb('+[v,v,v]+')';c.fillRect(i%165,Math.floor(i/165),1,1)}
 document.body.style.setProperty('--noise','url('+cv.toDataURL()+')')
}
export function options(action,list,selected){
 return list.map((s,i)=>'<button data-do="'+action+'" data-i="'+i+'" class="'+(i===selected?'active':'')+'">'+s+'</button>').join('')
}
export function slots(ids,solo,level){
 for(let i=0;i<2;i++){
   const r=roster[ids[i]]
   $(i?'#right':'#left').innerHTML='<h3>'+(i?solo?'CPU　对手':'P2　玩家二':'P1　玩家一')+'</h3>'+
     roster.map((v,j)=>'<button class="fighter '+(ids[i]===j?'active':'')+'" data-do="slot'+i+'" data-i="'+j+'"><i>0'+(1+j)+'</i>'+v.name+'</button>').join('')+
     '<div class="desc"><strong>'+['中世纪骑士','日本忍者','中国武者','美国牛仔'][ids[i]]+' · '+r.style+'</strong><strong>'+r.move+'</strong>'+r.note+'<br>奥义　'+r.ult+'</div>'
 }
 $('#levels').innerHTML=solo?options('level',difficulty,level):'本地双人　/　同屏对战'
}
export function guide(){
 let table=['移动','轻击','重击','闪避','技能','奥义','防御'].map((s,i)=>'<tr><td>'+s+'</td><td>'+key(['WASD','J','K','L','U','I','空格'][i])+'</td><td>'+key(['方向键','1','2','3','4','5','0'][i])+'</td></tr>').join('')
 return '<h2>招式指南</h2><div class="guide"><table><tr><th>动作</th><th>P1</th><th>P2</th></tr>'+table+'</table><div>'+
  '<b>连招与追击</b><p>自动面向对手。连按三次轻击，或轻击两次接重击。命中后可接技能，按方向和闪避键可取消收招。</p>'+
  '<b>格挡与奥义</b><p>按住防御可减伤。攻击到达前一刻按下可精准格挡。重击可破防。造成或受到伤害可蓄能，满格后释放奥义。</p>'+
  '<b>三局两胜</b><p>每局 75 秒。时间耗尽时血量高者胜。同血量加赛。按 Esc 暂停。</p></div></div>'+
  '<p>P2 可用主键盘或小键盘数字键。手柄左摇杆移动，X / Y 攻击，A 闪避，B 技能，RB 奥义，LB 防御。<br>单只手柄在人机模式控制 P1，双人模式控制 P2。两只手柄依次控制 P1 和 P2。</p>'+
  '<button data-do="close" class="brush">知道了</button>'
}
export function popup(html){
 $('#popup').hidden=!html
 $('.dialog').innerHTML=html
}
const labels=['J','K','L','U','I','空格']
const names=['轻击','重击','闪避','技能','奥义','防御']
let data,stamp=''
export function hud(game,guideOn){
 $('#hud').innerHTML=game.p.map((p,i)=>'<div class="side '+(i?'r':'')+'"><div class="idrow"><small>'+(i?game.cpu<0?'P2':'CPU':'P1')+'</small>'+p.stats.name+'<div class="wins"><i></i><i></i></div></div><div class="hp"><i class="lost"></i><i></i></div><div class="energy"><i></i></div><div class="skillrow">'+
   [p.stats.move,p.stats.ult,'闪避'].map((s,j)=>'<span>'+(i&&game.cpu>=0?'':key((i?['4','5','3']:['U','I','L'])[j]))+'<b>'+s+'</b></span>').join('')+
   '</div><div class="chain"></div><div class="tech"></div></div>').join('')
 data=$$('.side').map(el=>({hp:el.querySelectorAll('.hp i'),energy:el.querySelector('.energy'),skills:el.querySelectorAll('.skillrow span'),tech:el.querySelector('.tech'),chain:el.querySelector('.chain'),wins:el.querySelectorAll('.wins i')}))
 $('#cheat').innerHTML=guideOn?labels.map((k,i)=>key(k)+names[i]).join('')+(game.cpu<0?'　　P2　方向键 ＋ 1 / 2 / 3 / 4 / 5 / 0':''):''
 stamp='';$('#banner').innerHTML=''
}
function setText(el,v){if(el.textContent!==v)el.textContent=v}
export function updateHud(g){
 for(let i=0;i<2;i++){
   let p=g.p[i],d=data[i]
   d.hp.forEach(el=>el.style.transform='scaleX('+p.hp/(p.maxHp||100)+')')
   d.energy.firstChild.style.transform='scaleX('+p.energy/100+')';d.energy.classList.toggle('full',p.energy===100)
   d.wins.forEach((w,j)=>w.classList.toggle('win',g.wins[i]>j))
   setText(d.chain,p.combo>1?p.combo+' 连击':'')
   const tech=p.act?.name==='ult'?p.stats.ult:p.act?.name==='skill'?p.stats.move:p.parryFlash?'精准格挡':''
   if(d.tech.textContent!==tech){
     setText(d.tech,tech);d.tech.style.color=p.stats.color
     if(tech)d.tech.animate([{opacity:0,transform:'translateY(.9rem)'},{opacity:1,transform:'none'}],{duration:101})
   }
   const skill=[p.skill>0?p.skill.toFixed(1)+'s':p.stats.move,p.energy<100?Math.floor(p.energy)+'%':p.stats.ult,p.dash>0?p.dash.toFixed(1)+'s':'闪避']
   d.skills.forEach((el,j)=>{
     setText(el.lastChild,skill[j]);el.className=j===1&&p.energy===100?'hot':(j===1?p.energy<100:j===2?p.dash>0:p.skill>0)?'cool':''
   })
 }
 setText($('#timer'),String(Math.ceil(Math.max(0,g.time))).padStart(2,'0'))
 setText($('#round'),'ROUND '+String(g.round).padStart(2,'0'))
 document.body.classList.toggle('ultimate',g.phase==='play'&&g.p.some(p=>p.act?.name==='ult'))
   const result=g.winner<0?'平局':(g.winner?g.cpu<0?'P2':'CPU':'P1')+'　'+g.p[g.winner].stats.name+' 获胜'
   const msg=g.phase==='intro'?'<b>ROUND　'+String(g.round).padStart(2,'0')+'</b>'+(g.p[1]?.boss?'烬王降临':(['壹','贰','叁'][g.round-1]||'战')):g.phase==='out'?(g.winner<0?'平局':g.time<=0?'胜':'斩')+'<b>'+result+'</b>':g.elapsed<.52?'战':''
 if(stamp!==msg){
   const b=$('#banner');b.innerHTML=msg;stamp=msg
   if(msg)b.animate([{transform:'scale(1.4)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:166,easing:'ease-out'})
 }
}
