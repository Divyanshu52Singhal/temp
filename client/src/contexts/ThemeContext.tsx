import React, { createContext, useState, useContext, useEffect, ReactNode } from "react"

export interface CustomTheme {
  primaryColor: string
  secondaryColor: string
  fontFamily: string
  backgroundColor: string
  textColor: string
  headerFont?: string
  bodyFont?: string
  fontSize?: string
  lineHeight?: string | number
  borderRadius?: string
  customLogo?: string | null
  customFavicon?: string | null
  customCSS?: string
  layoutStyle?: string
  [key: string]: any
}

export interface SavedTheme {
  id: number
  name: string
  data: CustomTheme
  createdAt: string
}

export interface ThemeContextType {
  theme: string
  customTheme: CustomTheme
  savedThemes: SavedTheme[]
  previewMode: boolean
  updateTheme: (newTheme: string) => void
  updateCustomTheme: (newCustomTheme: CustomTheme) => void
  saveTheme: (themeName: string, themeData: CustomTheme) => void
  deleteSavedTheme: (themeId: number) => void
  exportTheme: (themeData: CustomTheme) => void
  importTheme: (file: File) => Promise<CustomTheme>
  startPreview: (themeData: CustomTheme) => void
  stopPreview: () => void
  getThemeById: (themeId: string) => CustomTheme
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

export const useTheme = (): ThemeContextType => {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider")
  return ctx
}

interface ThemeProviderProps {
  children: ReactNode
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setTheme] = useState<string>("default")
  const [customTheme, setCustomTheme] = useState<CustomTheme>({
    primaryColor: "#007bff",
    secondaryColor: "#6c757d",
    fontFamily: "Arial, sans-serif",
    backgroundColor: "#ffffff",
    textColor: "#212529",
    headerFont: "Arial, sans-serif",
    bodyFont: "Arial, sans-serif",
    fontSize: "16px",
    lineHeight: "1.5",
    borderRadius: "0.375rem",
    customLogo: null,
    customFavicon: null,
    customCSS: "",
    layoutStyle: "default",
  })

  const [savedThemes, setSavedThemes] = useState<SavedTheme[]>([])
  const [previewMode, setPreviewMode] = useState<boolean>(false)
  const [previewTheme, setPreviewTheme] = useState<CustomTheme | null>(null)

  useEffect(() => {
    const savedTheme = localStorage.getItem("blogify-theme")
    const savedCustomTheme = localStorage.getItem("blogify-custom-theme")
    const savedThemesList = localStorage.getItem("blogify-saved-themes")

    if (savedTheme) {
      setTheme(savedTheme)
    }

    if (savedCustomTheme) {
      try {
        setCustomTheme(JSON.parse(savedCustomTheme))
      } catch (e) {
        console.warn("Failed to parse saved custom theme:", e)
      }
    }

    if (savedThemesList) {
      try {
        setSavedThemes(JSON.parse(savedThemesList))
      } catch (e) {
        console.warn("Failed to parse saved themes list:", e)
      }
    }
  }, [])

  useEffect(() => {
    const currentTheme = previewMode ? previewTheme : theme === "custom" ? customTheme : getThemeById(theme)
    if (currentTheme) {
      applyThemeStyles(currentTheme)
    }
  }, [theme, customTheme, previewMode, previewTheme])

  const getThemeById = (themeId: string): CustomTheme => {
    const themes: Record<string, CustomTheme> = {
      default: {
        primaryColor: "#007bff",
        secondaryColor: "#6c757d",
        backgroundColor: "#ffffff",
        textColor: "#212529",
        fontFamily: "Arial, sans-serif",
        headerFont: "Arial, sans-serif",
        bodyFont: "Arial, sans-serif",
        fontSize: "16px",
        lineHeight: "1.5",
        borderRadius: "0.375rem",
      },
      dark: {
        primaryColor: "#343a40",
        secondaryColor: "#495057",
        backgroundColor: "#121212",
        textColor: "#ffffff",
        fontFamily: "Arial, sans-serif",
        headerFont: "Arial, sans-serif",
        bodyFont: "Arial, sans-serif",
        fontSize: "16px",
        lineHeight: "1.5",
        borderRadius: "0.375rem",
      },
      green: {
        primaryColor: "#28a745",
        secondaryColor: "#20c997",
        backgroundColor: "#f8fff9",
        textColor: "#155724",
        fontFamily: "Georgia, serif",
        headerFont: "Georgia, serif",
        bodyFont: "Georgia, serif",
        fontSize: "16px",
        lineHeight: "1.6",
        borderRadius: "0.5rem",
      },
      purple: {
        primaryColor: "#6f42c1",
        secondaryColor: "#e83e8c",
        backgroundColor: "#faf8ff",
        textColor: "#4a154b",
        fontFamily: "'Times New Roman', serif",
        headerFont: "'Times New Roman', serif",
        bodyFont: "'Times New Roman', serif",
        fontSize: "16px",
        lineHeight: "1.5",
        borderRadius: "0.25rem",
      },
      // you can add more built-in themes here
    }
    return themes[themeId] || themes.default
  }

  /**
   * Apply theme by setting css custom properties and body styles.
   * Styling system preserved; we only set CSS variables and inline styles (no backend change).
   */
  const applyThemeStyles = (themeData: CustomTheme): void => {
    const root = document.documentElement
    root.style.setProperty("--bs-primary", themeData.primaryColor)
    root.style.setProperty("--bs-secondary", themeData.secondaryColor)
    root.style.setProperty("--bs-body-bg", themeData.backgroundColor)
    root.style.setProperty("--bs-body-color", themeData.textColor)
    root.style.setProperty("--bs-border-radius", themeData.borderRadius || "0.375rem")

    document.body.style.fontFamily = themeData.bodyFont || themeData.fontFamily
    if (themeData.fontSize) document.body.style.fontSize = themeData.fontSize
    if (themeData.lineHeight) document.body.style.lineHeight = String(themeData.lineHeight)
    document.body.style.backgroundColor = themeData.backgroundColor
    document.body.style.color = themeData.textColor

    // Apply header font to headings
    const headings = document.querySelectorAll("h1, h2, h3, h4, h5, h6")
    headings.forEach((heading) => {
      // @ts-ignore DOM types: we set style directly
      heading.style.fontFamily = themeData.headerFont || themeData.fontFamily
    })

    // Apply custom CSS if available
    if (themeData.customCSS) {
      let customStyleElement = document.getElementById("custom-theme-styles") as HTMLStyleElement | null
      if (!customStyleElement) {
        customStyleElement = document.createElement("style")
        customStyleElement.id = "custom-theme-styles"
        document.head.appendChild(customStyleElement)
      }
      customStyleElement.textContent = themeData.customCSS
    }
  }

  const updateTheme = (newTheme: string): void => {
    setTheme(newTheme)
    localStorage.setItem("blogify-theme", newTheme)
  }

  const updateCustomTheme = (newCustomTheme: CustomTheme): void => {
    setCustomTheme(newCustomTheme)
    localStorage.setItem("blogify-custom-theme", JSON.stringify(newCustomTheme))
  }

  const saveTheme = (themeName: string, themeData: CustomTheme): void => {
    const newSavedTheme: SavedTheme = {
      id: Date.now(),
      name: themeName,
      data: themeData,
      createdAt: new Date().toISOString(),
    }
    const updatedSavedThemes = [...savedThemes, newSavedTheme]
    setSavedThemes(updatedSavedThemes)
    localStorage.setItem("blogify-saved-themes", JSON.stringify(updatedSavedThemes))
  }

  const deleteSavedTheme = (themeId: number): void => {
    const updatedSavedThemes = savedThemes.filter((t) => t.id !== themeId)
    setSavedThemes(updatedSavedThemes)
    localStorage.setItem("blogify-saved-themes", JSON.stringify(updatedSavedThemes))
  }

  const exportTheme = (themeData: CustomTheme): void => {
    const exportData = {
      version: "1.0",
      theme: themeData,
      exportedAt: new Date().toISOString(),
    }
    const dataStr = JSON.stringify(exportData, null, 2)
    const dataBlob = new Blob([dataStr], { type: "application/json" })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement("a")
    link.href = url
    link.download = `blogify-theme-${Date.now()}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const importTheme = (file: File): Promise<CustomTheme> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = (e: ProgressEvent<FileReader>) => {
        try {
          const importData = JSON.parse(String(e?.target?.result || "{}"))
          if (importData.theme) {
            resolve(importData.theme as CustomTheme)
          } else {
            reject(new Error("Invalid theme file format"))
          }
        } catch (error) {
          reject(new Error("Failed to parse theme file"))
        }
      }
      reader.onerror = () => reject(new Error("Failed to read file"))
      reader.readAsText(file)
    })
  }

  const startPreview = (themeData: CustomTheme): void => {
    setPreviewTheme(themeData)
    setPreviewMode(true)
  }

  const stopPreview = (): void => {
    setPreviewMode(false)
    setPreviewTheme(null)
  }

  const value: ThemeContextType = {
    theme,
    customTheme,
    savedThemes,
    previewMode,
    updateTheme,
    updateCustomTheme,
    saveTheme,
    deleteSavedTheme,
    exportTheme,
    importTheme,
    startPreview,
    stopPreview,
    getThemeById,
  }

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}
