import { RotateCcw, RotateCw, Undo2 } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { outputSize } from '../../engine/photo';
import {
  ASPECTS, PHOTO_FORMATS, centeredCrop, dragCorner, moveCrop, rotateCrop, rotatedSize, turn, type Aspect, type Corner, type PhotoFormat, type Rect,
} from '../../engine/photoPlan';
import { editOf, orderedPhotos, useStore } from '../../model/store';
import { Button } from '../components/Button';
import { SavePanel, SelectRow } from '../components/SaveCard';
import { TaskHeader } from '../tasks/TaskHeader';
import { useSpin } from '../motion';

const FULL: Rect = { x: 0, y: 0, w: 1, h: 1 };
const CORNERS: Corner[] = ['nw', 'ne', 'sw', 'se'];

export function PhotoCrop({ onSave }: { onSave(): void }) {
  const s = useStore();
  const photos = orderedPhotos(s).filter((p) => p.width);
  const i = Math.min(s.current, photos.length - 1);
  const photo = photos[i];
  const stage = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ w: 800, h: 480 });
  const drag = useRef<{ corner: Corner | 'move'; start: Rect; x: number; y: number } | null>(null);
  // While dragging, the box follows the pointer exactly; otherwise it glides (shape change, undo).
  const [dragging, setDragging] = useState(false);
  // While the photo turns, the crop box steps aside and comes back when it has landed.
  const [turning, setTurning] = useState(false);
  const turnTimer = useRef(0);
  const spin = useSpin();
  useEffect(() => () => clearTimeout(turnTimer.current), []);

  // Fit the photo into the space the stage has.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setRoom({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  if (!photo) return null;
  const edit = editOf(s, photo.id);
  const r = rotatedSize(photo.width!, photo.height!, edit.rotate);
  const k = Math.min(room.w / r.w, room.h / r.h);
  const shown = { w: Math.max(1, Math.floor(r.w * k)), h: Math.max(1, Math.floor(r.h * k)) };
  const crop = edit.crop ?? FULL;
  const out = outputSize(photo.width!, photo.height!, edit);

  const setCrop = (c: Rect) => s.setEdit(photo.id, { crop: c });

  const onDown = (e: PointerEvent, corner: Corner | 'move') => {
    e.preventDefault();
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    s.checkpoint();
    drag.current = { corner, start: crop, x: e.clientX, y: e.clientY };
    setDragging(true);
  };
  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    const rect = box.current?.getBoundingClientRect();
    if (!d || !rect) return;
    if (d.corner === 'move') {
      setCrop(moveCrop(d.start, (e.clientX - d.x) / rect.width, (e.clientY - d.y) / rect.height));
    } else {
      setCrop(dragCorner(d.start, d.corner, (e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height, r.w, r.h, s.aspect));
    }
  };
  const onUp = () => {
    drag.current = null;
    setDragging(false);
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 0.05 : 0.01;
    const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!d) return;
    e.preventDefault();
    s.checkpoint();
    setCrop(moveCrop(crop, d[0], d[1]));
  };

  const rotate = (delta: 90 | -90) => {
    s.checkpoint();
    const next = turn(edit.rotate, delta);
    const nr = rotatedSize(photo.width!, photo.height!, next);
    // A fixed shape stays that shape (a wide crop stays wide); a free crop turns with the photo.
    const c = s.aspect !== 'free' ? centeredCrop(nr.w, nr.h, s.aspect) : edit.crop ? rotateCrop(edit.crop, delta === 90 ? 1 : 3) : null;
    s.setEdit(photo.id, { rotate: next, crop: c });
    setTurning(true);
    clearTimeout(turnTimer.current);
    turnTimer.current = window.setTimeout(() => setTurning(false), 320);
  };

  const imgW = edit.rotate % 180 ? shown.h : shown.w;
  const imgH = edit.rotate % 180 ? shown.w : shown.h;
  const deg = spin(photo.id, edit.rotate);
  const glide = 'duration-300 ease-(--ease-craft)';
  const n = photos.length;

  return (
    <div className="page pt-4 sm:pt-6 pb-32 lg:pb-8">
      <TaskHeader title="Crop or rotate" tip="Drag the corners to choose what stays in the photo" />

      <div className="grid lg:grid-cols-[1fr_320px] gap-6 mt-4">
        <div className="min-w-0">
          <div className="rounded-panel bg-[#2B211C] p-6 overflow-hidden">
            <div ref={stage} className="h-[52vh] min-h-64 max-h-[520px] grid place-items-center">
              <div key={photo.id} ref={box} className={`relative touch-none select-none photo-in transition-[width,height] ${glide}`} style={{ width: shown.w, height: shown.h }} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
                <img
                  src={photo.preview}
                  alt=""
                  draggable={false}
                  className={`absolute left-1/2 top-1/2 max-w-none transition-[transform,width,height] ${glide}`}
                  style={{ width: imgW, height: imgH, transform: `translate(-50%, -50%) rotate(${deg}deg)` }}
                />
                <div
                  role="group"
                  tabIndex={0}
                  aria-label="Crop box. Drag to move, or use the arrow keys"
                  onKeyDown={onKey}
                  onPointerDown={(e) => onDown(e, 'move')}
                  className={`absolute border-[3px] border-dashed border-white cursor-move shadow-[0_0_0_9999px_rgb(43_33_28/0.62)] ${
                    dragging ? '' : `transition-[left,top,width,height,opacity] ${glide}`
                  } ${turning ? 'opacity-0' : ''}`}
                  style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                >
                  {/* Rule of thirds, to help line things up */}
                  <span className="absolute inset-0 pointer-events-none bg-[linear-gradient(90deg,transparent_33%,rgb(255_255_255/0.45)_33%,rgb(255_255_255/0.45)_calc(33%+1px),transparent_calc(33%+1px),transparent_66%,rgb(255_255_255/0.45)_66%,rgb(255_255_255/0.45)_calc(66%+1px),transparent_calc(66%+1px)),linear-gradient(transparent_33%,rgb(255_255_255/0.45)_33%,rgb(255_255_255/0.45)_calc(33%+1px),transparent_calc(33%+1px),transparent_66%,rgb(255_255_255/0.45)_66%,rgb(255_255_255/0.45)_calc(66%+1px),transparent_calc(66%+1px))]" />
                  {CORNERS.map((c) => (
                    <span
                      key={c}
                      onPointerDown={(e) => onDown(e, c)}
                      className="absolute size-11 -translate-x-1/2 -translate-y-1/2 grid place-items-center cursor-nwse-resize"
                      style={{ left: c.includes('w') ? 0 : '100%', top: c.includes('n') ? 0 : '100%', cursor: c === 'ne' || c === 'sw' ? 'nesw-resize' : 'nwse-resize' }}
                    >
                      <span className="size-[26px] rounded-full bg-white border-4 border-coral shadow-[0_2px_6px_rgb(0_0_0/0.3)]" />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mt-4">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Shape">
              {(Object.keys(ASPECTS) as Aspect[]).map((a) => (
                <button
                  key={a}
                  role="radio"
                  aria-checked={s.aspect === a}
                  onClick={() => s.setAspect(a)}
                  className={`h-11 px-5 rounded-full border-2 font-semibold cursor-pointer transition-colors ${
                    s.aspect === a ? 'bg-ink border-ink text-bg' : 'bg-card border-line-strong hover:bg-raised'
                  }`}
                >
                  {ASPECTS[a].label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 sm:ml-auto">
              <Button onClick={() => rotate(-90)}><RotateCcw /> Turn left</Button>
              <Button onClick={() => rotate(90)}><RotateCw /> Turn right</Button>
              <Button onClick={s.undo} disabled={s.history.length === 0}><Undo2 /> Undo</Button>
            </div>
          </div>
        </div>

        <SavePanel
          label={n === 1 ? 'Your new photo' : 'This photo will be'}
          figure={edit.crop ? (s.aspect === 'free' ? 'Cropped' : ASPECTS[s.aspect].label) : edit.rotate ? 'Turned' : 'Whole photo'}
          tip={`${out.w} × ${out.h} pixels${n > 1 ? `. The shape applies to all ${n} photos; drag the box on each one to choose what stays.` : ''}`}
          saveLabel={n > 1 ? `Save ${n} photos` : 'Save'}
          onSave={onSave}
          options={<SelectRow label="Save as" value={s.photoFormat} onChange={(v) => s.setPhotoFormat(v as PhotoFormat)} options={(['jpg', 'png', 'webp'] as PhotoFormat[]).map((f) => ({ value: f, label: PHOTO_FORMATS[f].label }))} />}
        >
          {n > 1 && (
            <>
              <div className="text-meta text-muted">Pick a photo to adjust</div>
              <div className="flex flex-wrap gap-2">
                {photos.map((p, j) => (
                  <button
                    key={p.id}
                    onClick={() => s.setCurrent(j)}
                    aria-label={`Photo ${j + 1}: ${p.file.name}`}
                    aria-pressed={j === i}
                    className={`size-16 rounded-tile overflow-hidden cursor-pointer outline-offset-2 ${j === i ? 'outline-[3px] outline-ink' : 'opacity-80 hover:opacity-100'}`}
                  >
                    <img src={p.thumb} alt="" className="w-full h-full object-cover transition-transform duration-300 ease-(--ease-craft)" style={{ transform: `rotate(${spin(`thumb-${p.id}`, editOf(s, p.id).rotate)}deg)` }} />
                  </button>
                ))}
              </div>
            </>
          )}
        </SavePanel>
      </div>
    </div>
  );
}
