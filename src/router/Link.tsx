import type { AnchorHTMLAttributes, MouseEvent } from 'react';
import { isExternalHref } from './routes.ts';
import { useRouter } from './RouterProvider.tsx';

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  readonly to: string;
  readonly replace?: boolean;
}

export function Link({ to, replace = false, onClick, target, ...rest }: LinkProps) {
  const { navigate } = useRouter();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      isExternalHref(to) ||
      (target && target !== '_self')
    ) {
      return;
    }

    event.preventDefault();
    navigate(to, { replace });
  };

  return <a href={to} target={target} onClick={handleClick} {...rest} />;
}
