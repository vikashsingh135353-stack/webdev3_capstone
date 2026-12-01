import * as THREE from 'three';
import { useStage, glowSprite, COLORS } from './useStage.js';
import { daysSince, plural } from '../lib/format.js';

/** Each waiting question is a lantern. The longer it has waited, the higher it floats. */
export default function WaitingLanterns({ questions, onSelect }) {
  const shown = questions.slice(0, 12);
  const signature = shown.map((q) => q.id).join();

  const { host, labels, failed } = useStage(
    ({ scene, world }) => {
      scene.add(new THREE.AmbientLight(0xffffff, 1.2));
      const longest = Math.max(...shown.map((q) => daysSince(q.createdAt)), 4);
      const floor = -1.8;

      for (const radius of [1.4, 2.6, 3.8]) {
        const circle = new THREE.EllipseCurve(0, 0, radius, radius * 0.62);
        const points = circle.getPoints(80).map((p) => new THREE.Vector3(p.x, floor, p.y));
        world.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: COLORS.line, transparent: true, opacity: 0.5 })));
      }

      const anchors = [];
      const lanterns = shown.map((q, i) => {
        const x = shown.length === 1 ? 0 : (i / (shown.length - 1) - 0.5) * 7.4;
        const z = Math.sin(i * 2.4) * 1.5;
        const y = floor + 0.7 + (daysSince(q.createdAt) / longest) * 2.7;
        const color = daysSince(q.createdAt) >= 10 ? COLORS.coral : COLORS.amber;
        const lantern = new THREE.Group();
        lantern.position.set(x, y, z);
        const shell = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshBasicMaterial({ color, wireframe: true }),
        );
        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshBasicMaterial({ color: 0xfff4dc }));
        lantern.add(shell, core, glowSprite(color, 1.6, 0.75));
        const stem = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, floor, z), new THREE.Vector3(x, y - 0.25, z)]),
          new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.3 }),
        );
        world.add(lantern, stem);
        anchors.push(new THREE.Vector3(x, y + 0.48, z));
        return { lantern, shell, y };
      });

      return {
        anchors,
        radius: 4.2,
        height: 2.2,
        update(time) {
          lanterns.forEach(({ lantern, shell, y }, i) => {
            lantern.position.y = y + Math.sin(time * 1.3 + i) * 0.08;
            shell.rotation.set(time * 0.3, time * 0.6 + i, 0);
          });
        },
      };
    },
    [signature],
    { pitch: 0.14, spin: 0.3, swing: 0.35 },
  );

  return (
    <div ref={host} className={`stage ${failed ? 'stage--flat' : ''}`} role="group" aria-label="Questions waiting for an answer">
      {shown.map((q, i) => (
        <button
          key={q.id}
          ref={(el) => (labels.current[i] = el)}
          className="stage__label stage__label--lantern"
          aria-label={`${q.title}, waiting ${plural(daysSince(q.createdAt), 'day')}`}
          onClick={() => onSelect(q.id)}
        >
          {daysSince(q.createdAt)}d<span className="stage__tip">{q.title}</span>
        </button>
      ))}
    </div>
  );
}
