import { Link } from "react-router-dom"

// TypeScript Interfaces
interface Author {
  _id?: string
  name?: string
  email?: string
}

interface Media {
  _id?: string
  url?: string
  alt?: string
  mimeType?: string
}

interface Category {
  _id: string
  name: string
  color?: string
}

interface Post {
  _id: string
  title: string
  content: string
  excerpt?: string
  author?: Author
  media?: Media[]
  categories?: Category[]
  views?: number
  likes?: string[]
  publishDate?: string
  createdAt?: string
}

interface PostCardProps {
  post: Post
}

const PostCard: React.FC<PostCardProps> = ({ post }) => {
  const formatDate = (date?: string): string => {
    if (!date) return "No date"
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const getAuthorName = (author?: Author): string => {
    if (!author) return "Unknown Author"
    if (author.name && author.name.trim()) return author.name.trim()
    if (author.email) return author.email.split("@")[0]
    return "Unknown Author"
  }

  return (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="card post-card h-100">
        {post.media && post.media.length > 0 && (
          <img
            src={post.media[0].url || "/placeholder.svg?height=200&width=300"}
            className="card-img-top"
            alt={post.media[0].alt || post.title}
            style={{ height: "200px", objectFit: "cover" }}
            onError={(e) => {
              const target = e.target as HTMLImageElement
              target.src = "/placeholder.svg?height=200&width=300"
            }}
          />
        )}
        <div className="card-body d-flex flex-column">
          <h5 className="card-title">{post.title}</h5>
          <p className="card-text flex-grow-1">
            {post.excerpt || post.content.substring(0, 150) + "..."}
          </p>
          <div className="mb-2">
            {post.categories &&
              post.categories.map((category) => (
                <span
                  key={category._id}
                  className="badge me-1"
                  style={{ backgroundColor: category.color || "#ff6b35" }}
                >
                  {category.name}
                </span>
              ))}
          </div>
          <div className="mb-2">
            <small className="text-muted">
              <i className="bi bi-eye me-1"></i>
              {post.views || 0} views{" "}
              <i className="bi bi-heart-fill ms-2 me-1"></i>
              {post.likes?.length || 0} likes
            </small>
          </div>
          <div className="d-flex justify-content-between align-items-center">
            <small className="text-muted">
              <i className="bi bi-person me-1"></i>
              By {getAuthorName(post.author)} •{" "}
              <i className="bi bi-calendar-event me-1"></i>
              {formatDate(post.publishDate || post.createdAt)}
            </small>
            <Link
              to={`/post/${post._id}`}
              className="btn btn-blogger-gradient btn-sm"
            >
              <i className="bi bi-arrow-right me-1"></i>Read More
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PostCard
