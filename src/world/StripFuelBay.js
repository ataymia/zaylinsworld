import * as THREE from 'three';
// Existing LuckyLine parcel has a separate roadside service pullout. This
// rectangle was selected by checking actual Strip walkability, not by placing
// a pump on the travel lane. Keep the north/south access aisle clear.
export const STRIP_FUEL_BAY=Object.freeze({x:-25,z:827,minX:-34,maxX:-10,minZ:812,maxZ:844});
export function inStripFuelBay(x,z){const b=STRIP_FUEL_BAY;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;}
export function buildStripFuelBay(scene){
 const b=STRIP_FUEL_BAY,g=new THREE.Group();g.name='LuckyLine-drive-up-fuel-repair';scene.add(g);
 const mat=(color,e=0)=>new THREE.MeshStandardMaterial({color,metalness:.15,roughness:.6,emissive:color,emissiveIntensity:e});
 const asphalt=mat('#42434c'),white=mat('#e4ded0'),aqua=mat('#39bfd2',.22),dark=mat('#20283a'),gold=mat('#d8ad61');
 const box=(x,y,z,w,h,d,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o;};
 box(-24,.025,827,20,.05,30,asphalt);
 for(const z of [815,839])box(-25,.06,z,15,.025,.13,white);
 for(const x of [-32,-18])box(x,.06,827,.13,.025,24,white);
 // Pumps outside the driving aisle, protected by short bollards.
 for(const z of [819,835]){box(-33,.12,z,1.4,.24,2.5,gold);box(-33,.95,z,.8,1.7,.7,dark);box(-32.57,1.28,z,.06,.44,.5,aqua);for(const dz of [-1,1])box(-33,.52,z+dz,.16,.95,.16,gold);}
 for(const z of [814,840])box(-33,2.7,z,.26,5.4,.26,dark);
 box(-28,5.5,827,13,.36,27,dark);box(-21.5,5.75,827,.22,.35,27,aqua);
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#162638';ctx.fillRect(0,0,768,128);ctx.font='bold 48px sans-serif';ctx.textAlign='center';ctx.fillStyle='#8bf2e8';ctx.fillText('LUCKYLINE · FUEL & REPAIR',384,82);const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(12,2),new THREE.MeshBasicMaterial({map:tex}));sign.position.set(-28,5.7,813.45);sign.rotation.y=Math.PI;g.add(sign);
 return g;
}
