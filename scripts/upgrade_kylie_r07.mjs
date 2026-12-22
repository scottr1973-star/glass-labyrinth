#!/usr/bin/env node
/**
 * Moonskai Character Engine — Direct R06 -> R07 Hero Upgrader (Pilot: Kylie)
 * Runs directly on public/assets/grandkids/models/kylie_reference_r06.glb
 * Outputs: public/assets/grandkids/models/kylie_reference_r07.glb (non-destructive; keeps R06 intact)
 *
 * Upgrades applied without changing Kylie's outfit, silhouette, or 46-bone rig:
 *  1. Physically separated, individually sculpted 3D digits (8 fingers/thumbs across both hands)
 *     skinned directly to her 16 existing finger bones (Thumb1/2, Index1/2, Middle1/2, Ring1/2)
 *     plus palm webbing recession so fingers separate cleanly during Wave, Talk, and Hand_Curl.
 *  2. Wet-cornea glossy Conformal Eyes (Ocular surface roughness 0.63 -> 0.06).
 *  3. Upgraded PBR materials: gleaming Aged gold (metal 0.84, rough 0.20), luminous Prismatic
 *     enamel (rough 0.12 + subtle prism glow), and balanced body shading (rough 0.78).
 *  4. Verifies output with engine/index.mjs auditCharacterGlb (0 collapsed UVs, qualified: true).
 */

import fs from 'node:fs';
import path from 'node:path';
import { auditCharacterGlb } from '../engine/index.mjs';

const root = process.cwd();
const IN_GLB = path.join(root, 'public/assets/grandkids/models/kylie_reference_r06.glb');
const OUT_GLB = path.join(root, 'public/assets/grandkids/models/kylie_reference_r07.glb');
const CAST_PATH = path.join(root, 'src/data/castRegistry.js');

if (!fs.existsSync(IN_GLB)) {
  throw new Error(`Missing baseline GLB: ${IN_GLB}`);
}

// =============================================================================
// 1. PARSE GLB 2.0 BINARY
// =============================================================================
const raw = fs.readFileSync(IN_GLB);
if (raw.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB magic');
const jsonLen = raw.readUInt32LE(12);
const gltf = JSON.parse(raw.subarray(20, 20 + jsonLen).toString('utf8'));
const binHeaderOffset = 20 + jsonLen;
const binLen = raw.readUInt32LE(binHeaderOffset);
const oldBin = Buffer.from(raw.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLen));

// Mutable binary builder starting from existing BIN chunk
const binChunks = [oldBin];
let binByteLength = oldBin.length;

function pad4() {
  const rem = binByteLength % 4;
  if (rem !== 0) {
    const pad = Buffer.alloc(4 - rem);
    binChunks.push(pad);
    binByteLength += pad.length;
  }
}

function appendTypedArray(typedArr, target = undefined) {
  pad4();
  const offset = binByteLength;
  const buf = Buffer.from(typedArr.buffer, typedArr.byteOffset, typedArr.byteLength);
  binChunks.push(buf);
  binByteLength += buf.length;
  const bv = { buffer: 0, byteOffset: offset, byteLength: buf.length };
  if (target !== undefined) bv.target = target;
  const idx = gltf.bufferViews.length;
  gltf.bufferViews.push(bv);
  return idx;
}

function appendAccessor(typedArr, componentType, type, count, target = undefined, computeMinMax = false) {
  const bvIdx = appendTypedArray(typedArr, target);
  const acc = { bufferView: bvIdx, componentType, count, type };
  if (computeMinMax) {
    const stride = type === 'VEC3' ? 3 : type === 'VEC2' ? 2 : 1;
    const mins = new Array(stride).fill(Infinity);
    const maxs = new Array(stride).fill(-Infinity);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < stride; k++) {
        const val = typedArr[i * stride + k];
        if (val < mins[k]) mins[k] = val;
        if (val > maxs[k]) maxs[k] = val;
      }
    }
    acc.min = mins;
    acc.max = maxs;
  }
  const idx = gltf.accessors.length;
  gltf.accessors.push(acc);
  return idx;
}

function readAccessorArray(accIdx) {
  const acc = gltf.accessors[accIdx];
  const bv = gltf.bufferViews[acc.bufferView];
  const offset = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const compCount = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  const total = acc.count * compCount;
  const slice = oldBin.subarray(offset, offset + total * (acc.componentType === 5126 ? 4 : acc.componentType === 5123 ? 2 : acc.componentType === 5125 ? 4 : 1));
  const ab = slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
  if (acc.componentType === 5126) return new Float32Array(ab);
  if (acc.componentType === 5123) return new Uint16Array(ab);
  if (acc.componentType === 5125) return new Uint32Array(ab);
  if (acc.componentType === 5121) return new Uint8Array(ab);
  throw new Error(`Unsupported componentType: ${acc.componentType}`);
}

// =============================================================================
// 2. COMPUTE EXACT WORLD BIND POSITIONS OF ALL 46 BONES FROM INVERSE BIND MATRICES
// =============================================================================
const skin = gltf.skins[0];
const joints = skin.joints; // array of node indices
const jointIdxByName = new Map();
const nodeToJointIdx = new Map();
joints.forEach((nodeIdx, jIdx) => {
  const name = gltf.nodes[nodeIdx].name;
  jointIdxByName.set(name, jIdx);
  nodeToJointIdx.set(nodeIdx, jIdx);
});

// Read inverseBindMatrices (column-major 4x4) -> invert rigid translation/rotation to get exact bind-pose world pos
const ibmData = readAccessorArray(skin.inverseBindMatrices);
function getBindWorldPos(boneName) {
  const jIdx = jointIdxByName.get(boneName);
  if (jIdx === undefined) throw new Error(`Bone not found: ${boneName}`);
  const o = jIdx * 16;
  // Column-major 4x4: M = [R | t; 0 | 1]. For orthonormal R, worldPos = -R^T * t
  const m00 = ibmData[o + 0], m10 = ibmData[o + 1], m20 = ibmData[o + 2];
  const m01 = ibmData[o + 4], m11 = ibmData[o + 5], m21 = ibmData[o + 6];
  const m02 = ibmData[o + 8], m12 = ibmData[o + 9], m22 = ibmData[o + 10];
  const tx = ibmData[o + 12], ty = ibmData[o + 13], tz = ibmData[o + 14];
  return [
    -(m00 * tx + m10 * ty + m20 * tz),
    -(m01 * tx + m11 * ty + m21 * tz),
    -(m02 * tx + m12 * ty + m22 * tz),
  ];
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a);
  return l > 1e-8 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 1, 0];
};

// =============================================================================
// 3. UPGRADE PBR MATERIALS (WET-CORNEA EYES, GLEAMING GOLD, LUMINOUS PRISM)
// =============================================================================
for (const mat of gltf.materials) {
  const pbr = mat.pbrMetallicRoughness || (mat.pbrMetallicRoughness = {});
  if (mat.name === 'Ocular surface') {
    pbr.roughnessFactor = 0.06;
    pbr.metallicFactor = 0.04;
    console.log('✓ Upgraded Ocular surface -> wet-cornea glossy (roughness 0.63 -> 0.06)');
  } else if (mat.name === 'Aged gold') {
    pbr.metallicFactor = 0.84;
    pbr.roughnessFactor = 0.20;
    console.log('✓ Upgraded Aged gold -> gleaming storybook gold (metal 0.84, rough 0.20)');
  } else if (mat.name === 'Prismatic enamel') {
    pbr.metallicFactor = 0.22;
    pbr.roughnessFactor = 0.12;
    mat.emissiveFactor = [0.06, 0.11, 0.16];
    console.log('✓ Upgraded Prismatic enamel -> luminous crystal sheen (rough 0.12 + subtle glow)');
  } else if (mat.name === 'Artwork reconstruction preview') {
    pbr.roughnessFactor = 0.78;
    console.log('✓ Refined Body PBR shading (roughness 0.88 -> 0.78)');
  }
}

// Add dedicated warm kangaroo-fur PBR material for the sculpted separated digits
const digitMatIdx = gltf.materials.length;
gltf.materials.push({
  name: 'Moonskai_Digit_Fur_R07',
  pbrMetallicRoughness: {
    baseColorFactor: [0.76, 0.56, 0.39, 1.0], // warm kangaroo paw fur matching Kylie
    metallicFactor: 0.0,
    roughnessFactor: 0.76,
  },
});

// =============================================================================
// 4. RECESS INTER-FINGER WEBBING ON BODY MESH (CLEAN PALM CONTOUR)
// =============================================================================
const DIGIT_SPECS = [
  // Left Hand
  { hand: 'LeftHand', b1: 'LeftThumb1', b2: 'LeftThumb2', rBase: 0.0105, rMid: 0.0090, rTip: 0.0058, tipExt: 0.78 },
  { hand: 'LeftHand', b1: 'LeftIndex1', b2: 'LeftIndex2', rBase: 0.0095, rMid: 0.0082, rTip: 0.0052, tipExt: 0.82 },
  { hand: 'LeftHand', b1: 'LeftMiddle1', b2: 'LeftMiddle2', rBase: 0.0098, rMid: 0.0084, rTip: 0.0054, tipExt: 0.84 },
  { hand: 'LeftHand', b1: 'LeftRing1', b2: 'LeftRing2', rBase: 0.0090, rMid: 0.0076, rTip: 0.0048, tipExt: 0.80 },
  // Right Hand
  { hand: 'RightHand', b1: 'RightThumb1', b2: 'RightThumb2', rBase: 0.0105, rMid: 0.0090, rTip: 0.0058, tipExt: 0.78 },
  { hand: 'RightHand', b1: 'RightIndex1', b2: 'RightIndex2', rBase: 0.0095, rMid: 0.0082, rTip: 0.0052, tipExt: 0.82 },
  { hand: 'RightHand', b1: 'RightMiddle1', b2: 'RightMiddle2', rBase: 0.0098, rMid: 0.0084, rTip: 0.0054, tipExt: 0.84 },
  { hand: 'RightHand', b1: 'RightRing1', b2: 'RightRing2', rBase: 0.0090, rMid: 0.0076, rTip: 0.0048, tipExt: 0.80 },
];

const fingerJointSet = new Set();
for (const d of DIGIT_SPECS) {
  fingerJointSet.add(jointIdxByName.get(d.b1));
  fingerJointSet.add(jointIdxByName.get(d.b2));
}

// Gently pull back outer mitten-tip vertices on the body mesh into a clean rounded palm so separated digits emerge cleanly
const bodyPrim = gltf.meshes[0].primitives[0];
const bodyPos = readAccessorArray(bodyPrim.attributes.POSITION);
const bodyJnt = readAccessorArray(bodyPrim.attributes.JOINTS_0);
const bodyWgt = readAccessorArray(bodyPrim.attributes.WEIGHTS_0);

const leftHandPos = getBindWorldPos('LeftHand');
const rightHandPos = getBindWorldPos('RightHand');
const leftForePos = getBindWorldPos('LeftForeArm');
const rightForePos = getBindWorldPos('RightForeArm');
const leftOutDir = norm(sub(leftHandPos, leftForePos));
const rightOutDir = norm(sub(rightHandPos, rightForePos));

let sculptedPalmVerts = 0;
const newBodyPos = new Float32Array(bodyPos);
const vCount = bodyPos.length / 3;
for (let i = 0; i < vCount; i++) {
  let fingerWeight = 0;
  let isLeft = false;
  for (let k = 0; k < 4; k++) {
    const j = bodyJnt[i * 4 + k];
    const w = bodyWgt[i * 4 + k];
    if (fingerJointSet.has(j)) {
      fingerWeight += w;
      if (j >= jointIdxByName.get('LeftThumb1')) isLeft = true;
    }
  }
  if (fingerWeight > 0.25) {
    const handP = isLeft ? leftHandPos : rightHandPos;
    const outD = isLeft ? leftOutDir : rightOutDir;
    const p = [bodyPos[i * 3], bodyPos[i * 3 + 1], bodyPos[i * 3 + 2]];
    const rel = sub(p, handP);
    const along = dot(rel, outD);
    // Any mitten protrusion extending past the palm knuckle line (> 0.022m) is smoothly tucked back to the palm
    if (along > 0.022) {
      const pull = (along - 0.022) * Math.min(1.0, fingerWeight * 1.25);
      newBodyPos[i * 3] = p[0] - outD[0] * pull * 0.78;
      newBodyPos[i * 3 + 1] = p[1] - outD[1] * pull * 0.78;
      newBodyPos[i * 3 + 2] = p[2] - outD[2] * pull * 0.78;
      sculptedPalmVerts++;
    }
  }
}
// Write updated body POSITION into a new bufferView/accessor so original buffer stays valid
bodyPrim.attributes.POSITION = appendAccessor(newBodyPos, 5126, 'VEC3', vCount, 34962, true);
console.log(`✓ Contoured ${sculptedPalmVerts} fused palm/mitten vertices into clean rounded palms`);

// =============================================================================
// 5. BUILD 8 PHYSICALLY SEPARATED, INDIVIDUALLY SCULPTED ARTICULATED DIGITS
// =============================================================================
const dPos = [];
const dNrm = [];
const dUv = [];
const dJnt = [];
const dWgt = [];
const dIdx = [];

const SEG = 14;

for (let di = 0; di < DIGIT_SPECS.length; di++) {
  const spec = DIGIT_SPECS[di];
  const pHand = getBindWorldPos(spec.hand);
  const p1 = getBindWorldPos(spec.b1);
  const p2 = getBindWorldPos(spec.b2);
  const dir = sub(p2, p1);
  const pRoot = add(p1, scale(norm(sub(pHand, p1)), 0.012)); // rooted cleanly inside palm!
  const pMid = add(p1, scale(dir, 0.52));
  const pDist = add(p2, scale(dir, spec.tipExt * 0.65));
  const pTip = add(p2, scale(dir, spec.tipExt));
  const pCap = add(pTip, scale(norm(dir), spec.rTip * 0.65));

  const jHand = jointIdxByName.get(spec.hand);
  const j1 = jointIdxByName.get(spec.b1);
  const j2 = jointIdxByName.get(spec.b2);

  // 6-ring organic finger profile (rooted inside palm -> knuckle -> mid phalanx -> joint -> distal -> rounded tip)
  const rings = [
    { c: pRoot, r: spec.rBase * 1.08, j: [jHand, j1, 0, 0], w: [0.65, 0.35, 0, 0] },
    { c: p1,    r: spec.rBase,        j: [jHand, j1, 0, 0], w: [0.25, 0.75, 0, 0] },
    { c: pMid,  r: spec.rBase * 0.94, j: [j1, j2, 0, 0],    w: [0.85, 0.15, 0, 0] },
    { c: p2,    r: spec.rMid,         j: [j1, j2, 0, 0],    w: [0.35, 0.65, 0, 0] },
    { c: pDist, r: spec.rTip * 1.05,  j: [j2, j1, 0, 0],    w: [0.95, 0.05, 0, 0] },
    { c: pTip,  r: spec.rTip * 0.62,  j: [j2, 0, 0, 0],     w: [1.0, 0, 0, 0] },
  ];

  const tang = norm(dir);
  const refUp = Math.abs(tang[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1];
  const sideA = norm(cross(refUp, tang));
  const sideB = norm(cross(tang, sideA));

  const baseVert = dPos.length / 3;
  const u0 = (di % 4) * 0.24 + 0.02;
  const u1 = u0 + 0.20;
  const v0 = di < 4 ? 0.04 : 0.54;
  const v1 = v0 + 0.42;

  for (let ri = 0; ri < rings.length; ri++) {
    const rg = rings[ri];
    const vCoord = v0 + (ri / rings.length) * (v1 - v0);
    for (let si = 0; si <= SEG; si++) {
      const a = (si / SEG) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      const nrm = add(scale(sideA, ca), scale(sideB, sa));
      const pt = add(rg.c, scale(nrm, rg.r));
      dPos.push(pt[0], pt[1], pt[2]);
      dNrm.push(nrm[0], nrm[1], nrm[2]);
      dUv.push(u0 + (si / SEG) * (u1 - u0), vCoord);
      dJnt.push(rg.j[0], rg.j[1], rg.j[2], rg.j[3]);
      dWgt.push(rg.w[0], rg.w[1], rg.w[2], rg.w[3]);
    }
  }

  const stride = SEG + 1;
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let si = 0; si < SEG; si++) {
      const a = baseVert + ri * stride + si;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      dIdx.push(a, b, d, a, d, c);
    }
  }

  // Smooth rounded fingertip apex (non-collapsed UV!)
  const capIdx = dPos.length / 3;
  dPos.push(pCap[0], pCap[1], pCap[2]);
  dNrm.push(tang[0], tang[1], tang[2]);
  dUv.push((u0 + u1) * 0.5, v1);
  dJnt.push(j2, 0, 0, 0);
  dWgt.push(1.0, 0, 0, 0);

  const lastRingStart = baseVert + (rings.length - 1) * stride;
  for (let si = 0; si < SEG; si++) {
    dIdx.push(lastRingStart + si, lastRingStart + si + 1, capIdx);
  }
}

const dVertCount = dPos.length / 3;
const dTriCount = dIdx.length / 3;

const digitPrim = {
  attributes: {
    POSITION: appendAccessor(new Float32Array(dPos), 5126, 'VEC3', dVertCount, 34962, true),
    NORMAL: appendAccessor(new Float32Array(dNrm), 5126, 'VEC3', dVertCount, 34962),
    TEXCOORD_0: appendAccessor(new Float32Array(dUv), 5126, 'VEC2', dVertCount, 34962),
    JOINTS_0: appendAccessor(new Uint16Array(dJnt), 5123, 'VEC4', dVertCount, 34962),
    WEIGHTS_0: appendAccessor(new Float32Array(dWgt), 5126, 'VEC4', dVertCount, 34962),
  },
  indices: appendAccessor(new Uint32Array(dIdx), 5125, 'SCALAR', dIdx.length, 34963),
  material: digitMatIdx,
};

// Attach separated digits primitive onto Kylie's Fitted Character Details mesh (mesh index 2)
gltf.meshes[2].primitives.push(digitPrim);
gltf.asset.generator = 'Moonskai Character Engine R07 (Kylie R06 -> R07 Digit & PBR Upgrade)';
console.log(`✓ Added 8 physically separated sculpted digits (${dVertCount} verts, ${dTriCount} tris) skinned to all 16 finger bones`);

// =============================================================================
// 6. PACK & WRITE GLB 2.0 + RUN OFFICIAL ENGINE AUDIT
// =============================================================================
pad4();
gltf.buffers[0].byteLength = binByteLength;
const finalBin = Buffer.concat(binChunks, binByteLength);

let jsonBuf = Buffer.from(JSON.stringify(gltf), 'utf8');
const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
if (jsonPad > 0) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);

const totalLen = 12 + 8 + jsonBuf.length + 8 + finalBin.length;
const header = Buffer.alloc(12);
header.writeUInt32LE(0x46546c67, 0);
header.writeUInt32LE(2, 4);
header.writeUInt32LE(totalLen, 8);

const jsonHdr = Buffer.alloc(8);
jsonHdr.writeUInt32LE(jsonBuf.length, 0);
jsonHdr.writeUInt32LE(0x4e4f534a, 4);

const binHdr = Buffer.alloc(8);
binHdr.writeUInt32LE(finalBin.length, 0);
binHdr.writeUInt32LE(0x004e4942, 4);

const outBuf = Buffer.concat([header, jsonHdr, jsonBuf, binHdr, finalBin]);
fs.writeFileSync(OUT_GLB, outBuf);
console.log(`✓ Wrote ${OUT_GLB} (${(outBuf.length / 1024).toFixed(1)} KB)`);

// Official Moonskai Engine GLB Audit
const audit = auditCharacterGlb(new Uint8Array(outBuf.buffer, outBuf.byteOffset, outBuf.byteLength));
console.log('=== OFFICIAL MOONSKAI CHARACTER AUDIT (KYLIE R07) ===');
console.log(JSON.stringify(audit, null, 2));
if (!audit.qualified) {
  throw new Error('Kylie R07 failed Moonskai character audit!');
}

// Optional --activate flag to point castRegistry.js at kylie_reference_r07.glb (keeping R06 intact)
if (process.argv.includes('--activate')) {
  let cast = fs.readFileSync(CAST_PATH, 'utf8');
  if (cast.includes('kylie_reference_r06.glb')) {
    cast = cast.replace('kylie_reference_r06.glb', 'kylie_reference_r07.glb');
    fs.writeFileSync(CAST_PATH, cast, 'utf8');
    console.log('✓ Activated kylie_reference_r07.glb in src/data/castRegistry.js (kylie_reference_r06.glb preserved)');
  }
}
