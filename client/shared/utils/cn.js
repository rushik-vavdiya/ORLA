import clsx from 'clsx'

// Join class names, skipping falsy values: cn('a', cond && 'b')
export const cn = (...args) => clsx(args)
