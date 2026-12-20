import assert from 'node:assert/strict';
import * as T from 'three';
import {createReflectorStation,createDreamGarden,createPrismaticSkyline,createFacetedSpireGeometry} from '../index.mjs';
const scene=new T.Scene();
const stations=[[-5.5,-35.5],[5.5,-35.5],[0,-41.5]];
for(let i=0;i<stations.length;i++){
 const [x,z]=stations[i];
 const s=createReflectorStation(T,scene,{start:new T.Vector3(x,2.2,z),receiver:new T.Vector3(0,2.2,-47.5),sourceOffset:[i===0?-2.4:2.4,0,3.2],initialSteps:i+1});
 assert.equal(s.evaluate(),false);
 for(let n=0;n<i;n++)assert.equal(s.rotate(),false);
 assert.equal(s.rotate(),true);
 assert.equal(s.rotate(),false);s.dispose();
}
console.log('PASS all three rotating gallery reflectors: miss, exact alignment, miss');
const garden=createDreamGarden(T,{flowerCount:60,butterflyCount:20,radius:7,seed:13});scene.add(garden.root);garden.update(.5,true);assert.equal(garden.root.children.length,5);garden.dispose();
const skyline=createPrismaticSkyline(T,{count:16});scene.add(skyline.root);assert.equal(skyline.root.children.length,3);
for(const mesh of skyline.root.children)assert.ok(mesh.instanceMatrix.array.every(Number.isFinite));
skyline.dispose();const g=createFacetedSpireGeometry(T);assert.equal(g.index.count,336);g.dispose();assert.equal(scene.children.length,0);
console.log('PASS 5 garden population batches, 3 skyline batches, spire data and cleanup');
