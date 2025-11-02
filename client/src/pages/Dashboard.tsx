import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import api from "../utils/api"
import { useAuth } from "../contexts/AuthContext"
import "../styles/blogger-theme.css"

// TypeScript Interfaces
interface Author {
  _id: string
  name: string
  email: string
}

interface Post {
  _id: string
  title: string
  content: string
  author: Author
  status: "published" | "draft" | "archived"
  views: number
  likes: string[]
  publishDate?: string
  createdAt: string
  updatedAt: string
}

interface Stats {
  totalPosts: number
  totalViews: number
  totalComments: number
  totalLikes: number
}

interface PostsResponse {
  posts: Post[]
}

interface CommentsCountResponse {
  totalComments: number
}

const Dashboard = () => {
  const [posts, setPosts] = useState<Post[]>([])
  const [stats, setStats] = useState<Stats>({
    totalPosts: 0,
    totalViews: 0,
    totalComments: 0,
    totalLikes: 0,
  })
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>("")
  const { currentUser, loading: authLoading } = useAuth()

  useEffect(() => {
    if (currentUser?._id) {
      fetchUserPosts()
    }
  }, [currentUser?._id])

  // BACKEND INTEGRATION PRESERVED: API call to fetch user posts
  const fetchUserPosts = async (): Promise<void> => {
    try {
      setLoading(true)
      setError("")
      const response = await api.get<PostsResponse>("/api/v1/posts", {
        params: { author: currentUser?._id },
      })

      const userPosts = response.data.posts

      setPosts(userPosts)

      const totalViews = userPosts.reduce((sum, post) => sum + post.views, 0)
      const totalLikes = userPosts.reduce((sum, post) => sum + (post.likes?.length || 0), 0)

      let totalComments = 0
      try {
        // BACKEND INTEGRATION PRESERVED: API call to fetch comment count
        const commentsResponse = await api.get<CommentsCountResponse>(
          `/api/v1/comments/count/author/${currentUser?._id}`
        )
        totalComments = commentsResponse.data.totalComments
      } catch (commentError) {
        console.error("Error fetching comment count:", commentError)
        totalComments = 0
      }

      setStats({
        totalPosts: userPosts.length,
        totalViews,
        totalComments,
        totalLikes,
      })
    } catch (error) {
      console.error("Error fetching posts:", error)
      setError("Failed to load your posts. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to delete post
  const handleDeletePost = async (postId: string): Promise<void> => {
    if (window.confirm("Are you sure you want to delete this post?")) {
      try {
        await api.delete(`/api/v1/posts/${postId}`)
        setPosts(posts.filter((post) => post._id !== postId))
        setStats((prev) => ({
          ...prev,
          totalPosts: prev.totalPosts - 1,
        }))
      } catch (error) {
        console.error("Error deleting post:", error)
        setError("Failed to delete post. Please try again.")
      }
    }
  }

  // BACKEND INTEGRATION PRESERVED: API call to update post status
  const handleToggleStatus = async (postId: string, currentStatus: string): Promise<void> => {
    try {
      const newStatus = currentStatus === "published" ? "draft" : "published"
      await api.put(`/api/v1/posts/${postId}`, { status: newStatus })

      setPosts(posts.map((post) => (post._id === postId ? { ...post, status: newStatus as "published" | "draft" } : post)))
    } catch (error) {
      console.error("Error updating post status:", error)
      setError("Failed to update post status. Please try again.")
    }
  }

  const formatDate = (date: string): string => {
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  if (authLoading) {
    return (
      <div className="container mt-5">
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: "50vh" }}>
          <div className="spinner-border text-blogger-orange" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard-page">
      <div className="container py-5">
        {/* Header */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex align-items-center mb-2">
              <i className="bi bi-speedometer2 text-blogger-orange fs-1 me-3"></i>
              <div>
                <h1 className="page-title mb-1">Dashboard</h1>
                <p className="text-muted mb-0">
                  Welcome back, <strong>{currentUser?.name || currentUser?.email}!</strong>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="alert alert-danger alert-dismissible fade show shadow-sm" role="alert">
            <i className="bi bi-exclamation-triangle-fill me-2"></i>
            {error}
            <button type="button" className="btn-close" onClick={() => setError("")}></button>
          </div>
        )}

        {/* Stats Cards */}
        <div className="row g-4 mb-4">
          <div className="col-lg-3 col-md-6">
            <div className="stats-card">
              <div className="stats-icon bg-blogger-gradient">
                <i className="bi bi-file-earmark-text"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Posts</h6>
                <h2 className="stats-value">{stats.totalPosts}</h2>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div className="stats-card">
              <div className="stats-icon bg-info-gradient">
                <i className="bi bi-eye"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Views</h6>
                <h2 className="stats-value">{stats.totalViews}</h2>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div className="stats-card">
              <div className="stats-icon bg-success-gradient">
                <i className="bi bi-heart-fill"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Likes</h6>
                <h2 className="stats-value">{stats.totalLikes}</h2>
              </div>
            </div>
          </div>
          <div className="col-lg-3 col-md-6">
            <div className="stats-card">
              <div className="stats-icon bg-warning-gradient">
                <i className="bi bi-chat-left-text"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Comments</h6>
                <h2 className="stats-value">{stats.totalComments}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="row mb-4">
          <div className="col-12">
            <div className="blogger-card">
              <div className="card-body p-4">
                <h5 className="card-title mb-3">
                  <i className="bi bi-lightning-charge-fill text-blogger-orange me-2"></i>
                  Quick Actions
                </h5>
                <div className="d-flex gap-2 flex-wrap">
                  <Link to="/create-post" className="btn btn-blogger-gradient">
                    <i className="bi bi-plus-circle me-2"></i>Create New Post
                  </Link>
                  <Link to="/categories" className="btn btn-outline-blogger">
                    <i className="bi bi-folder me-2"></i>Manage Categories
                  </Link>
                  <Link to="/tags" className="btn btn-outline-blogger">
                    <i className="bi bi-tags me-2"></i>Manage Tags
                  </Link>
                  <Link to="/analytics" className="btn btn-outline-blogger">
                    <i className="bi bi-graph-up me-2"></i>View Analytics
                  </Link>
                  <Link to="/profile" className="btn btn-outline-blogger">
                    <i className="bi bi-person-circle me-2"></i>Profile Settings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Posts */}
        <div className="row">
          <div className="col-12">
            <div className="blogger-card">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="bi bi-journal-text me-2"></i>Your Posts ({posts.length})
                </h5>
                <Link to="/create-post" className="btn btn-blogger-sm">
                  <i className="bi bi-plus-lg me-1"></i>New Post
                </Link>
              </div>
              <div className="card-body">
                {loading ? (
                  <div className="text-center py-5">
                    <div className="spinner-border text-blogger-orange" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : posts.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-hover blogger-table">
                      <thead>
                        <tr>
                          <th>
                            <i className="bi bi-file-earmark-text me-1"></i>Title
                          </th>
                          <th>
                            <i className="bi bi-person me-1"></i>Author
                          </th>
                          <th>
                            <i className="bi bi-circle-fill me-1"></i>Status
                          </th>
                          <th>
                            <i className="bi bi-eye me-1"></i>Views
                          </th>
                          <th>
                            <i className="bi bi-heart-fill me-1"></i>Likes
                          </th>
                          <th>
                            <i className="bi bi-calendar-event me-1"></i>Published
                          </th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {posts.map((post) => (
                          <tr key={post._id}>
                            <td>
                              <Link to={`/post/${post._id}`} className="post-title-link">
                                <strong>{post.title}</strong>
                              </Link>
                            </td>
                            <td>
                              <span className="text-muted">{post.author?.name || currentUser?.name || "You"}</span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  post.status === "published"
                                    ? "bg-success"
                                    : post.status === "draft"
                                    ? "bg-warning text-dark"
                                    : "bg-info"
                                }`}
                              >
                                {post.status}
                              </span>
                            </td>
                            <td>{post.views || 0}</td>
                            <td>{post.likes?.length || 0}</td>
                            <td>{formatDate(post.publishDate || post.createdAt)}</td>
                            <td>
                              <div className="btn-group btn-group-sm">
                                <Link to={`/edit-post/${post._id}`} className="btn btn-outline-primary btn-sm">
                                  <i className="bi bi-pencil"></i>
                                </Link>
                                <button
                                  className={`btn btn-sm ${
                                    post.status === "published" ? "btn-outline-warning" : "btn-outline-success"
                                  }`}
                                  onClick={() => handleToggleStatus(post._id, post.status)}
                                  title={post.status === "published" ? "Unpublish" : "Publish"}
                                >
                                  <i className={`bi ${post.status === "published" ? "bi-archive" : "bi-upload"}`}></i>
                                </button>
                                <button
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() => handleDeletePost(post._id)}
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="text-center py-5">
                    <i className="bi bi-journal-x display-1 text-muted mb-3"></i>
                    <p className="text-muted mb-3">You haven't created any posts yet.</p>
                    <Link to="/create-post" className="btn btn-blogger-gradient">
                      <i className="bi bi-plus-circle me-2"></i>Create Your First Post
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard