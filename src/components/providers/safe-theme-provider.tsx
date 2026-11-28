import { ThemeProvider } from './theme-provider'

export function SafeThemeProvider({ children, ...props }: any) {
  return <ThemeProvider {...props}>{children}</ThemeProvider>
}
