// ───────────────────────────────────────────────────────────────────────────
//  monsters.js — Monster Mode: spawn, chase, fight, despawn.
//
//  Spawns a small pack of visible monsters around the player when Monster Mode
//  turns on. Each monster gets a procedural body IMMEDIATELY (so it is always
//  visible even if the GLB is slow/missing), then swaps in a PSX creature GLB
//  when it loads. Monsters wander/chase the player, show a health bar, can be
//  shot (they expose hp via the weapon-target list in main.js), and are removed
//  when Monster Mode turns off.
// ───────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import {buildCreatureRig,animateCreature,disposeCreature,CREATURE_TYPES} from './world/CreatureRig.js';

function makeBar() {
  const grp = new THREE.Group();
  const bg = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0x101014, depthTest: false, transparent: true, opacity: 0.85 }));
  bg.scale.set(1.0, 0.15, 1);
  const fill = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xff3b5c, depthTest: false, transparent: true }));
  fill.scale.set(0.94, 0.11, 1);
  grp.add(bg, fill);
  grp.renderOrder = 1000;
  grp.userData.fill = fill;
  return grp;
}
function setBar(grp, frac) {
  frac = Math.max(0, Math.min(1, frac));
  const fill = grp.userData.fill;
  fill.scale.x = Math.max(0.001, 0.94 * frac);
  fill.position.x = -0.47 * (1 - frac);
}

// Build one PROCEDURAL FALLBACK monster at `pos`. This procedural creature is the
// stable default and is always used unless USE_GLB_MONSTERS is enabled AND the
// GLB passes bounds checks — that swap is async and per-asset, so a bad GLB can
// never replace the fallback or spawn a giant blob.
export function createMonster(scene,pos,renderer,type=CREATURE_TYPES[Math.floor(Math.random()*CREATURE_TYPES.length)]){
 const rig=buildCreatureRig(type),group=new THREE.Group();group.name='monster:'+type;group.position.copy(pos);group.add(rig.group);
 const bar=makeBar();bar.position.y=rig.height+.28;group.add(bar);scene.add(group);
 const hp=type==='brute'?160:type==='stalker'?85:110;
 return {kind:'monster',type,group,rig,proc:rig.group,bar,hp,maxHp:hp,speed:type==='brute'?4.2:type==='stalker'?7.4:5.8,hitT:0,phase:Math.random()*6.28,atkCd:0,windup:0,wander:null,wanderT:0,stateLabel:'roam',npcScareCd:0,home:pos.clone()};
}
// Spawn `count` monsters around the town, deliberately FAR from the player so
// they don't dogpile you on spawn — they roam in and terrorize the streets first.
export function spawnMonsters(scene, center, count, renderer, safePoint=null) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + Math.random() * 0.8;
    const R = 30 + Math.random() * 22;            // 30–52 units out (across the map)
    const pos = new THREE.Vector3(center.x + Math.cos(ang) * R, 0, center.z + Math.sin(ang) * R);
    let accepted=!safePoint||safePoint(pos)!==false;
    for(let attempt=0;!accepted&&attempt<28;attempt++){
      const a=ang+attempt*.65,r=R+attempt*.8;
      pos.set(center.x+Math.cos(a)*r,0,center.z+Math.sin(a)*r);
      accepted=safePoint(pos)!==false;
    }
    if(accepted)out.push(createMonster(scene,pos,renderer,CREATURE_TYPES[i%CREATURE_TYPES.length]));
  }
  return out;
}

// Roam the city, terrorize NPCs, and chase the player only within a SHORT aggro
// radius (or when provoked). Bites the player when adjacent (damage via
// hooks.damagePlayer with a cooldown). Far from the player, monsters wander and
// scare nearby civilians via hooks.terrorize(pos) so they menace the whole town.
export function updateMonsters(monsters, dt, t, playerPos, hooks = {}) {
  const AGGRO = 38;        // only chase the player within this short distance
  const ATTACK = 2.2;      // bite range
  for (const m of monsters) {
    if (m.dead) continue;
    if (m.hitT > 0) m.hitT -= dt;
    if (m.atkCd > 0) m.atkCd -= dt;
    if (m.npcScareCd > 0) m.npcScareCd -= dt;
    const g = m.group;
    const before=g.position.clone();

    let dToPlayer = Infinity, dirx = 0, dirz = 0;
    if (playerPos) {
      const dx = playerPos.x - g.position.x, dz = playerPos.z - g.position.z;
      dToPlayer = Math.hypot(dx, dz) || 1;
      dirx = dx / dToPlayer; dirz = dz / dToPlayer;
    }
    // provoked monsters (recently shot) chase from further away
    const provoked = m.hitT > 0 || m._provoked > 0;
    if (m._provoked > 0) m._provoked -= dt;
    const aggroR = provoked ? AGGRO * 2.2 : AGGRO;

    if (playerPos && dToPlayer < aggroR) {
      // CHASE
      m.stateLabel = 'chase';
      if (dToPlayer > ATTACK+.6) m.windup=0;
      if (dToPlayer > ATTACK && m.windup<=0) {
        g.position.x += dirx * m.speed * dt;
        g.position.z += dirz * m.speed * dt;
      } else if(m.atkCd<=0&&m.windup<=0){m.windup=.38;m.atkCd=1.65;}
      if(m.windup>0){m.stateLabel='windup';m.windup-=dt;if(m.windup<=0&&dToPlayer<ATTACK+.35)hooks.damagePlayer?.(m.type==='brute'?15:10);}
      g.rotation.y = Math.atan2(dirx, dirz);
    } else {
      // WANDER — head for a nearby civilian to terrorize if there is one, else a
      // random roam point. This makes monsters menace the town, not circle you.
      m.stateLabel = 'roam';m.windup=0;
      let tx = null, tz = null;
      if (hooks.nearestNpc) {
        const npc = hooks.nearestNpc(g.position, 16);
        if (npc) { tx = npc.x; tz = npc.z; }
      }
      if (tx == null) {
        if (!m.wander || m.wanderT <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const R = 14 + Math.random() * 26;
          m.wander = { x: m.home.x+Math.cos(ang) * R, z: m.home.z+Math.sin(ang) * R };
          m.wanderT = 4 + Math.random() * 4;
        }
        m.wanderT -= dt;
        tx = m.wander.x; tz = m.wander.z;
      }
      const wx = tx - g.position.x, wz = tz - g.position.z;
      const wd = Math.hypot(wx, wz) || 1;
      if (wd > 1) {
        const sp = m.speed * 0.6;
        g.position.x += (wx / wd) * sp * dt;
        g.position.z += (wz / wd) * sp * dt;
        g.rotation.y = Math.atan2(wx / wd, wz / wd);
      } else { m.wanderT = 0; }
      // scare any civilians right next to the monster
      if (hooks.terrorize && m.npcScareCd <= 0) {
        const scared = hooks.terrorize(g.position, 4.5);
        if (scared) m.npcScareCd = 0.8;
      }
    }

    hooks.resolvePosition?.(g.position,before);
    if(Math.hypot(g.position.x-before.x,g.position.z-before.z)<.01&&m.stateLabel==='chase'&&dToPlayer>ATTACK){
      // Try either side of an obstacle instead of continuously pushing its face.
      for(const side of [m.phase>3?1:-1,m.phase>3?-1:1]){g.position.copy(before);g.position.x+=dirz*side*m.speed*dt;g.position.z-=dirx*side*m.speed*dt;hooks.resolvePosition?.(g.position,before);if(g.position.distanceTo(before)>.015)break;}
    }
    const moving=Math.hypot(g.position.x-before.x,g.position.z-before.z)>.01;
    animateCreature(m.rig,t+m.phase,{moving,running:m.stateLabel==='chase',attack:m.windup>0?Math.sin(Math.PI*(1-m.windup/.38)):0,hit:m.hitT});
    if(m.bar)setBar(m.bar,m.hp/m.maxHp);
  }
  // sweep out the dead
  for (let i = monsters.length - 1; i >= 0; i--) {
    const m = monsters[i];
    if (m.dead) { m.group.parent && m.group.parent.remove(m.group); disposeMonster(m); monsters.splice(i, 1); }
  }
}

function disposeMonster(m){disposeCreature(m.rig);m.bar.traverse(o=>{if(o.isSprite)o.material.dispose();});}
export function clearMonsters(scene, monsters) {
  for (const m of monsters) {scene.remove(m.group);disposeMonster(m);}
  monsters.length = 0;
}
