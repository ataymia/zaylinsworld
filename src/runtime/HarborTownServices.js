// Harbor service rooms use the existing authored exterior GLBs and world offsets.
// Each entry defines a reachable entrance, a named host and real local services.
const room=(id,name,npc,x,z,w,d,theme,text,actions)=>Object.freeze({
 id:'fh-'+id,assetId:id,name,npc,x,z:z+2600+d/2+4,w,d,theme,text,actions:Object.freeze(actions)
});
const action=(id,label)=>Object.freeze({id,label});
export const HARBOR_ROOMS=Object.freeze([
 room('bait-tackle','Bluefin Bait & Tackle','Mara Bluefin',-240,-5070,35,29,'shop','Fresh bait, sturdy line and a little local knowledge. West Pier is a good place to learn.',[action('bait','Buy eight bait · $16'),action('restock','Work Restock Rush')]),
 room('seafood-market','Harbor Catch Market','Elias Tide',-570,-5100,50,37,'market','Every catch has a buyer, but only properly chilled seafood makes it onto the truck.',[action('sell','Sell my fish'),action('dispatch','Work Dockside Dispatch')]),
 room('harbor-master','Harbor Master Hall','Captain Imani Brooks',-60,-5075,39,35,'office','Welcome to our working port. Earn your fishing bonus, get to know the waterfront and make this town your home.',[action('story','Harbor Welcome story'),action('master','Claim fishing milestone'),action('housing','Purchase a Harbor residence')]),
 room('dockside-diner','Dockside Diner','Nina Cruz',435,-5070,41,31,'diner','Sit down for a bowl of chowder. You cannot run the harbor on an empty stomach.',[action('diner','Buy chowder · $12')]),
 room('boat-rental','Bay Boat Rentals','Cal Mercer',610,-5280,40,30,'workshop','Take a serviced boat out from the waterfront rental point. Finish your race or delivery before the rental expires.',[action('marina-info','Boat rental and water activities'),action('boat-service','Service moored boat')]),
 room('harbor-patrol','Harbor Patrol','Officer June Ellis',-820,-4820,50,40,'office','The East Pier is protected water. Get your free permit and keep the channels safe.',[action('patrol','Get deep-water permit'),action('patrol-info','Water safety and rescue')]),
 room('harbor-academy','Maritime Academy','Instructor Sofia Reed',680,-4590,65,50,'school','Learn water safety, earn your certificate, then practice steering through the navigation channel.',[action('academy','Academy lessons and helm simulator')]),
 room('tidefuel','Tidefuel','Andre Wells',120,-4590,48,38,'shop','Bring your vehicle close to the station before requesting a refill.',[action('fuel','Refuel nearby vehicle')]),
 room('harbor-clinic','Harbor Clinic','Nurse Amara James',-140,-4480,38,32,'clinic','If the sea or the road has worn you out, we can get you back on your feet.',[action('clinic','Receive treatment')]),
 room('boatworks','Anchor & Axle Boatworks','Mateo Silva',-1010,-4600,58,48,'workshop','Good repairs take control and patience. Pick the right tool, manage pressure, and keep the work cool.',[action('repair-shift','Work Precision Repair'),action('boat-service','Service moored boat')]),
 room('village-market','Harbor Village Market','Lena Park',860,-4890,42,37,'shop','Pick up supplies or change into a fresh outfit before heading down to the docks.',[action('wardrobe','Change outfit'),action('bait','Buy eight bait · $16')]),
 room('village-apartments','Harbor Village Apartments','Rosa Bennett',960,-4635,63,52,'home','Make a home by the coast. Residents can rest, recover and change their clothes.',[action('housing','Purchase residence'),action('rest','Rest at my Harbor residence'),action('wardrobe','Change outfit')]),
 room('dock-room','Harbor Dock Room','Darius Cole',-750,-5300,30,27,'workshop','The dock crews keep the seafood moving. Learn cold-chain dispatch at the market or operate the gantry crane at the cannery.',[action('dock-crane','Work Gantry Crane'),action('dispatch','Work Dockside Dispatch'),action('patrol-info','Water safety and rescue')]),
 room('harbor-cannery','Crownwater Cannery','Foreman Malik Grant',-945,-5050,72,51,'workshop','Our crane loads three different cargo pallets. Raise each load above the yard barrier and stop its swing before lowering into the marked delivery bay.',[action('dock-crane','Work Gantry Crane'),action('dispatch','Work Dockside Dispatch')]),
 room('marina-condos','Marina Condos','Avery Chen',1080,-5160,56,46,'home','Welcome to the marina residence desk. Buy a Harbor residence, rest when you own one, or change your clothes before a shift.',[action('housing','Purchase Harbor residence'),action('rest','Rest as a resident'),action('wardrobe','Change outfit')]),
 room('seaside-home-west','West Seaside Cottage','Noah Bennett',1025,-5160,33,30,'home','The port can be busy, but it is peaceful here. The village apartments have the residence deed and the Academy teaches safe navigation.',[action('patrol-info','Water safety guidance'),action('housing','Ask about Harbor residences')]),
 room('seaside-home-east','East Seaside Cottage','Cleo Marin',970,-5090,33,30,'home','I fish the East Pier after earning my permit. Bring your catch to Elias at the market and keep the harbor clean.',[action('sell','Sell catch through market desk'),action('patrol-info','Ask about protected waters')]),
]);
export const HARBOR_HOME_PRICE=180;
export function buyHarborHome(state){
 const f=state.fishing||(state.fishing={});
 if(f.harborHome===true)return {ok:false,reason:'owned'};
 if(!Number.isFinite(state.money)||state.money<HARBOR_HOME_PRICE)return {ok:false,reason:'money'};
 state.money-=HARBOR_HOME_PRICE;f.harborHome=true;return {ok:true};
}
export function restHarborHome(state){
 if(state.fishing?.harborHome!==true)return false;
 const s=state.stats;if(!s)return false;
 s.energy=100;s.hygiene=100;s.health=Math.min(100,(Number.isFinite(s.health)?s.health:100)+35);
 return true;
}
