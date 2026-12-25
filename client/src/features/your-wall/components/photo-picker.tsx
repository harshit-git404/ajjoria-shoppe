import { useRef } from 'react';

interface PhotoPickerProps {
  busy: boolean;
  error: string | null;
  onPhoto: (file: File) => void;
  onSample: () => void;
}

const tips = ['Stand back so the whole wall fits', 'Hold the phone level', 'Daylight works best'];

export function PhotoPicker({ busy, error, onPhoto, onSample }: PhotoPickerProps) {
  const library = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const read = (input: HTMLInputElement) => {
    const file = input.files?.[0];
    // Clear it, so choosing the same photo again still counts as a change.
    input.value = '';
    if (file) onPhoto(file);
  };

  return (
    <section className="mx-auto grid max-w-[1600px] gap-8 px-4 pb-16 pt-8 md:px-8 lg:grid-cols-[1fr_1.35fr] lg:items-center lg:gap-14 lg:py-14">
      <div className="space-y-7">
        <h1 className="max-w-xl text-balance font-display text-4xl leading-[1.08] text-primary md:text-6xl">See it on your own wall.</h1>
        <p className="max-w-md text-base leading-7 text-muted-foreground md:text-lg md:leading-8">
          Take a photo of your room, mark the wall, and try real panel designs on it. Your sofa stays in front and your light stays the same.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => camera.current?.click()} className="min-h-12 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-[#24332f] disabled:opacity-60 [@media(pointer:fine)]:hidden">
            Take a photo
          </button>
          <button type="button" disabled={busy} onClick={() => library.current?.click()} className="min-h-12 rounded-full border border-primary bg-white px-6 text-sm font-semibold text-primary hover:bg-[#f5f3f2] disabled:opacity-60 [@media(pointer:fine)]:border-transparent [@media(pointer:fine)]:bg-primary [@media(pointer:fine)]:text-primary-foreground">
            Choose a photo
          </button>
          <button type="button" disabled={busy} onClick={onSample} className="min-h-12 px-3 text-sm font-semibold text-primary underline underline-offset-4 disabled:opacity-60">
            Try our sample room
          </button>
        </div>
        <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(event) => read(event.currentTarget)} aria-label="Take a photo of your wall" />
        <input ref={library} type="file" accept="image/*" hidden onChange={(event) => read(event.currentTarget)} aria-label="Choose a photo of your wall" />
        {error ? <p role="alert" className="max-w-md text-sm font-semibold leading-6 text-[#a3341c]">{error}</p> : null}
        <ul className="space-y-1.5 text-sm leading-6 text-muted-foreground">
          {tips.map((tip) => (
            <li key={tip} className="flex gap-2">
              <span aria-hidden className="material-symbols-outlined text-[18px] text-[#8e6a2f]">check</span>
              {tip}
            </li>
          ))}
        </ul>
        <p className="max-w-md text-sm leading-6 text-primary">Your photo never leaves your device. All the work happens in your browser.</p>
      </div>
      <img src={`${import.meta.env.BASE_URL}looks/your-wall.webp`} alt="A plain painted wall on the left, and the same wall with fluted walnut panels on the right" width={1500} height={1000} className="w-full rounded-[1.25rem] object-cover shadow-[0_30px_90px_rgba(19,33,29,0.14)]" />
    </section>
  );
}
