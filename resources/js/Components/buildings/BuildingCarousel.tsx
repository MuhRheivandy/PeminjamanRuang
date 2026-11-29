import { useEffect, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link, router } from '@inertiajs/react';
import ReflectiveCard from './ReflectiveCard';
import './BuildingCarousel.css';

export type Building = {
  id: string | number;
  name: string;
  roomCount: number;
  href: string;
  description?: string;
  isMaintenance?: boolean;
  maintenanceReason?: string;
};
export default function BuildingCarousel({ buildings }: { buildings: Building[] }) {
  const [selectedId, setSelectedId] = useState<Building['id'] | null>(null);
  const [reduced, setReduced] = useState(true);
  const [exiting, setExiting] = useState(false);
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
    if (count > 1 && !exiting) setSelectedId(buildings[(index + delta + count) % count].id);
  };
  const openBuilding = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || reduced) return;
    e.preventDefault();
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      router.visit(href);
    }, 220);
  };
  if (!active) return <p className="rk-buildings-empty">Belum ada gedung yang tersedia.</p>;
  return (
    <section className={`rk-buildings${exiting ? ' is-exiting' : ''}`} aria-label="Pilihan gedung" aria-roledescription="carousel"
      data-active-building={String(active.id)} data-active-index={index}>
      <div className="rk-buildings-stage" tabIndex={0} aria-label="Gunakan panah kiri atau kanan untuk memilih gedung"
        onKeyDown={e => {
          if ((e.target as HTMLElement).closest('a,button,input,textarea,select')) return;
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); go(e.key === 'ArrowLeft' ? -1 : 1); }
        }}>
        {buildings.map((building, i) => {
          let offset = (i - index + count) % count;
          if (offset > count / 2) offset -= count;
          const current = offset === 0;
          if (Math.abs(offset) > 1) return null;
          return <div key={building.id} className={`rk-building-slide ${current ? 'is-active' : 'is-side'}`}
            role="group" aria-roledescription="slide" aria-label={`${building.name}, ${i + 1} dari ${count}`}
            style={{ '--offset': offset, zIndex: current ? 3 : 1 } as CSSProperties}>
            <ReflectiveCard width="100%" height="100%" theme="dark" webcam={false}
              tint="#ffffff" metalness={1} roughness={0.3} blurStrength={6} shine={1}
              glare={0.5} grayscale={1} warp={0.6} warpScale={1} bevel={3}
              tiltStrength={12} radius={24} enableTilt={current && !reduced} intro={false}>
              <div className="rk-building-header">
                <span>RuangKampus</span>
                {building.isMaintenance ? (
                  <span className="rk-maint-pill">Dalam perbaikan</span>
                ) : (
                  <span>{building.roomCount} ruangan</span>
                )}
              </div>
              <div className="rk-building-identity"><span className="rk-building-eyebrow">GEDUNG</span>
                <h2>{building.name}</h2>
                <p>{building.description ?? 'Temukan ruangan untuk kegiatanmu.'}</p>
                {building.isMaintenance && (
                  <div className="rk-maint-box">
                    {building.maintenanceReason || 'Gedung ini sedang dalam perbaikan dan tidak dapat dipinjam sementara.'}
                  </div>
                )}
              </div>
              <div className="rk-building-footer">
                <span>{String(i + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</span>
                {current ? (
                  building.isMaintenance ? (
                    <span className="rk-building-link rk-building-link--disabled" aria-disabled="true">Tidak tersedia</span>
                  ) : (
                    <Link href={building.href} prefetch className="rk-building-link" onClick={e => openBuilding(e, building.href)}>Lihat ruangan</Link>
                  )
                ) : <span aria-hidden="true">Klik untuk memilih</span>}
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
