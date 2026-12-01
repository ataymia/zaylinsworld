export const CURATED_HARBOR_MODELS=Object.freeze(["building_harbor_master_hall_exterior_v01","building_harbor_waterfront_house_a_v01","building_breakwater_lighthouse_exterior_v01","prop_harbor_life_ring_a_v01","vehicle_harbor_rental_boat_a_v01"]);
const curated=new Set(CURATED_HARBOR_MODELS);
export function harborModelPath(name,kind){return curated.has(name)?'./assets/models/curated/fishing-harbor/'+name+'.glb':'./assets/models/generated/fishing-harbor/'+kind+'/'+name+'.glb';}
