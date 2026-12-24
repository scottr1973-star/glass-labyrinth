/** Target-relative eye attention, repeatable blink timing and audio-clock
 * expression tracks. No renderer imports; character adapters consume weights.
 */
const finite=Number.isFinite,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const SIDES=['Right','Left'],DIRS=['X_Pos','X_Neg','Y_Pos','Y_Neg'];
export const GAZE_TARGET_NAMES=Object.freeze(SIDES.flatMap(side=>DIRS.map(d=>'Gaze_'+side+'_'+d)));
function vec3(v,label='target'){if(!Array.isArray(v)||v.length!==3||!v.every(finite))throw TypeError('Invalid '+label);return v.slice()}
function axes(v){if(!Array.isArray(v)||v.length!==2||!v.every(finite))throw TypeError('Invalid gaze axes');const x=clamp(v[0],-1,1),y=clamp(v[1],-1,1),m=Math.max(1,Math.hypot(x,y));return [x/m,y/m]}
function stateProfile(p={}){
 const eyes=p.eyes??{Right:[-.065,.075,.13],Left:[.065,.075,.13]};
 const origins=Object.fromEntries(SIDES.map(s=>[s,vec3(eyes[s],s+' eye origin')]));
 const maxYaw=p.maxYaw??.42,maxPitch=p.maxPitch??.30,response=p.response??16;
 if(![maxYaw,maxPitch,response].every(finite)||maxYaw<=0||maxYaw>Math.PI/2||maxPitch<=0||maxPitch>Math.PI/2||response<=0)throw RangeError('Invalid gaze response profile');
 return {origins,maxYaw,maxPitch,response};
}
function resolvePrepared(point,p){
 if(point===null)return {Right:[0,0],Left:[0,0]};
 const v=vec3(point);
 return Object.fromEntries(SIDES.map(side=>{
  const [x,y,z]=v.map((c,i)=>c-p.origins[side][i]);
  // Targets behind the head should first be addressed by the NPC body
  // turn/interaction system; do not wrap the eyes through 180 degrees.
  if(z<.025)return [side,[0,0]];
  const horiz=Math.atan2(x,z)/p.maxYaw,vert=Math.atan2(y,Math.hypot(x,z))/p.maxPitch;
  return [side,axes([horiz,vert])];
 }));
}
export function resolveCharacterGaze(point,profile={}){return resolvePrepared(point,stateProfile(profile))}
export function createNpcGazeState(profile={}){
 const p=stateProfile(profile),close=profile.closeSeconds??.078,hold=profile.holdSeconds??.034,open=profile.openSeconds??.125;
 const interval=profile.blinkInterval??[2.4,5.6],initial=profile.initialBlinkDelay;
 if(![close,hold,open].every(finite)||close<=0||hold<0||open<=0||!Array.isArray(interval)||interval.length!==2||!interval.every(finite)||interval[0]<=0||interval[1]<interval[0]||initial!==undefined&&(!finite(initial)||initial<0))throw RangeError('Invalid blink profile');
 const startSeed=((Number.isInteger(profile.seed)?profile.seed:0x4d534b47)>>>0)||1;let seed=startSeed;
 const random=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
 const delay=()=>interval[0]+random()*(interval[1]-interval[0]);
 let time=0,next=initial??delay(),point=null,current={Right:[0,0],Left:[0,0]},blink=0;
 const total=close+hold+open;
 function read(){return {Right:current.Right.slice(),Left:current.Left.slice(),blink,time}}
 return {setTarget(v){point=v===null?null:vec3(v);},forceBlink(){next=time;},update(dt){
  if(!finite(dt)||dt<0)throw RangeError('Invalid gaze delta time');
  // Pause/tab-resume cannot skip minutes of expression events in one frame.
  const step=Math.min(dt,.25);time+=step;
  const desired=resolvePrepared(point,p);
  const alpha=1-Math.exp(-p.response*step);
  for(const side of SIDES)current[side]=axes(current[side].map((v,i)=>v+(desired[side][i]-v)*alpha));
  while(time>=next+total)next+=total+delay();
  const t=time-next;
  blink=t<0?0:t<close?smooth(t/close):t<close+hold?1:1-smooth((t-close-hold)/open);
  return read();
 },state:read,reset(){seed=startSeed;current={Right:[0,0],Left:[0,0]};point=null;blink=0;time=0;next=initial??delay();}};
}
export function bindCharacterGaze(root,{seed}={}){
 if(typeof root?.traverse!=='function')throw TypeError('Expected scene traversal');
 let owner=null,head=null;const blinkNodes=[];
 root.traverse(n=>{
   if(n.userData?.moonskaiGaze){if(owner)throw Error('Multiple ocular profiles in one character');owner=n;}
   if(n.morphTargetDictionary?.Blink!==undefined)blinkNodes.push(n);
 });
 if(!owner)return null;
 const cfg=owner.userData.moonskaiGaze;
 if(cfg.version!==1)throw Error('Unsupported ocular profile version');
 const mesh=owner.morphTargetDictionary?owner:null;
 if(!mesh||!mesh.morphTargetInfluences||!GAZE_TARGET_NAMES.every(n=>Number.isInteger(mesh.morphTargetDictionary[n])&&mesh.morphTargetDictionary[n]>=0&&mesh.morphTargetDictionary[n]<mesh.morphTargetInfluences.length)||new Set(GAZE_TARGET_NAMES.map(n=>mesh.morphTargetDictionary[n])).size!==GAZE_TARGET_NAMES.length)throw Error('Incomplete ocular target contract');
 root.traverse(n=>{if(n.name===cfg.head&&!head)head=n;});
 const state=createNpcGazeState({...cfg,seed});
 function applyAxes(value){
   const validated=Object.fromEntries(SIDES.map(side=>[side,axes(value[side])]));
   for(const side of SIDES){
     const [x,y]=validated[side];const vals=[Math.max(x,0),Math.max(-x,0),Math.max(y,0),Math.max(-y,0)];
     DIRS.forEach((d,i)=>{mesh.morphTargetInfluences[mesh.morphTargetDictionary['Gaze_'+side+'_'+d]]=vals[i]});
   }
 }
 function applyBlink(v){if(!finite(v))throw TypeError('Invalid blink weight');v=clamp(v,0,1);
   for(const n of blinkNodes)n.morphTargetInfluences[n.morphTargetDictionary.Blink]=v;
 }
 return Object.freeze({head,profile:cfg,setTarget:state.setTarget,forceBlink:state.forceBlink,
   update(dt,{blink=true}={}){const v=state.update(dt);applyAxes(v);if(blink)applyBlink(v.blink);return v},
   applyAxes,applyBlink,state:state.state,setDetailEnabled(enabled){owner.visible=Boolean(enabled);},reset(){state.reset();applyAxes(state.state());applyBlink(0)}});
}
/** Openness cues use recorded audio playback time, not wall-clock or a TTS estimate.
 * Cues are [seconds, aperture 0..1]. This is an amplitude/jaw track, not visemes.
 */
export function createDialogueExpressionTrack(input){
 const cues=Array.isArray(input)?input:input?.format==='moonskai.dialogue-expression.v1'?input.cues:null;
 if(!Array.isArray(cues)||cues.length<2||cues.length>100000)throw TypeError('Invalid dialogue cue track');
 let previous=-1;
 const data=cues.map(c=>{
  if(!Array.isArray(c)||c.length!==2||!c.every(finite)||c[0]<0||c[0]<=previous||c[1]<0||c[1]>1)throw RangeError('Invalid or unordered dialogue cue');
  previous=c[0];return c.slice();
 });
 const duration=data.at(-1)[0];
 return Object.freeze({duration,sample(t){
  if(!finite(t))throw TypeError('Invalid audio playback time');
  if(t<data[0][0]||t>duration)return 0;
  let lo=0,hi=data.length-1;
  while(hi-lo>1){const m=(lo+hi)>>1;if(data[m][0]<=t)lo=m;else hi=m;}
  const a=data[lo],b=data[hi];return a[1]+(b[1]-a[1])*clamp((t-a[0])/(b[0]-a[0]),0,1);
 }});
}

/** Hysteretic proximity gate. Distances use the caller's world units.
 * It only returns a policy decision; the adapter toggles the ocular mesh.
 */
export function createOcularLodPolicy({near=8,far=11,initial=true}={}){
 if(![near,far].every(finite)||near<0||far<=near)throw RangeError('Invalid ocular LOD thresholds');
 let enabled=Boolean(initial);
 return Object.freeze({setEnabled(v){enabled=Boolean(v);},update(distance){if(!finite(distance)||distance<0)throw RangeError('Invalid camera distance');
   enabled=enabled?distance<=far:distance<=near;return enabled;},get enabled(){return enabled}});
}
