import mongoose, { Document, Schema } from "mongoose"
import bcrypt from "bcryptjs"

interface IUser extends Document {
  email: string
  password: string
  firstName?: string
  lastName?: string
  phoneNumber?: string
  dateOfBirth?: Date
  gender?: "male" | "female" | "other" | "prefer-not-to-say"
  country?: string
  city?: string
  occupation?: string
  interests: string[]
  name: string
  avatar: string
  bio: string
  socialMedia: {
    twitter?: string
    facebook?: string
    instagram?: string
    linkedin?: string
  }
  theme: string
  customTheme: {
    primaryColor?: string
    secondaryColor?: string
    fontFamily?: string
  }
  notifications: {
    email: boolean
    push: boolean
    comments: boolean
    likes: boolean
  }
  isEmailVerified: boolean
  isActive: boolean
  lastLoginDate?: Date
  comparePassword(candidatePassword: string): Promise<boolean>
  createdAt: Date
  updatedAt: Date
}

const userSchema = new Schema<IUser>(
  {
    avatar: {
      type: String,
      default: "",
    },
    interests: [
      {
        type: String,
        trim: true,
      },
    ],
    phoneNumber: {
      type: String,
    },
    dateOfBirth: {
      type: Date,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other", "prefer-not-to-say"],
    },
    country: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    occupation: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
    },
    firstName: {
      type: String,
    },
    lastName: {
      type: String,
    },
    name: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "",
    },
    socialMedia: {
      twitter: String,
      facebook: String,
      instagram: String,
      linkedin: String,
    },
    theme: {
      type: String,
      default: "default",
    },
    customTheme: {
      primaryColor: String,
      secondaryColor: String,
      fontFamily: String,
    },
    notifications: {
      email: {
        type: Boolean,
        default: true,
      },
      push: {
        type: Boolean,
        default: true,
      },
      comments: {
        type: Boolean,
        default: true,
      },
      likes: {
        type: Boolean,
        default: true,
      },
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginDate: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
)

// Methods
userSchema.methods.comparePassword = async function (candidatePassword: string): Promise<boolean> {
  return await bcrypt.compare(candidatePassword, this.password)
}

// Pre-save hooks
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})

const User = mongoose.model<IUser>("User", userSchema)

export default User

