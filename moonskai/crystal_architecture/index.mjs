/** Moonskai faceted architectural solids. CPU geometry, no scene graph dependency. */
const TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const palette=(x,y,z)=>[x,y,z];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/Math.max(l,1e-8))};
/** Ring profiles are [height fraction, radius fraction]; geometry is centered on y. */
export function createFacetedSpireData({radius=.42,height=2.2,sides=8,profile=[[0,.64],[.07,.91],[.19,1],[.48,.83],[.73,.69],[.87,.42],[1,.012]],twist=.07,seed=1}={}){
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(height)||height<=0||!Number.isInteger(sides)||sides<5||sides>24||profile.length<2)throw Error('bad spire');
 if(profile.some(([y,r],i)=>!Number.isFinite(y)||!Number.isFinite(r)||r<=0||(i&&y<=profile[i-1][0]))||profile[0][0]!==0||profile.at(-1)[0]!==1)throw Error('invalid rings');
 const positions=[],normals=[],colors=[],uvs=[],indices=[];
 function point(j,k){const [y,r]=profile[j],a=k/sides*TAU+twist*Math.sin(y*Math.PI),d=radius*r*(1+.055*Math.sin((k%sides)*4.18+seed));return [d*Math.cos(a),(y-.5)*height,d*Math.sin(a)]}
 function tri(p,q,r,uvs3,cs){let n=unit(cross(sub(q,p),sub(r,p)));const i=positions.length/3;positions.push(...p,...q,...r);normals.push(...n,...n,...n);colors.push(...cs.flat());uvs.push(...uvs3.flat());indices.push(i,i+1,i+2)}
 function col(j,k){const y=profile[j][0],v=clamp(.65+y*.31+.12*Math.sin(k*2.8+seed),.34,1);return palette(v*.83+y*.11,v*.94,v)}
 for(let j=0;j<profile.length-1;j++)for(let k=0;k<sides;k++){
  const a=point(j,k),b=point(j,k+1),c=point(j+1,k),d=point(j+1,k+1);
  const uv=(j,k)=>[k/sides,profile[j][0]];
  tri(a,c,b,[uv(j,k),uv(j+1,k),uv(j,k+1)],[col(j,k),col(j+1,k),col(j,k)]);
  tri(b,c,d,[uv(j,k+1),uv(j+1,k),uv(j+1,k+1)],[col(j,k),col(j+1,k),col(j+1,k)]);
 }
 for(const j of [0,profile.length-1])for(let k=0;k<sides;k++){
  const o=[0,(profile[j][0]-.5)*height,0],a=point(j,k),b=point(j,k+1);
  const uv=x=>[.5+x[0]/(2*radius),.5+x[2]/(2*radius)];
  if(j===0)tri(o,a,b,[uv(o),uv(a),uv(b)],[col(j,k),col(j,k),col(j,k)]);
  else tri(o,b,a,[uv(o),uv(b),uv(a)],[col(j,k),col(j,k),col(j,k)]);
 }
 return {positions:new Float32Array(positions),normals:new Float32Array(normals),colors:new Float32Array(colors),uvs:new Float32Array(uvs),indices:new Uint32Array(indices)};
}
export function createFacetedSpireGeometry(T,options={}){
 const d=createFacetedSpireData(options),g=new T.BufferGeometry();
 for(const [name,data,size] of [['position',d.positions,3],['normal',d.normals,3],['color',d.colors,3],['uv',d.uvs,2]])g.setAttribute(name,new T.BufferAttribute(data,size));
 g.setIndex(new T.BufferAttribute(d.indices,1));g.computeBoundingSphere();return g;
}
/** A virtual cathedral skyline, three batches regardless of tower count. */
export function createPrismaticSkyline(T,{count=16,radius=68,floorY=-6,seed=62}={}){
 count=Math.max(1,Math.min(40,Math.floor(count)));
 const root=new T.Group();root.name='Prismatic skyline';root.userData.mskNoCollision=true;
 const bodyGeo=createFacetedSpireGeometry(T,{radius:1,height:1,sides:8,twist:0,profile:[[0,.83],[.04,1],[.10,.85],[.56,.76],[.60,.87],[.65,.71],[.79,.64],[.91,.35],[1,.018]]});
 const trimGeo=new T.TorusGeometry(1,.044,5,24),windowGeo=new T.BoxGeometry(.19,.18,.022);
 const body=new T.InstancedMesh(bodyGeo,new T.MeshPhysicalMaterial({color:0xc6dcfa,vertexColors:true,roughness:.28,metalness:.28,clearcoat:.8,clearcoatRoughness:.16}),count);
 const ribs=new T.InstancedMesh(trimGeo,new T.MeshStandardMaterial({color:0xd3a65a,metalness:.75,roughness:.29}),count*4);
 const panes=new T.InstancedMesh(windowGeo,new T.MeshStandardMaterial({color:0xffffff,emissive:0x657cd8,emissiveIntensity:.34,roughness:.24,metalness:.25}),count*8*3);
 const o=new T.Object3D(),color=new T.Color(),colors=[0x8cefff,0xe2b8ff,0xf9d199,0x82f1d0,0xa5a7ff];
 let ir=0,iw=0;
 function set(m,i,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.rotation.set(rx,ry,rz);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
 for(let i=0;i<count;i++){
  const a=i/count*TAU+.055*Math.sin(i*1.8+seed),r=radius+3.1*Math.sin(i*3.4+seed),x=Math.cos(a)*r,z=Math.sin(a)*r,w=1.7+.75*(1+Math.sin(i*4.2))/2,h=15+13*(1+Math.sin(i*2.8+seed))/2;
  set(body,i,x,floorY+h/2,z,w,h,w);body.setColorAt(i,color.setHex(colors[i%colors.length]));
  for(const [f,rr] of [[.045,1],[.105,.85],[.605,.87],[.657,.71]])set(ribs,ir++,x,floorY+f*h,z,w*rr,w*rr,w*rr,Math.PI/2);
  for(let band=0;band<3;band++){const f=.18+band*.14,rr=w*(.85-(f-.10)*.09/.46);
   for(let k=0;k<8;k++){const ang=(k+.5)*TAU/8,a=k*TAU/8,b=(k+1)*TAU/8,r0=rr*(1+.055*Math.sin(k*4.18+1)),r1=rr*(1+.055*Math.sin(((k+1)%8)*4.18+1));
    const mx=(Math.cos(a)*r0+Math.cos(b)*r1)/2+.025*Math.cos(ang),mz=(Math.sin(a)*r0+Math.sin(b)*r1)/2+.025*Math.sin(ang);
    set(panes,iw,x+mx,floorY+h*f,z+mz,w,h*.34,w,0,Math.PI/2-ang);
    panes.setColorAt(iw++,color.setHex(colors[(i+k+band)%colors.length]));
   }
  }
 }
 for(const mesh of [body,ribs,panes]){mesh.userData.mskNoCollision=true;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;root.add(mesh)}
 return {root,dispose(){root.removeFromParent();for(const m of [body,ribs,panes]){m.geometry.dispose();m.material.dispose();m.dispose?.()}}};
}
