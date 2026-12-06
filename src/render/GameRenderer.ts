import * as THREE from 'three';
import { lerpVec3 } from '../core/math';
import type { LevelDef } from '../data/level';
import { PLAYER } from '../logic/config';
import type { ReadonlyGameState } from '../logic/GameLogic';
import { DustMotes, Flashlight, InspectableHighlighter } from './effects';
import { LevelView } from './LevelView';
import { MaterialLibrary } from './materials';

/**
 * Camada de renderização. Recebe o estado SOMENTE-LEITURA da lógica e desenha.
 * Nunca altera o estado do jogo e não toma decisões de gameplay.
 */
export class GameRenderer {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(72, 1, 0.05, 120);
  private readonly materials = new MaterialLibrary();
  private readonly levelView: LevelView;
  private readonly highlighter: InspectableHighlighter;
  private readonly flashlight: Flashlight;
  private readonly dust: DustMotes | null = null;
  private visualTime = 0;
  private readonly onResize = () => this.resize();

  constructor(
    private readonly container: HTMLElement,
    level: LevelDef,
  ) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    const { background, fogColor, fogDensity } = level.atmosphere;
    this.scene.background = new THREE.Color(background);
    this.scene.fog = new THREE.FogExp2(fogColor, fogDensity);

    this.levelView = new LevelView(level, this.materials);
    this.scene.add(this.levelView.root);

    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.flashlight = new Flashlight(this.camera);
    this.highlighter = new InspectableHighlighter(this.levelView.inspectableObjects);

    const dust = level.atmosphere.dust;
    if (dust) {
      const bounds = new THREE.Box3(new THREE.Vector3(...dust.min), new THREE.Vector3(...dust.max));
      this.dust = new DustMotes(bounds, dust.count);
      this.scene.add(this.dust.points);
    }

    window.addEventListener('resize', this.onResize);
    this.resize();
  }

  get domElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  /**
   * @param alpha fração [0, 1) entre o último passo da lógica e o próximo (interpolação)
   * @param frameTime duração do quadro em segundos (só para efeitos visuais)
   */
  render(state: ReadonlyGameState, alpha: number, frameTime: number): void {
    this.visualTime += frameTime;
    const p = state.player;

    // Câmera: posição interpolada + balanço de caminhada (puramente visual)
    const pos = lerpVec3(p.prevPosition, p.position, alpha);
    const speed = Math.hypot(p.velocity.x, p.velocity.z);
    const bobAmount = p.grounded && state.mode === 'explore' ? Math.min(speed / PLAYER.walkSpeed, 1.4) : 0;
    const phase = (p.walkDistance / PLAYER.footstepInterval) * Math.PI;
    const bobY = Math.abs(Math.sin(phase)) * 0.035 * bobAmount;
    const bobX = Math.cos(phase) * 0.02 * bobAmount;
    this.camera.position.set(pos.x, pos.y + PLAYER.eyeHeight + bobY, pos.z);
    this.camera.rotation.set(p.pitch, p.yaw, 0);
    this.camera.translateX(bobX);

    this.flashlight.update(p.flashlightOn, frameTime);
    this.highlighter.update(state.mode === 'explore' ? state.interaction.focusedId : null, this.visualTime);
    this.levelView.update(this.visualTime);
    this.dust?.update(this.visualTime);

    this.renderer.render(this.scene, this.camera);
  }

  resize(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    this.levelView.dispose();
    this.dust?.dispose();
    this.materials.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
