import assert from 'node:assert/strict';
import * as T from 'three';

import {
  createSurfaceField,
  createSurfaceBody,
  updateSurfaceCamera
} from '../engines/surface_traversal/index.mjs';

const ZERO = new T.Vector3();
const RIGHT = new T.Vector3(1,0,0);
const FORWARD = new T.Vector3(0,0,-1);

function box(field, size, pos, climb = false) {
  const mesh = new T.Mesh(
    new T.BoxGeometry(...size),
    new T.MeshBasicMaterial()
  );

  mesh.position.set(...pos);
  field.add(mesh, { climb });

  return mesh;
}

function advance(body, direction, seconds, speed = 3, grip = false) {
  for (let i = 0; i < Math.round(seconds * 60); i++)
    body.tick(1/60, direction, speed, grip);
}

function floor(field) {
  box(field, [30,1,30], [0,-.5,0]);
}

{
  const field = createSurfaceField(T);
  floor(field);
  box(field, [.5,6,8], [2,3,0], true);

  const p = new T.Vector3(0,0,0);
  const body = createSurfaceBody(T, field, p);

  advance(body, RIGHT, 2);

  assert(p.x < 1.5, 'Player penetrated wall');
  assert(p.x > 1.1, 'Player did not approach wall');

  console.log('PASS wall collision');
}

{
  const field = createSurfaceField(T);
  floor(field);

  for (let i = 0; i < 7; i++)
    box(field, [3,.24,.95], [0,i*.34+.12,-i*.85]);

  const p = new T.Vector3(0,0,1);
  const body = createSurfaceBody(T, field, p);

  advance(body, FORWARD, 1.4);

  assert(p.z < -2.8, 'Stair movement blocked');
  assert(p.y > 1.1, 'Stair elevation not followed');

  console.log('PASS physical stair ascent');
}

{
  const field = createSurfaceField(T);
  floor(field);
  box(field, [2,1,2], [0,.5,-3]);

  const p = new T.Vector3(0,0,-.8);
  const body = createSurfaceBody(T, field, p);

  advance(body, FORWARD, .5);

  assert(p.z > -2.1, 'Walked through pedestal');

  body.tick(1/60, FORWARD, 3, false, true);

  advance(body, FORWARD, .5);
  advance(body, ZERO, .7);

  assert(p.y > .95 && p.y < 1.15, 'Failed pedestal landing');
  assert(body.grounded, 'Pedestal support not acquired');

  console.log('PASS pedestal jump and landing');
}

{
  const field = createSurfaceField(T);

  box(field, [4,.5,4], [0,-.25,0]);
  box(field, [24,1,24], [0,-6.5,0]);

  const p = new T.Vector3(0,0,0);
  const body = createSurfaceBody(T, field, p);

  advance(body, RIGHT, 1.5);
  advance(body, ZERO, 1);

  assert(p.x > 2.5, 'Failed to leave upper platform');
  assert(Math.abs(p.y + 5.965) < .1, 'Lower landing failed');

  console.log('PASS non-punitive lower-world landing');
}

{
  const field = createSurfaceField(T);
  floor(field);

  box(field, [.5,6,8], [2,3,0], true);
  box(field, [10,.5,8], [-2.5,4.45,0], true);

  const p = new T.Vector3(0,0,0);
  const body = createSurfaceBody(T, field, p);

  advance(body, RIGHT, 2.4, 3, true);

  assert(body.up.y < -.9, 'Ceiling orientation not acquired');

  const camera = new T.PerspectiveCamera();

  updateSurfaceCamera(T, camera, field, {
    position: p,
    up: body.up,
    visualFrame: body.frame,
    yaw: 0,
    pitch: 0,
    distance: 0
  });

  const cameraUp = new T.Vector3(0,1,0)
    .applyQuaternion(camera.quaternion);

  assert(cameraUp.y < -.9, 'Camera failed to roll upside down');

  body.release();
  advance(body, ZERO, 1.3);

  assert(body.up.y > .9, 'Failed to restore floor gravity');
  assert(body.grounded, 'Failed to land after release');

  console.log('PASS wall-to-ceiling traversal and camera roll');
}

console.log('GL-D03 SURFACE QUALIFICATION PASS');
