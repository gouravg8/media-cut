import { MiniPage } from '../components/Art';

/** A page picture; a drawn-looking page stands in until the real one is ready. */
export function PageThumb({ src, rotate = 0, className = '' }: { src?: string; rotate?: number; className?: string }) {
  return (
    <div className={`relative aspect-[3/4] grid place-items-center ${className}`}>
      {src ? (
        <img
          src={src}
          alt=""
          draggable={false}
          className="absolute inset-0 m-auto max-w-full max-h-full rounded-md shadow-[0_0_0_1px_var(--color-line)] bg-white transition-[transform,max-width,max-height] duration-300 ease-(--ease-craft)"
          style={{ transform: rotate ? `rotate(${rotate}deg)` : undefined, maxWidth: rotate % 180 ? '75%' : undefined, maxHeight: rotate % 180 ? '75%' : undefined }}
        />
      ) : (
        <MiniPage className="!w-full !h-full !p-[14%] !gap-[7%]" />
      )}
    </div>
  );
}
