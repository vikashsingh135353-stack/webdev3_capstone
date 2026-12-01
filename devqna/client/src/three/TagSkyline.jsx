import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useStage, glowSprite, COLORS } from './useStage.js';
import { plural } from '../lib/format.js';

/** One tower per tag. Height is the number of questions; green is answered, coral is not. */
export default function TagSkyline({ tags, selected, onSelect }) {
  // Fewer towers on small screens keep the labels readable.
  const shown = tags.slice(0, window.innerWidth < 600 ? 8 : 12);
  const signature = JSON.stringify(shown.map((t) => [t.tag, t.answered, t.unanswered]));
  const selectedRef = useRef(selected);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);

  const { host, labels, failed } = useStage(
    ({ scene, world }) => {
      scene.add(new THREE.HemisphereLight(0xe8e4ff, 0x1c1850, 1.7));
      const sun = new THREE.DirectionalLight(0xffffff, 1.8);
      sun.position.set(5, 8, 4);
      scene.add(sun);

      const columns = Math.min(4, shown.length);
      const rows = Math.ceil(shown.length / columns);
      const gap = 1.75;
      const most = Math.max(...shown.map((t) => t.questions), 1);
      const unit = 3.2 / most;
      const floor = -1.2;

      const grid = new THREE.GridHelper(Math.max(columns, rows) * gap + 1.2, Math.max(columns, rows) * 2, COLORS.line, 0x302b73);
      grid.position.y = floor;
      world.add(grid);

      const box = new THREE.BoxGeometry(0.85, 1, 0.85);
      const outline = new THREE.EdgesGeometry(box);
      const anchors = [];
      const towers = shown.map((tag, i) => {
        const x = ((i % columns) - (columns - 1) / 2) * gap;
        // The busiest tags go to the back so they do not hide the smaller ones.
        const z = (Math.floor(i / columns) - (rows - 1) / 2) * gap;
        const tower = new THREE.Group();
        tower.position.set(x, floor, z);
        let base = 0;
        for (const [value, color] of [[tag.answered, COLORS.green], [tag.unanswered, COLORS.coral]]) {
          if (!value) continue;
          const h = value * unit;
          const block = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color, roughness: 0.45, emissive: color, emissiveIntensity: 0.12 }));
          block.scale.y = h;
          block.position.y = base + h / 2;
          const edge = new THREE.LineSegments(outline, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }));
          block.add(edge);
          tower.add(block);
          base += h;
        }
        const glow = glowSprite(COLORS.amber, 1.8, 0);
        glow.position.y = base + 0.1;
        tower.add(glow);
        world.add(tower);
        anchors.push(new THREE.Vector3(x, floor + base + 0.35, z));
        return { tower, glow, tag: tag.tag };
      });

      return {
        anchors,
        radius: (Math.max(columns, rows) * gap) / 2 + 0.7,
        height: 3.3,
        update(time) {
          towers.forEach(({ tower, glow, tag }, i) => {
            const grow = 1 - Math.pow(1 - THREE.MathUtils.clamp((time - i * 0.06) / 0.9, 0, 1), 3);
            tower.scale.y = Math.max(grow, 0.001);
            const active = selectedRef.current === tag;
            glow.material.opacity += ((active ? 0.95 : 0) - glow.material.opacity) * 0.2;
          });
        },
      };
    },
    [signature],
    { pitch: 0.52, spin: 0.35, swing: 0.28 },
  );

  return (
    <div ref={host} className={`stage ${failed ? 'stage--flat' : ''}`} role="group" aria-label="Questions per tag, answered and unanswered">
      {shown.map((t, i) => (
        <button
          key={t.tag}
          ref={(el) => (labels.current[i] = el)}
          className="stage__label"
          aria-pressed={selected === t.tag}
          title={`${plural(t.questions, 'question')}: ${t.answered} answered, ${t.unanswered} unanswered`}
          onClick={() => onSelect(t.tag)}
        >
          {t.tag} <b>{t.questions}</b>
        </button>
      ))}
    </div>
  );
}
