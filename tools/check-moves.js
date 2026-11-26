#!/usr/bin/env node
/* Checks what Blorp's moves can do, in numbers, with the real rules.

   The level check proves a level can be finished, but its bot will find a way where a person would not: it once got
   out of the sea in 3-1 by kicking off the beach wall, when a plain jump at the surface was too weak to do it. So the
   moves a level leans on are measured here by themselves.

     node tools/check-moves.js
*/
'use strict';
const assert=require('assert');
const {loadGame}=require('./game.js');

/* Runs inside the game's own scope. play(level, form, x, y, script) puts Blorp somewhere in a level, with no monsters
   about, and plays a script of [seconds, direction, jump held, run held]; it reports the highest his feet got and
   where he ended up. */
const g=loadGame(function(){
  WP.instant=true;
  function play(level,form,x,y,script){
    player.form=form; loadLevel(level,false); G.state='play'; setSize(); enemies=[];
    player.x=x; player.y=y; player.vx=player.vy=0; player.onGround=false;
    input.left=input.right=input.run=input.down=input.jump=false; input.jumpBuf=0;
    let peak=-99;
    for(const a of script){
      if(a[2]&&!input.jump) input.jumpBuf=0.11;
      input.jump=!!a[2]; input.left=a[1]<0; input.right=a[1]>0; input.run=!!a[3];
      for(let t=0;t<a[0];t+=STEP){ step(STEP); if(player.y>peak) peak=player.y; }
    }
    return {peak,x:player.x,y:player.y,ground:player.onGround,swim:player.swim,dead:player.dead};
  }
  return {play,labels:LABELS};
}).api;
const idx=label=>{ const i=g.labels.indexOf(label); assert(i>=0,'no level '+label); return i; };
const SIZE=['small','big','fire','fluff'], TALL=[0.9,1.75,1.75,1.75];
/* one tap of the jump button, then nothing */
const TAP=[[0.1,0,0],[0.05,0,1],[2.5,0,0]];

const checks=[
  ['a standing jump clears four tiles, and a running one five',()=>{
    for(const f of [0,1]){
      /* on the open sand at the start of 1-1; the run-up is short enough to be over before the first block overhead */
      const stand=g.play(idx('1-1'),f,6,2,[[0.2,0,0],[1.2,0,1]]), run=g.play(idx('1-1'),f,3,2,[[1,1,0,1],[0.5,1,1,1]]);
      assert(stand.peak-2>=4,SIZE[f]+' Blorp jumps '+(stand.peak-2).toFixed(2)+' tiles from a standstill');
      assert(run.peak-2>=4.9,SIZE[f]+' Blorp jumps '+(run.peak-2).toFixed(2)+' tiles from a run');
    }
  }],
  ['a tap of jump at the surface leaps three tiles clear of the water, however deep it starts',()=>{
    /* the lagoon in 1-1: water from x 71 to 92, its surface just under y 6 */
    for(const f of [0,1,2,3]) for(const depth of [TALL[f]/2+0.02,TALL[f]+0.55]){
      const r=g.play(idx('1-1'),f,76.5,6-depth,[[0.01,0,0],[0.05,0,1],[1.5,0,0]]);
      assert(r.peak-6>=3,SIZE[f]+' Blorp, starting '+depth.toFixed(2)+' below the surface, rises only '+(r.peak-6).toFixed(2)+' tiles above it');
    }
  }],
  ['a jump from deep water is a swimming stroke, not a leap',()=>{
    const r=g.play(idx('1-1'),0,76.5,2.2,[[0.01,0,0],[0.05,0,1],[0.6,0,0]]);
    assert(r.peak<5,'a stroke from the bottom of the lagoon threw Blorp to y '+r.peak.toFixed(2));
  }],
  ['3-1: one tap from the water lands Blorp on the raft',()=>{
    for(const f of [0,1,2]){ const r=g.play(idx('3-1'),f,84.5,11-TALL[f]-0.3,TAP);
      assert(r.ground&&Math.abs(r.y-12)<0.01,SIZE[f]+' Blorp ended at y '+r.y.toFixed(2)+', not on the raft at 12'); }
  }],
  ['3-1: one tap from the last step under water, walking right, puts Blorp on the beach',()=>{
    for(const f of [0,1,2]){ const r=g.play(idx('3-1'),f,156.6,10,[[0.1,0,0],[0.05,1,1],[2.5,1,0]]);
      assert(r.ground&&Math.abs(r.y-12)<0.01&&r.x>158,SIZE[f]+' Blorp ended at x '+r.x.toFixed(1)+', y '+r.y.toFixed(2)+', not on the beach'); }
  }],
  ['1-2: the wall in the deep lagoon cannot be leapt over: the way is under it',()=>{
    /* the wall stands at x 100 and 101, and its top is at y 13; the leap is from right beside it, at the surface (y 7) */
    for(const f of [0,1]){ const r=g.play(idx('1-2'),f,98.5,7-TALL[f]/2-0.02,[[0.01,0,0],[1.1,1,1]]);
      assert(r.peak<12.5&&r.x<100,SIZE[f]+' Blorp reached y '+r.peak.toFixed(2)+' and x '+r.x.toFixed(1)+' at the wall'); }
  }]
];

let bad=0;
for(const [name,run] of checks){
  try{ run(); console.log('ok   '+name); }
  catch(e){ bad++; console.log('FAIL '+name+'\n       '+String(e.message).split('\n')[0]); }
}
console.log(bad?bad+' of '+checks.length+' checks failed':'all '+checks.length+' checks pass');
process.exit(bad?1:0);
