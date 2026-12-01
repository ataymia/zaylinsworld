// One world unit = one metre. Buildings may vary in footprint and storeys,
// but human-sized details are never resized to satisfy a parcel's height.
export const WORLD_SCALE=Object.freeze({
 playerHeight:1.75, pedestrianDoorHeight:2.3, residentialFloor:3.1,
 commercialFloor:3.5, vehicleLength:4.8, vehicleWidth:1.9,
 houseMinFootprint:9, cottageHeight:5.8,
});
export function architectureFootprintMinimum(type){
 if(type==='residential-row')return 10;
 if(type==='residential-block'||type==='office'||type==='civic')return 13;
 if(type==='industrial'||type==='parking-structure')return 15;
 return 10;
}
export function architectureScaleForParcel(source, target, across=false){
 // Native heights keep 2.3 m doors and 3.1 m storeys consistent; only modest
 // footprint accommodation is allowed. Never create tiny or inflated shells.
 const w=across?target.z:target.x,d=across?target.x:target.z;
 const x=Math.min(1.18,w*.92/source.x),z=Math.min(1.18,d*.92/source.z);
 if(Math.min(x,z)<.72)return null;
 return {x,y:1,z};
}
