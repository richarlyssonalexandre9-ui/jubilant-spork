import * as THREE from 'three';
import type { InspectableId } from '../data/inspectables';

/** Brilho sutil no inspecionável sob a mira. Lê o `focusedId` do estado; não decide nada. */
export class InspectableHighlighter {
  private current: InspectableId | null = null;

  constructor(private readonly objects: ReadonlyMap<InspectableId, THREE.Object3D>) {}

  update(focusedId: InspectableId | null, time: number): void {
    if (focusedId !== this.current) {
      if (this.current) this.apply(this.current, 0);
      this.current = focusedId;
    }
    if (this.current) this.apply(this.current, 0.035 + Math.sin(time * 4) * 0.015);
  }

  private apply(id: InspectableId, amount: number): void {
    this.objects.get(id)?.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m instanceof THREE.MeshStandardMaterial) {
          m.emissive.setRGB(1, 0.85, 0.6);
          m.emissiveIntensity = amount;
        }
      }
    });
  }
}

/** Lanterna presa à câmera. O liga/desliga vem do estado da lógica. */
export class Flashlight {
  readonly light = new THREE.SpotLight(0xfff1d6, 0, 16, 0.42, 0.55, 2);
  private level = 0;

  constructor(camera: THREE.Camera, private readonly power = 22) {
    this.light.position.set(0.18, -0.15, 0.05);
    this.light.target.position.set(0, -0.05, -1);
    this.light.castShadow = true;
    this.light.shadow.mapSize.set(1024, 1024);
    this.light.shadow.bias = -0.0005;
    this.light.shadow.camera.near = 0.1;
    camera.add(this.light, this.light.target);
  }

  update(on: boolean, dt: number): void {
    // Liga com um pequeno "tremido" e desliga rápido
    const target = on ? 1 : 0;
    this.level += (target - this.level) * Math.min(1, dt * (on ? 18 : 30));
    this.light.intensity = this.level * this.power;
    this.light.visible = this.level > 0.01;
  }
}

/** Poeira em suspensão: partículas lentas que brilham contra os feixes de luz. */
export class DustMotes {
  readonly points: THREE.Points;
  private readonly base: Float32Array;

  constructor(bounds: THREE.Box3, count = 900) {
    const positions = new Float32Array(count * 3);
    this.base = new Float32Array(count * 3);
    const size = bounds.getSize(new THREE.Vector3());
    for (let i = 0; i < count; i++) {
      this.base[i * 3] = bounds.min.x + Math.random() * size.x;
      this.base[i * 3 + 1] = bounds.min.y + Math.random() * size.y;
      this.base[i * 3 + 2] = bounds.min.z + Math.random() * size.z;
    }
    positions.set(this.base);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xd8cbb0,
      size: 0.012,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
  }

  update(time: number): void {
    const attr = this.points.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const p = i * 0.37;
      arr[i] = this.base[i]! + Math.sin(time * 0.11 + p) * 0.25;
      arr[i + 1] = this.base[i + 1]! + Math.sin(time * 0.07 + p * 1.3) * 0.15;
      arr[i + 2] = this.base[i + 2]! + Math.cos(time * 0.09 + p * 0.7) * 0.25;
    }
    attr.needsUpdate = true;
  }

  dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
  }
}
