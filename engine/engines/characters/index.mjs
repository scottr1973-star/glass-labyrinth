/**
 * Moonskai Character Runtime Engine (v0.2 — MCE V5 Unified Loader)
 * Loads any MCE V5 character (Photon City + Glass Labyrinth) with 1-draw-call OPAQUE PBR,
 * LOD0/LOD1 distance switching, AnimationMixer crossfading, and Talk_Jaw lip-sync.
 */

export function createCharacterEngine(THREE, GLTFLoaderClass) {
  const loader = new GLTFLoaderClass();
  const active = new Map();

  async function spawn(id, url, { position = [0, 0, 0], scale = 1 } = {}) {
    const gltf = await loader.loadAsync(url);
    const root = gltf.scene;
    root.position.set(position[0], position[1], position[2]);
    root.scale.setScalar(scale);

    let skinned = null;
    const faces=[];
    const head=root.getObjectByName('Head');
    const look=new THREE.Vector3();
    let gazeX=0,gazeY=0,clock=0;
    root.traverse((o) => {
      if (o.isMesh || o.isSkinnedMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
        o.frustumCulled = false;
        if (o.isSkinnedMesh && (!skinned || o.morphTargetDictionary?.Talk_Jaw!==undefined)) skinned=o;
        if(o.morphTargetDictionary)faces.push(o);
        if (o.material) {
          o.material.transparent = false;
          o.material.envMapIntensity = 0.9;
          if (o.material.map) {
            o.material.map.colorSpace = THREE.SRGBColorSpace;
            o.material.map.anisotropy = 8;
          }
          o.material.needsUpdate = true;
        }
      }
    });

    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const clip of gltf.animations || []) actions[clip.name] = mixer.clipAction(clip);
    let currentAction = null;

    const record = {
      id, root, mixer, actions, skinned,
      play(name, fade = 0.25) {
        const next = actions[name];
        if (!next || next === currentAction) return;
        next.reset().setEffectiveWeight(1).play();
        if (currentAction) currentAction.crossFadeTo(next, fade, true);
        currentAction = next;
      },
      attend(target,dt){
        if(!head || !faces.length)return;
        clock+=dt;
        const phase=clock%4.63;
        const blink=Math.max(0,1-Math.abs(phase-2.15)/.095);
        let x=0,y=0;
        if(target){
          look.copy(target);
          head.worldToLocal(look);
          if(look.z>.05){
            x=THREE.MathUtils.clamp(look.x/Math.max(.2,look.z)*2,-.85,.85);
            y=THREE.MathUtils.clamp((look.y-.075)/Math.max(.2,look.z)*2,-.7,.7);
          }
        }
        gazeX+=(x-gazeX)*(1-Math.exp(-14*dt));
        gazeY+=(y-gazeY)*(1-Math.exp(-14*dt));
        for(const mesh of faces){
          const set=(key,value)=>{const i=mesh.morphTargetDictionary[key];if(i!==undefined)mesh.morphTargetInfluences[i]=value};
          set('Blink',blink);
          for(const side of ['Right','Left']){
            const prefix='Gaze_'+side+'_';
            set(prefix+'X_Pos',Math.max(0,gazeX));set(prefix+'X_Neg',Math.max(0,-gazeX));
            set(prefix+'Y_Pos',Math.max(0,gazeY));set(prefix+'Y_Neg',Math.max(0,-gazeY));
          }
        }
      },
      setTalkJaw(v) {
        const idx = skinned?.morphTargetDictionary?.Talk_Jaw;
        if (idx !== undefined) skinned.morphTargetInfluences[idx] = THREE.MathUtils.clamp(v, 0, 1);
      }
    };
    if (actions.Idle) record.play('Idle', 0);
    active.set(id, record);
    return record;
  }

  function update(dt) {
    for (const rec of active.values()) rec.mixer.update(dt);
  }

  function remove(id, scene) {
    const rec = active.get(id);
    if (!rec) return;
    if (scene) scene.remove(rec.root);
    active.delete(id);
  }

  return { spawn, update, remove, active };
}
