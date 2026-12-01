import * as THREE from 'three';
import { useStage, glowSprite, COLORS } from './useStage.js';
import { plural } from '../lib/format.js';

/** A 3D map of tags: bigger means more questions, lines join tags used together. */
export default function TagConstellation({ tags, links, onSelect }) {
  const shown = tags.slice(0, window.innerWidth < 600 ? 10 : 14);
  const signature = JSON.stringify([shown.map((t) => [t.tag, t.questions, t.stale]), links]);

  const { host, labels, failed } = useStage(
    ({ scene, world }) => {
      scene.add(new THREE.AmbientLight(0xffffff, 1.1));
      const sun = new THREE.DirectionalLight(0xffffff, 2);
      sun.position.set(3, 5, 6);
      scene.add(sun);

      const R = 3;
      const most = Math.max(...shown.map((t) => t.questions), 1);
      const positions = new Map();
      const nodes = shown.map((tag, i) => {
        // Spread the points evenly over a sphere (golden-angle spiral).
        const y = shown.length === 1 ? 0 : 1 - (i / (shown.length - 1)) * 1.7 - 0.15;
        const ring = Math.sqrt(1 - y * y);
        const theta = i * Math.PI * (3 - Math.sqrt(5));
        const position = new THREE.Vector3(Math.cos(theta) * ring * R * 1.18, y * R * 0.9, Math.sin(theta) * ring * R * 1.18);
        positions.set(tag.tag, position);

        const color = tag.stale ? COLORS.coral : tag.answered === tag.questions ? COLORS.green : COLORS.violet;
        const size = 0.1 + Math.sqrt(tag.questions / most) * 0.2;
        const node = new THREE.Mesh(
          new THREE.IcosahedronGeometry(size, 1),
          new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.35, flatShading: true, roughness: 0.4 }),
        );
        node.position.copy(position);
        const glow = glowSprite(color, size * 6, 0.55);
        glow.position.copy(position);
        world.add(node, glow);
        return node;
      });

      const edges = links
        .filter((l) => positions.has(l.a) && positions.has(l.b))
        .map((l) => {
          const from = positions.get(l.a);
          const to = positions.get(l.b);
          // Bow each line outwards so it reads as a path around the globe.
          const middle = from.clone().add(to).multiplyScalar(0.5);
          middle.setLength(middle.length() * 1.18 + 0.2);
          return { curve: new THREE.QuadraticBezierCurve3(from, middle, to), count: l.count };
        });
      for (const { curve, count } of edges) {
        const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(32));
        const material = new THREE.LineBasicMaterial({ color: COLORS.line, transparent: true, opacity: Math.min(0.35 + count * 0.15, 0.9) });
        world.add(new THREE.Line(geometry, material));
      }

      // Sparks travelling along the lines, like answers on their way.
      const sparks = edges.map(() => glowSprite(COLORS.amber, 0.32, 0.95));
      sparks.forEach((s) => world.add(s));

      const dust = new Float32Array(420 * 3);
      for (let i = 0; i < 420; i++) {
        const v = new THREE.Vector3().randomDirection().multiplyScalar(3.6 + Math.random() * 3.5);
        dust.set([v.x, v.y, v.z], i * 3);
      }
      const dustGeometry = new THREE.BufferGeometry();
      dustGeometry.setAttribute('position', new THREE.BufferAttribute(dust, 3));
      world.add(new THREE.Points(dustGeometry, new THREE.PointsMaterial({ color: 0xbdb5ff, size: 0.03, transparent: true, opacity: 0.6 })));

      return {
        radius: 4,
        height: 3.2,
        anchors: shown.map((t, i) => positions.get(t.tag).clone().add(new THREE.Vector3(0, -(nodes[i].geometry.parameters.radius + 0.24), 0))),
        update(time) {
          // Nodes grow into place once when the map first appears.
          const grow = 1 - Math.pow(1 - Math.min(time / 1.2, 1), 3);
          nodes.forEach((node, i) => {
            node.scale.setScalar(0.2 + grow * 0.8);
            node.rotation.y = time * 0.4 + i;
          });
          sparks.forEach((spark, i) => edges[i].curve.getPoint((time * 0.16 + i * 0.37) % 1, spark.position));
        },
      };
    },
    [signature],
  );

  return (
    <div ref={host} className={`stage ${failed ? 'stage--flat' : ''}`} role="group" aria-label="Map of popular tags">
      {shown.map((t, i) => (
        <button
          key={t.tag}
          ref={(el) => (labels.current[i] = el)}
          className="stage__label"
          title={`${plural(t.questions, 'question')}${t.stale ? `, ${t.stale} waiting 3+ days` : ''}`}
          onClick={() => onSelect(t.tag)}
        >
          {t.tag}
        </button>
      ))}
    </div>
  );
}
