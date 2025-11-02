import { useState, useEffect, ChangeEvent, FormEvent } from "react"
import { useParams, useNavigate } from "react-router-dom"
import api from "../utils/api"
import RichTextEditor from "../components/RichTextEditor"
import { Link } from "react-router-dom"

// TypeScript Interfaces
interface Category {
  _id: string
  name: string
  description?: string
  color?: string
}

interface Tag {
  _id: string
  name: string
  description?: string
}

interface Post {
  _id: string
  title: string
  content: string
  excerpt?: string
  categories?: Category[]
  tags?: Tag[]
  status: "draft" | "published"
}

const EditPost = () => {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [post, setPost] = useState<Post | null>(null)
  const [title, setTitle] = useState<string>("")
  const [content, setContent] = useState<string>("")
  const [excerpt, setExcerpt] = useState<string>("")
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [status, setStatus] = useState<"draft" | "published">("draft")
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>("")

 useEffect(() => {
   fetchPost()
   fetchCategories()
   fetchTags()
 }, [id])

  // BACKEND INTEGRATION PRESERVED: API call to fetch post
  const fetchPost = async (): Promise<void> => {
    try {
      const response = await api.get<Post>(`api/v1/posts/${id}`)
      const postData = response.data

      setPost(postData)
      setTitle(postData.title)
      setContent(postData.content)
      setExcerpt(postData.excerpt || "")
      setSelectedCategories(postData.categories?.map((cat) => cat._id) || [])
      setSelectedTags(postData.tags?.map((tag) => tag._id) || [])
      setStatus(postData.status)
    } catch (error) {
      setError("Error loading post")
      console.error("Error fetching post:", error)
    } finally {
      setLoading(false)
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to fetch categories
  const fetchCategories = async (): Promise<void> => {
    try {
      const response = await api.get<{ categories: Category[] }>("api/v1/categories")
      setCategories(response.data.categories)
    } catch (error) {
      console.error("Error fetching categories:", error)
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to fetch tags
  const fetchTags = async (): Promise<void> => {
    try {
      const response = await api.get<{ tags: Tag[] }>("api/v1/tags")
      setTags(response.data.tags)
    } catch (error) {
      console.error("Error fetching tags:", error)
    }
  }

  // BACKEND INTEGRATION PRESERVED: Form submission handler
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
   e.preventDefault()

   if (!title.trim() || !content.trim()) {
     setError("Title and content are required")
     return
   }

   setSaving(true)
   setError("")

   try {
     const postData = {
       title: title.trim(),
       content,
       excerpt: excerpt.trim(),
       categories: selectedCategories,
       tags: selectedTags,
       status,
     }

    await api.put(`api/v1/posts/${id}`, postData)
    navigate("/dashboard")
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'response' in err) {
      const axiosError = err as { response?: { data?: { error?: string } } }
      setError(axiosError.response?.data?.error || "Error updating post")
    } else {
      setError("Error updating post")
    }
  } finally {
    setSaving(false)
  }
}

  const handleCategoryChange = (categoryId: string): void => {
    setSelectedCategories((prev) =>
      prev.includes(categoryId) ? prev.filter((id) => id !== categoryId) : [...prev, categoryId],
    )
  }

  const handleTagChange = (tagId: string): void => {
    setSelectedTags((prev) => (prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId]))
  }

  if (loading) {
    return (
      <div className="container-fluid con-home">
        <div className="container p-5">
          <div className="text-center py-5">
            <div className="spinner-border text-blogger-orange" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3 text-muted">Loading post...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!post) {
    return (
      <div className="container-fluid con-home">
        <div className="container p-5">
          <div className="alert alert-danger shadow-sm" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            Post not found or you don't have permission to edit it.
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container-fluid con-home">
      <div className="container p-5">
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex align-items-center mb-2">
              <i className="bi bi-pencil-square text-blogger-orange fs-1 me-3"></i>
              <div>
                <h1 className="page-title mb-1">Edit Post</h1>
                <p className="text-muted mb-0">Update your blog post content and settings</p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show shadow-sm" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError("")}></button>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-lg-8">
              <div className="card blogger-card mb-4">
                <div className="card-body">
               <div className="mb-3">
                 <label htmlFor="title" className="form-label">
                   Title *
                 </label>
                 <input
                   type="text"
                   className="form-control"
                   id="title"
                   value={title}
                   onChange={(e) => setTitle(e.target.value)}
                   placeholder="Enter post title..."
                   required
                 />
               </div>

               <div className="mb-3">
                 <label htmlFor="excerpt" className="form-label">
                   Excerpt
                 </label>
                <textarea
                  className="form-control"
                  id="excerpt"
                  rows={3}
                  value={excerpt}
                  onChange={(e) => setExcerpt(e.target.value)}
                  placeholder="Brief description of your post..."
                />
               </div>

              <div className="mb-3">
                <label className="form-label">Content *</label>
                <RichTextEditor 
                  value={content} 
                  onChange={setContent} 
                  placeholder="Write your post content here..."
                  onMediaUpload={() => {}} 
                />
              </div>
             </div>
           </div>
         </div>

            <div className="col-lg-4">
              <div className="card blogger-card mb-3">
                <div className="card-header">
                  <h6 className="mb-0">
                    <i className="bi bi-gear me-2"></i>Publish Settings
                  </h6>
                </div>
                <div className="card-body">
                  <div className="mb-3">
                    <label htmlFor="status" className="form-label">
                      <i className="bi bi-flag me-2"></i>Status
                    </label>
                    <select
                      className="form-select"
                      id="status"
                      value={status}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) => setStatus(e.target.value as "draft" | "published")}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                    </select>
                  </div>

                  <div className="d-grid gap-2">
                    <button type="submit" className="btn btn-blogger-gradient" disabled={saving}>
                      {saving ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Updating...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-check-circle me-2"></i>Update Post
                        </>
                      )}
                    </button>
                    <button type="button" className="btn btn-outline-secondary" onClick={() => navigate("/dashboard")}>
                      <i className="bi bi-x-circle me-2"></i>Cancel
                    </button>
                  </div>
                </div>
              </div>

              <div className="card blogger-card mb-3">
                <div className="card-header">
                  <h6 className="mb-0">
                    <i className="bi bi-folder me-2"></i>Categories
                  </h6>
                </div>
             <div className="card-body">
               {categories.length > 0 ? (
                 categories.map((category) => (
                   <div key={category._id} className="form-check">
                     <input
                       className="form-check-input"
                       type="checkbox"
                       id={`category-${category._id}`}
                       checked={selectedCategories.includes(category._id)}
                       onChange={() => handleCategoryChange(category._id)}
                     />
                     <label className="form-check-label" htmlFor={`category-${category._id}`}>
                       {category.name}
                     </label>
                   </div>
                 ))
               ) : (
                 <p className="text-muted">No categories available</p>
               )}
             </div>
           </div>

              <div className="card blogger-card">
                <div className="card-header">
                  <h6 className="mb-0">
                    <i className="bi bi-tags me-2"></i>Tags
                  </h6>
                </div>
             <div className="card-body">
               {tags.length > 0 ? (
                 tags.map((tag) => (
                   <div key={tag._id} className="form-check">
                     <input
                       className="form-check-input"
                       type="checkbox"
                       id={`tag-${tag._id}`}
                       checked={selectedTags.includes(tag._id)}
                       onChange={() => handleTagChange(tag._id)}
                     />
                     <label className="form-check-label" htmlFor={`tag-${tag._id}`}>
                       {tag.name}
                     </label>
                   </div>
                 ))
               ) : (
                 <p className="text-muted">No tags available</p>
               )}
             </div>
           </div>
         </div>
       </div>
          </form>
        </div>
      </div>
  )
}

export default EditPost

