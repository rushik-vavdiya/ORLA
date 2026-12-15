const containerWidths = {
  default: 'max-w-[1700px]',
  narrow: 'max-w-[1180px]',
}

const Container = ({
  as: Element = 'div',
  size = 'default',
  gutter = true,
  className = '',
  children,
  ...props
}) => {
  const gutterClass = gutter ? 'px-[clamp(20px,4vw,56px)]' : ''
  const widthClass = containerWidths[size] || containerWidths.default
  const classes = `mx-auto w-full ${gutterClass} ${widthClass} ${className}`

  return (
    <Element className={classes} {...props}>
      {children}
    </Element>
  )
}

export default Container
