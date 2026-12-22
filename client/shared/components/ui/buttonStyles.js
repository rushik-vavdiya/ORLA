// Class names shared by Button and IconButton
export const buttonVariants = {
  primary: 'bg-primary text-fg-on-brand hover:bg-primary-hover',
  secondary: 'bg-fg text-canvas hover:opacity-90',
  outline: 'border border-border-strong bg-transparent text-fg hover:bg-surface-sunken',
  ghost: 'bg-transparent text-fg hover:bg-surface-sunken',
  soft: 'bg-primary-soft text-primary hover:bg-brand-100',
  danger: 'bg-danger-500 text-white hover:bg-danger-700 dark:bg-danger-700 dark:hover:bg-danger-500 dark:hover:text-neutral-900',
  link: 'h-auto p-0 text-primary underline-offset-4 hover:underline'
}

export const buttonSizes = {
  sm: 'h-9 gap-1.5 px-3 text-sm',
  md: 'h-11 gap-2 px-5 text-sm',
  lg: 'h-13 gap-2.5 px-7 text-base'
}
