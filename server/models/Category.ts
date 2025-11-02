import mongoose, { Document, Schema } from "mongoose"

interface ICategory extends Document {
  name: string
  author: mongoose.Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const categorySchema = new Schema<ICategory>(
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

const Category = mongoose.model<ICategory>("Category", categorySchema)

export default Category

