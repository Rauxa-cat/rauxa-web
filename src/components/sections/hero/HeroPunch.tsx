const GRADIENT =
  'bg-[linear-gradient(96deg,var(--rauxa-electric)_0_46%,var(--rauxa-pearl)_54%_100%)] [background-size:240%_100%] [-webkit-background-clip:text] [background-clip:text] text-transparent';

// Clipped to the glyphs, the text has no colour of its own, so it disappears
// wherever the background layer does. Forced colours is the case that reaches
// real users.
const FORCED_COLORS =
  'forced-colors:bg-none forced-colors:[-webkit-background-clip:border-box] forced-colors:[background-clip:border-box] forced-colors:text-[CanvasText]';

// The halo is a real element and not a `::before` because generated content
// still reaches the accessibility tree, and `aria-hidden` is the only thing that
// stops the phrase being announced twice.
export function HeroPunch({ text, delay }: { text: string; delay: string }) {
  return (
    <span className="relative block">
      <span
        data-hero-open
        aria-hidden
        className="absolute inset-0 -z-10 block text-[var(--rauxa-electric)] opacity-85 blur-[34px] [animation:hero-halo_var(--hero-ignite)] forced-colors:hidden motion-reduce:[animation:none]"
        style={{ animationDelay: delay }}
      >
        {text}
      </span>
      <span
        data-hero-open
        className={`relative block ${GRADIENT} ${FORCED_COLORS} [animation:hero-sweep_var(--hero-ignite)] motion-reduce:[animation:none]`}
        style={{ animationDelay: delay }}
      >
        {text}
      </span>
    </span>
  );
}
