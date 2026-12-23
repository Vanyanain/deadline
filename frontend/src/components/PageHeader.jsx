/** Shared command bar — the same header skeleton on every screen.
 *  Left: optional eyebrow (date/context) + title (+ accent) + subtitle.
 *  Right: optional `extra` node (e.g. mood) then the single primary `action`.
 *  Sits on a glass surface so text never washes out over the bright cosmos core. */
export default function PageHeader({ eyebrow, title, accent, subtitle, extra, action }) {
  return (
    <header className="relative glass-card rounded-2xl px-unit-lg py-unit-md mb-gutter flex items-center gap-3 sm:gap-4 animate-fade-in-up">
      <div className="min-w-0 flex-1">
        {eyebrow && (
          <p className="text-[11px] uppercase tracking-widest text-on-surface-variant font-bold mb-0.5 opacity-80">
            {eyebrow}
          </p>
        )}
        <h1 className="font-headline-md text-headline-md font-bold tracking-tight truncate leading-tight">
          {title}
          {accent && <>, <span className="text-primary">{accent}</span></>}
        </h1>
        {subtitle && (
          <p className="text-on-surface-variant text-body-sm mt-0.5 truncate">{subtitle}</p>
        )}
      </div>
      {extra}
      {action}
      {/* thin accent underline — the shared signature of the command bar */}
      <span
        className="pointer-events-none absolute left-unit-lg right-unit-lg bottom-0 h-[2px] rounded-full"
        style={{ background: "linear-gradient(90deg, transparent, rgb(var(--primary) / 0.45), transparent)" }}
        aria-hidden="true"
      />
    </header>
  );
}
