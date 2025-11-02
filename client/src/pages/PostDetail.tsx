import React, { useState, useEffect, useRef, ChangeEvent, FormEvent, useMemo, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import axios from "axios";
import { useAuth } from "../contexts/AuthContext";
import api from "../utils/api";
import "../styles/blogger-theme.css";

/**
 * ===========================
 * TypeScript Interfaces
 * ===========================
 */
interface Author {
  _id?: string;
  id?: string;
  name?: string;
  email?: string;
  avatar?: string;
}

interface Media {
  url: string;
  type: "image" | "video";
  alt?: string;
  caption?: string;
}

interface Category {
  _id: string;
  name: string;
  color?: string;
}

interface Tag {
  _id: string;
  name: string;
}

interface Post {
  _id: string;
  title: string;
  author?: Author;
  content: string;
  media?: Media[];
  categories?: Category[];
  tags?: Tag[];
  likes?: string[];
  likesCount?: number;
  hasUserLiked?: boolean;
  publishDate?: string;
  views?: number;
}

interface Comment {
  _id: string;
  author?: Author;
  content: string;
  createdAt: string;
  isEdited?: boolean;
  replies?: Comment[];
  likesCount?: number;
  dislikesCount?: number;
  hasLiked?: boolean;
  hasDisliked?: boolean;
}

interface ValidationErrors {
  content?: string;
  submit?: string;
}

/**
 * ===========================
 * Component
 * ===========================
 */
const PostDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [commentLoading, setCommentLoading] = useState<boolean>(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [reportingComment, setReportingComment] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState<string>("");
  const [reportDescription, setReportDescription] = useState<string>("");
  const [commentSubmitted, setCommentSubmitted] = useState<boolean>(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});
  const viewIncrementedRef = useRef<boolean>(false);
  const { currentUser } = useAuth();
  const currentUserId = currentUser?.id || currentUser?._id;

  /**
   * ===========================
   * Lifecycle: Fetch data
   * ===========================
   */
  useEffect(() => {
    const incrementView = async () => {
      if (!viewIncrementedRef.current && id) {
        try {
          await api.put(`api/v1/posts/${id}/view`);
          viewIncrementedRef.current = true;
        } catch (err) {
          console.error("Error incrementing view:", err);
        }
      }
    };
    incrementView();
  }, [id]);

  useEffect(() => {
    fetchPost();
    fetchComments();
  }, [id]);

  /**
   * ===========================
   * Data fetching
   * ===========================
   */
  const fetchPost = async () => {
    try {
      const response = await axios.get<Post>(`http://localhost:5000/api/v1/posts/${id}`);
      setPost(response.data);
    } catch (err) {
      console.error("Error fetching post:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = useCallback(async () => {
    try {
      const response = await axios.get<{ comments: Comment[] }>(
        `http://localhost:5000/api/v1/comments/post/${id}`
      );
      setComments(response.data.comments);
    } catch (err) {
      console.error("Error fetching comments:", err);
    }
  }, [id]);

  /**
   * ===========================
   * Validation
   * ===========================
   */
  const validateComment = (content: string): ValidationErrors => {
    const errors: ValidationErrors = {};
    if (!content.trim()) errors.content = "Comment cannot be empty";
    else if (content.trim().length > 1000)
      errors.content = "Comment cannot exceed 1000 characters";
    return errors;
  };

  /**
   * ===========================
   * Comment submit
   * ===========================
   */
  const handleDeleteComment = async (commentId: string): Promise<void> => {
  if (!window.confirm("Are you sure you want to delete this comment?")) return;

  try {
    const token = localStorage.getItem("token");
    await axios.delete(`http://localhost:5000/api/v1/comments/${commentId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    setComments((prevComments) =>
      prevComments.filter((comment) => {
        // remove if top-level comment
        if (comment._id === commentId) return false;
        // otherwise, remove from replies if nested
        if (comment.replies) {
          comment.replies = comment.replies.filter((r) => r._id !== commentId);
        }
        return true;
      })
    );
  } catch (error: any) {
    console.error("Error deleting comment:", error);
    alert(error.response?.data?.error || "Error deleting comment");
  }
};
const handleCommentLike = async (commentId: string): Promise<void> => {
  if (!currentUser) {
    alert("Please login to like comments");
    return;
  }

  const comment =
    comments.find((c) => c._id === commentId) ||
    comments.flatMap((c) => c.replies || []).find((r) => r._id === commentId);

  if (comment && comment.author?._id === currentUserId) {
    alert("You cannot vote on your own comment");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await axios.post(
      `http://localhost:5000/api/v1/comments/${commentId}/like`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );

    const { likesCount, dislikesCount, hasLiked, hasDisliked } = response.data;

    setComments((prevComments) =>
      prevComments.map((comment) => {
        // Update top-level comment
        if (comment._id === commentId) {
          return { ...comment, likesCount, dislikesCount, hasLiked, hasDisliked };
        }
        // Update nested replies
        if (comment.replies) {
          const updatedReplies = comment.replies.map((reply) =>
            reply._id === commentId
              ? { ...reply, likesCount, dislikesCount, hasLiked, hasDisliked }
              : reply
          );
          return { ...comment, replies: updatedReplies };
        }
        return comment;
      })
    );
  } catch (error: any) {
    console.error("Error liking comment:", error);
    if (error.response?.status === 404) {
      alert("Comment not found. It may have been deleted.");
    } else {
      alert(error.response?.data?.error || "Error liking comment");
    }
  }
};
const handleDislike = async (commentId: string): Promise<void> => {
  if (!currentUser) {
    alert("Please login to dislike comments");
    return;
  }

  const comment =
    comments.find((c) => c._id === commentId) ||
    comments.flatMap((c) => c.replies || []).find((r) => r._id === commentId);

  if (comment && comment.author?._id === currentUserId) {
    alert("You cannot vote on your own comment");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    await axios.post(
      `http://localhost:5000/api/v1/comments/${commentId}/dislike`,
      {},
      { headers: { Authorization: `Bearer ${token}` } }
    );
    // refresh comments to reflect new dislike count
    fetchComments();
  } catch (error: any) {
    console.error("Error disliking comment:", error);
    alert(error.response?.data?.error || "Error disliking comment");
  }
};

  const handleCommentSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const errors = validateComment(newComment);
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (!currentUser) return alert("Please login to comment");
    setCommentLoading(true);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        "http://localhost:5000/api/v1/comments",
        { content: newComment.trim(), post: id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const newCommentData: Comment = response.data.comment;
      setComments((prev) => [newCommentData, ...prev]);
      setNewComment("");
      setCommentSubmitted(true);
      setValidationErrors({});
      setTimeout(() => setCommentSubmitted(false), 3000);
    } catch (err: any) {
      console.error("Error creating comment:", err);
      setValidationErrors({ submit: err.response?.data?.error || "Error creating comment" });
    } finally {
      setCommentLoading(false);
    }
  };

  /**
   * ===========================
   * Helper Functions
   * ===========================
   */
  const getAuthorName = (author?: Author): string => {
    if (!author) return "Unknown Author";
    if (author.name?.trim()) return author.name.trim();
    if (author.email) return author.email.split("@")[0];
    return "Unknown Author";
  };

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const sharePost = (platform: string) => {
    const url = window.location.href;
    const title = post?.title || "Check out this post";
    const encoded = encodeURIComponent(url);
    let shareUrl = "";
    if (platform === "facebook")
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encoded}`;
    if (platform === "twitter")
      shareUrl = `https://twitter.com/intent/tweet?url=${encoded}&text=${encodeURIComponent(
        title
      )}`;
    if (platform === "linkedin")
      shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`;
    window.open(shareUrl, "_blank", "width=600,height=400");
  };

  const handlePostLike = async () => {
    if (!currentUser) return alert("Please login to like posts");
    if (post?.author?._id === currentUserId) return alert("You cannot like your own post");

    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `http://localhost:5000/api/v1/posts/${id}/like`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPost((prev) =>
        prev
          ? {
              ...prev,
              likes: response.data.likes,
              likesCount: response.data.likesCount,
              hasUserLiked: response.data.hasUserLiked,
            }
          : prev
      );
    } catch (err: any) {
      console.error("Error liking post:", err);
      alert(err.response?.data?.error || "Error liking post");
    }
  };

  /**
   * ===========================
   * Reply Form Component (Memoized)
   * ===========================
   */
  const ReplyForm: React.FC<{ 
    commentId: string; 
    onSubmit: (commentId: string, content: string) => void; 
    onCancel: () => void;
    loading: boolean;
  }> = React.memo(({ commentId, onSubmit, onCancel, loading }) => {
    const [localReplyContent, setLocalReplyContent] = useState<string>("");

    const handleSubmit = useCallback(() => {
      if (localReplyContent.trim()) {
        onSubmit(commentId, localReplyContent);
        setLocalReplyContent("");
      }
    }, [commentId, localReplyContent, onSubmit]);

    const handleCancel = useCallback(() => {
      setLocalReplyContent("");
      onCancel();
    }, [onCancel]);

    return (
      <div className="mt-3 ms-3 border-start border-primary ps-3">
        <textarea
          className="form-control mb-2"
          rows={2}
          placeholder="Write a reply..."
          value={localReplyContent}
          onChange={(e) => setLocalReplyContent(e.target.value)}
          maxLength={1000}
        />
        <div className="d-flex gap-2">
          <button
            className="btn btn-sm btn-primary"
            onClick={handleSubmit}
            disabled={loading || !localReplyContent.trim()}
          >
            {loading ? "Posting..." : "Post Reply"}
          </button>
          <button
            className="btn btn-sm btn-secondary"
            onClick={handleCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  });

  ReplyForm.displayName = "ReplyForm";

  /**
   * ===========================
   * Nested Comment Item (Recursive Component) - Memoized
   * ===========================
   */
  const CommentItem: React.FC<{ 
    comment: Comment; 
    isReply?: boolean; 
    depth?: number;
    replyingTo: string | null;
    onReplyClick: (commentId: string) => void;
    onReplySubmit: (commentId: string, content: string) => void;
    onReplyCancel: () => void;
    replyLoading: boolean;
  }> = React.memo(({
    comment,
    isReply = false,
    depth = 0,
    replyingTo,
    onReplyClick,
    onReplySubmit,
    onReplyCancel,
    replyLoading,
  }) => {
    const commentAuthorId = comment.author?._id || comment.author?.id;
    const postAuthorId = post?.author?._id || post?.author?.id;
    const isAuthor = currentUserId && currentUserId.toString() === commentAuthorId?.toString();
    const isPostAuthor =
      currentUserId && currentUserId.toString() === postAuthorId?.toString();
    const canModerate = isAuthor || isPostAuthor;
    const isReplyingToThis = replyingTo === comment._id;

    // Memoize callbacks to prevent unnecessary re-renders
    const handleReplyClickLocal = useCallback(() => {
      onReplyClick(comment._id);
    }, [comment._id, onReplyClick]);

    const handleCommentLikeLocal = useCallback(() => {
      handleCommentLike(comment._id);
    }, [comment._id]);

    const handleDislikeClickLocal = useCallback(() => {
      handleDislike(comment._id);
    }, [comment._id]);

    const handleDeleteClick = useCallback(() => {
      handleDeleteComment(comment._id);
    }, [comment._id]);

    const handleReportClick = useCallback(() => {
      setReportingComment(comment._id);
    }, [comment._id]);

    return (
      <div
        className={`blogger-card border-0 p-3 mb-3 ${
          isReply ? "ms-4 bg-light" : ""
        } fade-in`}
        style={{ 
          marginLeft: isReply ? `${Math.min(depth, 5) * 2}rem` : "0",
          borderLeft: isReply ? "3px solid #ff6b35" : "none",
          paddingLeft: isReply ? "1rem" : ""
        }}
      >
        <div className="d-flex justify-content-between">
          <div>
            <strong>{getAuthorName(comment.author)}</strong>
            {comment.isEdited && (
              <small className="text-muted ms-1">(edited)</small>
            )}
            <br />
            <small className="text-muted">{formatDate(comment.createdAt)}</small>
          </div>
          <div className="btn-group btn-group-sm">
            <button
              className="btn btn-outline-primary bi bi-reply"
              title="Reply"
              onClick={handleReplyClickLocal}
            ></button>
            {!isAuthor && currentUser && (
              <button
                className="btn btn-outline-warning bi bi-flag"
                title="Report"
                onClick={handleReportClick}
              ></button>
            )}
            {canModerate && (
              <button
                className="btn btn-outline-danger bi bi-trash"
                title="Delete"
                onClick={handleDeleteClick}
              ></button>
            )}
          </div>
        </div>

        <p className="mt-2">{comment.content}</p>

        <div className="d-flex gap-2 mt-2">
          <button
            className="btn btn-sm btn-outline-success bi bi-hand-thumbs-up"
            onClick={handleCommentLikeLocal}
            disabled={Boolean(!currentUser || isAuthor)}
          >
            {" "}
            {comment.likesCount || 0}
          </button>
          <button
            className="btn btn-sm btn-outline-danger bi bi-hand-thumbs-down"
            onClick={handleDislikeClickLocal}
            disabled={Boolean(!currentUser || isAuthor)}
          >
            {" "}
            {comment.dislikesCount || 0}
          </button>
        </div>

        {/* Reply form - only render when this comment is being replied to */}
        {isReplyingToThis && (
          <ReplyForm
            commentId={comment._id}
            onSubmit={onReplySubmit}
            onCancel={onReplyCancel}
            loading={replyLoading}
          />
        )}

        {/* Display nested replies recursively */}
        {comment.replies && Array.isArray(comment.replies) && comment.replies.length > 0 ? (
          <div className="mt-3 ms-2">
            {comment.replies.map((r) => (
              <CommentItem 
                key={r._id} 
                comment={r} 
                isReply={true} 
                depth={depth + 1}
                replyingTo={replyingTo}
                onReplyClick={onReplyClick}
                onReplySubmit={onReplySubmit}
                onReplyCancel={onReplyCancel}
                replyLoading={replyLoading}
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }, (prevProps, nextProps) => {
    // Only re-render if:
    // 1. Comment data actually changed
    // 2. ReplyingTo state changed for this specific comment
    // 3. Reply loading state changed
    const commentChanged = prevProps.comment._id !== nextProps.comment._id ||
                           prevProps.comment.content !== nextProps.comment.content ||
                           prevProps.comment.likesCount !== nextProps.comment.likesCount ||
                           prevProps.comment.dislikesCount !== nextProps.comment.dislikesCount ||
                           prevProps.comment.replies?.length !== nextProps.comment.replies?.length;
    
    const replyingToChanged = (prevProps.replyingTo === prevProps.comment._id) !== 
                              (nextProps.replyingTo === nextProps.comment._id);
    
    const loadingChanged = prevProps.replyLoading !== nextProps.replyLoading;
    
    return !commentChanged && !replyingToChanged && !loadingChanged;
  });

  CommentItem.displayName = "CommentItem";

  /**
   * ===========================
   * Reply submission handler (Memoized)
   * ===========================
   */
  const handleReplySubmit = useCallback(async (parentCommentId: string, replyContent: string): Promise<void> => {
    if (!replyContent.trim()) {
      alert("Reply cannot be empty");
      return;
    }

    if (!currentUser) {
      alert("Please login to reply");
      return;
    }

    setCommentLoading(true);

    try {
      const token = localStorage.getItem("token");
      await axios.post(
        "http://localhost:5000/api/v1/comments",
        {
          content: replyContent.trim(),
          post: id,
          parentComment: parentCommentId,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Refresh comments to show the new reply
      await fetchComments();
      setReplyingTo(null);
    } catch (err: any) {
      console.error("Error creating reply:", err);
      alert(err.response?.data?.error || "Error creating reply");
    } finally {
      setCommentLoading(false);
    }
  }, [id, currentUser, fetchComments]);

  /**
   * ===========================
   * Reply handlers (Memoized)
   * ===========================
   */
  const handleReplyClick = useCallback((commentId: string) => {
    setReplyingTo(commentId);
  }, []);

  const handleReplyCancel = useCallback(() => {
    setReplyingTo(null);
  }, []);

  if (loading)
    return (
      <div className="container mt-5 text-center">
        <div className="spinner-border text-primary" />
      </div>
    );

  if (!post)
    return (
      <div className="container mt-5">
        <div className="alert alert-danger">Post not found.</div>
      </div>
    );

  return (
    <div className="container-fluid con-home blogger-bg">
      <div className="container py-5 fade-in">
        <div className="row">
          <div className="col-lg-8 mx-auto">
            <article className="card blogger-card">
              {post.media?.length ? (
                <div className="post-media mb-3">
                  {post.media.map((m, i) =>
                    m.type === "image" ? (
                      <img
                        key={i}
                        src={m.url}
                        alt={m.alt || post.title}
                        className="img-fluid rounded shadow-sm w-100"
                        style={{ maxHeight: 400 }}
                      />
                    ) : (
                      <video
                        key={i}
                        src={m.url}
                        controls
                        className="w-100 rounded shadow-sm"
                      />
                    )
                  )}
                </div>
              ) : null}

              <div className="card-body">
                <h1 className="blogger-title mb-2">{post.title}</h1>
                <p className="text-muted mb-3">
                  By <strong>{getAuthorName(post.author)}</strong> •{" "}
                  {formatDate(post.publishDate || "")} • {post.views || 0} views
                </p>

                <div className="d-flex align-items-center gap-2 mb-3">
                  {currentUser && (
                    <button
                      className={`btn blogger-btn btn-sm ${
                        post.hasUserLiked ? "opacity-75" : ""
                      }`}
                      onClick={handlePostLike}
                    >
                      ❤️ {post.likesCount || post.likes?.length || 0}
                    </button>
                  )}
                </div>

                <div
                  className="post-content mb-4"
                  dangerouslySetInnerHTML={{ __html: post.content }}
                />

                <div className="d-flex align-items-center gap-2">
                  <strong>Share:</strong>
                  <button
                    className="btn btn-sm btn-outline-primary bi bi-facebook"
                    onClick={() => sharePost("facebook")}
                  ></button>
                  <button
                    className="btn btn-sm btn-outline-info bi bi-twitter"
                    onClick={() => sharePost("twitter")}
                  ></button>
                  <button
                    className="btn btn-sm btn-outline-secondary bi bi-linkedin"
                    onClick={() => sharePost("linkedin")}
                  ></button>
                </div>
              </div>
            </article>

            {/* Comments */}
            <div className="card blogger-card mt-4">
              <div className="card-header">
                <h5 className="mb-0">Comments ({comments.length})</h5>
              </div>
              <div className="card-body">
                {currentUser ? (
                  <form onSubmit={handleCommentSubmit} className="mb-4">
                    <textarea
                      className={`form-control ${
                        validationErrors.content ? "is-invalid" : ""
                      }`}
                      rows={3}
                      placeholder="Write a comment..."
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      maxLength={1000}
                      required
                    />
                    {validationErrors.content && (
                      <div className="invalid-feedback d-block">
                        {validationErrors.content}
                      </div>
                    )}
                    <button
                      type="submit"
                      className="btn blogger-btn mt-3"
                      disabled={commentLoading}
                    >
                      {commentLoading ? "Posting..." : "Post Comment"}
                    </button>
                  </form>
                ) : (
                  <div className="alert alert-info">
                    <Link to="/login">Login</Link> to post a comment.
                  </div>
                )}

                {commentSubmitted && (
                  <div className="alert alert-success">
                    Comment posted successfully!
                  </div>
                )}

                {comments.length > 0 ? (
                  comments.map((comment) => (
                    <CommentItem 
                      key={comment._id} 
                      comment={comment}
                      replyingTo={replyingTo}
                      onReplyClick={handleReplyClick}
                      onReplySubmit={handleReplySubmit}
                      onReplyCancel={handleReplyCancel}
                      replyLoading={commentLoading}
                    />
                  ))
                ) : (
                  <p className="text-muted">No comments yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostDetail;
