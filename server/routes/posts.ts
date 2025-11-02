import express, { Request, Response } from "express"
import { body, validationResult } from "express-validator"
import multer from "multer"
import path from "path"
import fs from "fs"
import Post from "../models/Post"
import auth from "../middleware/auth"

const router = express.Router()

const fileFilter = (_req: express.Request, file: Express.Multer.File, cb: multer.FileFilterCallback): any => {
  const allowedTypes: { [key: string]: string } = {
    "image/jpeg": "image",
    "image/jpg": "image",
    "image/png": "image",
    "image/gif": "image",
    "image/webp": "image",
    "video/mp4": "video",
    "video/webm": "video",
    "video/ogg": "video",
    "audio/mp3": "audio",
    "audio/wav": "audio",
    "audio/ogg": "audio",
    "application/pdf": "document",
    "application/msword": "document",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "document",
  }

  if (allowedTypes[file.mimetype]) {
    cb(null, true)
  } else {
    cb(new Error("Unsupported file type"))
  }
}

const storage = multer.diskStorage({
  destination: (_req: express.Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => any): any => {
    const uploadPath = "uploads/media/"
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true })
    }
    cb(null, uploadPath)
  },
  filename: (_req: express.Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => any): any => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9)
    cb(null, file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname))
  },
})

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
})

// Delete post
router.delete("/:id", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const post = await Post.findById(req.params.id)

    if (!post) {
      return res.status(404).json({ error: "Post not found" })
    }

    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Not authorized" })
    }

    await Post.findByIdAndDelete(req.params.id)

    res.json({ message: "Post deleted successfully" })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Update post
router.put(
  "/:id",
  auth,
  [
    body("scheduledPublishDate")
      .optional({ nullable: true })
      .custom((value, { req }) => {
        if (req.body.status === "scheduled") {
          if (!value) {
            throw new Error("Scheduled publish date is required when status is scheduled")
          }
          const date = new Date(value)
          if (isNaN(date.getTime())) {
            throw new Error("Invalid scheduled publish date format")
          }
          if (date <= new Date()) {
            throw new Error("Scheduled publish date must be in the future")
          }
        }
        return true
      }),
  ],
  async (req: Request & { user?: any }, res: Response): Promise<any> => {
    try {
      const post = await Post.findById(req.params.id)

      if (!post) {
        res.status(404).json({ error: "Post not found" })
        return
      }

      if (post.author.toString() !== req.user._id.toString()) {
        res.status(403).json({ error: "Not authorized" })
        return
      }

      const { title, content, categories, tags, media, status, scheduledPublishDate } = req.body

      if (media && Array.isArray(media)) {
        const allowedTypes = ["image", "video", "audio", "document"]
        const maxFileSize = 10 * 1024 * 1024

        for (const mediaItem of media) {
          if (!allowedTypes.includes(mediaItem.type)) {
            return res.status(400).json({
              error: `Unsupported media type: ${mediaItem.type}`,
            })
          }
          if (mediaItem.size > maxFileSize) {
            return res.status(400).json({
              error: `File too large: ${mediaItem.originalName}. Maximum size is 10MB`,
            })
          }
        }
      }

      post.title = title || post.title
      post.content = content || post.content
      post.categories = categories || post.categories
      post.tags = tags || post.tags
      post.media = media || post.media

      if (status) {
        post.status = status

        if (status === "scheduled" && scheduledPublishDate) {
          const scheduleDate = new Date(scheduledPublishDate)
          post.scheduledPublishDate = scheduleDate
          post.isScheduled = true
          post.publishDate = scheduleDate
        } else if (status === "published") {
          post.isScheduled = false
          if (!post.publishDate || post.publishDate > new Date()) {
            post.publishDate = new Date()
          }
        }
      }

      await post.save()

      res.json({ message: "Post updated successfully", post })
    } catch (error) {
      console.error("Error updating post:", error)
      res.status(500).json({ error: "Server error" })
    }
  },
)

// Like/unlike functionality for posts
router.post("/:id/like", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    console.log(`👍 Like request for post: ${req.params.id} by user: ${req.user._id}`)

    const post = await Post.findById(req.params.id)
    if (!post) {
      console.log(`❌ Post not found: ${req.params.id}`)
      return res.status(404).json({ error: "Post not found" })
    }

    if (post.author.toString() === req.user._id.toString()) {
      console.log(`❌ User trying to like own post: ${req.params.id}`)
      return res.status(400).json({ error: "Cannot like your own post" })
    }

    const userId = req.user._id
    const hasLiked = post.likes.includes(userId)

    if (hasLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== userId.toString())
      console.log(`👍 Removed like from post: ${req.params.id}`)
    } else {
      post.likes.push(userId)
      console.log(`👍 Added like to post: ${req.params.id}`)
    }

    await post.save()

    res.json({
      message: hasLiked ? "Like removed" : "Post liked",
      likes: post.likes,
      likesCount: post.likes.length,
      hasUserLiked: !hasLiked,
    })
  } catch (error) {
    console.error("Error liking post:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Separate route for incrementing views
router.put("/:id/view", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const post = await Post.findById(req.params.id)
    if (!post) {
      return res.status(404).json({ error: "Post not found" })
    }

    const userId = req.user ? req.user._id.toString() : null
    const clientIP =
      req.ip ||
      (req as any).connection.remoteAddress ||
      (req as any).socket.remoteAddress ||
      ((req as any).connection.socket ? (req as any).connection.socket.remoteAddress : null)

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)

    if (!post.viewHistory) post.viewHistory = []

    let recentView

    if (userId) {
      recentView = post.viewHistory.find(
        (view) => view.userId?.toString() === userId && view.timestamp > oneHourAgo
      )
    } else {
      recentView = post.viewHistory.find(
        (view) => view.ip === clientIP && view.timestamp > oneHourAgo
      )
    }

    if (!recentView) {
      post.views += 1

      post.viewHistory.push({
        userId: userId || undefined,
        ip: userId ? undefined : clientIP,
        timestamp: new Date(),
      })

      if (post.viewHistory.length > 200) {
        post.viewHistory = post.viewHistory.slice(-200)
      }

      await post.save()
    }

    res.json({ message: "View incremented", views: post.views })
  } catch (error) {
    console.error("Error incrementing view:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Get single post
router.get("/:id", async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const post = await Post.findById(req.params.id)
      .populate("author", "name email avatar")
      .populate("categories", "name color")
      .populate("tags", "name")

    if (!post) {
      return res.status(404).json({ error: "Post not found" })
    }

    if (post.status === "scheduled" && post.scheduledPublishDate && post.scheduledPublishDate > new Date()) {
      if (!req.user || (post.author as any)._id.toString() !== req.user._id.toString()) {
        return res.status(404).json({ error: "Post not found" })
      }
    }

    res.json(post)
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

router.post("/publish-scheduled", auth, async (_req: Request, res: Response): Promise<any> => {
  try {
    const publishedCount = await Post.publishScheduledPosts()
    res.json({
      message: `Published ${publishedCount} scheduled posts`,
      count: publishedCount,
    })
  } catch (error) {
    console.error("Error publishing scheduled posts:", error)
    res.status(500).json({ error: "Server error" })
  }
})

router.get("/scheduled", auth, async (req: Request & { user?: any }, res: Response) => {
  try {
    const scheduledPosts = await Post.find({
      author: req.user._id,
      status: "scheduled",
      isScheduled: true,
    })
      .populate("author", "name email")
      .populate("categories", "name color")
      .populate("tags", "name")
      .sort({ scheduledPublishDate: 1 })

    res.json({ posts: scheduledPosts })
  } catch (error) {
    console.error("Error fetching scheduled posts:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Get all posts
router.get("/", async (req: Request, res: Response): Promise<any> => {
  try {
    const {
      page = 1,
      limit = 10,
      search,
      category,
      tag,
      author,
      status,
      sortBy = "publishDate",
      sortOrder = "desc",
      dateFrom,
      dateTo,
    } = req.query

    const query: any = {}

    if (author) {
      query.author = author
    } else {
      query.$or = [{ status: "published" }, { status: "scheduled", scheduledPublishDate: { $lte: new Date() } }]
    }

    if (status && author) {
      query.status = status
      delete query.$or
    }

    if (search) {
      query.$or = [{ title: { $regex: search, $options: "i" } }, { content: { $regex: search, $options: "i" } }]
    }

    if (category) {
      // Support both single category (string) and multiple categories (comma-separated)
      const categoryIds = typeof category === "string" ? category.split(",") : [category]
      if (categoryIds.length === 1) {
        query.categories = categoryIds[0]
      } else {
        query.categories = { $in: categoryIds }
      }
    }

    if (tag) {
      // Support both single tag (string) and multiple tags (comma-separated)
      const tagIds = typeof tag === "string" ? tag.split(",") : [tag]
      if (tagIds.length === 1) {
        query.tags = tagIds[0]
      } else {
        query.tags = { $in: tagIds }
      }
    }

    if (dateFrom || dateTo) {
      query.publishDate = {}
      if (dateFrom) {
        query.publishDate.$gte = new Date(dateFrom as string)
      }
      if (dateTo) {
        query.publishDate.$lte = new Date(dateTo as string)
      }
    }

    let sortOptions: any = {}
    switch (sortBy) {
      case "views":
        sortOptions = { views: sortOrder === "asc" ? 1 : -1 }
        break
      case "likes":
        sortOptions = { likesCount: sortOrder === "asc" ? 1 : -1 }
        break
      case "publishDate":
      case "date":
        sortOptions = { publishDate: sortOrder === "asc" ? 1 : -1 }
        break
      case "title":
        sortOptions = { title: sortOrder === "asc" ? 1 : -1 }
        break
      default:
        sortOptions = { publishDate: -1 }
    }

    let posts
    if (sortBy === "likes") {
      posts = await Post.aggregate([
        { $match: query },
        {
          $addFields: {
            likesCount: { $size: "$likes" },
          },
        },
        { $sort: sortOptions },
        { $skip: (Number(page) - 1) * Number(limit) },
        { $limit: Number(limit) },
        {
          $lookup: {
            from: "users",
            localField: "author",
            foreignField: "_id",
            as: "author",
            pipeline: [{ $project: { name: 1, firstName: 1, lastName: 1, email: 1 } }],
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "categories",
            foreignField: "_id",
            as: "categories",
            pipeline: [{ $project: { name: 1, color: 1 } }],
          },
        },
        {
          $lookup: {
            from: "tags",
            localField: "tags",
            foreignField: "_id",
            as: "tags",
            pipeline: [{ $project: { name: 1 } }],
          },
        },
        {
          $lookup: {
            from: "comments",
            let: { postId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$post", "$$postId"] },
                      { $eq: ["$status", "approved"] },
                    ],
                  },
                },
              },
              { $count: "count" },
            ],
            as: "commentCounts",
          },
        },
        {
          $addFields: {
            author: { $arrayElemAt: ["$author", 0] },
            commentsCount: {
              $ifNull: [{ $arrayElemAt: ["$commentCounts.count", 0] }, 0],
            },
          },
        },
      ])
    } else {
      posts = await Post.find(query)
        .populate("author", "name firstName lastName email")
        .populate("categories", "name color")
        .populate("tags", "name")
        .sort(sortOptions)
        .limit(Number(limit))
        .skip((Number(page) - 1) * Number(limit))
        .lean()

      // Add likesCount and commentsCount to posts
      const Comment = require("../models/Comment").default
      const postsWithCounts = await Promise.all(
        posts.map(async (post: any) => {
          const commentCount = await Comment.countDocuments({
            post: post._id,
            status: "approved",
          })
          return {
            ...post,
            likesCount: post.likes?.length || 0,
            commentsCount: commentCount,
          }
        })
      )
      posts = postsWithCounts
    }

    const total = await Post.countDocuments(query)

    res.json({
      posts,
      totalPages: Math.ceil(total / Number(limit)),
      currentPage: page,
      total,
    })
  } catch (error) {
    console.error("Error fetching posts:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// Create post
router.post(
  "/",
  auth,
  [
    body("title").notEmpty().trim().withMessage("Title is required"),
    body("content").notEmpty().withMessage("Content is required"),
    body("excerpt").optional().trim(),
    body("categories").optional().isArray().withMessage("Categories must be an array"),
    body("tags").optional().isArray().withMessage("Tags must be an array"),
    body("status").optional().isIn(["draft", "published", "scheduled"]).withMessage("Invalid status"),
    body("scheduledPublishDate")
      .optional({ nullable: true })
      .custom((value, { req }) => {
        if (req.body.status === "scheduled") {
          if (!value) {
            throw new Error("Scheduled publish date is required when status is scheduled")
          }
          const date = new Date(value)
          if (isNaN(date.getTime())) {
            throw new Error("Invalid scheduled publish date format")
          }
          if (date <= new Date()) {
            throw new Error("Scheduled publish date must be in the future")
          }
        }
        return true
      }),
  ],
  async (req: Request & { user?: any }, res: Response): Promise<any> => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        console.log("Validation errors:", errors.array())
        return res.status(400).json({
          error: "Validation failed",
          details: errors.array(),
        })
      }

      console.log("Received request body:", req.body)

      const { title, content, excerpt, categories, tags, media, status, publishDate, scheduledPublishDate } = req.body

      if (media && Array.isArray(media)) {
        const allowedTypes = ["image", "video", "audio", "document"]
        const maxFileSize = 10 * 1024 * 1024

        for (const mediaItem of media) {
          if (!allowedTypes.includes(mediaItem.type)) {
            return res.status(400).json({
              error: `Unsupported media type: ${mediaItem.type}`,
            })
          }
          if (mediaItem.size > maxFileSize) {
            return res.status(400).json({
              error: `File too large: ${mediaItem.originalName}. Maximum size is 10MB`,
            })
          }
        }
      }

      const postData: any = {
        title: title.trim(),
        content,
        author: req.user._id,
        status: status || "draft",
      }

      if (excerpt && excerpt.trim()) {
        postData.excerpt = excerpt.trim()
      }

      if (categories && Array.isArray(categories) && categories.length > 0) {
        postData.categories = categories
      }

      if (tags && Array.isArray(tags) && tags.length > 0) {
        postData.tags = tags
      }

      if (media && Array.isArray(media) && media.length > 0) {
        postData.media = media
      }

      if (status === "scheduled" && scheduledPublishDate) {
        const scheduleDate = new Date(scheduledPublishDate)
        postData.scheduledPublishDate = scheduleDate
        postData.isScheduled = true
        postData.publishDate = scheduleDate
      } else if (status === "published") {
        postData.publishDate = publishDate ? new Date(publishDate) : new Date()
        postData.isScheduled = false
      }

      console.log("Creating post with data:", postData)

      const post = new Post(postData)
      await post.save()
      await post.populate("author", "name email")

      res.status(201).json({
        message: "Post created successfully",
        post,
      })
    } catch (error: any) {
      console.error("Error creating post:", error)

      if (error.name === "ValidationError") {
        const validationErrors = Object.values(error.errors).map((err: any) => ({
          field: err.path,
          message: err.message,
        }))
        return res.status(400).json({
          error: "Validation failed",
          details: validationErrors,
        })
      }

      if (error.code === 11000) {
        return res.status(400).json({
          error: "Duplicate entry",
          details: "A post with similar data already exists",
        })
      }

      res.status(500).json({ error: "Server error" })
    }
  },
)

router.post("/upload", auth, upload.array("media", 5), async (req: Request, res: Response): Promise<any> => {
  try {
    if (!req.files || (req.files as Express.Multer.File[]).length === 0) {
      return res.status(400).json({ error: "No files uploaded" })
    }

    const allowedTypes: { [key: string]: string } = {
      "image/jpeg": "image",
      "image/jpg": "image",
      "image/png": "image",
      "image/gif": "image",
      "image/webp": "image",
      "video/mp4": "video",
      "video/webm": "video",
      "video/ogg": "video",
      "audio/mp3": "audio",
      "audio/wav": "audio",
      "audio/ogg": "audio",
      "application/pdf": "document",
      "application/msword": "document",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "document",
    }

    const uploadedFiles = (req.files as Express.Multer.File[]).map((file) => ({
      type: allowedTypes[file.mimetype],
      url: `${req.protocol}://${req.get("host")}/uploads/media/${file.filename}`,
      filename: file.filename,
      originalName: file.originalname,
      size: file.size,
      mimeType: file.mimetype,
      uploadedAt: new Date(),
    }))

    res.json({
      message: "Files uploaded successfully",
      files: uploadedFiles,
    })
  } catch (error) {
    console.error("Upload error:", error)
    res.status(500).json({ error: "File upload failed" })
  }
})

export default router

