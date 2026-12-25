import * as THREE from 'three';
import { FILM } from '../content/film';
import { CONDENSED } from '../effects/drawn-texture';
import { timecode } from '../engine/timecode';

const UPDATES_PER_SECOND = 12;
const [WIDTH, HEIGHT] = [512, 300];
const { degToRad } = THREE.MathUtils;

/** The director's monitor. It shows the place on the film where the visitor is right now. */
export class Monitor extends THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  private readonly context: CanvasRenderingContext2D;
  private lastUpdate = -1;

  constructor(position: THREE.Vector3) {
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    super(new THREE.PlaneGeometry(0.392, 0.228), new THREE.MeshBasicMaterial({ map }));
    this.context = canvas.getContext('2d')!;
    // the same tilt as the case in blender/set_finale.py
    this.position.copy(position);
    this.rotation.set(degToRad(-4), degToRad(-26), 0, 'YXZ');
    this.translateZ(0.0325);
  }

  update(time: number, filmProgress: number) {
    const update = Math.floor(time * UPDATES_PER_SECOND);
    if (update === this.lastUpdate) return;
    this.lastUpdate = update;
    const { context } = this;
    context.fillStyle = '#0b0c0e';
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.strokeStyle = '#6f6a60';
    context.lineWidth = 2;
    context.strokeRect(34, 26, 444, 248);
    context.fillStyle = '#e9e2d4';
    context.textAlign = 'left';
    context.font = `800 96px ${CONDENSED}`;
    context.fillText(FILM.title.toUpperCase(), 50, 178);
    context.font = `600 34px ${CONDENSED}`;
    context.fillText(timecode(filmProgress), 50, 62);
    context.textAlign = 'right';
    context.fillText('REC', 336, 62);
    if (Math.sin(time * 5) > 0) {
      context.fillStyle = '#e8452c';
      context.beginPath();
      context.arc(276, 51, 8, 0, Math.PI * 2);
      context.fill();
    }
    this.material.map!.needsUpdate = true;
  }
}
