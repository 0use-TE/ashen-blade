import test from 'node:test'
import assert from 'node:assert/strict'
import {Duel,STEP,RADIUS,actions,input,roster} from '../src/combat.mjs'
function setup(id=0,cpu=-1,other=1){
 let log=[],pads=[input(),input()],seed=84
 const game=new Duel([id,other],cpu,e=>log.push(e),()=>{seed=seed*16807%2147483647;return seed/2147483647})
 game.phase='play'
 let [a,b]=game.p
 a.x=-.72;b.x=.72
 const advance=s=>{for(let i=0;i<Math.round(s/STEP);i++)game.step(STEP,pads)}
 const tap=(k,n=0)=>pads[n].buttons.push(k)
 return {log,game,advance,tap,a,b,pads}
}
for(let i=0;i<4;i++){
 const name=roster[i].name
 test(name+' rapid three light chain',()=>{
   const {advance,tap,b,log}=setup(i)
   for(let j=0;j<3;j++){tap('light');advance(.103)}
   advance(.92)
   assert.deepEqual(log.filter(e=>e.kind==='start').map(e=>e.a.j),[0,1,2])
   assert.ok(b.hp<80)
 })
 test(name+' normal to dash to skill cancel',()=>{
   let {a,b,advance,tap,pads,log}=setup(i)
   tap('light');advance(.092);pads[0].z=-1;tap('dash');advance(.145)
   assert.equal(a.act.name,'dash')
   tap('skill');advance(.202);assert.equal(a.act.name,'skill')
   advance(1.3)
   assert.ok(a.skill>0)
   assert.ok(b.hp<85,JSON.stringify(log.map(e=>e.kind)))
 })
 test(name+' special and cooldown',()=>{
   let {a,b,advance,tap,log}=setup(i)
   a.x=-1.4;b.x=1.4;tap('skill');advance(.893)
   assert.ok(b.hp<85);assert.ok(a.skill>0)
   tap('skill');advance(.3)
   assert.equal(log.filter(e=>e.kind==='start').length,1)
 })
 test(name+' charged finisher',()=>{
   let {a,b,advance,tap}=setup(i)
   tap('ult');advance(.2);assert.equal(a.act,null)
   a.energy=100;tap('ult');advance(1.51)
   assert.ok(b.hp<69);assert.equal(a.energy,0)
 })
}
test('in-flight shot may be sidestepped',()=>{
 const {pads,a,b,tap,advance}=setup(3)
 a.x=-2;b.x=2;tap('heavy');advance(.25)
 pads[1].z=1;advance(.56);assert.equal(b.hp,100)
})
test('dash invulnerability, guard and perfect parry',()=>{
 for(const m of ['dash','parry','block']){
   let {a,b,tap,advance,pads}=setup()
   if(m==='block'){pads[1].guard=true;advance(.3)}
   tap('light');advance(.071)
   if(m==='dash')tap('dash',1)
   if(m==='parry')pads[1].guard=true
   advance(.137)
   assert.ok(m==='block'?b.hp>=98&&b.hp<100:b.hp===100)
   if(m==='parry')assert.ok(a.stun>0)
 }
})
test('time out, draw, two wins and match complete',()=>{
 const {game,advance}=setup()
 game.time=.01;advance(4.5)
 assert.equal(game.round,2);assert.deepEqual(game.wins,[0,0])
 game.p[0].hp=0;advance(4.5);game.p[0].hp=0;advance(3)
 assert.equal(game.phase,'end');assert.deepEqual(game.wins,[0,2])
})
test('all 48 CPU pairings respect boundaries and finish a match against an idle player',()=>{
 for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let level=0;level<=2;level++){
   const {game,pads}=setup(i,level,j)
   let ticks=0
   while(game.phase!=='end'&&ticks++<120*180){
     game.step(STEP,pads)
     for(let p of game.p)assert.ok(Math.hypot(p.x,p.z)<=RADIUS+1e-6&&p.hp>=0&&p.energy<=100)
   }
   assert.equal(game.wins[1],2,'cpu '+j+' vs '+i+' at '+level)
 }
})
test('stress mixed movement, skill, guard, dash and normal inputs',()=>{
 for(let i=0;i<4;i++){
   let {game,pads}=setup(i,-1,(i+2)%4)
   for(let j=0;j<24000&&game.phase!=='end';j++){
     for(let k=0;k<2;k++){
       const b=pads[k]
       b.x=Math.sin(j*.003+k);b.z=Math.cos(j*.005+k)
       b.guard=j%119<23
       if(j%(19+k*8)===0)b.buttons.push(actions[(j*7+k)%5])
     }
     game.step(STEP,pads)
     for(const p of game.p){
       assert.ok(p.queue.length<=3)
       assert.ok(Math.hypot(p.x,p.z)<=RADIUS+1e-6&&p.hp>=0&&p.energy<=100&&Number.isFinite(p.angle))
     }
   }
 }
})
