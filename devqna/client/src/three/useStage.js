import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

/**
 * Shared set-up for every 3D view: renderer, sizing, drag to rotate, pausing when
 * off screen, HTML labels that follow 3D points, and full clean-up.
 *
 * `build(stage)` adds objects to `stage.world` and may return
 *   { anchors, radius, height, update(time, delta) }
 * where anchors[i] is the 3D position of the label stored in labels.current[i].
 */
export function useStage(build, deps, { spin = 0.12, pitch = 0.18, swing = Infinity } = {}) {
  const host = useRef(null);
  const labels = useRef([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch {
      setFailed(true); // no WebGL: the labels are shown as a plain list instead
      return undefined;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.setAttribute('aria-hidden', 'true');
    element.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const world = new THREE.Group();
    scene.add(world);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const parts = build({ scene, world, camera, reduced }) || {};
    const { anchors = [], radius = 4, height = radius, update } = parts;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = element;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // Pull the camera back far enough for the content to fit both ways.
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const distance = Math.max(height / half, radius / (half * camera.aspect)) * 1.08 + radius * 0.35;
      camera.position.set(0, Math.sin(pitch) * distance, Math.cos(pitch) * distance);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(element);
    resize();

    // Drag to rotate. Vertical touch movement still scrolls the page (see CSS touch-action).
    let dragging = null;
    let velocity = 0;
    let angle = 0;
    let hovering = false;
    const down = (e) => {
      if (e.target.closest('button, a')) return;
      dragging = e.clientX;
      element.setPointerCapture(e.pointerId);
    };
    const move = (e) => {
      if (dragging === null) return;
      velocity = (e.clientX - dragging) * 0.006;
      angle += velocity;
      dragging = e.clientX;
    };
    const up = () => {
      dragging = null;
    };
    const enter = () => {
      hovering = true;
    };
    const leave = () => {
      hovering = false;
    };
    const events = {
      pointerdown: down, pointermove: move, pointerup: up, pointercancel: up,
      pointerenter: enter, pointerleave: leave, focusin: enter, focusout: leave,
    };
    Object.entries(events).forEach(([name, handler]) => element.addEventListener(name, handler));

    const point = new THREE.Vector3();
    const timer = new THREE.Timer();
    let time = 0;
    let idle = 0;

    const frame = (stamp) => {
      timer.update(stamp);
      const delta = Math.min(timer.getDelta(), 0.05);
      time += reduced ? 0 : delta;
      if (dragging === null) {
        angle += velocity;
        velocity *= 0.92;
      }
      // Stop turning while someone is pointing at the view, so labels are easy to click.
      if (!reduced && !hovering && dragging === null) {
        if (swing === Infinity) angle += spin * delta;
        else idle += delta; // a limited swing keeps flat layouts facing the viewer
      }
      const sway = swing === Infinity ? 0 : Math.sin(idle * spin) * swing;
      world.rotation.y = angle + sway;
      update?.(reduced ? 10 : time, delta);
      renderer.render(scene, camera);

      world.updateMatrixWorld();
      anchors.forEach((anchor, i) => {
        const label = labels.current[i];
        if (!label) return;
        point.copy(anchor).applyMatrix4(world.matrixWorld);
        const depth = THREE.MathUtils.clamp((point.z + radius) / (radius * 2), 0, 1); // 0 back, 1 front
        point.project(camera);
        const x = (point.x * 0.5 + 0.5) * element.clientWidth;
        const y = (-point.y * 0.5 + 0.5) * element.clientHeight;
        label.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) scale(${0.8 + depth * 0.25})`;
        label.style.opacity = String(0.35 + depth * 0.65);
        label.style.zIndex = String(Math.round(depth * 100));
        label.style.pointerEvents = depth < 0.25 ? 'none' : 'auto';
      });
    };

    // Only animate while the view is visible.
    let onScreen = true;
    const sync = () => renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
    const watcher = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    watcher.observe(element);
    document.addEventListener('visibilitychange', sync);
    sync();

    return () => {
      renderer.setAnimationLoop(null);
      watcher.disconnect();
      resizer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      Object.entries(events).forEach(([name, handler]) => element.removeEventListener(name, handler));
      scene.traverse((object) => {
        object.geometry?.dispose();
        for (const material of [object.material].flat().filter(Boolean)) {
          material.map?.dispose();
          material.dispose();
        }
      });
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
    // The caller decides when the scene must be rebuilt.
  }, deps);

  return { host, labels, failed };
}

/** A soft round glow used behind points of light. */
export function glowSprite(color, size, opacity = 0.7) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(0.25, 'rgba(255,255,255,0.35)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: texture, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  sprite.scale.setScalar(size);
  return sprite;
}

export const COLORS = { violet: 0x9b8cff, green: 0x4fdca4, coral: 0xff8a6e, amber: 0xffc54d, line: 0x6f66c9 };
