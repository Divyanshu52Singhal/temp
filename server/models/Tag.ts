import mongoose, { Document, Schema } from "mongoose"

interface ITag extends Document {
  name: string
  author: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const tagSchema = new Schema<ITag>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
)

const Tag = mongoose.model<ITag>("Tag", tagSchema)

export default Tag

