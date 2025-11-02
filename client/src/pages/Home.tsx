import { useState, useEffect, useCallback } from "react"
import { useNavigate, Link, useSearchParams } from "react-router-dom"
import axios, { AxiosResponse } from "axios"
import { useAuth } from "../contexts/AuthContext"
import api from "../utils/api"
import "../styles/HomePage.css"

// TypeScript Interfaces
interface Author {
  _id: string
  name?: string
  firstName?: string
  lastName?: string
  email?: string
  avatar?: string
}

interface Category {
  _id: string
  name: string
  color?: string
}

interface Tag {
  _id: string
  name: string
}

interface Post {
  _id: string
  title: string
  content: string
  excerpt?: string
  author?: Author
  categories?: Category[]
  tags?: Tag[]
  views?: number
  likes?: string[]
  likesCount?: number
  commentsCount?: number
  publishDate?: string
  createdAt: string
}

interface PostsResponse {
  posts: Post[]
  totalPages: number
}

interface CategoriesResponse {
  categories: Category[]
}

interface TagsResponse {
  tags: Tag[]
}


const Home: React.FC = () => {
  const [posts, setPosts] = useState<Post[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tags, setTags] = useState<Tag[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [searchParams, setSearchParams] = useSearchParams()
  
  // Search and filter state
  const [searchTerm, setSearchTerm] = useState<string>("")
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [categorySearchTerm, setCategorySearchTerm] = useState<string>("")
  const [tagSearchTerm, setTagSearchTerm] = useState<string>("")
  const [dateFrom, setDateFrom] = useState<string>("")
  const [dateTo, setDateTo] = useState<string>("")
  
  const { currentUser } = useAuth()
  const navigate = useNavigate()

  // Initialize from URL params
  useEffect(() => {
    const categoryParam = searchParams.get("category")
    const tagParam = searchParams.get("tag")
    const searchParam = searchParams.get("search")
    const dateFromParam = searchParams.get("dateFrom")
    const dateToParam = searchParams.get("dateTo")
    
    if (categoryParam) {
      const categories = categoryParam.split(",").filter(Boolean)
      setSelectedCategories(categories)
    }
    if (tagParam) {
      const tags = tagParam.split(",").filter(Boolean)
      setSelectedTags(tags)
    }
    if (searchParam) {
      setSearchTerm(searchParam)
    }
    if (dateFromParam) {
      setDateFrom(dateFromParam)
    }
    if (dateToParam) {
      setDateTo(dateToParam)
    }
  }, []) // Only run once on mount

  useEffect(() => {
    fetchCategories()
    fetchTags()
  }, [])

  // Separate useEffect for URL params changes
  useEffect(() => {
    fetchPosts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams])
  
  // Don't trigger fetchPosts on state changes - only on URL changes

  // BACKEND INTEGRATION PRESERVED: API call to fetch posts
  const fetchPosts = async (): Promise<void> => {
    try {
      setLoading(true)
      const params: Record<string, any> = {
        page: 1,
        limit: 20,
        status: "published",
      }

      // Get search from URL params or state
      const searchParam = searchParams.get("search") || searchTerm
      if (searchParam) {
        params.search = searchParam
      }
      
      // Support multiple categories - send comma-separated
      const categoryParam = searchParams.get("category")
      const categoriesToUse = categoryParam ? categoryParam.split(",") : selectedCategories
      if (categoriesToUse.length > 0) {
        params.category = categoriesToUse.join(",")
      }
      
      // Support multiple tags - send comma-separated
      const tagParam = searchParams.get("tag")
      const tagsToUse = tagParam ? tagParam.split(",") : selectedTags
      if (tagsToUse.length > 0) {
        params.tag = tagsToUse.join(",")
      }
      
      // Date range filtering
      const dateFromParam = searchParams.get("dateFrom")
      const dateToParam = searchParams.get("dateTo")
      if (dateFromParam) {
        params.dateFrom = dateFromParam
      }
      if (dateToParam) {
        params.dateTo = dateToParam
      }

      const response: AxiosResponse<PostsResponse> = await axios.get(
        "http://localhost:5000/api/v1/posts",
        { params }
      )
      
      let fetchedPosts = response.data.posts || []
      
      // Filter by multiple categories on frontend if backend doesn't support it
      const categoriesToFilter = categoryParam ? categoryParam.split(",") : selectedCategories
      if (categoriesToFilter.length > 1) {
        fetchedPosts = fetchedPosts.filter((post) =>
          post.categories?.some((cat) => categoriesToFilter.includes(cat._id))
        )
      }

      // Filter by multiple tags on frontend if backend doesn't support it
      const tagsToFilter = tagParam ? tagParam.split(",") : selectedTags
      if (tagsToFilter.length > 1) {
        fetchedPosts = fetchedPosts.filter((post) =>
          post.tags?.some((t) => tagsToFilter.includes(t._id))
        )
      }

      // Ensure likesCount and commentsCount are set
      const postsWithCounts = fetchedPosts.map((post) => ({
        ...post,
        likesCount: post.likesCount || post.likes?.length || 0,
        commentsCount: post.commentsCount || 0,
      }))

      setPosts(postsWithCounts)
    } catch (error) {
      console.error("Error fetching posts:", error)
    } finally {
      setLoading(false)
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to fetch categories
  const fetchCategories = async (): Promise<void> => {
    try {
      const response: AxiosResponse<CategoriesResponse> = await axios.get(
        "http://localhost:5000/api/v1/categories"
      )
      setCategories(response.data.categories || [])
    } catch (error) {
      console.error("Error fetching categories:", error)
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to fetch tags
  const fetchTags = async (): Promise<void> => {
    try {
      const response: AxiosResponse<TagsResponse> = await axios.get(
        "http://localhost:5000/api/v1/tags"
      )
      setTags(response.data.tags || [])
    } catch (error) {
      console.error("Error fetching tags:", error)
    }
  }

  // Handle category selection (multiple)
  const handleCategoryToggle = useCallback((categoryId: string) => {
    const currentCategories = selectedCategories.includes(categoryId)
      ? selectedCategories.filter((id) => id !== categoryId)
      : [...selectedCategories, categoryId]
    
    setSelectedCategories(currentCategories)
    
    // Update URL immediately
    const newParams = new URLSearchParams(searchParams)
    if (currentCategories.length > 0) {
      newParams.set("category", currentCategories.join(","))
    } else {
      newParams.delete("category")
    }
    setSearchParams(newParams)
  }, [selectedCategories, searchParams, setSearchParams])

  // Handle tag selection (multiple)
  const handleTagToggle = useCallback((tagId: string) => {
    const currentTags = selectedTags.includes(tagId)
      ? selectedTags.filter((id) => id !== tagId)
      : [...selectedTags, tagId]
    
    setSelectedTags(currentTags)
    
    // Update URL immediately
    const newParams = new URLSearchParams(searchParams)
    if (currentTags.length > 0) {
      newParams.set("tag", currentTags.join(","))
    } else {
      newParams.delete("tag")
    }
    setSearchParams(newParams)
  }, [selectedTags, searchParams, setSearchParams])

  // Handle search - update URL immediately
  const handleSearch = useCallback((e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const newParams = new URLSearchParams(searchParams)
    if (searchTerm) {
      newParams.set("search", searchTerm)
    } else {
      newParams.delete("search")
    }
    if (selectedTags.length > 0) {
      newParams.set("tag", selectedTags.join(","))
    } else {
      newParams.delete("tag")
    }
    if (selectedCategories.length > 0) {
      newParams.set("category", selectedCategories.join(","))
    } else {
      newParams.delete("category")
    }
    if (dateFrom) {
      newParams.set("dateFrom", dateFrom)
    } else {
      newParams.delete("dateFrom")
    }
    if (dateTo) {
      newParams.set("dateTo", dateTo)
    } else {
      newParams.delete("dateTo")
    }
    setSearchParams(newParams)
  }, [searchTerm, selectedTags, selectedCategories, dateFrom, dateTo, setSearchParams, searchParams])

  // Share post function
  const sharePost = useCallback((post: Post, platform: string) => {
    const url = `${window.location.origin}/post/${post._id}`
    const title = post.title || "Check out this post"
    const encodedUrl = encodeURIComponent(url)
    let shareUrl = ""

    switch (platform) {
      case "facebook":
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`
        break
      case "twitter":
        shareUrl = `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodeURIComponent(title)}`
        break
      case "linkedin":
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`
        break
      case "copy":
        navigator.clipboard.writeText(url)
        alert("Link copied to clipboard!")
        return
      default:
        return
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "width=600,height=400")
    }
  }, [])

  // Helper functions
  const getAuthorName = (author?: Author): string => {
    if (!author) return "Unknown"
    if (author.name) return author.name
    if (author.firstName && author.lastName) return `${author.firstName} ${author.lastName}`
    if (author.firstName) return author.firstName
    if (author.email) return author.email.split("@")[0]
    return "Unknown"
  }

  const getAuthorAvatar = (author?: Author): string => {
    if (author?.avatar) return author.avatar
    const name = getAuthorName(author)
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=ff6b35&color=fff`
  }

  const formatDate = (date?: string): string => {
    if (!date) return "Recently"
    const now = new Date()
    const postDate = new Date(date)
    const diffMs = now.getTime() - postDate.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return "Just now"
    if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? "minute" : "minutes"} ago`
    if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`
    if (diffDays < 7) return `${diffDays} ${diffDays === 1 ? "day" : "days"} ago`
    return postDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })
  }

  const getUserName = (): string => {
    if (!currentUser) return "Guest"
    if (currentUser.name) return currentUser.name
    if (currentUser.firstName && currentUser.lastName) return `${currentUser.firstName} ${currentUser.lastName}`
    if (currentUser.firstName) return currentUser.firstName
    if (currentUser.email) return currentUser.email.split("@")[0]
    return "User"
  }

  // Get popular posts (sorted by views)
  const popularPosts = [...posts]
    .sort((a, b) => (b.views || 0) - (a.views || 0))
    .slice(0, 3)

  // Get category counts and sort by count (descending)
  const categoryCounts = categories
    .map((cat) => ({
      ...cat,
      count: posts.filter((post) => post.categories?.some((c) => c._id === cat._id)).length || 0,
    }))
    .sort((a, b) => b.count - a.count)

  // Show top 5 by default, or all when searching
  const displayCategories = categorySearchTerm 
    ? categoryCounts 
    : categoryCounts.slice(0, 5)

  // Get tag counts and sort by count (descending)
  const tagCounts = tags.map((tag) => ({
    ...tag,
    count: posts.filter((post) => post.tags?.some((t) => t._id === tag._id)).length || 0,
  }))
    .sort((a, b) => b.count - a.count)

  // Show top 5 by default, or all when searching
  const displayTags = tagSearchTerm 
    ? tagCounts 
    : tagCounts.slice(0, 5)

  if (loading && posts.length === 0) {
    return (
      <div className="home-page">
        <div className="main-content">
          <div className="container-fluid py-4">
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="home-page">
      {/* Main Content */}
      <div className="main-content">
        <div className="container-fluid py-4">
          {/* Search Bar at Top */}
          <div className="row mb-4">
            <div className="col-12">
              <div className="card blogger-card">
                <div className="card-body">
                  <form onSubmit={handleSearch}>
                    <div className="row g-3">
                      <div className="col-md-5">
                        <div className="input-group">
                          <span className="input-group-text">
                            <i className="bi bi-search"></i>
                          </span>
                          <input
                            type="text"
                            className="form-control"
                            placeholder="Search posts by title or content..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                          />
                        </div>
                      </div>
                      <div className="col-md-3">
                        <button type="submit" className="btn btn-blogger-gradient w-100">
                          <i className="bi bi-search me-2"></i>Search
                        </button>
                      </div>
                    </div>
                    <div className="row g-3 mt-2">
                      <div className="col-md-3">
                        <label htmlFor="dateFrom" className="form-label small mb-1">
                          <i className="bi bi-calendar-event me-1"></i>From Date
                        </label>
                        <input
                          type="date"
                          className="form-control"
                          id="dateFrom"
                          value={dateFrom}
                          onChange={(e) => {
                            const selectedDate = e.target.value
                            const today = new Date().toISOString().split('T')[0]
                            if (selectedDate > today) {
                              alert("Cannot select a future date")
                              return
                            }
                            if (dateTo && selectedDate > dateTo) {
                              alert("From date cannot be after To date")
                              return
                            }
                            setDateFrom(selectedDate)
                          }}
                          max={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div className="col-md-3">
                        <label htmlFor="dateTo" className="form-label small mb-1">
                          <i className="bi bi-calendar-check me-1"></i>To Date
                        </label>
                        <input
                          type="date"
                          className="form-control"
                          id="dateTo"
                          value={dateTo}
                          onChange={(e) => {
                            const selectedDate = e.target.value
                            const today = new Date().toISOString().split('T')[0]
                            if (selectedDate > today) {
                              alert("Cannot select a future date")
                              return
                            }
                            if (dateFrom && selectedDate < dateFrom) {
                              alert("To date cannot be before From date")
                              return
                            }
                            setDateTo(selectedDate)
                          }}
                          max={new Date().toISOString().split('T')[0]}
                          min={dateFrom || undefined}
                        />
                      </div>
                    </div>
                    {(selectedCategories.length > 0 || selectedTags.length > 0) && (
                      <div className="mt-3">
                        {selectedCategories.length > 0 && (
                          <div className="mb-2">
                            <small className="text-muted me-2">Selected Categories:</small>
                            {selectedCategories.map((catId) => {
                              const cat = categories.find((c) => c._id === catId)
                              return cat ? (
                                <span
                                  key={catId}
                                  className="badge bg-blogger-gradient me-2"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => handleCategoryToggle(catId)}
                                >
                                  {cat.name} <i className="bi bi-x"></i>
                                </span>
                              ) : null
                            })}
                          </div>
                        )}
                        {selectedTags.length > 0 && (
                          <div>
                            <small className="text-muted me-2">Selected Tags:</small>
                            {selectedTags.map((tagId) => {
                              const tag = tags.find((t) => t._id === tagId)
                              return tag ? (
                                <span
                                  key={tagId}
                                  className="badge bg-primary me-2"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => handleTagToggle(tagId)}
                                >
                                  {tag.name} <i className="bi bi-x"></i>
                                </span>
                              ) : null
                            })}
                          </div>
                        )}
                      </div>
                    )}
                    {(searchTerm || selectedTags.length > 0 || selectedCategories.length > 0 || dateFrom || dateTo) && (
                      <div className="mt-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          onClick={() => {
                            setSearchTerm("")
                            setSelectedTags([])
                            setSelectedCategories([])
                            setDateFrom("")
                            setDateTo("")
                            setSearchParams(new URLSearchParams())
                            setTimeout(() => fetchPosts(), 100)
                          }}
                        >
                          <i className="bi bi-x-circle me-1"></i>Clear Filters
                        </button>
                      </div>
                    )}
                  </form>
                </div>
              </div>
            </div>
          </div>

          <div className="row">
            {/* Left Sidebar */}
            <div className="col-lg-3 d-none d-lg-block">
              <div className="sidebar-card">
                <h5 className="sidebar-title">
                  <i className="bi bi-folder me-2"></i>Categories
                </h5>
                <div className="mb-3">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text">
                      <i className="bi bi-search"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search categories..."
                      value={categorySearchTerm}
                      onChange={(e) => setCategorySearchTerm(e.target.value)}
                    />
                    {categorySearchTerm && (
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setCategorySearchTerm("")}
                      >
                        <i className="bi bi-x"></i>
                      </button>
                    )}
                  </div>
                </div>
                <ul className="list-unstyled category-list" style={{ maxHeight: "400px", overflowY: "auto" }}>
                  {displayCategories
                    .filter((category) =>
                      category.name.toLowerCase().includes(categorySearchTerm.toLowerCase())
                    )
                    .map((category) => {
                      const isSelected = selectedCategories.includes(category._id)
                      return (
                        <li key={category._id}>
                          <div
                            className="d-flex justify-content-between align-items-center"
                            style={{ cursor: "pointer" }}
                            onClick={() => handleCategoryToggle(category._id)}
                          >
                            <span className={isSelected ? "fw-bold text-blogger-orange" : ""}>
                              {isSelected && <i className="bi bi-check-circle me-1"></i>}
                              {category.name}
                            </span>
                            <span className="badge bg-light text-dark">{category.count}</span>
                          </div>
                        </li>
                      )
                    })}
                  {displayCategories.filter((category) =>
                    category.name.toLowerCase().includes(categorySearchTerm.toLowerCase())
                  ).length === 0 && (
                    <li className="text-muted small">No categories found</li>
                  )}
                  {!categorySearchTerm && categoryCounts.length > 5 && (
                    <li className="text-muted small mt-2">
                      <i className="bi bi-info-circle me-1"></i>
                      Showing top 5. Search to see all {categoryCounts.length} categories
                    </li>
                  )}
                </ul>
              </div>

              <div className="sidebar-card mt-3">
                <h5 className="sidebar-title">
                  <i className="bi bi-tags me-2"></i>Tags
                </h5>
                <div className="mb-3">
                  <div className="input-group input-group-sm">
                    <span className="input-group-text">
                      <i className="bi bi-search"></i>
                    </span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Search tags..."
                      value={tagSearchTerm}
                      onChange={(e) => setTagSearchTerm(e.target.value)}
                    />
                    {tagSearchTerm && (
                      <button
                        className="btn btn-outline-secondary"
                        type="button"
                        onClick={() => setTagSearchTerm("")}
                      >
                        <i className="bi bi-x"></i>
                      </button>
                    )}
                  </div>
                </div>
                <ul className="list-unstyled category-list" style={{ maxHeight: "400px", overflowY: "auto" }}>
                  {displayTags
                    .filter((tag) =>
                      tag.name.toLowerCase().includes(tagSearchTerm.toLowerCase())
                    )
                    .map((tag) => {
                      const isSelected = selectedTags.includes(tag._id)
                      return (
                        <li key={tag._id}>
                          <div
                            className="d-flex justify-content-between align-items-center"
                            style={{ cursor: "pointer" }}
                            onClick={() => handleTagToggle(tag._id)}
                          >
                            <span className={isSelected ? "fw-bold text-primary" : ""}>
                              {isSelected && <i className="bi bi-check-circle me-1"></i>}
                              {tag.name}
                            </span>
                            <span className="badge bg-light text-dark">{tag.count}</span>
                          </div>
                        </li>
                      )
                    })}
                  {displayTags.filter((tag) =>
                    tag.name.toLowerCase().includes(tagSearchTerm.toLowerCase())
                  ).length === 0 && (
                    <li className="text-muted small">No tags found</li>
                  )}
                  {!tagSearchTerm && tagCounts.length > 5 && (
                    <li className="text-muted small mt-2">
                      <i className="bi bi-info-circle me-1"></i>
                      Showing top 5. Search to see all {tagCounts.length} tags
                    </li>
                  )}
                </ul>
              </div>
            </div>

            {/* Main Feed */}
            <div className="col-lg-6">
              {/* Welcome Section */}
              <div className="welcome-section">
                <h2 className="welcome-title">
                  Welcome back, {getUserName()}! 👋
                </h2>
                <p className="welcome-subtitle">What would you like to share today?</p>
                {currentUser ? (
                  <button className="btn btn-primary btn-create" onClick={() => navigate("/create-post")}>
                    <i className="bi bi-plus-circle me-2"></i>
                    Create New Post
                  </button>
                ) : (
                  <Link to="/login" className="btn btn-primary btn-create">
                    <i className="bi bi-box-arrow-in-right me-2"></i>
                    Login to Create Posts
                  </Link>
                )}
              </div>

              {/* Posts Feed */}
              <div className="posts-feed">
                {posts.length > 0 ? (
                  posts.map((post) => {
                    const authorName = getAuthorName(post.author)
                    const authorAvatar = getAuthorAvatar(post.author)
                    const isOwner = currentUser && (currentUser._id === post.author?._id || currentUser.id === post.author?._id)

                    return (
                      <div key={post._id} className="post-card">
                        <div className="post-header">
                          <img src={authorAvatar} alt={authorName} className="author-avatar" />
                          <div className="author-info">
                            <h6 className="author-name">{authorName}</h6>
                            <p className="post-date">{formatDate(post.publishDate || post.createdAt)}</p>
                          </div>
                          {isOwner && (
                            <div className="post-actions ms-auto">
                              <Link to={`/edit-post/${post._id}`} className="btn btn-sm btn-link text-muted">
                                <i className="bi bi-pencil"></i>
                              </Link>
                              <button className="btn btn-sm btn-link text-danger">
                                <i className="bi bi-trash"></i>
                              </button>
                            </div>
                          )}
                        </div>
                        <Link to={`/post/${post._id}`} style={{ textDecoration: "none", color: "inherit" }}>
                          <h3 className="post-title">{post.title}</h3>
                        </Link>
                        <p className="post-excerpt">{post.excerpt || post.content.substring(0, 200) + "..."}</p>
                        {post.tags && post.tags.length > 0 && (
                          <div className="post-tags">
                            {post.tags.slice(0, 5).map((tag) => (
                              <span key={tag._id} className="tag">
                                {tag.name}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="post-footer">
                          <Link to={`/post/${post._id}`} className="btn btn-sm btn-light" style={{ textDecoration: "none" }}>
                            <i className="bi bi-heart me-1"></i>
                            {post.likesCount || post.likes?.length || 0}
                          </Link>
                          <Link to={`/post/${post._id}#comments`} className="btn btn-sm btn-light" style={{ textDecoration: "none" }}>
                            <i className="bi bi-chat me-1"></i>
                            {post.commentsCount || 0}
                          </Link>
                          <div className="btn-group">
                            <button
                              type="button"
                              className="btn btn-sm btn-light dropdown-toggle"
                              data-bs-toggle="dropdown"
                              aria-expanded="false"
                            >
                              <i className="bi bi-share me-1"></i>Share
                            </button>
                            <ul className="dropdown-menu">
                              <li>
                                <button
                                  className="dropdown-item"
                                  onClick={() => sharePost(post, "facebook")}
                                >
                                  <i className="bi bi-facebook me-2"></i>Facebook
                                </button>
                              </li>
                              <li>
                                <button
                                  className="dropdown-item"
                                  onClick={() => sharePost(post, "twitter")}
                                >
                                  <i className="bi bi-twitter me-2"></i>Twitter
                                </button>
                              </li>
                              <li>
                                <button
                                  className="dropdown-item"
                                  onClick={() => sharePost(post, "linkedin")}
                                >
                                  <i className="bi bi-linkedin me-2"></i>LinkedIn
                                </button>
                              </li>
                              <li>
                                <hr className="dropdown-divider" />
                              </li>
                              <li>
                                <button
                                  className="dropdown-item"
                                  onClick={() => sharePost(post, "copy")}
                                >
                                  <i className="bi bi-clipboard me-2"></i>Copy Link
                                </button>
                              </li>
                            </ul>
                          </div>
                        </div>
                      </div>
                    )
                  })
                ) : (
                  <div className="post-card text-center py-5">
                    <i className="bi bi-journal-x display-1 text-muted mb-3"></i>
                    <p className="lead text-muted">No posts found.</p>
                    {currentUser && (
                      <button className="btn btn-primary btn-create mt-3" onClick={() => navigate("/create-post")}>
                        <i className="bi bi-plus-circle me-2"></i>
                        Create Your First Post
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Right Sidebar */}
            <div className="col-lg-3 d-none d-lg-block">
              <div className="sidebar-card">
                <h5 className="sidebar-title">
                  <i className="bi bi-fire me-2"></i>Popular Posts
                </h5>
                <ul className="list-unstyled popular-posts">
                  {popularPosts.length > 0 ? (
                    popularPosts.map((post) => (
                      <li key={post._id}>
                        <Link to={`/post/${post._id}`} style={{ textDecoration: "none" }}>
                          <div className="popular-post-title">{post.title}</div>
                          <div className="popular-post-views">
                            <i className="bi bi-eye me-1"></i>
                            {post.views || 0} views
                          </div>
                        </Link>
                      </li>
                    ))
                  ) : (
                    <li>
                      <div className="popular-post-title text-muted">No popular posts yet</div>
                    </li>
                  )}
                </ul>
              </div>

              <div className="sidebar-card mt-3">
                <h5 className="sidebar-title">
                  <i className="bi bi-activity me-2"></i>Recent Activity
                </h5>
                <div className="activity-item">
                  <i className="bi bi-heart-fill text-danger"></i>
                  <span>New likes on your posts</span>
                  <small>5m ago</small>
                </div>
                <div className="activity-item">
                  <i className="bi bi-chat-fill text-primary"></i>
                  <span>New comments on your posts</span>
                  <small>1h ago</small>
                </div>
                <div className="activity-item">
                  <i className="bi bi-person-plus-fill text-success"></i>
                  <span>New followers</span>
                  <small>2h ago</small>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Action Button */}
      {currentUser && (
        <button className="fab" onClick={() => navigate("/create-post")} title="Create New Post">
          <i className="bi bi-plus-lg"></i>
        </button>
      )}
    </div>
  )
}

export default Home
