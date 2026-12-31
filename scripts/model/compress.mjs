// Quantises and meshopt-compresses the raw GLB from Blender into site/workshop/model/town.glb.
//   node compress.mjs <in.glb> <out.glb>     (needs @gltf-transform/core, /extensions, /functions and meshoptimizer on NODE_PATH)
import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { dedup, prune, weld, reorder, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { statSync } from 'node:fs';

const [input, output] = process.argv.slice(2);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const doc = await io.read(input);
// The page places every part itself, so the parts are stored where they were modelled.
for (const node of doc.getRoot().listNodes()) node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
await doc.transform(
  dedup(), weld(), prune({ keepAttributes: true, keepLeaves: true }),
  reorder({ encoder: MeshoptEncoder, level: 'medium' }),
  quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 13, quantizeColor: 8, pattern: /^(POSITION|NORMAL|TEXCOORD|COLOR)(_\d+)?$/ }),
);
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER });
await io.write(output, doc);
let tris = 0, verts = 0;
for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) { tris += prim.getIndices().getCount() / 3; verts += prim.getAttribute('POSITION').getCount(); }
console.log(`${output}: ${(statSync(output).size / 1024).toFixed(1)} KB, ${tris} triangles, ${verts} vertices`);
