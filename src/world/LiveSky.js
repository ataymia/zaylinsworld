import * as THREE from 'three';
// A camera-following sky is independent of the map origin and view distance.
// The former origin-centered dome could disappear in the large world.
export function createLiveSky(){
 const uniforms={sunDir:{value:new THREE.Vector3(0,1,0)},daylight:{value:1},twilight:{value:0},clock:{value:0}};
 const material=new THREE.ShaderMaterial({
 uniforms,side:THREE.BackSide,depthWrite:false,depthTest:true,fog:false,toneMapped:false,
 vertexShader:`varying vec3 vDirection;void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,
 fragmentShader:`varying vec3 vDirection;uniform vec3 sunDir;uniform float daylight,twilight,clock;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 void main(){
 vec3 d=normalize(vDirection);float h=clamp(d.y,0.,1.);
 vec3 low=mix(vec3(.065,.09,.16),vec3(.73,.86,.98),daylight);
 vec3 high=mix(vec3(.008,.018,.07),vec3(.15,.43,.78),daylight);
 vec3 col=mix(low,high,pow(h,.56));
 col=mix(col,vec3(.99,.46,.24),twilight*pow(1.-h,3.)*.75);
 float sd=max(dot(d,sunDir),0.);col+=vec3(1.,.67,.32)*pow(sd,44.)*daylight*.19;
 col=mix(col,vec3(1.,.95,.74),smoothstep(.9994,.9998,sd)*daylight);
 vec3 moon=normalize(vec3(-sunDir.x,max(.26,-sunDir.y),-sunDir.z));float md=max(dot(d,moon),0.);
 col+=vec3(.45,.55,.85)*smoothstep(.9992,.9997,md)*(1.-daylight);
 vec2 starUV=vec2(atan(d.z,d.x),asin(clamp(d.y,-1.,1.)))*180.;
 vec2 cell=floor(starUV);float stars=step(.993,hash(cell))*(1.-smoothstep(.02,.20,length(fract(starUV)-.5)));
 col+=stars*(1.-daylight)*smoothstep(.02,.2,h)*.85;
 if(d.y>.025){
 vec2 uv=d.xz/(d.y+.23)*3.2+vec2(clock*.005,clock*.002);
 float n=noise(uv)*.58+noise(uv*2.1)*.28+noise(uv*4.2)*.14;
 float c=smoothstep(.54,.76,n)*smoothstep(.03,.18,h);
 col=mix(col,mix(vec3(.13,.17,.25),vec3(.97,.98,1.),daylight),c*.83);
 }
 gl_FragColor=vec4(col,1.);
 }`
 });
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(60,36,20),material);mesh.name='ZW_LiveSky';mesh.frustumCulled=false;mesh.renderOrder=-1000;
 return {mesh,update(camera,sun,time,elevation,midnight=false){
  mesh.position.copy(camera.position);uniforms.sunDir.value.copy(sun);
  uniforms.daylight.value=midnight?0:THREE.MathUtils.smoothstep(elevation,-9,10);
  uniforms.twilight.value=midnight?0:Math.max(0,1-Math.abs(elevation)/17);
  uniforms.clock.value=time;
 }};
}
