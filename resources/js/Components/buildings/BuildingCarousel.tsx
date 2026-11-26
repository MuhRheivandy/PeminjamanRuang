import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { Link } from '@inertiajs/react';
import ReflectiveCard from './ReflectiveCard';
import './BuildingCarousel.css';

export type Building = { id: string | number; name: string; roomCount: number; href: string; description?: string };
export default function BuildingCarousel({ buildings }: { buildings: Building[] }) {
  const [selectedId, setSelectedId] = useState<Building['id'] | null>(null);
  const [reduced, setReduced] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [dragX, setDragX] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ id: number; x: number; y: number; horizontal: boolean } | null>(null);
  const suppressClick = useRef(false);
  const count = buildings.length;
  const found = buildings.findIndex(b => b.id === selectedId);
  const index = found < 0 ? 0 : found;
  const active = buildings[index];
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(query.matches);
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    if (selectedId !== null && !buildings.some(building => building.id === selectedId)) {
      setSelectedId(buildings[0]?.id ?? null);
    }
  }, [buildings, selectedId]);
  const go = (delta: number) => {
    if (count > 1) setSelectedId(buildings[(index + delta + count) % count].id);
  };
  const settle = (pointerId: number, clientX: number, cancelled = false) => {
    const g = gesture.current;
    if (!g || g.id !== pointerId) return;
    if (!cancelled && g.horizontal && Math.abs(clientX - g.x) >= 45) go(clientX < g.x ? 1 : -1);
    gesture.current = null;
    setDragging(false);
    setDragX(0);
    const stage = stageRef.current;
    if (stage?.hasPointerCapture(pointerId)) stage.releasePointerCapture(pointerId);
  };
  useEffect(() => {
    const up = (e: globalThis.PointerEvent) => settle(e.pointerId, e.clientX);
    const cancel = (e: globalThis.PointerEvent) => settle(e.pointerId, e.clientX, true);
    const reset = () => {
      gesture.current = null;
      setDragging(false);
      setDragX(0);
    };
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', cancel, true);
    window.addEventListener('blur', reset);
    return () => {
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', cancel, true);
      window.removeEventListener('blur', reset);
    };
  }, [buildings, count, index]);
  const down = (e: PointerEvent<HTMLDivElement>) => {
    suppressClick.current = false;
    if (!e.isPrimary || e.button !== 0 || count < 2) return;
    if ((e.target as HTMLElement).closest('a,button,input,select,textarea')) return;
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, horizontal: false };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    const x = e.clientX - g.x, y = e.clientY - g.y;
    if (!g.horizontal && Math.abs(y) > 10 && Math.abs(y) > Math.abs(x)) { gesture.current = null; return; }
    if (!g.horizontal && Math.abs(x) > 8 && Math.abs(x) > Math.abs(y)) {
      g.horizontal = true;
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
      suppressClick.current = true;
    }
    if (g.horizontal) setDragX(Math.max(-110, Math.min(110, x)));
  };
  if (!active) return <p className="rk-buildings-empty">Belum ada gedung yang tersedia.</p>;
  return (
    <section className="rk-buildings" aria-label="Pilihan gedung" aria-roledescription="carousel"
      data-active-building={String(active.id)} data-active-index={index}>
      <div ref={stageRef} className={`rk-buildings-stage${dragging ? ' is-dragging' : ''}`} tabIndex={0} aria-label="Gunakan panah kiri atau kanan untuk memilih gedung"
        onKeyDown={e => {
          if ((e.target as HTMLElement).closest('a,button,input,textarea,select')) return;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); }
        }} onPointerDown={down} onPointerMove={move} onPointerUp={e => settle(e.pointerId, e.clientX)}
        onPointerCancel={e => settle(e.pointerId, e.clientX, true)}
        onClickCapture={e => { if (suppressClick.current) { e.preventDefault(); e.stopPropagation(); suppressClick.current = false; } }}>
        {buildings.map((building, i) => {
          let offset = (i - index + count) % count;
          if (offset > count / 2) offset -= count;
          const current = offset === 0;
          if (Math.abs(offset) > 1) return null;
          return <div key={building.id} className={`rk-building-slide ${current ? 'is-active' : 'is-side'}`}
            role="group" aria-roledescription="slide" aria-label={`${building.name}, ${i + 1} dari ${count}`}
            style={{ '--offset': offset, '--drag': `${dragX}px`, zIndex: current ? 3 : 1 } as CSSProperties}>
            <ReflectiveCard width="100%" height="100%" theme="dark" webcam={false}
              tint="#ffffff" metalness={1} roughness={0.3} blurStrength={6} shine={1}
              glare={0.5} grayscale={1} warp={0.6} warpScale={1} bevel={3}
              tiltStrength={12} radius={24} enableTilt={current && !dragging && !reduced} intro={false}>
              <div className="rk-building-header"><span>RuangKampus</span><span>{building.roomCount} ruangan</span></div>
              <div className="rk-building-identity"><span className="rk-building-eyebrow">GEDUNG</span>
                <h2>{building.name}</h2><p>{building.description ?? 'Temukan ruangan untuk kegiatanmu.'}</p>
              </div>
              <div className="rk-building-footer">
                <span>{String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
                {current ? <Link href={building.href} prefetch className="rk-building-link">Lihat ruangan</Link>
                  : <span aria-hidden="true">Geser untuk memilih</span>}
              </div>
            </ReflectiveCard>
            {!current && <button className="rk-building-select" type="button" aria-label={`Pilih ${building.name}`}
              onClick={() => setSelectedId(building.id)} />}
          </div>;
        })}
      </div>
      <div className="rk-buildings-controls">
        <button type="button" onClick={() => go(-1)} disabled={count < 2} aria-label="Gedung sebelumnya">←</button>
        <button type="button" onClick={() => go(1)} disabled={count < 2} aria-label="Gedung berikutnya">→</button>
      </div>
      <p className="sr-only" aria-live="polite" aria-atomic="true">{active.name} · {index + 1} dari {count} gedung</p>
    </section>
  );
}
