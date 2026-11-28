'use client'

import * as React from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeContext = React.createContext<ThemeContextType | undefined>(undefined)

export function ThemeProvider({ 
  children, 
  defaultTheme = 'light' 
}: { 
  children: React.ReactNode
  defaultTheme?: Theme 
}) {
  const [theme, setThemeState] = React.useState<Theme>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('smart_theme') as Theme
      if (saved === 'light' || saved === 'dark') return saved
    }
    return defaultTheme
  })

  React.useEffect(() => {
    const saved = localStorage.getItem('smart_theme') as Theme
    if (saved === 'light' || saved === 'dark') {
      setThemeState(saved)
      const root = document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(saved)
      root.style.colorScheme = saved
    } else {
      const root = document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(defaultTheme)
      root.style.colorScheme = defaultTheme
    }
  }, [defaultTheme])

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme)
    if (typeof window !== 'undefined') {
      localStorage.setItem('smart_theme', newTheme)
      const root = document.documentElement
      root.classList.remove('light', 'dark')
      root.classList.add(newTheme)
      root.style.colorScheme = newTheme
    }
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeContext)
  if (context === undefined) {
    return { theme: 'light' as const, setTheme: () => {} }
  }
  return context
}
