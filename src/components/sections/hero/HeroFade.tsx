import { cn } from '@/lib/utils';

// Rides the hold rather than mount, so the copy never arrives over a frame the
// photo has not reached.
export function HeroFade({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      data-hero-open
      className={cn(
        '[animation:var(--hero-lift)] motion-reduce:[animation:hero-show_700ms_var(--hero-ease)_both]',
        className,
      )}
      style={{ animationDelay: `${Math.round(delay * 1000)}ms` }}
    >
      {children}
    </div>
  );
}
