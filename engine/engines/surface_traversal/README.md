# Moonskai Surface Traversal

GL-D03 initial implementation.

## Public interface

- createSurfaceField(THREE)
- field.add(mesh, { climb })
- field.cast(origin, unitDirection, distance, filter)
- createSurfaceBody(THREE, field, position, options)
- body.tick(dt, localMove, speed, grip, jump)
- body.attach(contact)
- body.release()
- body.reset(position)
- updateSurfaceCamera(THREE, camera, field, settings)

Static collision meshes are registered with world-space bounds.
Use explicit collision roles and exclude effects or collectibles.
For gravity traversal, movement follows the body's local frame.

The current adapter uses Three.js mesh queries and math primitives.
Blender is not required. Other renderer integrations can implement
equivalent spatial queries and transform operations.

Limitations: static triangle-ray contacts and sampled character
volume, not a general rigid-body or continuous capsule solver.
Moving collision meshes require registration updates or a future
dynamic collider system. Browser and device qualification required.
