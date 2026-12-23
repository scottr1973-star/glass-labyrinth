#!/usr/bin/env node
/**
 * Audits all 5 upgraded R07 grandkid GLBs (Jaxsun, Grace Lynn, Hazel, Skyler, Everly)
 * via Moonskai character_audit and activates them in src/data/castRegistry.js
 * (idempotent, preserves all real MP3 voices and keeps Kylie R07 v2 untouched).
 */
import fs from 'node:fs';
import path from 'node:path';
import { auditCharacterGlb } from '../engine/index.mjs';

const root = process.cwd();
const modelsDir = path.join(root, 'public/assets/grandkids/models');
const castPath = path.join(root, 'src/data/castRegistry.js');

const CHARACTERS = [
  ['jaxsun_rabbit_lod0.glb', 'jaxsun_rabbit_r07.glb', 'Jaxsun'],
  ['grace_lynn_goose_lod0.glb', 'grace_lynn_goose_r07.glb', 'Grace Lynn'],
  ['hazel_hedgehog_lod0.glb', 'hazel_hedgehog_r07.glb', 'Hazel'],
  ['skyler_swan_lod0.glb', 'skyler_swan_r07.glb', 'Skyler'],
  ['everly_emu_lod0.glb', 'everly_emu_r07.glb', 'Everly'],
];

for (const [, r07File, label] of CHARACTERS) {
  const full = path.join(modelsDir, r07File);
  if (!fs.existsSync(full)) throw new Error(`Missing GLB: ${full}`);
  const r = auditCharacterGlb(fs.readFileSync(full));
  console.log(
    `✓ ${label.padEnd(11)} R07 | V=${r.vertices} T=${r.triangles} | joints=${r.skins?.[0]?.joints ?? 0} | qualified=${r.qualified} | collapsedUV=${r.collapsedUV} | badW=${r.badWeightSum}`
  );
  if (!r.qualified) throw new Error(`${label} R07 failed character audit.`);
}

if (fs.existsSync(castPath)) {
  let src = fs.readFileSync(castPath, 'utf8');
  let changed = 0;
  for (const [oldFile, newFile] of CHARACTERS) {
    if (src.includes(oldFile)) {
      src = src.replaceAll(oldFile, newFile);
      changed++;
    }
  }
  if (changed > 0) {
    fs.writeFileSync(castPath, src, 'utf8');
    console.log(`✓ Updated ${changed} grandkid entries in src/data/castRegistry.js to R07`);
  } else {
    console.log('✓ src/data/castRegistry.js already points all 5 grandkids to R07');
  }
}
