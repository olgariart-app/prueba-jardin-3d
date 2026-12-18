import { useEffect, useState } from 'react';
import { World } from './world/World';
import { START_POSITION, type Vec2 } from './world/layout';
import { setState, useAppState } from './state';
import { clear, load, requestPersistence } from './storage';

declare const __APP_VERSION__: string;

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function Row({ label, value, ok }: { label: string; value: string; ok?: boolean | null }) {
  const cls = ok === true ? 'ok' : ok === false ? 'bad' : '';
  return (
    <div className="row">
      <span>{label}</span>
      <strong className={cls}>{value}</strong>
    </div>
  );
}

function Diagnostics({ onClose }: { onClose: () => void }) {
  const s = useAppState();
  const standalone = isStandalone();
  return (
    <div className="panel diag">
      <div className="panel-head">
        <h2>Diagnóstico</h2>
        <button onClick={onClose} aria-label="Cerrar">✕</button>
      </div>
      <Row label="Fotogramas por segundo" value={`${s.fps} (mín. ${s.fpsMin})`} ok={s.fps ? s.fps >= 50 : null} />
      <Row label="Llamadas de dibujo / triángulos" value={`${s.drawCalls} / ${s.triangles.toLocaleString('es-ES')}`} />
      <Row label="Resolución (píxeles por punto)" value={String(s.dpr)} />
      <Row label="Abierta como app (sin barras)" value={standalone ? 'Sí' : 'No, en Safari'} ok={standalone} />
      <Row label="Conexión" value={s.online ? 'Con conexión' : 'Sin conexión'} />
      <Row label="Modelo GLB del personaje" value={s.modelLoaded ? 'Cargado' : 'Cargando…'} ok={s.modelLoaded} />
      <Row
        label="Almacenamiento persistente"
        value={s.persisted === null ? 'No disponible' : s.persisted ? 'Concedido' : 'No concedido'}
        ok={s.persisted}
      />
      <Row label="Último guardado" value={s.savedAt ?? '—'} />
      <Row label="Interacciones con parcelas" value={String(s.interactions)} />
      <Row label="Pérdidas del contexto 3D" value={String(s.contextLost)} ok={s.contextLost === 0} />
      <div className="actions">
        <button
          onClick={async () => setState({ persisted: await requestPersistence() })}
        >
          Pedir almacenamiento persistente
        </button>
        <button
          className="secondary"
          onClick={async () => {
            await clear();
            location.reload();
          }}
        >
          Borrar datos de prueba
        </button>
      </div>
      <p className="version">Versión {__APP_VERSION__}</p>
    </div>
  );
}

function PlotPanel() {
  const { activePlot } = useAppState();
  if (!activePlot) return null;
  const n = activePlot.replace('parcela-', '');
  return (
    <div className="panel plot">
      <div>
        <h2>Parcela {n}</h2>
        <p>El personaje ha llegado. Aquí irán plantar y recoger.</p>
      </div>
      <button onClick={() => setState({ activePlot: null })}>Cerrar</button>
    </div>
  );
}

export function App() {
  const [initial, setInitial] = useState<Vec2 | null>(null);
  const [ready, setReady] = useState(false);
  const [showDiag, setShowDiag] = useState(false);
  const s = useAppState();

  useEffect(() => {
    load()
      .then((saved) => {
        if (saved) {
          setInitial(saved.position);
          setState({
            interactions: saved.interactions,
            restoredFrom: saved.position,
            savedAt: `${new Date(saved.savedAt).toLocaleString('es-ES')} (recuperado)`,
          });
        } else {
          setInitial(START_POSITION);
        }
      })
      .catch(() => setInitial(START_POSITION))
      .finally(() => setReady(true));
    requestPersistence()
      .then((p) => setState({ persisted: p }))
      .catch(() => setState({ persisted: null }));
    const on = () => setState({ online: navigator.onLine });
    window.addEventListener('online', on);
    window.addEventListener('offline', on);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', on);
    };
  }, []);

  return (
    <div className="app">
      {ready && <World initial={initial} />}
      <header className="topbar">
        <span className="title">Jardín · prueba técnica</span>
        <button className="chip" onClick={() => setShowDiag((v) => !v)}>
          {s.fps ? `${s.fps} fps` : 'Diagnóstico'}
        </button>
      </header>
      {!s.modelLoaded && <div className="loading">Cargando el jardín…</div>}
      {showDiag && <Diagnostics onClose={() => setShowDiag(false)} />}
      {!showDiag && <PlotPanel />}
      {!showDiag && s.viewZoomed && (
        <button
          className="chip reset-view"
          onClick={() => setState({ resetViewTick: s.resetViewTick + 1 })}
        >
          Ver todo el jardín
        </button>
      )}
      {!showDiag && !s.activePlot && (
        <p className="hint">
          Toca el suelo para caminar · toca una parcela para ir hasta ella · pellizca con dos dedos para acercar
        </p>
      )}
    </div>
  );
}
