import express, { Request, Response, NextFunction, Application } from "express"
import mongoose from "mongoose"
import cors from "cors"
import dotenv from "dotenv"
import path from "path"
import cron from "node-cron"

import Post from "./models/Post"

import authRoutes from "./routes/auth"
import postsRoutes from "./routes/posts"
import commentsRoutes from "./routes/comments"
import categoriesRoutes from "./routes/categories"
import tagsRoutes from "./routes/tags"
import settingsRoutes from "./routes/settings"
import analyticsRoutes from "./routes/analytics"
import usersRoutes from "./routes/users"

dotenv.config()

const app: Application = express()

const PORT: number = parseInt(process.env.PORT || "5000", 10)

// Middleware configuration
app.use(cors())
app.use(express.json({ limit: "10mb" }))
app.use(express.urlencoded({ extended: true, limit: "10mb" }))
app.use("/uploads", express.static(path.join(__dirname, "uploads")))

// Database connection
mongoose
  .connect(process.env.MONGODB_URI || "")
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err: Error) => console.error("❌ MongoDB connection error:", err))

// Scheduled task configuration
cron.schedule("* * * * *", async () => {
  try {
    const publishedCount = await Post.publishScheduledPosts()
    if (publishedCount > 0) {
      console.log(`✅ Auto-published ${publishedCount} scheduled posts`)
    }
  } catch (error) {
    console.error("❌ Error in scheduled post publishing:", error)
  }
})

// Route handlers

app.use("/api/v1/auth", authRoutes)
app.use("/api/v1/posts", postsRoutes)
app.use("/api/v1/comments", commentsRoutes)
app.use("/api/v1/categories", categoriesRoutes)
app.use("/api/v1/tags", tagsRoutes)
app.use("/api/v1/settings", settingsRoutes)
app.use("/api/v1/analytics", analyticsRoutes)
app.use("/api/v1/users", usersRoutes)

// Root endpoint
app.get("/", (_req: Request, res: Response): void => {
  res.json({ message: "Blogify API is running!" })
})

// 404 handler
app.use((req: Request, res: Response): void => {
  res.status(404).json({
    message: `Route ${req.originalUrl} not found`,
    availableRoutes: [
      "GET /api/v1/auth/me",
      "POST /api/v1/auth/login",
      "POST /api/v1/auth/signup",
      "GET /api/v1/posts",
      "POST /api/v1/posts",
      "PUT /api/v1/posts/:id/view",
      "POST /api/v1/posts/:id/like",
      "POST /api/v1/posts/upload",
      "GET /api/v1/posts/scheduled",
      "POST /api/v1/posts/publish-scheduled",
      "GET /api/v1/comments/post/:postId",
      "POST /api/v1/comments",
      "GET /api/v1/categories",
      "POST /api/v1/categories",
      "PUT /api/v1/categories/:id",
      "DELETE /api/v1/categories/:id",
      "GET /api/v1/tags",
      "POST /api/v1/tags",
      "PUT /api/v1/tags/:id",
      "DELETE /api/v1/tags/:id",
      "GET /api/v1/settings",
      "PUT /api/v1/settings",
      "GET /api/v1/authors-performance"
    ],
  })
})

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  console.error("🔥 Server error:", err.stack)
  res.status(500).json({ message: "Something went wrong!", error: err.message })
})

// Server startup
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`)
  console.log(`📁 Media files served from /uploads`)
  console.log(`⏰ Scheduled post publishing enabled`)
})

