import { useState, useRef, useEffect, ChangeEvent, KeyboardEvent, ClipboardEvent } from "react"

// TypeScript Interfaces
interface RichTextEditorProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  onMediaUpload?: (files: File[]) => void
}

const RichTextEditor: React.FC<RichTextEditorProps> = ({ value, onChange, placeholder = "", onMediaUpload }) => {
  const editorRef = useRef<HTMLDivElement | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isEditorFocused, setIsEditorFocused] = useState<boolean>(false)

  useEffect(() => {
    if (editorRef.current && value !== editorRef.current.innerHTML) {
      editorRef.current.innerHTML = value || ""
    }
  }, [value])

  const handleInput = (): void => {
    if (editorRef.current) {
      onChange(editorRef.current.innerHTML)
    }
  }

  const formatText = (command: string, value: string | undefined = undefined): void => {
    document.execCommand(command, false, value || undefined)
    if (editorRef.current) {
      editorRef.current.focus()
    }
    handleInput()
  }

  const insertLink = (): void => {
    const url = prompt("Enter URL:")
    if (url) {
      formatText("createLink", url)
    }
  }

  const insertImage = (): void => {
    const choice = window.confirm("Choose 'OK' to upload a file or 'Cancel' to enter a URL")

    if (choice) {
      // Upload file
      if (fileInputRef.current) {
        fileInputRef.current.click()
      }
    } else {
      // Enter URL
      const url = prompt("Enter image URL:")
      if (url) {
        if (isValidImageUrl(url)) {
          formatText("insertImage", url)
        } else {
          alert("Please enter a valid image URL (jpg, jpeg, png, gif, webp)")
        }
      }
    }
  }

  const isValidImageUrl = (url: string): boolean => {
   const imageExtensions = /\.(jpg|jpeg|png|gif|webp)$/i
   try {
     new URL(url)
     return imageExtensions.test(url)
   } catch {
     return false
   }
 }

  const handleFileUpload = (event: ChangeEvent<HTMLInputElement>): void => {
    const files = Array.from(event.target.files || [])
    if (files.length > 0 && onMediaUpload) {
      try {
        onMediaUpload(files)

        // Insert images into editor
        files.forEach((file) => {
          if (file.type.startsWith("image/")) {
            const url = URL.createObjectURL(file)
            formatText("insertImage", url)
          }
        })
      } catch (error: unknown) {
        if (error instanceof Error) {
          alert(error.message)
        } else {
          alert("Error uploading file")
        }
      }
    }
    // Reset file input
    event.target.value = ""
  }

  const insertVideo = (): void => {
    const choice = window.confirm("Choose 'OK' to upload a video file or 'Cancel' to enter a URL")

    if (choice) {
      // Create temporary file input for video
      const input = document.createElement("input")
      input.type = "file"
      input.accept = "video/mp4,video/webm"
      input.onchange = (e: Event) => {
        const target = e.target as HTMLInputElement
        const file = target.files?.[0]
        if (file && onMediaUpload) {
          try {
            onMediaUpload([file])
            const url = URL.createObjectURL(file)
            insertVideoElement(url)
          } catch (error: unknown) {
            if (error instanceof Error) {
              alert(error.message)
            } else {
              alert("Error uploading video")
            }
          }
        }
      }
      input.click()
    } else {
      const url = prompt("Enter video URL:")
      if (url && isValidVideoUrl(url)) {
        insertVideoElement(url)
      } else if (url) {
        alert("Please enter a valid video URL (mp4, webm)")
      }
    }
  }

  const isValidVideoUrl = (url: string): boolean => {
    const videoExtensions = /\.(mp4|webm)$/i
    try {
      new URL(url)
      return videoExtensions.test(url)
    } catch {
      return false
    }
  }

  const insertVideoElement = (url: string): void => {
    const video = `<video controls style="max-width: 100%; height: auto;"><source src="${url}" type="video/mp4">Your browser does not support the video tag.</video>`
    document.execCommand("insertHTML", false, video)
    if (editorRef.current) {
      editorRef.current.focus()
    }
    handleInput()
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>): void => {
    // Handle tab key for indentation
    if (e.key === "Tab") {
      e.preventDefault()
      if (e.shiftKey) {
        formatText("outdent")
      } else {
        formatText("indent")
      }
    }
  }

  const handlePaste = (e: ClipboardEvent<HTMLDivElement>): void => {
    const items = Array.from(e.clipboardData.items)
    const imageItems = items.filter((item) => item.type.startsWith("image/"))

    if (imageItems.length > 0) {
      e.preventDefault()
      imageItems.forEach((item) => {
        const file = item.getAsFile()
        if (file && onMediaUpload) {
          try {
            onMediaUpload([file])
            const url = URL.createObjectURL(file)
            formatText("insertImage", url)
          } catch (error: unknown) {
            if (error instanceof Error) {
              alert(error.message)
            } else {
              alert("Error pasting image")
            }
          }
        }
      })
    }
  }

 return (
   <div className="rich-text-editor border">
     <style>{`
       .rich-text-editor .editor-content:empty:before {
         content: attr(data-placeholder);
         color: #6c757d;
         // color :rgb(22, 123, 224)
         font-style: italic;
       }
       .rich-text-editor .editor-content.focused {
         box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
       }
       .rich-text-editor .editor-content img {
         max-width: 100%;
         height: auto;
         border-radius: 4px;
         margin: 8px 0;
       }
       .rich-text-editor .editor-content video {
         max-width: 100%;
         height: auto;
         border-radius: 4px;
         margin: 8px 0;
       }
       .rich-text-editor .editor-content a {
         color: #0d6efd;
         text-decoration: underline;
       }
     `}</style>

     {/* Hidden file input for image uploads */}
     <input
       ref={fileInputRef}
       type="file"
       accept="image/jpeg,image/png,image/gif,image/webp"
       multiple
       style={{ display: "none" }}
       onChange={handleFileUpload}
     />

     {/* Toolbar */}
     <div className="toolbar border-bottom p-2 bg-light">
       <div className="btn-toolbar" role="toolbar">
         <div className="btn-group me-2" role="group">
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("bold")}
             title="Bold"
           >
             <strong>B</strong>
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("italic")}
             title="Italic"
           >
             <em>I</em>
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("underline")}
             title="Underline"
           >
             <u>U</u>
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("strikeThrough")}
             title="Strikethrough"
           >
             <s>S</s>
           </button>
         </div>

         <div className="btn-group me-2" role="group">
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("formatBlock", "h1")}
             title="Heading 1"
           >
             H1
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("formatBlock", "h2")}
             title="Heading 2"
           >
             H2
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("formatBlock", "h3")}
             title="Heading 3"
           >
             H3
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("formatBlock", "p")}
             title="Paragraph"
           >
             P
           </button>
         </div>

         <div className="btn-group me-2" role="group">
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("insertUnorderedList")}
             title="Bullet List"
           >
             • List
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("insertOrderedList")}
             title="Numbered List"
           >
             1. List
           </button>
         </div>

         <div className="btn-group me-2" role="group">
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("justifyLeft")}
             title="Align Left"
           >
             ←
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("justifyCenter")}
             title="Align Center"
           >
             ↔
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("justifyRight")}
             title="Align Right"
           >
             →
           </button>
         </div>

         <div className="btn-group me-2" role="group">
           <button type="button" className="btn btn-sm btn-outline-secondary" onClick={insertLink} title="Insert Link">
             🔗
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={insertImage}
             title="Insert Image"
           >
             🖼️
           </button>
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={insertVideo}
             title="Insert Video"
           >
             🎥
           </button>
         </div>

         <div className="btn-group" role="group">
           <button
             type="button"
             className="btn btn-sm btn-outline-secondary"
             onClick={() => formatText("removeFormat")}
             title="Clear Formatting"
           >
             Clear
           </button>
         </div>
       </div>
     </div>

     {/* Editor */}
     <div
       ref={editorRef}
       contentEditable
       className={`editor-content p-3 ${isEditorFocused ? "focused" : ""}`}
       style={{
         minHeight: "300px",
         outline: "none",
         lineHeight: "1.6",
       }}
       onInput={handleInput}
       onFocus={() => setIsEditorFocused(true)}
       onBlur={() => setIsEditorFocused(false)}
       onKeyDown={handleKeyDown}
       onPaste={handlePaste}
       data-placeholder={placeholder}
       suppressContentEditableWarning={true}
     />
   </div>
 )
}

export default RichTextEditor
