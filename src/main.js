import {Duel,actions,input,STEP} from './combat.mjs'
import {levels} from './stage.js'
import {View} from './view.js'
import {unlock,mute,sound,score} from './audio.js'
import {$,$$,difficulty,brush,slots,options,guide,popup,hud,updateHud} from './ui.js'

let state='home',modal='',solo=true,ids=[0,1],choice=0,game,view,level=1,map=0
let cfg={audio:1,quality:1,hints:1}
try{Object.assign(cfg,JSON.parse(localStorage.getItem('ashen1')||'{}'))}catch{}
function save(){try{localStorage.setItem('ashen1',JSON.stringify(cfg))}catch{}}
function setSound(){mute(!!cfg.audio);$('[data-do=sound] use').setAttribute('href',cfg.audio?'#sound':'#mute')}
const pressed=new Set(),buttons=[input(),input()],lastPads=[[],[]]
function clear(){
 pressed.clear()
 for(let b of buttons){b.x=b.z=0;b.guard=false;b.buttons.length=0}
}
function change(s){state=s;document.body.dataset.state=s;modal='';popup('');view.fx.clear();clear()}
function home(){change('home');game=null;if(cfg.quality===1&&view.scale<1)view.qualityMode(1);view.select([0,1])}
function pick(){
 change('pick');game=null
 view.select(ids);slots(ids,solo,level)
}
function start(){
 change('battle');sound('go')
 view.select(ids)
 game=new Duel([...ids],solo?level:-1,e=>{
   view.fx.handle(e)
   if(e.kind==='end')result()
   if(e.kind==='reset')clear()
 })
 hud(game,cfg.hints)
}
const btn=(a,s,b=false)=>'<button data-do="'+a+'" class="'+(b?'brush':'simple')+'">'+s+'</button>'
function result(){
 modal='end';clear()
 const w=game.winner,n=w?solo?'人机':'玩家二':'玩家一'
 popup('<h3>'+game.wins.join('　/　')+'</h3><h2>'+(solo?w?'败北':'胜利':n+'获胜')+'</h2><p>'+game.p[w].stats.name+'　·　'+levels[map]+'</p>'+btn('start','再战一场',true)+btn('pick','重新选人')+btn('home','主菜单'))
}
function pause(){
 if(state!=='battle'||game.phase==='end')return
 modal='pause';clear()
 popup('<h2>已暂停</h2>'+btn('close','继续对战',true)+btn('guide','招式指南')+btn('settings','游戏设置')+btn('start','重新开始')+btn('pick','重新选人')+btn('home','主菜单'))
}
function close(){
 if(state==='battle'&&modal==='end')return home()
 if(state==='battle'&&modal!=='pause')return pause()
 modal='';popup('');clear()
}
function settings(){
 modal='settings'
 const row=(name,action,list)=>'<div class="setting">'+name+'<div>'+options(action,list,cfg[action])+'</div></div>'
 popup('<h2>游戏设置</h2>'+row('画面质量','quality',['流畅','自动','高清'])+row('音乐与音效','audio',['关','开'])+row('按键提示','hints',['隐藏','显示'])+btn('close','完成',true))
}
function select(j){
 choice=(3+j)%3
 $$('.choice').forEach((b,i)=>b.classList.toggle('selected',i===choice))
}
function act(action,i=0){
 unlock()
 if(action!=='start')sound('tap')
 switch(action){
   case 'audio':case 'sound':cfg.audio=action==='sound'?1-cfg.audio:i;save();setSound();if(modal==='settings')settings();break
   case 'quality':cfg.quality=i;view.qualityMode(i);save();settings();break
   case 'hints':cfg.hints=i;if(game)hud(game,i);save();settings();break
   case 'screen':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});break
   case 'settings':settings();break
   case 'guide':modal='guide';popup(guide());break
   case 'close':close();break
   case 'home':home();break
   case 'solo':case 'versus':solo=action==='solo';pick();break
   case 'pick':pick();break
   case 'slot0':case 'slot1':ids[Number(action.at(-1))]=i;pick();break
   case 'level':level=i;slots(ids,solo,level);break
   case 'prev':case 'next':map=(map+(action==='next'?1:2))%3;view.stage.set(map);$('#map').textContent=levels[map];break
   case 'start':start();break
   case 'pause':pause();break
 }
}
const keys=[['KeyJ','KeyK','KeyL','KeyU','KeyI','Space'],['Digit1','Digit2','Digit3','Digit4','Digit5','Digit0']]
function keyCode(e){return e.code.replace(/^Numpad(\d)$/,'Digit$1')}
function down(e){
 if(e.altKey||e.metaKey||e.ctrlKey||e.code.startsWith('F'))return
 const k=keyCode(e)
 if(k==='Tab')return
 if(k==='Enter'&&document.activeElement?.matches('button:focus-visible')&&(!modal||document.activeElement.closest('#popup')))return
 e.preventDefault()
 if(e.repeat)return
 unlock()
 if(modal){
   if(k==='Escape'||k==='Enter')act(k==='Enter'&&modal==='end'?'start':'close')
   return
 }
 if(state==='home'){
   if(k==='ArrowDown'||k==='KeyS'){select(choice+1);sound('tap')}
   if(k==='ArrowUp'||k==='KeyW'){select(choice-1);sound('tap')}
   if(k==='Enter'||k==='Space')act(['solo','versus','guide'][choice])
   if(k==='ArrowLeft'||k==='ArrowRight')act(k==='ArrowLeft'?'prev':'next')
 }else if(state==='pick'){
   if(k==='Escape')act('home')
   if(k==='Enter'||k==='Space')act('start')
   if(k==='KeyS'||k==='KeyW')act('slot0',(ids[0]+(k==='KeyS'?1:3))%4)
   if(k==='ArrowDown'||k==='ArrowUp')act('slot1',(ids[1]+(k==='ArrowDown'?1:3))%4)
   if(k==='ArrowRight'||k==='ArrowLeft')act(k==='ArrowLeft'?'prev':'next')
   if(solo&&['Digit1','Digit2','Digit3'].includes(k))act('level',Number(k.at(-1))-1)
 }else{
   if(k==='Escape')return act('pause')
   pressed.add(k)
   if(game.phase==='play'||game.phase==='intro'&&game.wait<.2){
     for(let i=0;i<(solo?1:2);i++){
       let j=keys[i].indexOf(k)
       if(j>=0&&j<5)buttons[i].buttons.push(actions[j])
     }
   }
 }
}
function readInputs(){
 const d=k=>pressed.has(k)?1:0
 buttons[0].x=d('KeyD')-d('KeyA');buttons[0].z=d('KeyS')-d('KeyW');buttons[0].guard=!!d('Space')
 buttons[1].x=d('ArrowRight')-d('ArrowLeft');buttons[1].z=d('ArrowDown')-d('ArrowUp');buttons[1].guard=!!d('Digit0')
 const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)
 for(let j=0;j<Math.min(pads.length,solo?1:2);j++){
   const i=(!solo&&pads.length===1)?1:j,p=pads[j],b=buttons[i]
   const on=k=>p.buttons[k]?.pressed?1:0
   const stick=a=>Math.abs(a)>.18?a:0
   b.x=stick(p.axes[0])+on(15)-on(14)||b.x;b.z=stick(p.axes[1])+on(13)-on(12)||b.z
   b.guard ||=!!on(4)
   ;[2,3,0,1,5,9].forEach((k,z)=>{
     if(on(k)&&!lastPads[j][k]){
       if(z===5)pause()
       else if(game.phase==='play')b.buttons.push(actions[z])
     }
     lastPads[j][k]=on(k)
   })
 }
}
function init(){
 brush()
 view=new View()
 if(!cfg.audio)setSound()
 view.qualityMode(cfg.quality);home()
 addEventListener('keydown',down)
 addEventListener('keyup',e=>pressed.delete(keyCode(e)))
 addEventListener('blur',()=>{clear();if(state==='battle'&&!modal)pause()})
 document.addEventListener('click',e=>{
   const b=e.target.closest('button[data-do]')
   if(b){b.blur();act(b.dataset.do,Number(b.dataset.i||0))}
 })
 $$('.choice').forEach((b,j)=>b.addEventListener('pointerenter',()=>{if(choice!==j){select(j);sound('tap')}}))
 let last=performance.now(),bank=0,samples=0,elapsed=0,loaded=false
 const diag=location.hash==='#test'
 if(diag)window.testGame={get game(){return game},get view(){return view},get modal(){return modal},act,buttons}
 function render(now){
   const delta=Math.max(0,now-last)/1000;last=now
   if(document.hidden)return requestAnimationFrame(render)
   const dt=Math.min(delta,.085)
   if(modal&&view.dirty)view.frame(0,state,game)
   if(!modal){
     if(state==='battle'){
       readInputs()
       bank+=dt
       while(bank>=STEP&&!modal){game.step(STEP,buttons);bank-=STEP}
       updateHud(game)
     }
     if(!modal)view.frame(dt,state,game)
     if(!loaded&&state==='home')loaded=view.preload()
     score(state==='battle')
     if(delta<.2){samples++;elapsed+=delta}
     if(elapsed>=1.8){
       const fps=samples/elapsed
       if(diag)window.fps=fps
       if(view.quality===1&&fps<53&&view.scale>.835&&state==='battle'){
         view.scale=Math.max(.83,view.scale-.088);view.resize()
       }
       samples=elapsed=0
     }
   }else if(state==='battle'&&game.phase==='end')view.frame(dt,state,game)
   if(!window.ready)window.ready=true
   requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
function fail(e){
 const err=$('#error')
 err.hidden=false;err.textContent='游戏启动遇到问题。请用开启了硬件加速的最新版 Chrome 或 Edge 打开。　'+e.message
 console.error(e)
}
try{init()}catch(e){fail(e)}
