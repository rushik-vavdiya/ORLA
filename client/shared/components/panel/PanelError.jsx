const PanelError = ({ children }) => (
  <p role='alert' className='border-b border-bad/20 bg-bad/5 px-6 py-3 text-sm text-bad'>
    {children}
  </p>
)

export default PanelError
