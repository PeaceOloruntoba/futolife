import * as THREE from "three";
import { createAvatar, createCampus, type Barrier } from "./campus-world";

export type CameraView = "first" | "third";
export type Direction = "forward" | "back" | "left" | "right";

const keys: Record<string, Direction> = {
  w: "forward", ArrowUp: "forward", s: "back", ArrowDown: "back",
  a: "left", ArrowLeft: "left", d: "right", ArrowRight: "right",
};

export class CampusEngine {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(65, 1, 0.1, 600);
  private avatar = createAvatar();
  private player = new THREE.Vector3(0, 0, 75);
  private barriers: Barrier[];
  private input = new Set<Direction>();
  private view: CameraView = "third";
  private yaw = 0;
  private pitch = 0;
  private frame = 0;
  private lastTime = 0;
  private dragging: { id: number; x: number; y: number } | null = null;
  private resizeObserver: ResizeObserver;
  private canvas: HTMLCanvasElement;
  private sky: THREE.Mesh;
  private destination: THREE.Vector3 | null = null;
  private doubleClick = true;
  private raycaster = new THREE.Raycaster();
  private ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute("aria-label", "Interactive campus scene. Use WASD or arrow keys to move and drag to look around.");
    this.canvas.tabIndex = 0;
    host.appendChild(this.canvas);
    this.scene.background = new THREE.Color("#f1bb88");
    this.scene.fog = new THREE.Fog("#f1bb88", 115, 440);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(490, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: {
        horizon: { value: new THREE.Color("#f1bb88") },
        zenith: { value: new THREE.Color("#628abd") },
        sunset: { value: new THREE.Color("#ffd39a") },
      },
      vertexShader: `varying vec3 direction;
        void main() { direction = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 horizon; uniform vec3 zenith; uniform vec3 sunset; varying vec3 direction;
        void main() { vec3 d = normalize(direction); float h = smoothstep(0.02, 0.72, d.y);
          vec3 c = mix(horizon, zenith, h); float glow = pow(max(dot(d, normalize(vec3(-0.7, 0.17, -1.0))), 0.0), 32.0);
          gl_FragColor = vec4(mix(c, sunset, glow * 0.65), 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    }));
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    this.scene.add(new THREE.HemisphereLight("#ffe5c1", "#ad7656", 2.1));
    const sun = new THREE.DirectionalLight("#ffddb0", 2.4);
    sun.position.set(-70, 100, -45);
    this.scene.add(sun);
    this.barriers = createCampus(this.scene);
    this.scene.add(this.avatar);
    const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.48, 20), new THREE.MeshBasicMaterial({ color: "#34251e", transparent: true, opacity: 0.35, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.09;
    this.avatar.add(shadow);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(host);
    this.resize();
    window.addEventListener("keydown", this.keyDown);
    window.addEventListener("keyup", this.keyUp);
    window.addEventListener("blur", this.clearInput);
    this.canvas.addEventListener("pointerdown", this.pointerDown);
    this.canvas.addEventListener("pointermove", this.pointerMove);
    this.canvas.addEventListener("pointerup", this.pointerUp);
    this.canvas.addEventListener("pointercancel", this.pointerUp);
    this.canvas.addEventListener("dblclick", this.moveToPoint);
    this.frame = requestAnimationFrame(this.render);
  }

  setView(view: CameraView) { this.view = view; }
  setPreferences(quality: string, doubleClick: boolean) {
    this.doubleClick = doubleClick;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === "Low" ? 1 : quality === "High" ? 2 : 1.5));
    this.resize();
  }
  setDirection(direction: Direction, active: boolean) {
    if (active) this.input.add(direction);
    else this.input.delete(direction);
  }

  private resize = () => {
    const width = Math.max(this.host.clientWidth, 1);
    const height = Math.max(this.host.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private keyDown = (event: KeyboardEvent) => {
    if (event.target instanceof HTMLElement && ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName)) return;
    const direction = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (direction) { event.preventDefault(); this.input.add(direction); }
  };
  private keyUp = (event: KeyboardEvent) => {
    const direction = keys[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (direction) this.input.delete(direction);
  };
  private clearInput = () => { this.input.clear(); this.dragging = null; };
  private moveToPoint = (event: MouseEvent) => {
    if (!this.doubleClick) return;
    const rect = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.raycaster.setFromCamera(point, this.camera);
    const destination = this.raycaster.ray.intersectPlane(this.ground, new THREE.Vector3());
    if (destination && this.canStand(destination.x, destination.z)) this.destination = destination;
  };
  private pointerDown = (event: PointerEvent) => {
    this.dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
    this.canvas.setPointerCapture(event.pointerId);
  };
  private pointerMove = (event: PointerEvent) => {
    if (!this.dragging || this.dragging.id !== event.pointerId) return;
    this.yaw -= (event.clientX - this.dragging.x) * 0.004;
    this.pitch = THREE.MathUtils.clamp(this.pitch - (event.clientY - this.dragging.y) * 0.004, -1, 1);
    this.dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  private pointerUp = () => { this.dragging = null; };

  private canStand(x: number, z: number) {
    if (Math.abs(x) > 150 || Math.abs(z) > 178) return false;
    return !this.barriers.some((b) => Math.abs(x - b.x) < b.halfX + 0.35 && Math.abs(z - b.z) < b.halfZ + 0.35);
  }

  private render = (time: number) => {
    const dt = this.lastTime ? Math.min((time - this.lastTime) / 1000, 0.05) : 0;
    this.lastTime = time;
    const forward = Number(this.input.has("forward")) - Number(this.input.has("back"));
    const sideways = Number(this.input.has("right")) - Number(this.input.has("left"));
    const length = Math.hypot(forward, sideways) || 1;
    const speed = 6 * dt / length;
    let dx = (-Math.sin(this.yaw) * forward + Math.cos(this.yaw) * sideways) * speed;
    let dz = (-Math.cos(this.yaw) * forward - Math.sin(this.yaw) * sideways) * speed;
    if (forward || sideways) this.destination = null;
    if (this.destination) {
      const delta = this.destination.clone().sub(this.player);
      const distance = Math.hypot(delta.x, delta.z);
      if (distance < 0.1) this.destination = null;
      else {
        const step = Math.min(distance, 6 * dt);
        dx = delta.x / distance * step;
        dz = delta.z / distance * step;
        if (!this.canStand(this.player.x + dx, this.player.z + dz)) this.destination = null;
      }
    }
    if (this.canStand(this.player.x + dx, this.player.z)) this.player.x += dx;
    if (this.canStand(this.player.x, this.player.z + dz)) this.player.z += dz;
    this.avatar.position.copy(this.player);
    this.avatar.rotation.y = this.yaw;
    this.avatar.visible = this.view === "third";
    const direction = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    if (this.view === "first") {
      this.camera.position.copy(this.player).add(new THREE.Vector3(0, 1.68, 0));
      this.camera.rotation.order = "YXZ";
      this.camera.rotation.set(this.pitch, this.yaw, 0);
    } else {
      const desired = this.player.clone().addScaledVector(direction, -4.5);
      desired.y = 2.25 - Math.sin(this.pitch) * 2;
      if (this.canStand(desired.x, desired.z)) this.camera.position.copy(desired);
      else this.camera.position.copy(this.player).add(new THREE.Vector3(0, 2.1, 0));
      this.camera.lookAt(this.player.x + direction.x * 3, 1.35 + Math.sin(this.pitch) * 3, this.player.z + direction.z * 3);
    }
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
    this.frame = requestAnimationFrame(this.render);
  };

  dispose() {
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    window.removeEventListener("keydown", this.keyDown);
    window.removeEventListener("keyup", this.keyUp);
    window.removeEventListener("blur", this.clearInput);
    this.canvas.removeEventListener("pointerdown", this.pointerDown);
    this.canvas.removeEventListener("pointermove", this.pointerMove);
    this.canvas.removeEventListener("pointerup", this.pointerUp);
    this.canvas.removeEventListener("pointercancel", this.pointerUp);
    this.canvas.removeEventListener("dblclick", this.moveToPoint);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => {
          if (material instanceof THREE.MeshBasicMaterial) material.map?.dispose();
          material.dispose();
        });
      }
    });
    this.renderer.dispose();
    this.canvas.remove();
  }
}
