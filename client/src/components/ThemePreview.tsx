import { useTheme } from "../contexts/ThemeContext"

const ThemePreview = () => {
 const { previewMode, stopPreview } = useTheme()

 if (!previewMode) return null

 return (
   <div className="theme-preview-indicator">
     🎨 Preview Mode
     <button
       className="btn btn-sm btn-light ms-2"
       onClick={stopPreview}
       style={{ fontSize: "12px", padding: "2px 8px" }}
     >
       Exit
     </button>
   </div>
 )
}

export default ThemePreview

