#!/usr/bin/env node
/**
 * Moonskai Character Engine — Direct R06 -> R07 v2 Hero Upgrader (Pilot: Kylie)
 * Refinements in v2 based on visual inspection:
 *  - Soft, full, blunt-rounded storybook fingers (NO pointy claw taper!)
 *  - Shorter, natural finger lengths (tipExt 0.44-0.50) with hemispherical rounded fingertips
 *  - Natural snug finger spacing (pulled 38% closer toward the middle-finger axis so digits
 *    read as clearly separated soft fingers rather than wide-splayed claws)
 *  - Preserves the approved R07 wet-cornea glossy eyes, gleaming gold, luminous prism enamel,
 *    body PBR, 46-bone rig, 6 clips, and 12 morphs.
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

const raw = fs.readFileSync(IN_GLB);
if (raw.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB magic');
const jsonLen = raw.readUInt32LE(12);
const gltf = JSON.parse(raw.subarray(20, 20 + jsonLen).toString('utf8'));
const binHeaderOffset = 20 + jsonLen;
const binLen = raw.readUInt32LE(binHeaderOffset);
const oldBin = Buffer.from(raw.subarray(binHeaderOffset + 8, binHeaderOffset + 8 + binLen));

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
  const bytesPer = acc.componentType === 5126 ? 4 : acc.componentType === 5123 ? 2 : acc.componentType === 5125 ? 4 : 1;
  const slice = oldBin.subarray(offset, offset + total * bytesPer);
  const ab = slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
  if (acc.componentType === 5126) return new Float32Array(ab);
  if (acc.componentType === 5123) return new Uint16Array(ab);
  if (acc.componentType === 5125) return new Uint32Array(ab);
  if (acc.componentType === 5121) return new Uint8Array(ab);
  throw new Error(`Unsupported componentType: ${acc.componentType}`);
}

const skin = gltf.skins[0];
const joints = skin.joints;
const jointIdxByName = new Map();
joints.forEach((nodeIdx, jIdx) => {
  jointIdxByName.set(gltf.nodes[nodeIdx].name, jIdx);
});

const ibmData = readAccessorArray(skin.inverseBindMatrices);
function getBindWorldPos(boneName) {
  const jIdx = jointIdxByName.get(boneName);
  if (jIdx === undefined) throw new Error(`Bone not found: ${boneName}`);
  const o = jIdx * 16;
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
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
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

// 1. Approved R07 PBR Upgrades (Eyes, Gold, Prism, Body)
for (const mat of gltf.materials) {
  const pbr = mat.pbrMetallicRoughness || (mat.pbrMetallicRoughness = {});
  if (mat.name === 'Ocular surface') {
    pbr.roughnessFactor = 0.06;
    pbr.metallicFactor = 0.04;
  } else if (mat.name === 'Aged gold') {
    pbr.metallicFactor = 0.84;
    pbr.roughnessFactor = 0.20;
  } else if (mat.name === 'Prismatic enamel') {
    pbr.metallicFactor = 0.22;
    pbr.roughnessFactor = 0.12;
    mat.emissiveFactor = [0.06, 0.11, 0.16];
  } else if (mat.name === 'Artwork reconstruction preview') {
    pbr.roughnessFactor = 0.78;
  }
}

const digitMatIdx = gltf.materials.length;
gltf.materials.push({
  name: 'Moonskai_Soft_Digit_Fur_R07',
  pbrMetallicRoughness: {
    baseColorFactor: [0.77, 0.58, 0.41, 1.0],
    metallicFactor: 0.0,
    roughnessFactor: 0.78,
  },
});

// 2. Soft, Natural, Snugly-Spaced Storybook Digits (Zero Claw Taper!)
const DIGIT_SPECS = [
  // Left Hand (pull non-middle fingers closer toward LeftMiddle so gaps are snug & natural)
  { hand: 'LeftHand', mid: 'LeftMiddle1', mid2: 'LeftMiddle2', b1: 'LeftThumb1',  b2: 'LeftThumb2',  rBase: 0.0132, rMid: 0.0122, rTip: 0.0106, tipExt: 0.42, pullTowardMid: 0.18 },
  { hand: 'LeftHand', mid: 'LeftMiddle1', mid2: 'LeftMiddle2', b1: 'LeftIndex1',  b2: 'LeftIndex2',  rBase: 0.0124, rMid: 0.0114, rTip: 0.0098, tipExt: 0.48, pullTowardMid: 0.36 },
  { hand: 'LeftHand', mid: 'LeftMiddle1', mid2: 'LeftMiddle2', b1: 'LeftMiddle1', b2: 'LeftMiddle2', rBase: 0.0128, rMid: 0.0118, rTip: 0.0102, tipExt: 0.52, pullTowardMid: 0.00 },
  { hand: 'LeftHand', mid: 'LeftMiddle1', mid2: 'LeftMiddle2', b1: 'LeftRing1',   b2: 'LeftRing2',   rBase: 0.0118, rMid: 0.0108, rTip: 0.0094, tipExt: 0.46, pullTowardMid: 0.38 },
  // Right Hand
  { hand: 'RightHand', mid: 'RightMiddle1', mid2: 'RightMiddle2', b1: 'RightThumb1',  b2: 'RightThumb2',  rBase: 0.0132, rMid: 0.0122, rTip: 0.0106, tipExt: 0.42, pullTowardMid: 0.18 },
  { hand: 'RightHand', mid: 'RightMiddle1', mid2: 'RightMiddle2', b1: 'RightIndex1',  b2: 'RightIndex2',  rBase: 0.0124, rMid: 0.0114, rTip: 0.0098, tipExt: 0.48, pullTowardMid: 0.36 },
  { hand: 'RightHand', mid: 'RightMiddle1', mid2: 'RightMiddle2', b1: 'RightMiddle1', b2: 'RightMiddle2', rBase: 0.0128, rMid: 0.0118, rTip: 0.0102, tipExt: 0.52, pullTowardMid: 0.00 },
  { hand: 'RightHand', mid: 'RightMiddle1', mid2: 'RightMiddle2', b1: 'RightRing1',   b2: 'RightRing2',   rBase: 0.0118, rMid: 0.0108, rTip: 0.0094, tipExt: 0.46, pullTowardMid: 0.38 },
];

const fingerJointSet = new Set();
for (const d of DIGIT_SPECS) {
  fingerJointSet.add(jointIdxByName.get(d.b1));
  fingerJointSet.add(jointIdxByName.get(d.b2));
}

// Gentle palm contouring (preserves full cute palm volume while clearing old outer mitten tips)
const bodyPrim = gltf.meshes[0].primitives[0];
const bodyPos = readAccessorArray(bodyPrim.attributes.POSITION);
const bodyJnt = readAccessorArray(bodyPrim.attributes.JOINTS_0);
const bodyWgt = readAccessorArray(bodyPrim.attributes.WEIGHTS_0);

const leftHandPos = getBindWorldPos('LeftHand');
const rightHandPos = getBindWorldPos('RightHand');
const leftOutDir = norm(sub(leftHandPos, getBindWorldPos('LeftForeArm')));
const rightOutDir = norm(sub(rightHandPos, getBindWorldPos('RightForeArm')));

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
  if (fingerWeight > 0.30) {
    const handP = isLeft ? leftHandPos : rightHandPos;
    const outD = isLeft ? leftOutDir : rightOutDir;
    const p = [bodyPos[i * 3], bodyPos[i * 3 + 1], bodyPos[i * 3 + 2]];
    const along = dot(sub(p, handP), outD);
    if (along > 0.026) {
      const pull = (along - 0.026) * Math.min(1.0, fingerWeight);
      newBodyPos[i * 3] = p[0] - outD[0] * pull * 0.55;
      newBodyPos[i * 3 + 1] = p[1] - outD[1] * pull * 0.55;
      newBodyPos[i * 3 + 2] = p[2] - outD[2] * pull * 0.55;
    }
  }
}
bodyPrim.attributes.POSITION = appendAccessor(newBodyPos, 5126, 'VEC3', vCount, 34962, true);

// Build 8 soft, blunt-rounded, snugly spaced fingers & thumbs
const dPos = [];
const dNrm = [];
const dUv = [];
const dJnt = [];
const dWgt = [];
const dIdx = [];
const SEG = 16;

for (let di = 0; di < DIGIT_SPECS.length; di++) {
  const spec = DIGIT_SPECS[di];
  const pHand = getBindWorldPos(spec.hand);
  const pMid1 = getBindWorldPos(spec.mid);
  const pMid2 = getBindWorldPos(spec.mid2);

  // Gently gather finger axes closer toward Middle finger so spread is natural & friendly (not claw-like!)
  const p1Raw = getBindWorldPos(spec.b1);
  const p2Raw = getBindWorldPos(spec.b2);
  const p1 = lerp3(p1Raw, pMid1, spec.pullTowardMid);
  const p2 = lerp3(p2Raw, pMid2, spec.pullTowardMid * 1.15);

  const dir = sub(p2, p1);
  const tang = norm(dir);
  const pRoot = add(p1, scale(norm(sub(pHand, p1)), 0.016)); // deeply rooted into palm
  const pMid = add(p1, scale(dir, 0.50));
  const pTipBase = add(p2, scale(dir, spec.tipExt));

  // Hemispherical soft fingertip dome (3 smooth dome rings — completely blunt & cute, zero claw point!)
  const rDome = spec.rTip;
  const pDome1 = add(pTipBase, scale(tang, rDome * 0.45));
  const pDome2 = add(pTipBase, scale(tang, rDome * 0.82));
  const pCap   = add(pTipBase, scale(tang, rDome * 0.98));

  const jHand = jointIdxByName.get(spec.hand);
  const j1 = jointIdxByName.get(spec.b1);
  const j2 = jointIdxByName.get(spec.b2);

  const rings = [
    { c: pRoot,    r: spec.rBase * 1.12, j: [jHand, j1, 0, 0], w: [0.70, 0.30, 0, 0], domeTilt: 0.0 },
    { c: p1,       r: spec.rBase,        j: [jHand, j1, 0, 0], w: [0.30, 0.70, 0, 0], domeTilt: 0.0 },
    { c: pMid,     r: spec.rMid,         j: [j1, j2, 0, 0],    w: [0.85, 0.15, 0, 0], domeTilt: 0.0 },
    { c: p2,       r: spec.rMid * 0.96,  j: [j1, j2, 0, 0],    w: [0.35, 0.65, 0, 0], domeTilt: 0.0 },
    { c: pTipBase, r: rDome,             j: [j2, j1, 0, 0],    w: [0.95, 0.05, 0, 0], domeTilt: 0.12 },
    { c: pDome1,   r: rDome * 0.86,      j: [j2, 0, 0, 0],     w: [1.0, 0, 0, 0],     domeTilt: 0.45 },
    { c: pDome2,   r: rDome * 0.52,      j: [j2, 0, 0, 0],     w: [1.0, 0, 0, 0],     domeTilt: 0.82 },
  ];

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
      const radial = add(scale(sideA, Math.cos(a)), scale(sideB, Math.sin(a)));
      const nrm = norm(add(scale(radial, 1.0 - rg.domeTilt * 0.55), scale(tang, rg.domeTilt)));
      const pt = add(rg.c, scale(radial, rg.r));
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
gltf.meshes[2].primitives.push({
  attributes: {
    POSITION: appendAccessor(new Float32Array(dPos), 5126, 'VEC3', dVertCount, 34962, true),
    NORMAL: appendAccessor(new Float32Array(dNrm), 5126, 'VEC3', dVertCount, 34962),
    TEXCOORD_0: appendAccessor(new Float32Array(dUv), 5126, 'VEC2', dVertCount, 34962),
    JOINTS_0: appendAccessor(new Uint16Array(dJnt), 5123, 'VEC4', dVertCount, 34962),
    WEIGHTS_0: appendAccessor(new Float32Array(dWgt), 5126, 'VEC4', dVertCount, 34962),
  },
  indices: appendAccessor(new Uint32Array(dIdx), 5125, 'SCALAR', dIdx.length, 34963),
  material: digitMatIdx,
});

gltf.asset.generator = 'Moonskai Character Engine R07 v2 (Soft Rounded Digits & PBR Upgrade)';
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

const audit = auditCharacterGlb(new Uint8Array(outBuf.buffer, outBuf.byteOffset, outBuf.byteLength));
console.log(`✓ Kylie R07 v2 written (${(outBuf.length / 1024).toFixed(1)} KB) | digits: ${dTriCount} tris | qualified: ${audit.qualified} | collapsedUV: ${audit.collapsedUV} | badWeights: ${audit.badWeightSum}`);
if (!audit.qualified) throw new Error('Kylie R07 v2 failed Moonskai character audit!');

if (process.argv.includes('--activate')) {
  let cast = fs.readFileSync(CAST_PATH, 'utf8');
  if (cast.includes('kylie_reference_r06.glb')) {
    cast = cast.replace('kylie_reference_r06.glb', 'kylie_reference_r07.glb');
    fs.writeFileSync(CAST_PATH, cast, 'utf8');
  }
}
