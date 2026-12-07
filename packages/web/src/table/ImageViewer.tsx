import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocale } from '../i18n/LocaleContext';

const MIN_SCALE = 1;
const MAX_SCALE = 6;
const DOUBLE_TAP_SCALE = 2.5;
const DOUBLE_TAP_MS = 300;

interface View {
  scale: number;
  x: number;
  y: number;
}

const FIT: View = { scale: 1, x: 0, y: 0 };

/**
 * One image full screen, to zoom into a floor plan or a scrap of text. Pinch or the mouse wheel
 * zooms around the fingers/cursor, a double tap toggles between fit and close-up, one finger pans
 * once zoomed in. The +/− buttons do the same for anyone who can't pinch. Closes on × or Esc;
 * while open the page behind doesn't scroll, and focus goes back to what opened it.
 */
export default function ImageViewer({ src, alt, onClose }: { src: string; alt: string; onClose: () => void }) {
  const { t } = useLocale();
  const [view, setView] = useState<View>(FIT);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const lastTap = useRef(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  // The picture's size at 100%: as large as the screen allows, small images included (a 460px
  // floor plan should still fill a desktop screen before any zooming).
  const [fit, setFit] = useState<{ w: number; h: number } | null>(null);

  useEffect(() => {
    function measure() {
      const img = imgRef.current;
      const stage = stageRef.current;
      if (!img || !stage || !img.naturalWidth) return;
      const k = Math.min(stage.clientWidth / img.naturalWidth, stage.clientHeight / img.naturalHeight);
      setFit({ w: img.naturalWidth * k, h: img.naturalHeight * k });
      setView(FIT);
    }
    const img = imgRef.current;
    if (img?.complete) measure();
    img?.addEventListener('load', measure);
    window.addEventListener('resize', measure);
    return () => {
      img?.removeEventListener('load', measure);
      window.removeEventListener('resize', measure);
    };
  }, [src]);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const scrollLock = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    stageRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseRef.current();
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = scrollLock;
      opener?.focus?.();
    };
  }, []);

  /** Keep the picture from being dragged off screen: at a given scale it may move only as far as
   * it overhangs the stage. Its untransformed size is the fitted size. */
  function clamp(v: View): View {
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, v.scale));
    const img = imgRef.current;
    const stage = stageRef.current;
    if (!img || !stage) return { scale, x: 0, y: 0 };
    const maxX = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2);
    const maxY = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2);
    return { scale, x: Math.min(maxX, Math.max(-maxX, v.x)), y: Math.min(maxY, Math.max(-maxY, v.y)) };
  }

  /** Zoom to `scale`, keeping the point (clientX, clientY) where it is on screen. */
  function zoomAt(prev: View, scale: number, clientX: number, clientY: number): View {
    const rect = stageRef.current!.getBoundingClientRect();
    const px = clientX - rect.left - rect.width / 2;
    const py = clientY - rect.top - rect.height / 2;
    const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
    const k = next / prev.scale;
    return clamp({ scale: next, x: px - (px - prev.x) * k, y: py - (py - prev.y) * k });
  }

  function zoomCentre(factor: number) {
    const rect = stageRef.current!.getBoundingClientRect();
    setView((v) => zoomAt(v, v.scale * factor, rect.left + rect.width / 2, rect.top + rect.height / 2));
  }

  function onPointerDown(e: ReactPointerEvent) {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // A pointer the browser no longer counts as active; panning still works without capture.
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      const now = Date.now();
      if (now - lastTap.current < DOUBLE_TAP_MS) {
        lastTap.current = 0;
        setView((v) => (v.scale > 1 ? FIT : zoomAt(v, DOUBLE_TAP_SCALE, e.clientX, e.clientY)));
      } else {
        lastTap.current = now;
      }
    }
  }

  function onPointerMove(e: ReactPointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const pts = [...pointers.current.entries()];
    if (pts.length === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      setView((v) => (v.scale > 1 ? clamp({ ...v, x: v.x + dx, y: v.y + dy }) : v));
    } else if (pts.length === 2) {
      const other = pts.find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(prev.x - other.x, prev.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0) {
        const midX = (e.clientX + other.x) / 2;
        const midY = (e.clientY + other.y) / 2;
        setView((v) => zoomAt(v, (v.scale * after) / before, midX, midY));
      }
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }

  function onPointerUp(e: ReactPointerEvent) {
    pointers.current.delete(e.pointerId);
  }

  // A non-passive listener: React's onWheel can't preventDefault, and the page would scroll.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * 0.002);
      setView((v) => zoomAt(v, v.scale * factor, e.clientX, e.clientY));
    }
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
    // zoomAt/clamp read only refs, so the first render's copies stay correct.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const btn =
    'flex h-11 min-w-11 items-center justify-center border border-ink-line bg-ink/80 px-3 text-lg leading-none text-paper transition-colors hover:text-brass disabled:opacity-40';

  // Into <body>: the handout display is shifted with a CSS transform on wide screens, and a
  // transformed ancestor would pin a `position: fixed` overlay inside itself.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={alt} className="drawer-backdrop-in fixed inset-0 z-50 bg-black/95">
      <div
        ref={stageRef}
        tabIndex={-1}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="flex h-full w-full touch-none select-none items-center justify-center overflow-hidden focus:outline-none"
        style={{ cursor: view.scale > 1 ? 'grab' : 'zoom-in' }}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className="max-w-none object-contain"
          style={{
            width: fit ? `${fit.w}px` : undefined,
            height: fit ? `${fit.h}px` : undefined,
            visibility: fit ? 'visible' : 'hidden',
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
            transformOrigin: 'center',
          }}
        />
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label={t.table.drawerClose}
        className={`absolute right-3 top-[calc(0.75rem+env(safe-area-inset-top))] text-2xl ${btn}`}
      >
        ×
      </button>
      <div className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 gap-2">
        <button
          type="button"
          onClick={() => zoomCentre(1 / 1.5)}
          disabled={view.scale <= MIN_SCALE}
          aria-label={t.table.viewerZoomOut}
          className={btn}
        >
          −
        </button>
        <button
          type="button"
          onClick={() => setView(FIT)}
          disabled={view.scale === 1}
          className={`text-xs tabular-nums ${btn}`}
          aria-label={t.table.viewerFit}
        >
          {Math.round(view.scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => zoomCentre(1.5)}
          disabled={view.scale >= MAX_SCALE}
          aria-label={t.table.viewerZoomIn}
          className={btn}
        >
          +
        </button>
      </div>
    </div>,
    document.body,
  );
}
