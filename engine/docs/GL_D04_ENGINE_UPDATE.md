# Moonskai Engine 1.4 R01 / GL-D04
New pure character form surface builder with transported sweep frames, seam-aware caps, explicit normalized skin weights, original biped animation compatibility, blink and jaw morphs. The GLB tool accepts a translation-only, single-skin Moonskai bind rig; it intentionally refuses arbitrary rotated/scaled rigs. A procedural vertex-colored prism creature is the first form, not a universal automatic correction of all existing cast textures. Original asset kept in game. Future art profiles/rigs can use the shared pure shape builder.

Architecture: createFacetedSpireData, createFacetedSpireGeometry, createPrismaticSkyline. Multi-ring faceted geometry, gradient colors, actual rim and window geometry; the skyline uses three Three.js InstancedMeshes. No additional textures are required.

Engine v1.3 modules preserved. Studio adds Character Forms and Crystal Architecture preview labs. Glass Labyrinth integration should install only new modules and retain its qualified live GL-D03 surface traversal implementation; do not overwrite it with the portable reconstruction in this archive.

Validation performed: 13 legacy smoke checks, 16 optics/powers/garden checks, GLB fixture checks, two form/architecture data checks, generated prism-character GLB audit, index/weight/normal tests, CPU bind-pose inspection. Browser/Three.js adapter checks and actual gameplay are pending GitHub qualification. No claim of final character realism or production readiness.
