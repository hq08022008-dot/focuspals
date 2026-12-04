import { useState } from 'react';

interface AvatarWithFallbackProps {
  src: string;
  name: string;
  sizeClass?: string;
  roundedClass?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'FP';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AvatarWithFallback({
  src,
  name,
  sizeClass = 'h-11 w-11',
  roundedClass = 'rounded-lg',
}: AvatarWithFallbackProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        aria-label={name}
        className={`${sizeClass} ${roundedClass} flex shrink-0 items-center justify-center bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800/60`}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${name} avatar`}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={`${sizeClass} ${roundedClass} shrink-0 object-cover bg-slate-100 ring-1 ring-slate-200/80 dark:bg-slate-800 dark:ring-slate-700/80`}
    />
  );
}
