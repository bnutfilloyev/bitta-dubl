import { Logger, NodeIO, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, dequantize, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

/**
 * The goal for a far copy, because twelve are on screen at once in the last shot. The copies of
 * this film stay above it, with 21,000 to 84,000 triangles: simplify() keeps the seams of the
 * textures and the hard edges.
 */
const FAR_TRIANGLES = 16_000;
/** A copy that has come this close to the goal is not simplified any further. */
const FAR_TRIANGLES_LIMIT = 17_000;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO()
  .setLogger(new Logger(Logger.Verbosity.WARN))
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });

/** The textures lie beside the file, so to glTF Transform the texture coordinates look unused. */
const pruneUnused = () => prune({ keepAttributes: true });

/** Makes the file small. The shape stays the same. */
export async function compress(glb: Uint8Array) {
  const document = await io.readBinary(glb);
  await document.transform(
    dedup(),
    weld(),
    pruneUnused(),
    meshopt({ encoder: MeshoptEncoder, level: 'high' }),
  );
  return io.writeBinary(document);
}

/** A light copy of a compressed set for the last shot, where all sets are seen from afar. */
export async function makeFarCopy(glb: Uint8Array) {
  const document = await io.readBinary(glb);
  const ratio = FAR_TRIANGLES / countTriangles(document);
  await document.transform(dequantize(), weld());
  // the error is a share of the size of a mesh, the second pass may be rougher
  for (const pass of [
    { ratio, error: 0.004 },
    { ratio: 0.55, error: 0.012 },
  ]) {
    if (countTriangles(document) <= FAR_TRIANGLES_LIMIT) break;
    await document.transform(simplify({ simplifier: MeshoptSimplifier, ...pass }));
  }
  await document.transform(pruneUnused(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  return io.writeBinary(document);
}

function countTriangles(document: Document) {
  const primitives = document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());
  // Blender writes indexed triangles only
  return primitives.reduce((sum, primitive) => sum + primitive.getIndices()!.getCount() / 3, 0);
}
