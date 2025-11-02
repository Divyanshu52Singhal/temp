import mongoose, { Document, Schema } from "mongoose"

interface IReport {
  reportedBy: mongoose.Types.ObjectId
  reason: "spam" | "harassment" | "inappropriate" | "offensive" | "other"
  description?: string
  reportedAt: Date
}

interface IComment extends Document {
  content: string
  author: mongoose.Types.ObjectId
  post: mongoose.Types.ObjectId
  parentComment?: mongoose.Types.ObjectId
  likes: mongoose.Types.ObjectId[]
  dislikes: mongoose.Types.ObjectId[]
  status: "pending" | "approved" | "rejected"
  reports: IReport[]
  isEdited: boolean
  editedAt?: Date
  createdAt: Date
  updatedAt: Date
  likesCount: number
  dislikesCount: number
  repliesCount: number
  isReported: boolean
  reportCount: number
  hasUserLiked(userId: mongoose.Types.ObjectId): boolean
  hasUserDisliked(userId: mongoose.Types.ObjectId): boolean
  canUserModerate(userId: mongoose.Types.ObjectId, postAuthorId: mongoose.Types.ObjectId): boolean
  addReport(reportedBy: mongoose.Types.ObjectId, reason: string, description?: string): Promise<any>
}

const commentSchema = new Schema<IComment>(
  {
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reports: [
      {
        reportedBy: {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        reason: {
          type: String,
          required: true,
          enum: ["spam", "harassment", "inappropriate", "offensive", "other"],
        },
        description: {
          type: String,
          maxlength: 500,
        },
        reportedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    isEdited: {
      type: Boolean,
      default: false,
    },
    editedAt: {
      type: Date,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      minlength: [1, "Comment content cannot be empty"],
      maxlength: [1000, "Comment content cannot exceed 1000 characters"],
    },
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    post: {
      type: Schema.Types.ObjectId,
      ref: "Post",
      required: true,
    },
    parentComment: {
      type: Schema.Types.ObjectId,
      ref: "Comment",
    },
    likes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    dislikes: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  },
)

// Virtuals
commentSchema.virtual("likesCount").get(function () {
  return this.likes.length
})

commentSchema.virtual("dislikesCount").get(function () {
  return this.dislikes.length
})

commentSchema.virtual("repliesCount", {
  ref: "Comment",
  localField: "_id",
  foreignField: "parentComment",
  count: true,
})

commentSchema.virtual("isReported").get(function () {
  return this.reports.length > 0
})

commentSchema.virtual("reportCount").get(function () {
  return this.reports.length
})

// Methods
commentSchema.methods.hasUserLiked = function (userId: mongoose.Types.ObjectId): boolean {
  return this.likes.some((like: mongoose.Types.ObjectId) => like.toString() === userId.toString())
}

commentSchema.methods.hasUserDisliked = function (userId: mongoose.Types.ObjectId): boolean {
  return this.dislikes.some((dislike: mongoose.Types.ObjectId) => dislike.toString() === userId.toString())
}

commentSchema.methods.canUserModerate = function (
  userId: mongoose.Types.ObjectId,
  postAuthorId: mongoose.Types.ObjectId
): boolean {
  return userId.toString() === postAuthorId.toString() || userId.toString() === this.author.toString()
}

commentSchema.methods.addReport = async function (
  reportedBy: mongoose.Types.ObjectId,
  reason: string,
  description: string = ""
): Promise<any> {
  const existingReport = this.reports.find((report: IReport) => report.reportedBy.toString() === reportedBy.toString())

  if (existingReport) {
    throw new Error("You have already reported this comment")
  }

  this.reports.push({
    reportedBy,
    reason: reason as IReport["reason"],
    description,
  })

  await this.save()
}

// Pre-save hooks
commentSchema.pre("save", function (next) {
  if (this.isModified("content") && !this.isNew) {
    this.isEdited = true
    this.editedAt = new Date()
  }
  next()
})

// Indexes
commentSchema.index({ post: 1, status: 1, createdAt: -1 })
commentSchema.index({ parentComment: 1, status: 1, createdAt: 1 })
commentSchema.index({ author: 1 })

commentSchema.set("toJSON", { virtuals: true })
commentSchema.set("toObject", { virtuals: true })

const Comment = mongoose.model<IComment>("Comment", commentSchema)

export default Comment

