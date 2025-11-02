import express, { Request, Response } from "express"
import Comment from "../models/Comment"
import Post from "../models/Post"
import auth from "../middleware/auth"

const router = express.Router()

console.log("🔧 Comments routes loaded successfully")

// Get total comment count for all posts by a specific author
router.get("/count/author/:authorId", async (req: Request, res: Response): Promise<any> => {
  try {
    console.log(`📊 Fetching total comment count for author: ${req.params.authorId}`)

    const userPosts = await Post.find({ author: req.params.authorId }).select("_id")
    const postIds = userPosts.map((post) => post._id)

    const totalComments = await Comment.countDocuments({
      post: { $in: postIds },
      status: "approved",
    })

    res.json({
      authorId: req.params.authorId,
      totalComments,
    })
  } catch (error) {
    console.error("Error fetching total comment count:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Get comment count for a specific post
router.get("/count/:postId", async (req: Request, res: Response): Promise<any> => {
  try {
    console.log(`📊 Fetching comment count for post: ${req.params.postId}`)

    const commentCount = await Comment.countDocuments({
      post: req.params.postId,
      status: "approved",
    })

    res.json({
      postId: req.params.postId,
      commentCount,
    })
  } catch (error) {
    console.error("Error fetching comment count:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Get pending comments for a post
router.get("/pending/:postId", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const comments = await Comment.find({
      post: req.params.postId,
      status: "pending",
    })
      .populate("author", "name firstName lastName email avatar")
      .sort({ createdAt: -1 })

    res.json({ comments })
  } catch (error) {
    console.error("Error fetching pending comments:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Delete comment
router.delete("/:commentId", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const comment = await Comment.findById(req.params.commentId).populate("post")

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" })
    }

    const isPostAuthor = (comment.post as any).author.toString() === req.user._id.toString()
    const isCommentAuthor = comment.author.toString() === req.user._id.toString()

    if (!isPostAuthor && !isCommentAuthor) {
      return res.status(403).json({ error: "Not authorized to delete this comment" })
    }

    await Comment.deleteMany({ parentComment: comment._id })
    await Comment.findByIdAndDelete(req.params.commentId)

    res.json({ message: "Comment deleted successfully" })
  } catch (error) {
    console.error("Error deleting comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Approve comment
router.put("/:commentId/approve", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const comment = await Comment.findById(req.params.commentId).populate("post")

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" })
    }

    if ((comment.post as any).author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Only post author can moderate comments" })
    }

    comment.status = "approved"
    await comment.save()

    res.json({ message: "Comment approved successfully" })
  } catch (error) {
    console.error("Error approving comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Report comment
router.post("/:commentId/report", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { reason, description } = req.body
    const comment = await Comment.findById(req.params.commentId)

    if (!comment) {
      return res.status(404).json({ error: "Comment not found" })
    }

    if (comment.author.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: "Cannot report your own comment" })
    }

    try {
      await comment.addReport(req.user._id, reason, description || "")
      console.log(`📝 Comment ${req.params.commentId} reported by user ${req.user._id} for: ${reason}`)

      res.json({
        message: "Comment reported successfully",
        reportCount: comment.reports.length,
      })
    } catch (error: any) {
      if (error.message === "You have already reported this comment") {
        return res.status(400).json({ error: error.message })
      }
      throw error
    }
  } catch (error) {
    console.error("Error reporting comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

router.post("/:commentId/dislike", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    console.log(`👎 Dislike request for comment: ${req.params.commentId} by user: ${req.user._id}`)

    const comment = await Comment.findById(req.params.commentId)
    if (!comment) {
      console.log(`❌ Comment not found: ${req.params.commentId}`)
      return res.status(404).json({ error: "Comment not found" })
    }

    if (comment.author.toString() === req.user._id.toString()) {
      console.log(`❌ User trying to dislike own comment: ${req.params.commentId}`)
      return res.status(400).json({ error: "Cannot dislike your own comment" })
    }

    const userId = req.user._id
    const hasLiked = comment.likes.includes(userId)
    const hasDisliked = comment.dislikes.includes(userId)

    if (hasDisliked) {
      comment.dislikes = comment.dislikes.filter((id) => id.toString() !== userId.toString())
      console.log(`👎 Removed dislike from comment: ${req.params.commentId}`)
    } else {
      comment.dislikes.push(userId)
      if (hasLiked) {
        comment.likes = comment.likes.filter((id) => id.toString() !== userId.toString())
      }
      console.log(`👎 Added dislike to comment: ${req.params.commentId}`)
    }

    await comment.save()

    res.json({
      message: hasDisliked ? "Dislike removed" : "Comment disliked",
      likesCount: comment.likes.length,
      dislikesCount: comment.dislikes.length,
      hasLiked: false,
      hasDisliked: !hasDisliked,
    })
  } catch (error) {
    console.error("Error disliking comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

router.post("/:commentId/like", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    console.log(`👍 Like request for comment: ${req.params.commentId} by user: ${req.user._id}`)

    const comment = await Comment.findById(req.params.commentId)
    if (!comment) {
      console.log(`❌ Comment not found: ${req.params.commentId}`)
      return res.status(404).json({ error: "Comment not found" })
    }

    if (comment.author.toString() === req.user._id.toString()) {
      console.log(`❌ User trying to like own comment: ${req.params.commentId}`)
      return res.status(400).json({ error: "Cannot like your own comment" })
    }

    const userId = req.user._id
    const hasLiked = comment.likes.includes(userId)
    const hasDisliked = comment.dislikes.includes(userId)

    if (hasLiked) {
      comment.likes = comment.likes.filter((id) => id.toString() !== userId.toString())
      console.log(`👍 Removed like from comment: ${req.params.commentId}`)
    } else {
      comment.likes.push(userId)
      if (hasDisliked) {
        comment.dislikes = comment.dislikes.filter((id) => id.toString() !== userId.toString())
      }
      console.log(`👍 Added like to comment: ${req.params.commentId}`)
    }

    await comment.save()

    res.json({
      message: hasLiked ? "Like removed" : "Comment liked",
      likesCount: comment.likes.length,
      dislikesCount: comment.dislikes.length,
      hasLiked: !hasLiked,
      hasDisliked: false,
    })
  } catch (error) {
    console.error("Error liking comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Create comment
router.post("/", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { content, post, parentComment } = req.body

    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Comment content is required" })
    }

    if (parentComment) {
      const parent = await Comment.findById(parentComment)
      if (!parent || parent.status === "rejected") {
        return res.status(400).json({ error: "Cannot reply to deleted or non-existent comment" })
      }
    }

    const comment = new Comment({
      content: content.trim(),
      author: req.user._id,
      post,
      parentComment,
      status: "approved",
    })

    await comment.save()
    await comment.populate("author", "name firstName lastName email avatar")

    const commentWithCounts = {
      ...comment.toObject(),
      likesCount: 0,
      dislikesCount: 0,
      replies: [],
    }

    res.status(201).json({ message: "Comment created successfully", comment: commentWithCounts })
  } catch (error) {
    console.error("Error creating comment:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Recursive function to fetch nested replies
async function fetchRepliesWithNesting(parentId: string): Promise<any[]> {
  const replies = await Comment.find({
    parentComment: parentId,
    status: "approved",
  })
    .populate("author", "name firstName lastName email avatar")
    .sort({ createdAt: 1 })

  // Recursively fetch nested replies for each reply
  const repliesWithNesting = await Promise.all(
    replies.map(async (reply: any) => {
      const nestedReplies = await fetchRepliesWithNesting(reply._id.toString())
      return {
        ...reply.toObject(),
        replies: nestedReplies,
        likesCount: reply.likes.length,
        dislikesCount: reply.dislikes.length,
      }
    })
  )

  return repliesWithNesting
}

// Get comments for a post (with nested replies)
router.get("/post/:postId", async (req: Request, res: Response) => {
  try {
    console.log(`📝 Fetching comments for post: ${req.params.postId}`)
    const comments = await Comment.find({
      post: req.params.postId,
      status: "approved",
      parentComment: null,
    })
      .populate("author", "name firstName lastName email avatar")
      .populate({
        path: "parentComment",
        populate: {
          path: "author",
          select: "name firstName lastName email avatar",
        },
      })
      .sort({ createdAt: -1 })

    const commentsWithReplies = await Promise.all(
      comments.map(async (comment: any) => {
        // Fetch all nested replies recursively
        const replies = await fetchRepliesWithNesting(comment._id.toString())

        return {
          ...comment.toObject(),
          replies: replies,
          likesCount: comment.likes.length,
          dislikesCount: comment.dislikes.length,
        }
      }),
    )

    res.json({ comments: commentsWithReplies })
  } catch (error) {
    console.error("Error fetching comments:", error)
    res.status(500).json({ error: "Server error" })
  }
})

export default router

