/** Previews a display name. Hidden from assistive technology, which already reads the field. */
export function NameTag({ name }: Readonly<{ name: string }>) {
  return (
    <div
      aria-hidden="true"
      className="max-w-md -rotate-3 border-2 border-ink bg-white motion-safe:animate-tag-in"
    >
      <p className="bg-ink px-4 py-2.5 text-xl font-bold text-white">
        Hello, I’m
      </p>
      <p className="px-4 pt-6 pb-8 text-title leading-none headline">
        {name.trim() ? name : '…'}
      </p>
    </div>
  );
}
