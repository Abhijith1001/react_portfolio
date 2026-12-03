import { cn } from '@/lib/utils';

const VARIANTS = {
  primary:
    'bg-primary text-white shadow-[0_8px_24px_-10px_rgb(59_130_246/0.8)] hover:bg-[#4b8ff8] active:bg-[#336fd6] border border-white/10',
  secondary: 'bg-white/[0.06] text-ink border border-line hover:bg-white/[0.1] hover:border-line-strong',
  ghost: 'text-muted hover:text-ink hover:bg-white/[0.06] border border-transparent',
  outline: 'border border-electric/40 text-electric hover:bg-electric/10',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-12 px-6 text-sm gap-2.5 rounded-xl',
  icon: 'h-9 w-9 rounded-lg justify-center',
};

/**
 * Shared button. Renders an <a> when `href` is given (external links open in a
 * new tab with rel=noopener). Never rendered without a real action.
 */
export default function Button({
  as,
  href,
  variant = 'secondary',
  size = 'md',
  className,
  children,
  external,
  ...rest
}) {
  const classes = cn(
    'inline-flex shrink-0 select-none items-center font-medium whitespace-nowrap transition-colors duration-200 disabled:pointer-events-none disabled:opacity-45',
    VARIANTS[variant],
    SIZES[size],
    className,
  );

  if (href) {
    const isExternal = external ?? /^https?:/.test(href);
    return (
      <a
        href={href}
        className={classes}
        {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        {...rest}
      >
        {children}
      </a>
    );
  }

  const Cmp = as || 'button';
  return (
    <Cmp type={Cmp === 'button' ? 'button' : undefined} className={classes} {...rest}>
      {children}
    </Cmp>
  );
}
