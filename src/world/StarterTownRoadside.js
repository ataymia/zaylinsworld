// ─────────────────────────────────────────────────────────────────────────────
// StarterTownRoadside.js — generated road markings, sidewalks, safety hardware,
// and district infrastructure derived from the authoritative road network.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { STARTER_TOWN_RUNTIME_PLAN } from '../config/starterTownRuntimePlan.js';
import { ROAD_TIERS } from '../config/worldMapPlan.js';
import { worldRegistry } from '../runtime/WorldRegistry.js';
import { registerWorldObject } from '../worldCollision.js';
import { RoadNetwork } from './RoadNetwork.js';
import { RoadGraph } from './RoadGraph.js';
import { starterTownHeightAt } from './StarterTownTerrain.js';

const TIER_RULES = Object.freeze({
  expressway: Object.freeze({ lightSpacing: 78, guardrail: true, sidewalks: false, markings: 'highway' }),
  highway: Object.freeze({ lightSpacing: 82, guardrail: true, sidewalks: false, markings: 'highway' }),
  parkway: Object.freeze({ lightSpacing: 56, guardrail: true, sidewalks: true, markings: 'arterial' }),
  main: Object.freeze({ lightSpacing: 44, guardrail: false, sidewalks: true, markings: 'arterial' }),
  local: Object.freeze({ lightSpacing: 58, guardrail: false, sidewalks: true, markings: 'local' }),
  service: Object.freeze({ lightSpacing: 72, guardrail: false, sidewalks: false, markings: 'service' }),
  alley: Object.freeze({ lightSpacing: 0, guardrail: false, sidewalks: false, markings: 'none' }),
  dirt: Object.freeze({ lightSpacing: 0, guardrail: false, sidewalks: false, markings: 'none' }),
});

const COLORS = Object.freeze({
  sidewalk: '#aaa9a5',
  curb: '#8c8c89',
  center: '#d8c453',
  lane: '#eeeeeb',
  crosswalk: '#f5f4ef',
  guardrail: '#9aa0a5',
  pole: '#40594b',
  lamp: '#f7df9b',
  sign: '#446b58',
  drain: '#4d5358',
  bench: '#76563e',
  bin: '#434a48',
});

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const quantize = (value, size = 0.5) => Math.round(value / size) * size;

function segmentFrame(segment) {
  const dx = segment.end.x - segment.start.x;
  const dz = segment.end.z - segment.start.z;
  const length = Math.max(0.001, Math.hypot(dx, dz));
  const direction = { x: dx / length, z: dz / length };
  const normal = { x: -direction.z, z: direction.x };
  return { length, direction, normal, yaw: Math.atan2(direction.x, direction.z) };
}

function sampleSegment(segment, distance, lateral = 0) {
  const frame = segmentFrame(segment);
  const t = clamp(distance / frame.length, 0, 1);
  const x = segment.start.x + (segment.end.x - segment.start.x) * t + frame.normal.x * lateral;
  const z = segment.start.z + (segment.end.z - segment.start.z) * t + frame.normal.z * lateral;
  return { x, y: starterTownHeightAt(x, z), z, yaw: frame.yaw, t, frame };
}

function placementKey(placement) {
  return `${placement.type}:${quantize(placement.x)}:${quantize(placement.z)}:${quantize(placement.rotationY || 0, 0.05)}`;
}

function addUnique(target, seen, placement) {
  const key = placementKey(placement);
  if (seen.has(key)) return false;
  seen.add(key);
  target.push(Object.freeze(placement));
  return true;
}

function safeRoadsidePoint(x, z, roadNetwork, extra = 1.5) {
  // A narrow alley centerline can be closer than a wider crossing avenue.
  // Never judge safety by nearest centerline alone: test the footprint of
  // EVERY road that could touch this point.
  return roadNetwork.segments.every((segment) => {
    const ax = segment.start.x, az = segment.start.z;
    const dx = segment.end.x - ax, dz = segment.end.z - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return Math.hypot(x - ax - dx * t, z - az - dz * t) >= segment.width / 2 + extra;
  });
}

function routeLabelPlacement(route, segment, roadNetwork) {
  const frame = segmentFrame(segment);
  // Check all authored roads, not only the sign's parent route: a route can
  // begin immediately before a junction and otherwise place signs in traffic.
  for (const distance of [18, 36, 55, 9]) {
    for (const side of [1, -1]) {
      const point = sampleSegment(segment, Math.min(distance, frame.length * 0.8), (segment.width / 2 + 6.2) * side);
      if (!safeRoadsidePoint(point.x, point.z, roadNetwork, 2.1)) continue;
      return {
        id: `route-sign:${route.id}`, type: 'route-sign', routeId: route.id,
        districtId: worldRegistry.districtAt(point)?.id || null,
        x: point.x, y: point.y, z: point.z,
        rotationY: frame.yaw, label: route.name,
      };
    }
  }
  return null;
}

function infrastructureForSegment(route, segment, placements, seen, roadNetwork) {
  const rules = TIER_RULES[route.tier] || TIER_RULES.local;
  const frame = segmentFrame(segment);
  const roadHalf = segment.width / 2;
  const sidewalkOffset = roadHalf + 2.1;
  const lightOffset = roadHalf + (rules.sidewalks ? 4.3 : 2.8);

  if (rules.sidewalks) {
    for (const side of [-1, 1]) {
      addUnique(placements, seen, {
        id: `sidewalk:${segment.id}:${side}`,
        type: 'sidewalk', routeId: route.id, segmentId: segment.id,
        x: (segment.start.x + segment.end.x) / 2 + frame.normal.x * sidewalkOffset * side,
        y: starterTownHeightAt((segment.start.x + segment.end.x) / 2, (segment.start.z + segment.end.z) / 2) + 0.035,
        z: (segment.start.z + segment.end.z) / 2 + frame.normal.z * sidewalkOffset * side,
        rotationY: frame.yaw, length: frame.length, width: 2.8,
      });
      addUnique(placements, seen, {
        id: `curb:${segment.id}:${side}`,
        type: 'curb', routeId: route.id, segmentId: segment.id,
        x: (segment.start.x + segment.end.x) / 2 + frame.normal.x * (roadHalf + 0.35) * side,
        y: starterTownHeightAt((segment.start.x + segment.end.x) / 2, (segment.start.z + segment.end.z) / 2) + 0.09,
        z: (segment.start.z + segment.end.z) / 2 + frame.normal.z * (roadHalf + 0.35) * side,
        rotationY: frame.yaw, length: frame.length, width: 0.32,
      });
    }
  }

  if (rules.markings !== 'none') {
    const dashLength = rules.markings === 'highway' ? 6 : 3.6;
    const gap = rules.markings === 'highway' ? 10 : 8;
    for (let distance = gap / 2; distance < frame.length - 1; distance += gap) {
      const center = sampleSegment(segment, distance, 0);
      addUnique(placements, seen, {
        id: `dash:${segment.id}:${distance.toFixed(1)}`,
        type: 'center-dash', routeId: route.id, segmentId: segment.id,
        x: center.x, y: center.y + 0.065, z: center.z, rotationY: frame.yaw,
        length: Math.min(dashLength, frame.length - distance), width: 0.18,
      });
    }
    if (rules.markings === 'highway' || rules.markings === 'arterial') {
      for (const side of [-1, 1]) {
        addUnique(placements, seen, {
          id: `edge-line:${segment.id}:${side}`,
          type: 'edge-line', routeId: route.id, segmentId: segment.id,
          x: (segment.start.x + segment.end.x) / 2 + frame.normal.x * (roadHalf - 0.5) * side,
          y: starterTownHeightAt((segment.start.x + segment.end.x) / 2, (segment.start.z + segment.end.z) / 2) + 0.063,
          z: (segment.start.z + segment.end.z) / 2 + frame.normal.z * (roadHalf - 0.5) * side,
          rotationY: frame.yaw, length: frame.length, width: 0.14,
        });
      }
    }
  }

  if (rules.lightSpacing > 0) {
    let index = 0;
    for (let distance = rules.lightSpacing / 2; distance < frame.length; distance += rules.lightSpacing) {
      const sides = route.tier === 'local' ? [index % 2 ? -1 : 1] : [-1, 1];
      for (const side of sides) {
        const position = sampleSegment(segment, distance, lightOffset * side);
        // Poles stay beyond ALL pavement, including crossing roads at junctions.
        // Lamps may project over the road but the poles must not block vehicles.
        if (!safeRoadsidePoint(position.x, position.z, roadNetwork, 1.0)) continue;
        addUnique(placements, seen, {
          id: `streetlight:${segment.id}:${index}:${side}`,
          type: 'streetlight', routeId: route.id, segmentId: segment.id,
          districtId: worldRegistry.districtAt(position)?.id || null,
          x: position.x, y: position.y, z: position.z, rotationY: frame.yaw + (side < 0 ? Math.PI : 0),
        });
      }
      index += 1;
    }
  }

  if (rules.guardrail) {
    const spacing = 10;
    for (const side of [-1, 1]) {
      for (let distance = spacing / 2; distance < frame.length; distance += spacing) {
        const position = sampleSegment(segment, distance, (roadHalf + 1.3) * side);
        addUnique(placements, seen, {
          id: `guardrail:${segment.id}:${side}:${distance.toFixed(1)}`,
          type: 'guardrail', routeId: route.id, segmentId: segment.id,
          x: position.x, y: position.y + 0.35, z: position.z, rotationY: frame.yaw,
          length: Math.min(spacing + 0.25, frame.length - distance + spacing / 2), width: 0.16,
        });
      }
    }
  }

  if (rules.sidewalks) {
    for (let distance = 24; distance < frame.length; distance += 46) {
      for (const side of [-1, 1]) {
        const position = sampleSegment(segment, distance, (roadHalf + 0.7) * side);
        addUnique(placements, seen, {
          id: `drain:${segment.id}:${side}:${distance.toFixed(1)}`,
          type: 'drain', routeId: route.id, segmentId: segment.id,
          x: position.x, y: position.y + 0.055, z: position.z, rotationY: frame.yaw,
        });
      }
    }
  }
}

function intersectionInfrastructure(graph, placements, seen, roadNetwork) {
  for (const node of graph.nodes.values()) {
    if (node.routes.size < 2) continue;
    const routes = [...node.routes];
    const districtId = worldRegistry.districtAt(node)?.id || null;
    const school = routes.includes('school-loop') || routes.includes('scholar-road');
    // Each leg gets its own zebra crossing just outside the intersection.
    // Do not draw a single fixed north/south crosswalk through every junction.
    const legs=[];
    for(const segment of roadNetwork.segments){
      if(!routes.includes(segment.routeId)||!['local','main','parkway'].includes(segment.tier))continue;
      const dx=segment.end.x-segment.start.x,dz=segment.end.z-segment.start.z,den=dx*dx+dz*dz||1;
      const t=clamp(((node.x-segment.start.x)*dx+(node.z-segment.start.z)*dz)/den,0,1);
      if(Math.hypot(node.x-segment.start.x-dx*t,node.z-segment.start.z-dz*t)>1.2)continue;
      for(const end of [segment.start,segment.end]){
        const ex=end.x-node.x,ez=end.z-node.z,len=Math.hypot(ex,ez);
        if(len<12)continue;
        const ux=ex/len,uz=ez/len,yaw=Math.atan2(ux,uz);
        if(legs.some(l=>Math.abs(Math.atan2(Math.sin(l.yaw-yaw),Math.cos(l.yaw-yaw)))<.15))continue;
        legs.push({ux,uz,yaw,len,width:segment.width,routeId:segment.routeId});
      }
    }
    const widest=Math.max(6,...legs.map(l=>l.width));
    for(const [legIndex,leg] of legs.entries()){
      const {ux,uz,yaw,width,len}=leg,offset=widest/2+3.2;
      if(len<offset+4)continue;
      const x=node.x+ux*offset,z=node.z+uz*offset;
      const stripes=Math.max(3,Math.floor((width-1)/.85));
      for(let i=0;i<stripes;i++){
        const lateral=(i-(stripes-1)/2)*.85;
        addUnique(placements,seen,{id:'crosswalk:'+node.id+':'+legIndex+':'+i,type:'crosswalk-stripe',intersectionId:node.id,districtId,
          x:x-uz*lateral,y:starterTownHeightAt(x,z)+.07,z:z+ux*lateral,rotationY:yaw,length:2.8,width:.47,raised:school});
      }
      // Inbound lane stop bar before the crosswalk.
      const sx=x+ux*2.9-uz*width*.25,sz=z+uz*2.9+ux*width*.25;
      addUnique(placements,seen,{id:'stopbar:'+node.id+':'+legIndex,type:'stop-line',intersectionId:node.id,districtId,
        x:sx,y:starterTownHeightAt(sx,sz)+.07,z:sz,rotationY:yaw+Math.PI/2,length:width*.43,width:.23});
    }
    // Junction signs belong beyond the pavement and curb of EVERY connecting
    // road. The old fixed (+7.5,+7.5) position often landed in crossing lanes.
    const candidates = [
      [1, 1], [1, -1], [-1, 1], [-1, -1],
    ];
    const spot = candidates.flatMap(([dx, dz]) => [12, 16, 21].map(d => ({
      x: node.x + dx * d, z: node.z + dz * d,
    }))).find(p => safeRoadsidePoint(p.x, p.z, roadNetwork, 2.2));
    if (spot) addUnique(placements, seen, {
      id: `intersection-sign:${node.id}`,
      type: school ? 'school-sign' : 'intersection-sign',
      intersectionId: node.id, districtId,
      x: spot.x, y: starterTownHeightAt(spot.x, spot.z),
      z: spot.z, rotationY: Math.PI,
    });
  }
}

function districtFurniture(placements, seen) {
  const samples = [
    { id: 'parkside-bench-a', type: 'bench', x: 360, z: 530, rotationY: 0 },
    { id: 'parkside-bench-b', type: 'bench', x: 470, z: 650, rotationY: Math.PI / 2 },
    { id: 'dreamdrop-bin-a', type: 'bin', x: -95, z: -82 },
    { id: 'market-bin-a', type: 'bin', x: 35, z: 330 },
    { id: 'westside-bin-a', type: 'bin', x: -515, z: 395 },
    { id: 'school-bike-rack', type: 'bike-rack', x: -650, z: 35, rotationY: Math.PI / 2 },
    { id: 'civic-wayfinding', type: 'wayfinding', x: 430, z: -180, rotationY: Math.PI / 2 },
  ];
  for (const sample of samples) {
    addUnique(placements, seen, {
      ...sample,
      districtId: worldRegistry.districtAt(sample)?.id || null,
      y: starterTownHeightAt(sample.x, sample.z),
    });
  }
}

export function createStarterTownRoadsidePlan({
  roadNetwork = new RoadNetwork(STARTER_TOWN_RUNTIME_PLAN.routes),
  roadGraph = new RoadGraph(roadNetwork),
} = {}) {
  const placements = [];
  const seen = new Set();
  for (const route of roadNetwork.routes.values()) {
    const segments = roadNetwork.segments.filter((segment) => segment.routeId === route.id);
    if (segments[0]) {
      const sign = routeLabelPlacement(route, segments[0], roadNetwork);
      if (sign) addUnique(placements, seen, sign);
    }
    for (const segment of segments) infrastructureForSegment(route, segment, placements, seen, roadNetwork);
  }
  intersectionInfrastructure(roadGraph, placements, seen, roadNetwork);
  districtFurniture(placements, seen);
  // Fixed furniture samples were previously unchecked and sometimes sat on lanes.
  const filtered = placements.filter((p) => !['bench','bin','bike-rack','wayfinding'].includes(p.type)
    || safeRoadsidePoint(p.x, p.z, roadNetwork, 2.0));
  placements.length = 0;
  // Sidewalks, curbs and guardrails must end at intersecting travel lanes.
  // Clip each long strip into continuous safe intervals, not floating slabs.
  const stripTypes=new Set(['sidewalk','curb','guardrail','edge-line','center-dash']);
  for(const p of filtered){
    if(!stripTypes.has(p.type)){placements.push(p);continue;}
    const half=(p.length||1)/2,step=1;
    const dx=Math.sin(p.rotationY||0),dz=Math.cos(p.rotationY||0);
    const other=roadNetwork.segments.filter(s=>s.routeId!==p.routeId || (['sidewalk','curb'].includes(p.type)&&s.id!==p.segmentId));
    const safe=t=>other.every(s=>{
      const x=p.x+dx*t,z=p.z+dz*t,ax=s.start.x,az=s.start.z;
      const vx=s.end.x-ax,vz=s.end.z-az;
      const u=clamp(((x-ax)*vx+(z-az)*vz)/(vx*vx+vz*vz||1),0,1);
      return Math.hypot(x-ax-u*vx,z-az-u*vz)>s.width/2+(p.width||0)/2+0.6;
    });
    let start=null,part=0;
    const emit=end=>{
      if(start===null||end-start<1.5)return;
      const t=(start+end)/2,x=p.x+dx*t,z=p.z+dz*t;
      placements.push(Object.freeze({...p,id:p.id+':clip:'+part++,x,z,
        y:starterTownHeightAt(x,z)+(p.y-starterTownHeightAt(p.x,p.z)),length:end-start}));
    };
    for(let t=-half;t<half;t+=step){
      const end=Math.min(t+step,half);
      if(safe(t)&&safe((t+end)/2)&&safe(end)){if(start===null)start=t;}
      else {emit(t);start=null;}
    }
    emit(half);
  }
  const byType = {};
  for (const placement of placements) byType[placement.type] = (byType[placement.type] || 0) + 1;
  return Object.freeze({
    placements: Object.freeze(placements),
    byType: Object.freeze(byType),
    routes: roadNetwork.routes.size,
    segments: roadNetwork.segments.length,
    intersections: [...roadGraph.nodes.values()].filter((node) => node.routes.size > 1).length,
  });
}

function material(type) {
  const isLamp = type === 'streetlight-lamp';
  const color = type==='center-dash'?COLORS.center:type.includes('line') ? COLORS.lane
    : type.includes('crosswalk') ? COLORS.crosswalk
      : isLamp ? COLORS.lamp
      : type==='streetlight-pole'?COLORS.pole:type==='sidewalk-cap'?COLORS.sidewalk:type==='curb-cap'?COLORS.curb:COLORS[type] || COLORS.sign;
  return new THREE.MeshStandardMaterial({
    color,
    roughness: isLamp ? 0.35 : 0.85,
    metalness: ['guardrail', 'streetlight', 'drain', 'bike-rack'].some((value) => type.includes(value)) ? 0.55 : 0.05,
    emissive: isLamp ? new THREE.Color(COLORS.lamp) : new THREE.Color('#000000'),
    emissiveIntensity: isLamp ? 1.2 : 0,
  });
}

function geometryFor(type) {
  if (type === 'sidewalk') return new THREE.BoxGeometry(1, 0.12, 1);
  if(type==='sidewalk-cap')return new THREE.CylinderGeometry(.5,.5,.12,24);
  if(type==='curb-cap')return new THREE.CylinderGeometry(.5,.5,.2,16);
  if (type === 'curb') return new THREE.BoxGeometry(1, 0.2, 1);
  if (type === 'center-dash' || type === 'edge-line' || type === 'crosswalk-stripe' || type==='stop-line') return new THREE.BoxGeometry(1, 0.025, 1);
  if (type === 'guardrail') return new THREE.BoxGeometry(1, 0.42, 1);
  if (type === 'drain') return new THREE.BoxGeometry(0.5, 0.025, 0.8);
  if (type === 'streetlight-pole') return new THREE.CylinderGeometry(0.1, 0.14, 6.5, 8);
  if (type === 'streetlight-lamp') return new THREE.BoxGeometry(0.28, 0.22, 1.1);
  if (type === 'bench') return new THREE.BoxGeometry(1.8, 0.55, 0.55);
  if (type === 'bin') return new THREE.CylinderGeometry(0.32, 0.36, 0.9, 10);
  if (type === 'bike-rack') return new THREE.BoxGeometry(2.5, 0.75, 0.18);
  return new THREE.BoxGeometry(0.18, 2.2, 0.65);
}

function instanceTransform(placement, type, matrix) {
  const position = new THREE.Vector3(placement.x, placement.y || 0, placement.z);
  const quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), placement.rotationY || 0);
  const scale = new THREE.Vector3(1, 1, 1);
  if (type === 'sidewalk' || type === 'curb' || type === 'guardrail' || type === 'center-dash' || type === 'edge-line' || type === 'crosswalk-stripe' || type==='stop-line') {
    scale.set(placement.width || 1, 1, placement.length || 1);
  }
  if(type==='sidewalk-cap'||type==='curb-cap')scale.set(placement.width||1,1,placement.width||1);
  if(['center-dash','edge-line','crosswalk-stripe','stop-line'].includes(type))position.y+=.055;
  if (type === 'bench') position.y += .275;
  if (type === 'bin') position.y += .45;
  if (type === 'bike-rack') position.y += .375;
  if (['route-sign','school-sign','intersection-sign','wayfinding'].includes(type)) position.y += 1.1;
  if (type === 'streetlight-pole') position.y += 3.25;
  if (type === 'streetlight-lamp') position.y += 6.45;
  if (type === 'streetlight-lamp') position.z += Math.cos(placement.rotationY || 0) * 0.42;
  matrix.compose(position, quaternion, scale);
}

function streetlightInstanceTransform(placement, type, matrix, fallen = false, direction = 1) {
  const root = new THREE.Matrix4();
  const local = new THREE.Matrix4();
  const yaw = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    placement.rotationY || 0,
  );
  if (fallen) {
    const tip = new THREE.Quaternion().setFromAxisAngle(
      new THREE.Vector3(0, 0, 1),
      direction * (Math.PI / 2 - 0.16),
    );
    yaw.multiply(tip);
  }
  root.compose(
    new THREE.Vector3(placement.x, placement.y || 0, placement.z),
    yaw,
    new THREE.Vector3(1, 1, 1),
  );
  if (type === 'streetlight-pole') local.makeTranslation(0, 3.25, 0);
  else local.makeTranslation(0, 6.45, 0.42);
  matrix.multiplyMatrices(root, local);
}

export function buildStarterTownRoadsideLayer({
  plan = createStarterTownRoadsidePlan(),
  heightAt = null,
} = {}) {
  const group = new THREE.Group();
  group.name = 'ZW_GeneratedRoadsideInfrastructure';
  const placements = typeof heightAt === 'function'
    ? plan.placements.map((placement) => {
      const authoredGround = starterTownHeightAt(placement.x, placement.z);
      const authoredOffset = (Number(placement.y) || 0) - authoredGround;
      return {
        ...placement,
        y: (Number(heightAt(placement.x, placement.z)) || 0) + authoredOffset,
      };
    })
    : plan.placements;
  const expanded = [];
  for (const placement of placements) {
    if (placement.type === 'streetlight') {
      expanded.push({ ...placement, type: 'streetlight-pole' });
      expanded.push({ ...placement, type: 'streetlight-lamp' });
    } else {
      expanded.push(['sidewalk','curb'].includes(placement.type)?{...placement,length:Math.max(.08,placement.length-placement.width)}:placement);
      // Rounded end caps are separate meshes with their real radius, never an
      // elongated circle scaled by an entire street length.
      if(['sidewalk','curb'].includes(placement.type)){
        const w=placement.width||1,yaw=placement.rotationY||0;
        const inset=Math.max(0,(placement.length-w)/2);
        for(const side of [-1,1])expanded.push({...placement,id:placement.id+':cap:'+side,type:placement.type+'-cap',
          x:placement.x+Math.sin(yaw)*inset*side,z:placement.z+Math.cos(yaw)*inset*side,width:w});
      }
    }
  }
  // Arc curbs at the turning heads; omit the opening where the approach joins.
  const arcNetwork=new RoadNetwork(STARTER_TOWN_RUNTIME_PLAN.routes);
  for(const route of arcNetwork.routes.values()){
    if(!route.culDeSac)continue;
    const p=route.points.at(-1),before=route.points.at(-2),width=route.width||9,r=width*.76;
    const toward=Math.atan2(before.x-p.x,before.z-p.z);
    for(let i=0;i<48;i++){
      const angle=i*Math.PI*2/48;
      const diff=Math.atan2(Math.sin(angle-toward),Math.cos(angle-toward));
      if(Math.abs(diff)<.86)continue;
      for(const [type,offset,w] of [['curb',.22,.30],['sidewalk',1.65,2.5]]){
        const radius=r+offset,x=p.x+Math.sin(angle)*radius,z=p.z+Math.cos(angle)*radius;
        if(!safeRoadsidePoint(x,z,arcNetwork,w/2+.15))continue;
        expanded.push({id:'turnaround:'+route.id+':'+type+':'+i,type,x,z,y:(heightAt?.(x,z)||0)+(type==='curb'?.09:.035),width:w,length:2*Math.PI*radius/48*1.03,rotationY:angle+Math.PI/2});
      }
    }
  }
  const byType = new Map();
  for (const placement of expanded) {
    const list = byType.get(placement.type) || [];
    list.push(placement);
    byType.set(placement.type, list);
  }
  const matrix = new THREE.Matrix4();
  const meshes = new Map();
  const indexByTypeAndId = new Map();
  for (const [type, placements] of byType) {
    const mesh = new THREE.InstancedMesh(geometryFor(type), material(type), placements.length);
    mesh.name = `ZW_Roadside_${type}`;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = true;
    mesh.userData.infrastructureType = type;
    mesh.userData.instanceIds = placements.map((placement) => placement.id);
    placements.forEach((placement, index) => {
      if (type === 'streetlight-pole' || type === 'streetlight-lamp') {
        streetlightInstanceTransform(placement, type, matrix);
      } else {
        instanceTransform(placement, type, matrix);
      }
      mesh.setMatrixAt(index, matrix);
      indexByTypeAndId.set(`${type}:${placement.id}`, index);
    });
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    meshes.set(type, mesh);
  }
  let collisionsActive = false;
  const streetlights = placements.filter((placement) => placement.type === 'streetlight');
  const setStreetlightState = (placement, fallen, direction = 1) => {
    for (const type of ['streetlight-pole', 'streetlight-lamp']) {
      const mesh = meshes.get(type);
      const index = indexByTypeAndId.get(`${type}:${placement.id}`);
      if (!mesh || !Number.isInteger(index)) continue;
      streetlightInstanceTransform(placement, type, matrix, fallen, direction);
      mesh.setMatrixAt(index, matrix);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere?.();
    }
  };
  const activateCollisions = () => {
    if (collisionsActive) return 0;
    collisionsActive = true;
    streetlights.forEach((placement, index) => {
      const direction = index % 2 ? -1 : 1;
      registerWorldObject(null, placement.x, placement.z, {
        id: placement.id,
        r: 0.55,
        kind: 'streetlight',
        onBreak: () => setStreetlightState(placement, true, direction),
        onRestore: () => setStreetlightState(placement, false, direction),
      });
    });
    return streetlights.length;
  };
  group.userData.plan = plan;
  group.userData.activateCollisions = activateCollisions;
  group.userData.snapshot = () => Object.freeze({
    placements: plan.placements.length,
    renderedInstances: expanded.length,
    meshes: group.children.length,
    collisionStreetlights: streetlights.length,
    byType: { ...plan.byType },
  });
  return { group, plan, activateCollisions };
}

export const STARTER_TOWN_ROADSIDE_PLAN = createStarterTownRoadsidePlan();

if (typeof window !== 'undefined') {
  window.__ZW_STARTER_ROADSIDE_PLAN__ = STARTER_TOWN_ROADSIDE_PLAN;
}

export default buildStarterTownRoadsideLayer;
