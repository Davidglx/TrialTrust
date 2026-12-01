import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { FlaskSceneHandle } from '../types/preloader';
export abstract class PreloadHelpers {
  private static readonly base = 0.775;
  private static readonly slope = 0.435;
  public static flaskVolume(level: number): number {
    const h = Math.max(0, Math.min(1.25, level - 0.12));
    return (
      Math.PI *
      (PreloadHelpers.base * PreloadHelpers.base * h -
        PreloadHelpers.base * PreloadHelpers.slope * h * h +
        (PreloadHelpers.slope * PreloadHelpers.slope * h * h * h) / 3)
    );
  }
  public static flaskLevel(volume: number): number {
    let lower = 0.12,
      upper = 1.37;
    for (let i = 0; i < 24; i++) {
      const middle = (lower + upper) / 2;
      if (PreloadHelpers.flaskVolume(middle) < volume) lower = middle;
      else upper = middle;
    }
    return (lower + upper) / 2;
  }
  public static readonly FLASK_ENTRY_DURATION = 1.85;
  private static smooth(value: number): number {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }
  public static flaskPourState(seconds: number) {
    const pourTime = Math.max(0, Math.min(1, (seconds - 0.18) / 1.02));
    const progress = PreloadHelpers.smooth(pourTime);
    const prepare = PreloadHelpers.smooth(seconds / 0.18);
    const motion = prepare * (1 - PreloadHelpers.smooth((seconds - 1.2) / 0.55));
    const transferred = Math.PI * 0.3 * 0.3 * 0.51 * progress;
    return {
      level: PreloadHelpers.flaskLevel(PreloadHelpers.flaskVolume(0.65) + transferred),
      remaining: 1 - progress,
      pouring: pourTime > 0 && pourTime < 1,
      flow: Math.sqrt(4 * pourTime * (1 - pourTime)),
      prepare,
      motion,
      complete: seconds >= PreloadHelpers.FLASK_ENTRY_DURATION,
    };
  }
  public static flaskSurface(x: number, z: number, time: number, pouring: boolean): number {
    const r = Math.hypot(x, z),
      a = Math.atan2(z, x);
    const swirl = 0.018 * Math.sin(a * 3 - time * 5 + r * 9) * Math.min(1, r * 6);
    const impact = pouring
      ? 0.018 * Math.sin(Math.hypot(x - 0.08, z) * 35 - time * 13) * Math.exp(-r * 3)
      : 0;
    return swirl + impact - 0.026 * Math.exp(-r * r * 38);
  }
  public static beakerPourState(remaining: number) {
    const fraction = Math.max(0, Math.min(1, remaining));
    const target = Math.PI * 0.3 ** 2 * 0.51 * fraction;
    let lower = 0,
      upper = Math.PI / 2 - 0.001;
    for (let pass = 0; pass < 20; pass++) {
      const angle = (lower + upper) / 2;
      const volume = PreloadHelpers.integrateBeakerVolume(
        (x) => 0.775 - (x + 0.3) * Math.tan(angle),
      );
      if (volume > target) lower = angle;
      else upper = angle;
    }
    return { angle: (lower + upper) / 2, fraction };
  }
  public static beakerSurfaceLevel(angle: number, remaining: number): number {
    const target = Math.PI * 0.3 ** 2 * 0.51 * Math.max(0, Math.min(1, remaining));
    const sine = Math.sin(angle),
      cosine = Math.cos(angle);
    let lower = 0.075 * cosine - 0.3 * sine,
      upper = 0.85 * cosine + 0.3 * sine;
    for (let pass = 0; pass < 20; pass++) {
      const level = (lower + upper) / 2;
      const volume = PreloadHelpers.integrateBeakerVolume(
        (x) => (level - x * sine) / cosine - 0.075,
      );
      if (volume < target) lower = level;
      else upper = level;
    }
    return (lower + upper) / 2;
  }
  public static createFlaskScene(
    canvas: HTMLCanvasElement,
    reduced: boolean,
    onComplete?: () => void,
  ): FlaskSceneHandle {
    const renderer = PreloadHelpers.createRenderer(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(2.6, 2.65, 5.7);
    camera.lookAt(0.05, 1.6, 0);
    const environment = PreloadHelpers.createEnvironment(renderer);
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.85;
    const key = new THREE.DirectionalLight('#fff5df', 3.1);
    key.position.set(-3, 5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#d9e6ff', 1.5);
    fill.position.set(3, 3, -3);
    scene.add(fill);
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const geometry = <T extends THREE.BufferGeometry>(value: T): T => {
      geometries.push(value);
      return value;
    };
    const material = <T extends THREE.Material>(value: T): T => {
      materials.push(value);
      return value;
    };
    const glass = material(
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        roughness: 0.065,
        metalness: 0,
        transmission: 1,
        thickness: 0.075,
        ior: 1.47,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        envMapIntensity: 1.25,
      }),
    );
    const fluid = material(
      new THREE.MeshPhysicalMaterial({
        color: '#d6a617',
        roughness: 0.22,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        ior: 1.333,
        specularIntensity: 0.6,
      }),
    );
    const streamMaterial = material(
      new THREE.MeshPhysicalMaterial({
        color: '#efd576',
        roughness: 0.11,
        metalness: 0,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      }),
    );
    const outline = [
      [0, 0.02],
      [0.7, 0.02],
      [0.8, 0.055],
      [0.84, 0.12],
      [0.83, 0.2],
      [0.25, 1.5],
      [0.23, 1.57],
      [0.23, 2.25],
      [0.28, 2.26],
      [0.28, 2.34],
      [0.19, 2.34],
      [0.19, 1.56],
      [0.79, 0.18],
      [0.79, 0.12],
      [0.72, 0.1],
      [0, 0.1],
    ];
    const flask = new THREE.Mesh(geometry(PreloadHelpers.createVesselGeometry(outline, 96)), glass);
    scene.add(flask);
    const lip = new THREE.Mesh(geometry(new THREE.TorusGeometry(0.235, 0.016, 12, 96)), glass);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 2.3;
    scene.add(lip);
    const beaker = new THREE.Group();
    beaker.position.set(0.82, 2.7, 0);
    beaker.rotation.z = 1;
    const cupProfile = [
      [0, 0.02],
      [0.28, 0.02],
      [0.325, 0.04],
      [0.325, 0.85],
      [0.3, 0.85],
      [0.3, 0.075],
      [0, 0.075],
    ];
    beaker.add(
      new THREE.Mesh(geometry(PreloadHelpers.createVesselGeometry(cupProfile, 64)), glass),
    );
    const sourceGeometry = geometry(new THREE.CylinderGeometry(0.297, 0.297, 1, 64, 12));
    const sourceOriginal = Float32Array.from(sourceGeometry.attributes.position.array);
    const sourceFluid = new THREE.Mesh(sourceGeometry, fluid);
    beaker.add(sourceFluid);
    scene.add(beaker);
    const liquidGeometry = geometry(new THREE.CylinderGeometry(1, 1, 1, 80, 12, true));
    const liquidOriginal = Float32Array.from(liquidGeometry.attributes.position.array);
    const liquid = new THREE.Mesh(liquidGeometry, fluid);
    scene.add(liquid);
    const surfaceGeometry = geometry(new THREE.RingGeometry(0, 1, 80, 20));
    surfaceGeometry.rotateX(-Math.PI / 2);
    const surfaceOriginal = Float32Array.from(surfaceGeometry.attributes.position.array);
    const surface = new THREE.Mesh(surfaceGeometry, fluid);
    scene.add(surface);
    const streamGeometry = geometry(new THREE.CylinderGeometry(1, 1, 1, 12, 36, true));
    const streamOriginal = Float32Array.from(streamGeometry.attributes.position.array);
    const stream = new THREE.Mesh(streamGeometry, streamMaterial);
    scene.add(stream);
    const dropletGeometry = geometry(new THREE.SphereGeometry(0.014, 8, 6));
    const droplets = new THREE.InstancedMesh(dropletGeometry, streamMaterial, 22);
    scene.add(droplets);
    const bubbleMaterial = material(
      new THREE.MeshPhysicalMaterial({
        color: '#fff4bb',
        roughness: 0.2,
        transparent: true,
        opacity: 0.45,
        clearcoat: 1,
      }),
    );
    const bubbles = new THREE.InstancedMesh(
      geometry(new THREE.SphereGeometry(0.009, 8, 6)),
      bubbleMaterial,
      14,
    );
    scene.add(bubbles);
    const floor = new THREE.Mesh(
      geometry(new THREE.PlaneGeometry(40, 40)),
      material(new THREE.MeshBasicMaterial({ color: '#1d2125', toneMapped: false })),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.025;
    scene.add(floor);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const shadowContext = shadowCanvas.getContext('2d');
    let shadowTexture: THREE.CanvasTexture | undefined;
    if (shadowContext) {
      const gradient = shadowContext.createRadialGradient(64, 64, 4, 64, 64, 64);
      gradient.addColorStop(0, 'rgba(0,0,0,.45)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      shadowContext.fillStyle = gradient;
      shadowContext.fillRect(0, 0, 128, 128);
      shadowTexture = new THREE.CanvasTexture(shadowCanvas);
      const contact = new THREE.Mesh(
        geometry(new THREE.PlaneGeometry(2.6, 2.6)),
        material(
          new THREE.MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false }),
        ),
      );
      contact.rotation.x = -Math.PI / 2;
      contact.position.y = -0.02;
      scene.add(contact);
    }
    const object = new THREE.Object3D();
    const start = new THREE.Vector3();
    function update(time: number) {
      const state = PreloadHelpers.flaskPourState(time);
      const source = PreloadHelpers.beakerPourState(state.remaining);
      const angle = source.angle * state.motion + 0.45 * (1 - state.motion);
      beaker.rotation.z = angle;
      beaker.position.x =
        0.3 * Math.cos(angle) + 0.85 * Math.sin(angle) + 0.08 + 0.18 * (1 - state.motion);
      sourceFluid.visible = state.remaining > 0;
      const sourceLevel = PreloadHelpers.beakerSurfaceLevel(angle, state.remaining);
      const sourcePositions = sourceGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sourcePositions.count; i++) {
        const j = i * 3,
          x = sourceOriginal[j],
          z = sourceOriginal[j + 2];
        const height = Math.max(
          0,
          Math.min(0.775, (sourceLevel - x * Math.sin(angle)) / Math.cos(angle) - 0.075),
        );
        sourcePositions.setXYZ(i, x, 0.075 + (sourceOriginal[j + 1] + 0.5) * height, z);
      }
      sourcePositions.needsUpdate = true;
      sourceGeometry.computeVertexNormals();
      beaker.updateMatrixWorld(true);
      start.set(-0.3, 0.85, 0).applyMatrix4(beaker.matrixWorld);
      const position = liquidGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < position.count; i++) {
        const j = i * 3,
          f = liquidOriginal[j + 1] + 0.5;
        const y = 0.125 + f * (state.level - 0.125);
        const radius = 0.775 - 0.435 * (y - 0.125);
        const x = liquidOriginal[j] * radius,
          z = liquidOriginal[j + 2] * radius;
        position.setXYZ(
          i,
          x,
          y +
            PreloadHelpers.flaskSurface(x, z, time, state.pouring) * state.motion * Math.pow(f, 4),
          z,
        );
      }
      position.needsUpdate = true;
      liquidGeometry.computeVertexNormals();
      const surfacePositions = surfaceGeometry.attributes.position as THREE.BufferAttribute;
      const surfaceRadius = 0.775 - 0.435 * (state.level - 0.125);
      for (let i = 0; i < surfacePositions.count; i++) {
        const x = surfaceOriginal[i * 3] * surfaceRadius;
        const z = surfaceOriginal[i * 3 + 2] * surfaceRadius;
        surfacePositions.setXYZ(
          i,
          x,
          state.level + PreloadHelpers.flaskSurface(x, z, time, state.pouring) * state.motion,
          z,
        );
      }
      surfacePositions.needsUpdate = true;
      surfaceGeometry.computeVertexNormals();
      stream.visible = state.pouring;
      if (state.pouring) {
        const point = streamGeometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < point.count; i++) {
          const j = i * 3,
            t = 0.5 - streamOriginal[j + 1];
          const radius = (0.028 * state.flow) / Math.pow(1 + t * 2, 0.25);
          const x = start.x + 0.002 * Math.sin(t * 24 - time * 15);
          point.setXYZ(
            i,
            x + streamOriginal[j] * radius,
            start.y + (state.level - start.y) * t,
            streamOriginal[j + 2] * radius,
          );
        }
        point.needsUpdate = true;
        streamGeometry.computeVertexNormals();
      }
      for (let i = 0; i < 22; i++) {
        const age = (time + i * 0.073) % 0.6,
          angle = i * 2.399;
        const outward = 0.12 + ((i * 7) % 11) * 0.015;
        object.position.set(
          0.08 + Math.cos(angle) * outward * age,
          state.level + 0.3 * age - 1.1 * age * age,
          Math.sin(angle) * outward * age,
        );
        const visible = state.pouring && object.position.y >= state.level;
        object.scale.setScalar(visible ? (0.65 + (i % 4) * 0.17) * state.flow : 0);
        object.updateMatrix();
        droplets.setMatrixAt(i, object.matrix);
      }
      droplets.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 14; i++) {
        const phase = time * 2 + i * 2.399,
          r = 0.09 + (i % 5) * 0.055;
        object.position.set(
          Math.cos(phase) * r,
          state.level - 0.03 - (i % 3) * 0.035,
          Math.sin(phase) * r,
        );
        object.scale.setScalar((0.6 + (i % 4) * 0.17) * state.motion);
        object.updateMatrix();
        bubbles.setMatrixAt(i, object.matrix);
      }
      bubbles.instanceMatrix.needsUpdate = true;
      return state.complete;
    }
    function resize() {
      const width = Math.max(1, canvas.clientWidth),
        height = Math.max(1, canvas.clientHeight);
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    let frame = 0,
      last = 0,
      origin = performance.now();
    let hiddenAt: number | undefined;
    const tick = (now: number) => {
      if (document.hidden || now - last < 32) {
        frame = requestAnimationFrame(tick);
        return;
      }
      last = now;
      const complete = update((now - origin) / 1000);
      renderer.render(scene, camera);
      if (complete) onComplete?.();
      else frame = requestAnimationFrame(tick);
    };
    update(reduced ? PreloadHelpers.FLASK_ENTRY_DURATION : 0);
    renderer.render(scene, camera);
    if (reduced) onComplete?.();
    else frame = requestAnimationFrame(tick);
    const visibility = () => {
      if (document.hidden) hiddenAt = performance.now();
      else if (hiddenAt !== undefined) {
        origin += performance.now() - hiddenAt;
        hiddenAt = undefined;
        last = 0;
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return {
      dispose: () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        geometries.forEach((item) => item.dispose());
        materials.forEach((item) => item.dispose());
        environment.dispose();
        shadowTexture?.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      },
    };
  }

  private static integrateBeakerVolume(heightAt: (x: number) => number): number {
    let volume = 0;
    for (let i = 0; i < 64; i++) {
      const x = -0.3 + ((i + 0.5) * 0.6) / 64;
      const height = Math.max(0, Math.min(0.775, heightAt(x)));
      volume += (height * 2 * Math.sqrt(0.3 ** 2 - x * x) * 0.6) / 64;
    }
    return volume;
  }
  private static createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
    });
    renderer.setClearColor('#1d2125');
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    return renderer;
  }
  private static createEnvironment(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
    const generator = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    try {
      return generator.fromScene(room, 0.035);
    } finally {
      room.dispose();
      generator.dispose();
    }
  }
  private static createVesselGeometry(profile: number[][], segments: number): THREE.LatheGeometry {
    return new THREE.LatheGeometry(
      profile.map(([radius, height]) => new THREE.Vector2(radius, height)),
      segments,
    );
  }
}
