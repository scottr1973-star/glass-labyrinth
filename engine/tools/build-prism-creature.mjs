/** Offline GLB construction using an existing translation-only bind rig.
 * Preserves skeletal matrices, names and animation channels, replaces only
 * presentation geometry. No Blender, Three.js, image or npm dependency.
 */
import {readFileSync,writeFileSync} from 'node:fs';
import {createPrismCreatureForm} from '../engines/character_forms/index.mjs';
import {auditCharacterGlb} from '../engines/character_audit/index.mjs';
const [source,dest]=process.argv.slice(2);
if(!source||!dest||source===dest)throw Error('usage: build-prism-creature.mjs source.glb distinct-output.glb');
const input=readFileSync(source),jl=input.readUInt32LE(12),doc=JSON.parse(input.subarray(20,20+jl)),original=input.subarray(28+jl);
if(doc.skins?.length!==1||doc.meshes?.length!==1||doc.buffers?.length!==1)throw Error('single skin/mesh/buffer expected');
if(doc.nodes.some(n=>n.matrix||n.rotation||n.scale))throw Error('unsupported bind transforms');
const parents=new Map();doc.nodes.forEach((n,i)=>n.children?.forEach(k=>parents.set(k,i)));
const world=i=>{const p=doc.nodes[i].translation||[0,0,0];return parents.has(i)?world(parents.get(i)).map((x,k)=>x+p[k]):p.slice()};
const skin=doc.skins[0],rig=Object.fromEntries(skin.joints.map((node,index)=>[doc.nodes[node].name,{index,position:world(node)}]));
const form=createPrismCreatureForm(rig);
const oldA=doc.accessors,oldV=doc.bufferViews;
doc.accessors=[];doc.bufferViews=[];let length=0;const parts=[],aMap=new Map(),vMap=new Map();
function putView(bytes,target){const fill=(4-length%4)%4;if(fill){parts.push(Buffer.alloc(fill));length+=fill}
 const i=doc.bufferViews.length,v={buffer:0,byteOffset:length,byteLength:bytes.length};if(target)v.target=target;
 doc.bufferViews.push(v);parts.push(bytes);length+=bytes.length;return i;
}
function copyAccessor(i){if(aMap.has(i))return aMap.get(i);const a={...oldA[i]};if(a.sparse)throw Error('sparse accessor unsupported');
 if(!vMap.has(a.bufferView)){const v=oldV[a.bufferView],j=putView(original.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),v.target);if(v.byteStride)doc.bufferViews[j].byteStride=v.byteStride;vMap.set(a.bufferView,j)}
 a.bufferView=vMap.get(a.bufferView);const n=doc.accessors.length;doc.accessors.push(a);aMap.set(i,n);return n;
}
skin.inverseBindMatrices=copyAccessor(skin.inverseBindMatrices);
for(const a of doc.animations||[])for(const s of a.samplers){s.input=copyAccessor(s.input);s.output=copyAccessor(s.output)}
function accessor(data,type,n,componentType,target,bounds=false){
 const bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength),v=putView(bytes,target),a={bufferView:v,componentType,count:data.length/n,type};
 if(bounds){a.min=Array(n).fill(Infinity);a.max=Array(n).fill(-Infinity);for(let i=0;i<data.length;i++){a.min[i%n]=Math.min(a.min[i%n],data[i]);a.max[i%n]=Math.max(a.max[i%n],data[i])}}
 doc.accessors.push(a);return doc.accessors.length-1;
}
const F=(data,type,n,bounds=false)=>accessor(data,type,n,5126,34962,bounds);
const prim={attributes:{POSITION:F(form.positions,'VEC3',3,true),NORMAL:F(form.normals,'VEC3',3),TEXCOORD_0:F(form.uvs,'VEC2',2),COLOR_0:F(form.colors,'VEC3',3),JOINTS_0:accessor(form.joints,'VEC4',4,5123,34962),WEIGHTS_0:F(form.weights,'VEC4',4)},indices:accessor(form.indices,'SCALAR',1,5125,34963),material:0,targets:[{POSITION:F(form.blink,'VEC3',3,true)},{POSITION:F(form.jaw,'VEC3',3,true)}]};
doc.meshes=[{name:'Moonskai prism creature form',weights:[0,0],extras:{targetNames:['Blink','Talk_Jaw']},primitives:[prim]}];
doc.materials=[{name:'Painted prism material',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:.05,roughnessFactor:.48}}];
delete doc.textures;delete doc.images;delete doc.samplers;delete doc.extensionsUsed;delete doc.extensionsRequired;
doc.asset={...doc.asset,generator:'Moonskai Character Forms R01'};
const pad=(4-length%4)%4;if(pad){parts.push(Buffer.alloc(pad));length+=pad}
doc.buffers=[{byteLength:length}];
const raw=Buffer.from(JSON.stringify(doc)),jsonBuf=Buffer.alloc(Math.ceil(raw.length/4)*4,32);raw.copy(jsonBuf);
const head=Buffer.alloc(20);head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(28+jsonBuf.length+length,8);head.writeUInt32LE(jsonBuf.length,12);head.write('JSON',16);const bh=Buffer.alloc(8);bh.writeUInt32LE(length);bh.write('BIN\0',4);
const out=Buffer.concat([head,jsonBuf,bh,...parts]);
const report=auditCharacterGlb(out);if(!report.qualified)throw Error(JSON.stringify(report));
writeFileSync(dest,out);console.log(JSON.stringify({dest,bytes:out.length,vertices:report.vertices,triangles:report.triangles,clips:report.clips,qualified:report.qualified}));
