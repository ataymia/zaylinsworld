// Shared vehicle identities; the exclusive store is Gateway Motors.
export const STRIP_CARS=Object.freeze([{id:'aurora-executive',name:'Aurora Executive',type:'sedan',color:'#b58c45',cost:32000,speed:34},{id:'velvet-gt',name:'Velvet GT',type:'coupe',color:'#593260',cost:19500,speed:42},{id:'neon-apex',name:'Neon Apex',type:'super',color:'#b82987',cost:82000,speed:50}]);
export function stripCarById(id){return STRIP_CARS.find(v=>v.id===id)||null;}
