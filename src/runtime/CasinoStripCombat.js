import * as THREE from 'three';
import {spawnMonsters,updateMonsters,clearMonsters} from '../monsters.js';
import {buildCreatureRig,animateCreature,disposeCreature} from '../world/CreatureRig.js';
import {initWeapons,updateWeapons,equipWeapon,cycleWeapon,currentWeapon,setFirstPersonView,weaponById} from '../weapons.js';
// Adapter around the existing game-wide modules; no second weapon catalog.
export function createStripCombat({scene,camera,renderer,state,position,walkable,notify,persist,canFight,getPlayer,onDefeat}){
 let monsters=[],form=null,held=false,pressed=false,reload=false,swing=0;
 const raycaster=new THREE.Raycaster(),cursor=new THREE.Vector2();
 const clearInput=()=>{held=pressed=reload=false;};
 const point=()=>new THREE.Vector3(position.x,0,position.z);
 const clearSight=(a,b)=>{const d=Math.hypot(a.x-b.x,a.z-b.z);for(let i=1;i<d;i+=2){const t=i/d;if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,.15))return false;}return true;};
 const targets=()=>monsters.filter(m=>!m.dead&&clearSight(point(),m.group.position)).map(m=>({pos:m.group.position.clone().setY(1.1),r:1.1,kind:'monster',ref:m,onHit(d){m.hp-=d;m.hitT=.25;m._provoked=6;if(m.hp<=0)m.dead=true;return m.dead;}}));
 const aim=()=>{raycaster.setFromCamera(cursor,camera);const p=point().setY(1.15),hit=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-1.15);if(raycaster.ray.intersectPlane(plane,hit)&&hit.distanceTo(p)>.1)return hit.sub(p).normalize();return new THREE.Vector3(Math.sin(getPlayer().group.rotation.y),0,Math.cos(getPlayer().group.rotation.y));};
 initWeapons({scene,camera,renderer,state,notify,saveNow:persist,getTargets:targets,getPlayerPos:point,getAimDir:aim,getShootRay:()=>({origin:point().setY(1.15),dir:aim()}),onShotFired:(hit,melee)=>{if(melee)swing=.26;if(hit)notify('Hit!');},onKill:()=>{state.casinoStrip.monstersDefeated=(state.casinoStrip.monstersDefeated||0)+1;persist();}});
 function toggle(){if(!canFight())return false;if(state.monsterMode){clearMonsters(scene,monsters);state.monsterMode=false;if(form)transform(true);notify('Monster Mode off');}else{monsters=spawnMonsters(scene,point(),7,renderer,p=>walkable(p.x,p.z,.85));if(!monsters.length){notify('Move to an open street to start Monster Mode.');return false;}state.monsterMode=true;notify('Monster Mode: '+monsters.length+' creatures incoming.');}persist();return true;}
 function transform(forceHuman=false){if(!forceHuman&&(!canFight()||!state.monsterMode))return false;if(form){scene.remove(form.group);disposeCreature(form);form=null;state.playerMonster=false;}else if(!forceHuman){form=buildCreatureRig('sentinel');form.group.position.copy(point());scene.add(form.group);state.playerMonster=true;}persist();return true;}
 function key(k){if(k==='m')return toggle();if(k==='t')return transform();if(k==='q'){cycleWeapon(-1);return true;}if(k==='x'){cycleWeapon(1);return true;}if(k==='r'){reload=true;return true;}if(/^[1-9]$/.test(k)){const id=state.ownedWeapons?.[Number(k)-1];if(id)equipWeapon(id);return true;}return false;}
 function input(e){const box=renderer.domElement.getBoundingClientRect();cursor.set((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);}
 renderer.domElement.addEventListener('pointermove',input);renderer.domElement.addEventListener('pointerdown',e=>{if(e.button!==0||!canFight()||!state.monsterMode)return;input(e);held=pressed=true;});window.addEventListener('pointerup',clearInput);window.addEventListener('blur',clearInput);
 function tick(dt,time,{moving,running,firstPerson,visible}){
  if(state.monsterMode&&canFight()){
   updateMonsters(monsters,dt,time,point(),{resolvePosition:(p,prev)=>{if(!walkable(p.x,p.z,.8))p.copy(prev);},damagePlayer:d=>{state.stats.health=Math.max(0,(state.stats.health??100)-d);if(state.stats.health<=0){clearMonsters(scene,monsters);state.monsterMode=false;if(form)transform(true);state.stats.health=100;onDefeat();persist();}}});
   updateWeapons(dt,{fireHeld:held,firePressed:pressed,reloadPressed:reload});
  }else updateWeapons(dt,{fireHeld:false,firePressed:false,reloadPressed:false});
  pressed=reload=false;swing=Math.max(0,swing-dt);
  setFirstPersonView(!!(firstPerson&&state.monsterMode&&!form&&visible));
  if(form){form.group.position.copy(point());form.group.rotation.y=getPlayer().group.rotation.y;form.group.visible=visible&&!firstPerson;animateCreature(form,time,{moving,running,attack:swing>0?Math.sin(Math.PI*(1-swing/.26)):0,firstPerson});}
 }
 // Arrival does not carry an active encounter into a different map.
 state.monsterMode=false;state.playerMonster=false;
 return {toggle,transform,key,tick,clearInput,weaponById,equipWeapon,currentWeapon,get transformed(){return !!form;},get count(){return monsters.length;},stop(){clearMonsters(scene,monsters);state.monsterMode=false;if(form)transform(true);clearInput();}};
}
