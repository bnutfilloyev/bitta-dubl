import * as THREE from 'three';
import type { Layout } from '../layout';
import vertexShader from '../set-space.vert.glsl?raw';
import type { SharedUniforms } from '../shared-uniforms';
import fragmentShader from './softbox.frag.glsl?raw';

/** The cloth hangs a little inside the baked frame. */
const RECESS = 0.01;

/** The lit cloth of the large lamp above the car. */
export const createSoftbox = ({ softbox }: Layout, shared: SharedUniforms) =>
  new THREE.Mesh(
    softboxGeometry(softbox),
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      uniforms: shared,
      vertexShader,
      fragmentShader,
    }),
  );

export const softboxGeometry = ({ center, width, depth }: Layout['softbox'], scale = 1) =>
  new THREE.PlaneGeometry(width * scale, depth * scale)
    .rotateX(Math.PI / 2)
    .translate(center.x, center.y + RECESS, center.z);
