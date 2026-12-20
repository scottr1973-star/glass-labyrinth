import assert from 'node:assert/strict';
import {createPrismCreatureForm,createFacetedSpireData} from '../index.mjs';
const rig={};let i=0;
const set=(name,position)=>rig[name]={index:i++,position};
set('Hips',[0,.59,0]);set('Spine',[0,.68,0]);set('Spine1',[0,.78,0]);set('Spine2',[0,.88,0]);set('Neck',[0,.95,0]);set('Head',[0,1.02,.006]);
for(const [side,x] of [['Left',1],['Right',-1]]){
 set(side+'Shoulder',[x*.105,.89,0]);set(side+'Arm',[x*.20,.88,0]);
 set(side+'ForeArm',[x*.29,.72,0]);set(side+'Hand',[x*.34,.58,0]);
 set(side+'UpLeg',[x*.095,.56,0]);set(side+'Leg',[x*.102,.32,0]);set(side+'Foot',[x*.106,.07,0]);set(side+'ToeBase',[x*.11,.015,.067]);
}
function testData(d){
 const n=d.positions.length/3;
 assert.equal(d.normals.length,n*3);assert.equal(d.colors.length,n*3);
 assert.equal(d.uvs.length,n*2);
 for(const a of [d.positions,d.normals,d.colors,d.uvs])assert.ok(a.every(Number.isFinite));
 assert.ok(d.indices.every(x=>x<n));
 for(let i=0;i<d.indices.length;i+=3){
  const [a,b,c]=d.indices.slice(i,i+3),p=d.positions.slice(a*3,a*3+3),q=d.positions.slice(b*3,b*3+3),r=d.positions.slice(c*3,c*3+3);
  const u=q.map((x,j)=>x-p[j]),v=r.map((x,j)=>x-p[j]),cross=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  assert.ok(Math.hypot(...cross)>1e-9,'degenerate triangle');
  const norm=[0,1,2].map(j=>d.normals[a*3+j]+d.normals[b*3+j]+d.normals[c*3+j]);
  assert.ok(cross.reduce((x,w,j)=>x+w*norm[j],0)>0,'inward winding');
 }
}
const form=createPrismCreatureForm(rig);testData(form);
for(let i=0;i<form.weights.length;i+=4)assert.ok(Math.abs(form.weights.slice(i,i+4).reduce((a,b)=>a+b,0)-1)<1e-5);
assert.ok(form.blink.some(x=>x!==0)&&form.jaw.some(x=>x!==0));
assert.ok(form.joints.every(x=>x<Object.keys(rig).length));
assert.notDeepEqual(createPrismCreatureForm(rig,{headScale:1.3,earScale:.6,tailScale:1.3}).positions,form.positions);
assert.throws(()=>createPrismCreatureForm(rig,{headScale:0}));
console.log('PASS separate anatomical surfaces, shoulder skin blending, morphs, normals, proportions');
const spire=createFacetedSpireData();testData(spire);assert.equal(spire.indices.length/3,112);
assert.throws(()=>createFacetedSpireData({sides:2}));assert.throws(()=>createFacetedSpireData({profile:[[0,1],[.4,1],[.3,1],[1,1]]}));
console.log('PASS crystal profile winding, faceted gradient, UVs and input validation');
