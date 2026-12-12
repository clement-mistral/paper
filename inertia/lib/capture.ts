import { createContext, useContext } from 'react'

/**
 * Opens the universal capture (Ctrl K) from a page, with a hint of what
 * to type (« courses 54,20 € » for an expense). Provided by `AppShell`.
 */
export const OpenCaptureContext = createContext<(placeholder?: string) => void>(() => {})

export function useOpenCapture() {
  return useContext(OpenCaptureContext)
}
