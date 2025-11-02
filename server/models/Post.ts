import mongoose, { Document, Schema, Model } from "mongoose"

interface IMedia {
  type: "image" | "video" | "audio" | "document"
  url: string
  filename: string
  originalName?: string
  size: number
  mimeType: string
  alt?: string
  caption?: string
  uploadedAt: Date
}

interface IViewHistory {
  userId?: mongoose.Types.ObjectId
  ip?: string
  timestamp: Date
}

interface IPost extends Document {
  title: string
  content: string
  excerpt?: string
  author: mongoose.Types.ObjectId
  categories: mongoose.Types.ObjectId[]
  tags: mongoose.Types.ObjectId[]
  media: IMedia[]
  status: "draft" | "published" | "scheduled"
  publishDate: Date
  scheduledPublishDate?: Date
  isScheduled: boolean
  views: number
  viewHistory: IViewHistory[]
  likes: mongoose.Types.ObjectId[]
  slug: string
  createdAt: Date
  updatedAt: Date
}

interface IPostModel extends Model<IPost> {
  publishScheduledPosts(): Promise<number>
}

const postSchema = new Schema<IPost>(
  {
    status: {
      type: String,
      enum: ["draft", "published", "scheduled"],
      default: "draft",
    },
    publishDate: {
      type: Date,
      default: Date.now,
    },
    scheduledPublishDate: {
      type: Date,
      default: null,
    },
    isScheduled: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
    },
    viewHistory: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User", default: null },
        ip: { type: String, default: null },
        timestamp: { type: Date, default: Date.now }
      },
    ],
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    slug: {
      type: String,
      unique: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    excerpt: {
      type: String,
      maxlength: 200,
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    categories: [
      {
        type: Schema.Types.ObjectId,
        ref: "Category",
      },
    ],
    tags: [
      {
        type: Schema.Types.ObjectId,
        ref: "Tag",
      },
    ],
    media: [
      {
        type: {
          type: String,
          enum: ["image", "video", "audio", "document"],
          required: true,
        },
        url: {
          type: String,
          required: true,
        },
        filename: {
          type: String,
          required: true,
        },
        originalName: String,
        size: {
          type: Number,
          required: true,
        },
        mimeType: {
          type: String,
          required: true,
        },
        alt: String,
        caption: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  },
)

// Static methods
postSchema.statics.publishScheduledPosts = async function (): Promise<number> {
  const now = new Date()
  const scheduledPosts = await this.find({
    status: "scheduled",
    scheduledPublishDate: { $lte: now },
    isScheduled: true,
  })

  for (const post of scheduledPosts) {
    post.status = "published"
    post.isScheduled = false
    post.publishDate = now
    await post.save()
  }

  return scheduledPosts.length
}

// Pre-save hooks
postSchema.pre("save", function (next) {
  if (this.isModified("title")) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^\w ]+/g, "")
      .replace(/ +/g, "-")
  }

  if (this.status === "scheduled" && this.scheduledPublishDate) {
    this.isScheduled = true
    this.publishDate = this.scheduledPublishDate
  } else if (this.status === "published") {
    this.isScheduled = false
    if (!this.publishDate || this.publishDate > new Date()) {
      this.publishDate = new Date()
    }
  }

  next()
})

const Post = mongoose.model<IPost, IPostModel>("Post", postSchema)

export default Post

