import express, { Request, Response } from "express"
import jwt from "jsonwebtoken"
import { body, validationResult } from "express-validator"
import User from "../models/User"
import auth from "../middleware/auth"

const router = express.Router()

// Get current user
router.get("/me", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  res.json(req.user)
})

// Log In
router.post("/login", [body("email").isEmail().normalizeEmail(), body("password").exists()], async (req: Request, res: Response): Promise<any> => {
  try {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
      res.status(400).json({ error: "Invalid credentials" })
      return
    }

    const { email, password } = req.body

    const user = await User.findOne({ email })
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" })
      return
    }

    const isMatch = await user.comparePassword(password)
    if (!isMatch) {
      res.status(401).json({ error: "Invalid credentials" })
      return
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || "", { expiresIn: "7d" })
    
    // Return all user fields (excluding password)
    const userResponse = user.toObject()
    
    delete (userResponse as Partial<typeof userResponse>).password
    
    res.json({ token, user: { ...userResponse, id: user._id, _id: user._id } })
  } catch (error) {
    res.status(500).json({ error: "Server error" })
  }
})

// Sign Up
router.post(
  "/signup",
  [
    body("email").isEmail().normalizeEmail(),
    body("password").isLength({ min: 6 }),
    body("firstName").optional().trim(),
    body("lastName").optional().trim(),
    body("phoneNumber").optional().trim(),
    body("dateOfBirth").optional(),
    body("gender").optional().isIn(["male", "female", "other", "prefer-not-to-say"]),
    body("country").optional().trim(),
    body("city").optional().trim(),
    body("occupation").optional().trim(),
    body("interests").optional().isArray(),
  ],
  async (req: Request, res: Response): Promise<any> => {
    try {
      const errors = validationResult(req)
      if (!errors.isEmpty()) {
        res.status(400).json({ error: "Invalid request body", details: errors.array() })
        return
      }

      const {
        email,
        password,
        firstName,
        lastName,
        phoneNumber,
        dateOfBirth,
        gender,
        country,
        city,
        occupation,
        interests,
      } = req.body

      const existingUser = await User.findOne({ email })
      if (existingUser) {
        res.status(400).json({ error: "User already exists" })
        return
      }

      // Create user with all provided fields
      const userData: any = {
        email,
        password,
      }

      if (firstName) userData.firstName = firstName
      if (lastName) userData.lastName = lastName
      if (phoneNumber) userData.phoneNumber = phoneNumber
      if (dateOfBirth) userData.dateOfBirth = new Date(dateOfBirth)
      if (gender) userData.gender = gender
      if (country) userData.country = country
      if (city) userData.city = city
      if (occupation) userData.occupation = occupation
      if (interests && Array.isArray(interests)) userData.interests = interests

      // Set name from firstName and lastName if provided
      if (firstName && lastName) {
        userData.name = `${firstName} ${lastName}`
      } else if (firstName) {
        userData.name = firstName
      } else if (lastName) {
        userData.name = lastName
      }

      const user = new User(userData)
      await user.save()

      // Return user data (excluding password)
      const userResponse = user.toObject()
      delete (userResponse as Partial<typeof userResponse>).password

      res.status(201).json({
        message: "User created successfully",
        user: userResponse,
      })
    } catch (error: any) {
      console.error("Signup error:", error)
      if (error.code === 11000) {
        res.status(400).json({ error: "Email already exists" })
      } else {
        res.status(500).json({ error: "Server error" })
      }
    }
  },
)

// Update Profile
router.put("/profile", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const {
      firstName,
      lastName,
      phoneNumber,
      dateOfBirth,
      gender,
      country,
      city,
      occupation,
      interests,
      bio,
      avatar,
    } = req.body

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ error: "User not found" })
    }

    // Update fields if provided
    if (firstName !== undefined) user.firstName = firstName
    if (lastName !== undefined) user.lastName = lastName
    if (phoneNumber !== undefined) user.phoneNumber = phoneNumber
    if (dateOfBirth !== undefined) {
      user.dateOfBirth = dateOfBirth ? new Date(dateOfBirth) : undefined
    }
    if (gender !== undefined) user.gender = gender
    if (country !== undefined) user.country = country
    if (city !== undefined) user.city = city
    if (occupation !== undefined) user.occupation = occupation
    if (interests !== undefined && Array.isArray(interests)) user.interests = interests
    if (bio !== undefined) user.bio = bio
    if (avatar !== undefined) user.avatar = avatar

    // Update name from firstName and lastName
    if (firstName || lastName) {
      const newName = [firstName || user.firstName, lastName || user.lastName].filter(Boolean).join(" ")
      if (newName) user.name = newName
    }

    await user.save()

    // Return updated user (excluding password)
    const { password, ...userResponse } = user.toObject()

    res.json({
      message: "Profile updated successfully",
      user: { ...userResponse, id: user._id, _id: user._id },
    })
  } catch (error: any) {
    console.error("Profile update error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

export default router

