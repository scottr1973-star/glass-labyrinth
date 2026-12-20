/**
 * Moonskai Character Forms — bind-space, renderer-neutral skinned surface kit.
 * Separate sculptural regions, explicit skin weights, color fields and morphs.
 * A form describes shape independently of the animation skeleton or renderer.
 */
const PI=Math.PI,TAU=2*PI;
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const norm=a=>{const l=Math.hypot(...a);if(l<1e-8)throw Error('zero direction');return mul(a,1/l)};
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
function lin(x){return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}
export function formColor(hex){return [16,8,0].map(s=>lin(((hex>>s)&255)/255))}
export function createCharacterSurfaceBuilder(){
 const positions=[],normals=[],uvs=[],colors=[],joints=[],weights=[],indices=[],blink=[],jaw=[];
 function vertex(p,n,uv,c,bones,morph={}){
   if(!p.every(Number.isFinite)||!n.every(Number.isFinite))throw Error('nonfinite surface');
   const total=bones.reduce((a,b)=>a+b[1],0);if(total<=0||bones.length>4)throw Error('bad skin weights');
   const i=positions.length/3;positions.push(...p);normals.push(...norm(n));uvs.push(...uv);
   colors.push(...c.map(x=>Math.max(0,Math.min(1,x))));
   for(let k=0;k<4;k++){joints.push(bones[k]?.[0]??0);weights.push((bones[k]?.[1]??0)/total)}
   blink.push(...(morph.blink??[0,0,0]));jaw.push(...(morph.jaw??[0,0,0]));return i;
 }
 function tri(a,b,c){indices.push(a,b,c)}
 // Ellipsoid with distinct north/south cap fans (noncollapsed UVs).
 function ellipsoid({center,radii,bone,color,segments=16,rings=10,tilt=0,morph}){
   const rot=p=>[p[0]*Math.cos(tilt)-p[1]*Math.sin(tilt),p[0]*Math.sin(tilt)+p[1]*Math.cos(tilt),p[2]];
   const start=positions.length/3;
   function emit(v,u){const a=u*TAU,b=v*PI;
     const d=[Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a)];
     const p=add(center,rot(d.map((x,i)=>x*radii[i]))),n=rot(d.map((x,i)=>x/radii[i]));
     return vertex(p,n,[u,v],typeof color==='function'?color(d,p):color,[[bone,1]],morph?.(p)??{});
   }
   for(let r=1;r<rings;r++)for(let k=0;k<=segments;k++)emit(r/rings,k/segments);
   for(let r=0;r<rings-2;r++)for(let k=0;k<segments;k++){
     const a=start+r*(segments+1)+k,b=a+segments+1;
     tri(a,b,a+1);tri(a+1,b,b+1);
   }
   for(let k=0;k<segments;k++){
     const top=emit(0,(k+.5)/segments),bottom=emit(1,(k+.5)/segments);
     tri(top,start+k,start+k+1);
     const a=start+(rings-2)*(segments+1)+k;tri(bottom,a+1,a);
   }
 }
 // Cross sections along a path. Radius and joint influence vary continuously.
 function sweep(sections,{segments=16,color}){
   const start=positions.length/3;let previousRight=null;
   for(let i=0;i<sections.length;i++){
     const s=sections[i],a=sections[Math.max(0,i-1)],b=sections[Math.min(sections.length-1,i+1)];
     const axis=norm(sub(b.p,a.p));
     const projected=previousRight?sub(previousRight,mul(axis,dot(previousRight,axis))):null;
     const right=projected&&Math.hypot(...projected)>.01?norm(projected):norm(cross(axis,Math.abs(axis[2])>.92?[0,1,0]:[0,0,1]));
     const forward=norm(cross(right,axis));previousRight=right;
     const ds=Math.max(1e-5,Math.hypot(...sub(b.p,a.p))),slopeX=(b.rx-a.rx)/ds,slopeZ=(b.rz-a.rz)/ds;
     for(let k=0;k<=segments;k++){
       const theta=k/segments*TAU,c=Math.cos(theta),sn=Math.sin(theta);
       const p=add(s.p,add(mul(right,c*s.rx),mul(forward,sn*s.rz)));
       const n=add(add(mul(right,c/Math.max(.001,s.rx)),mul(forward,sn/Math.max(.001,s.rz))),mul(axis,-(slopeX*c*c/Math.max(.001,s.rx)+slopeZ*sn*sn/Math.max(.001,s.rz))));
       vertex(p,n,[k/segments,i/(sections.length-1)],typeof color==='function'?color(i,k,s,p,c,sn):color,s.bones);
     }
   }
   for(let i=0;i<sections.length-1;i++)for(let k=0;k<segments;k++){
     const a=start+i*(segments+1)+k,b=a+segments+1;tri(a,b,a+1);tri(a+1,b,b+1);
   }
   // Closed end caps, own discs with 2-D UVs.
   for(const end of [0,sections.length-1]){
     const s=sections[end],axis=norm(sub(sections[Math.min(end+1,sections.length-1)].p,sections[Math.max(0,end-1)].p)),normal=mul(axis,end===0?-1:1);
     const col=typeof color==='function'?color(end,0,s,s.p,1,0):color,center=vertex(s.p,normal,[.5,.5],col,s.bones);
     const base=positions.length/3;
     for(let k=0;k<segments;k++){const q=start+end*(segments+1)+k;vertex(positions.slice(q*3,q*3+3),normal,[.5+.48*Math.cos(k/segments*TAU),.5+.48*Math.sin(k/segments*TAU)],col,s.bones)}
     for(let k=0;k<segments;k++){const a=base+k,b=base+(k+1)%segments;if(end===0)tri(center,a,b);else tri(center,b,a)}
   }
 }
 function finish(){return {positions:new Float32Array(positions),normals:new Float32Array(normals),uvs:new Float32Array(uvs),colors:new Float32Array(colors),joints:new Uint16Array(joints),weights:new Float32Array(weights),indices:new Uint32Array(indices),blink:new Float32Array(blink),jaw:new Float32Array(jaw)}}
 return {ellipsoid,sweep,finish};
}
/** Original prism gecko / fantasy biped form; parameters are normalized to bind dimensions. */
export function createPrismCreatureForm(rig,{palette={},headScale=1,earScale=1,tailScale=1,bodyWidth=1}={}){
 for(const x of [headScale,earScale,tailScale,bodyWidth])if(!Number.isFinite(x)||x<.35||x>1.8)throw Error('form proportion out of range');
 const b=createCharacterSurfaceBuilder(),get=n=>{const x=rig[n];if(!x)throw Error('missing joint '+n);return x};
 const P=n=>get(n).position,J=n=>get(n).index;
 const H=P('Hips')[1],head=P('Head'),height=head[1]+H*.24,unit=height/1.15;
 const C={skin:0x4c91b8,skinLight:0x80ccd1,skinDark:0x3a4885,vest:0x267d74,vestDark:0x194d59,gold:0xbf9955,crystal:0x71f8e9,iris:0xe9ad43,black:0x161b31,white:0xf0fff7,...palette};
 const c=k=>formColor(C[k]);
 const skin=(d)=>mix(c('skin'),d[2]>.25?c('skinLight'):c('skinDark'),.3+.38*Math.abs(d[0]));
 const sec=(p,rx,rz,bones)=>({p,rx:rx*unit,rz:rz*unit,bones:bones.map(([n,w])=>[J(n),w])});
 const q=(n,x,y,z)=>add(P(n),[x*unit,y*unit,z*unit]);
 const ell=(center,radii,bone,color,opt={})=>b.ellipsoid({center,radii:radii.map(x=>x*unit),bone:J(bone),color,...opt});
 // A contoured tunic with actual shoulders rather than one broad proxy cylinder.
 b.sweep([
  sec(q('Hips',0,-.10,0),.10*bodyWidth,.075,[['Hips',1]]),
  sec(q('Hips',0,-.085,0),.143*bodyWidth,.097,[['Hips',1]]),
  sec(q('Hips',0,-.058,0),.145*bodyWidth,.098,[['Hips',1]]),
  sec(q('Hips',0,-.03,0),.144*bodyWidth,.098,[['Hips',1]]),
  sec(q('Spine',0,.015,0),.125*bodyWidth,.095,[['Hips',.35],['Spine',.65]]),
  sec(q('Spine1',0,.02,0),.156*bodyWidth,.091,[['Spine',.35],['Spine1',.65]]),
  sec(q('Spine2',0,-.015,0),.177*bodyWidth,.082,[['Spine1',.25],['Spine2',.75]]),
  sec(q('Spine2',0,.035,0),.134*bodyWidth,.071,[['Spine2',1]]),
  sec(q('Neck',0,.012,0),.066,.058,[['Spine2',.35],['Neck',.65]])
 ],{segments:24,color:(i,k,s,p,co,sn)=>i===1||i===2||i===8?c('gold'):mix(c('vest'),c('vestDark'),.15+.25*Math.abs(co))});
 // Arms follow the shoulder, elbow and wrist bind frames; soft shoulder roll
 // distributes influence from chest to collar to upper arm.
 for(const side of ['Left','Right']){
  const sign=side==='Left'?1:-1,should=side+'Shoulder',arm=side+'Arm',fore=side+'ForeArm',hand=side+'Hand';
  const a=P(arm),e=P(fore),w=P(hand);
  b.sweep([
    sec(mix(P(should),a,.22),.055,.055,[['Spine2',.6],[should,.4]]),
    sec(mix(P(should),a,.75),.060,.057,[[should,.58],[arm,.42]]),
    sec(mix(a,e,.13),.058,.053,[[should,.20],[arm,.80]]),
    sec(mix(a,e,.62),.045,.047,[[arm,1]]),
    sec(e,.043,.044,[[arm,.47],[fore,.53]]),
    sec(mix(e,w,.55),.035,.039,[[fore,1]]),
    sec(w,.031,.033,[[fore,.3],[hand,.7]])
  ],{segments:18,color:(i,k,s,p,co)=>i<=1?mix(c('vest'),c('vestDark'),i===1?.12:.05):mix(c('skin'),c('skinDark'),.2*Math.abs(co))});
  ell(q(hand,sign*.011,-.027,.003),[.041,.060,.035],hand,skin,{segments:14,rings:8,tilt:sign*.26});
  for(let f=0;f<3;f++)ell(q(hand,sign*(.031-.013*f),-.065+.006*f,.012),[.013,.029,.015],hand,skin,{segments:10,rings:6,tilt:sign*.22});
  const thigh=side+'UpLeg',shin=side+'Leg',foot=side+'Foot',toe=side+'ToeBase';
  b.sweep([
   sec(q(thigh,0,.015,0),.078,.083,[['Hips',.5],[thigh,.5]]),
   sec(mix(P(thigh),P(shin),.25),.074,.074,[[thigh,1]]),
   sec(P(shin),.054,.052,[[thigh,.5],[shin,.5]]),
   sec(mix(P(shin),P(foot),.55),.049,.047,[[shin,1]]),
   sec(q(foot,0,.03,0),.047,.044,[[shin,.4],[foot,.6]])
  ],{segments:18,color:(i,k,s,p,co)=>mix(c('skin'),c('skinDark'),.2+.2*Math.abs(co))});
  ell(q(foot,0,-.017,.036),[.073,.052,.104],foot,skin,{segments:16,rings:8});
  for(let f=-1;f<=1;f++)ell(q(toe,f*.031,.006,.028),[.027,.027,.034],toe,skin,{segments:10,rings:6});
 }
 ell(q('Neck',0,.003,0),[.066,.067,.059],'Neck',skin);
 // Large expressive head: sculpture, not a miniature illustration.
 const hc=add(head,[0,.055*unit,.028*unit]),hs=headScale;
 ell(hc,[.132*hs,.139*hs,.107*hs],'Head',skin,{segments:24,rings:16});
 ell(add(hc,[0,-.057*unit,.095*unit]),[.089*hs,.051*hs,.063*hs],'Head',skin,{segments:20,rings:10,morph:p=>({jaw:[0,-.013*unit*smooth((hc[1]-p[1])/(.11*unit)),0]})});
 ell(add(hc,[0,-.038*unit,.145*unit]),[.026,.016,.017],'Head',c('skinDark'),{segments:14,rings:8});
 for(const sign of [-1,1])b.sweep(Array.from({length:6},(_,i)=>{const t=i/5;return sec(add(hc,[sign*.048*t*unit,(-.087+.018*t*t)*unit,(.139-.017*t*t)*unit]),.0035,.0035,[['Head',1]])}),{segments:8,color:c('skinDark')});
 for(const side of [-1,1]){
  const pos=add(hc,[side*.073*hs*unit,.015*unit,.082*hs*unit]);
  const eyeMorph=p=>({blink:[0,(pos[1]-p[1])*.93,0]});
  ell(pos,[.049*hs,.068*hs,.028*hs],'Head',c('black'),{segments:20,rings:12,morph:eyeMorph,tilt:side*-.20});
  ell(add(pos,[0,0,.023*unit]),[.039*hs,.056*hs,.014],'Head',c('iris'),{segments:18,rings:10,morph:eyeMorph,tilt:side*-.20});
  ell(add(pos,[0,.001*unit,.034*unit]),[.019*hs,.042*hs,.011],'Head',c('black'),{segments:16,rings:10,morph:eyeMorph});
  ell(add(pos,[-.011*unit,.023*unit,.043*unit]),[.010,.014,.006],'Head',c('white'),{segments:10,rings:6,morph:eyeMorph});
  // Ears are tapered, separately sculpted forms, colored inside.
  const earBase=add(hc,[side*.097*unit,.073*unit,-.027*unit]);
  b.sweep([
   sec(earBase,.050,.029,[['Head',1]]),
   sec(add(earBase,[side*.039*unit,.078*earScale*unit,0]),.045,.021,[['Head',1]]),
   sec(add(earBase,[side*.065*unit,.157*earScale*unit,-.014*unit]),.009,.009,[['Head',1]])
  ],{segments:14,color:(i,k,s,p,co,sn)=>sn>.1?c('skinLight'):c('skinDark')});
 }
 // Prismatic forehead gem and vest clasp: separate authored geometry.
 ell(add(hc,[0,.092*unit,.091*unit]),[.023,.048,.018],'Head',c('crystal'),{segments:6,rings:4});
 ell(q('Spine1',0,.035,.095),[.027,.036,.014],'Spine1',c('crystal'),{segments:8,rings:6});
 // A gently curled gecko tail follows the hips, without inventing animated joints.
 const tailRoot=q('Hips',0,-.035,-.065);
 b.sweep(Array.from({length:11},(_,i)=>{const t=i/10;return sec(add(tailRoot,[.12*Math.sin(t*2.2)*tailScale*unit,-.18*Math.sin(t*PI)*unit,-.53*t*tailScale*unit]),(.075*(1-t)+.009),(.068*(1-t)+.008),[['Hips',1]])}),{segments:18,color:(i,k,s,p,co)=>mix(c('skin'),c('skinDark'),.30+.22*Math.sin(i*.9)+.14*Math.abs(co))});
 return b.finish();
}
