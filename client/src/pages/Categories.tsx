import { useState, useEffect, FormEvent, ChangeEvent } from "react"
import api from "../utils/api"
import { Link } from "react-router-dom"

// TypeScript Interfaces
interface Category {
  _id: string
  name: string
  author?: {
    _id: string
    firstName: string
    lastName: string
    email: string
    username?: string
  }
}

interface CategoryResponse {
  category: Category
}

interface CategoriesResponse {
  categories: Category[]
}

const Categories = () => {
  const [categories, setCategories] = useState<Category[]>([])
  const [newCategoryName, setNewCategoryName] = useState<string>("")
  const [editingCategory, setEditingCategory] = useState<string | null>(null)
  const [editCategoryName, setEditCategoryName] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>("")
  const [success, setSuccess] = useState<string>("")

  useEffect(() => {
    fetchCategories()
  }, [])

  // BACKEND INTEGRATION PRESERVED: API call to fetch categories
  const fetchCategories = async (): Promise<void> => {
    try {
      const response = await api.get<CategoriesResponse>("api/v1/categories")
      setCategories(response.data.categories)
    } catch (error: unknown) {
      console.error("Error fetching categories:", error)
    }
  }


  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()

    if (!newCategoryName.trim()) {
      setError("Category name is required")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.post<CategoryResponse>("api/v1/categories", {
        name: newCategoryName.trim(),
      })
      setCategories([...categories, response.data.category])
      setNewCategoryName("")
      setSuccess("Category created successfully!")
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } }
        setError(axiosError.response?.data?.error || "Error creating category")
      } else {
        setError("Error creating category")
      }
    } finally {
      setLoading(false)
    }
  }

  const handleEdit = (category: Category): void => {
    setEditingCategory(category._id)
    setEditCategoryName(category.name)
    setError("")
    setSuccess("")
  }

  // BACKEND INTEGRATION PRESERVED: API call to update category
  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()

    if (!editCategoryName.trim()) {
      setError("Category name is required")
      return
    }

    if (!editingCategory) {
      setError("No category selected for editing")
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      const response = await api.put<CategoryResponse>(`api/v1/categories/${editingCategory}`, {
        name: editCategoryName.trim(),
      })
      setCategories(
        categories.map((category) => (category._id === editingCategory ? response.data.category : category)),
      )
      setEditingCategory(null)
      setEditCategoryName("")
      setSuccess("Category updated successfully!")
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } }
        setError(axiosError.response?.data?.error || "Error updating category")
      } else {
        setError("Error updating category")
      }
    } finally {
      setLoading(false)
    }
  }

  const cancelEdit = (): void => {
    setEditingCategory(null)
    setEditCategoryName("")
    setError("")
  }

  // BACKEND INTEGRATION PRESERVED: API call to delete category
  const handleDelete = async (categoryId: string, categoryName: string): Promise<void> => {
    if (!window.confirm(`Are you sure you want to delete "${categoryName}"?`)) {
      return
    }

    setLoading(true)
    setError("")
    setSuccess("")

    try {
      await api.delete(`api/v1/categories/${categoryId}`)
      setCategories(categories.filter((category) => category._id !== categoryId))
      setSuccess("Category deleted successfully!")
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } }
        setError(axiosError.response?.data?.error || "Error deleting category")
      } else {
        setError("Error deleting category")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container-fluid con-home container-tall">
      <div className="container p-5 fade-in">
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex align-items-center mb-2">
              <i className="bi bi-folder-fill text-blogger-orange fs-1 me-3"></i>
              <div>
                <h1 className="page-title mb-1">Manage Categories</h1>
                <p className="text-muted mb-0">Create categories to help categorize your blog posts</p>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show" role="alert">
            <i className="bi bi-exclamation-triangle me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError("")} aria-label="Close"></button>
          </div>
        )}

        {success && (
          <div className="alert alert-success alert-dismissible fade show" role="alert">
            <i className="bi bi-check-circle me-2"></i>
            {success}
            <button type="button" className="btn-close" onClick={() => setSuccess("")} aria-label="Close"></button>
          </div>
        )}

        <div className="row">
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-plus-circle me-2"></i>Create New Category
                </h5>
              </div>
              <div className="card-body">
                <form onSubmit={handleSubmit}>
                  <div className="mb-3">
                    <label htmlFor="categoryName" className="form-label">
                      <i className="bi bi-tag me-2"></i>Category Name *
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      id="categoryName"
                      value={newCategoryName}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => setNewCategoryName(e.target.value)}
                      placeholder="Enter category name..."
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-blogger-gradient" disabled={loading}>
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Creating...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-check-circle me-2"></i>Create Category
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>

          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-list-ul me-2"></i>Existing Categories
                </h5>
              </div>
              <div className="card-body">
                {categories.length > 0 ? (
                  <div className="list-group">
                    {categories.map((category) => (
                      <div key={category._id} className="list-group-item">
                        {editingCategory === category._id ? (
                          <form onSubmit={handleEditSubmit} className="d-flex align-items-center gap-2">
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={editCategoryName}
                              onChange={(e: ChangeEvent<HTMLInputElement>) => setEditCategoryName(e.target.value)}
                              placeholder="Category name"
                              required
                            />
                            <div className="btn-group btn-group-sm">
                              <button type="submit" className="btn btn-success" disabled={loading}>
                                <i className="bi bi-check me-1"></i>Save
                              </button>
                              <button type="button" className="btn btn-secondary" onClick={cancelEdit}>
                                <i className="bi bi-x me-1"></i>Cancel
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="d-flex justify-content-between align-items-center">
                            <div>
                              <span className="badge bg-primary me-2">{category.name}</span>
                              <small className="text-muted">
                                <i className="bi bi-person me-1"></i>By {
                                  category.author?.username || 
                                  (category.author?.firstName && category.author?.lastName 
                                    ? `${category.author.firstName} ${category.author.lastName}` 
                                    : category.author?.firstName || 
                                      category.author?.email?.split("@")[0] || 
                                      "User")
                                }
                              </small>
                            </div>
                            <div className="btn-group btn-group-sm">
                              <button
                                className="btn btn-outline-primary btn-sm"
                                onClick={() => handleEdit(category)}
                                disabled={loading}
                              >
                                <i className="bi bi-pencil me-1"></i>Edit
                              </button>
                              <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDelete(category._id, category.name)}
                                disabled={loading}
                              >
                                <i className="bi bi-trash me-1"></i>Delete
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">
                    <i className="bi bi-inbox me-2"></i>No categories created yet.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Categories
