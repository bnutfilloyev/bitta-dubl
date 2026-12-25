import * as THREE from 'three';
import { LightBeam } from '../../../effects/light-beam';

/** The blue evening falls in through the door and lies in the haze of the hall. */
export const createDoorLight = ({ x, z }: THREE.Vector3) =>
  new LightBeam({
    from: new THREE.Vector3(x + 0.3, 3.3, z + 0.2),
    to: new THREE.Vector3(x - 1.2, 0.1, z + 7.6),
    startRadius: 1.25,
    endRadius: 1.9,
    color: '#4f7dff',
    intensity: 0.055,
    smoke: 0.9,
    fade: 0.8,
  });
