import express, { Request, Response } from "express"
import User from "../models/User"
import auth from "../middleware/auth"

const router = express.Router()

// @route   PUT /api/v1/settings/theme
// @desc    Update theme settings
// @access  Private
router.put("/theme", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { theme, customTheme } = req.body

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    if (theme) user.theme = theme
    if (customTheme) user.customTheme = customTheme

    await user.save()

    res.json({
      message: "Theme settings updated successfully",
      theme: user.theme,
      customTheme: user.customTheme,
    })
  } catch (error) {
    console.error("Error updating theme settings:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// @route   PUT /api/v1/settings/social-media
// @desc    Update social media settings
// @access  Private
router.put("/social-media", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    // Support both object and individual field formats
    const twitter = req.body.twitter !== undefined ? req.body.twitter : ""
    const facebook = req.body.facebook !== undefined ? req.body.facebook : ""
    const instagram = req.body.instagram !== undefined ? req.body.instagram : ""
    const linkedin = req.body.linkedin !== undefined ? req.body.linkedin : ""

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    user.socialMedia = {
      twitter: twitter || "",
      facebook: facebook || "",
      instagram: instagram || "",
      linkedin: linkedin || "",
    }

    await user.save()

    res.json({
      message: "Social media settings updated successfully",
      socialMedia: user.socialMedia,
    })
  } catch (error) {
    console.error("Error updating social media settings:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// @route   PUT /api/v1/settings
// @desc    Update user settings
// @access  Private
router.put("/", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { socialMedia, theme, customTheme, notifications } = req.body

    const user = await User.findById(req.user.id)
    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }

    if (socialMedia) user.socialMedia = socialMedia
    if (theme) user.theme = theme
    if (customTheme) user.customTheme = customTheme
    if (notifications) user.notifications = notifications

    await user.save()

    res.json({
      message: "Settings updated successfully",
      settings: {
        socialMedia: user.socialMedia,
        theme: user.theme,
        customTheme: user.customTheme,
        notifications: user.notifications,
      },
    })
  } catch (error) {
    console.error("Error updating settings:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// @route   GET /api/v1/settings
// @desc    Get user settings
// @access  Private
router.get("/", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const user = await User.findById(req.user.id).select("-password")

    if (!user) {
      res.status(404).json({ message: "User not found" })
      return
    }

    const settings = {
      socialMedia: user.socialMedia || {
        twitter: "",
        facebook: "",
        instagram: "",
        linkedin: "",
      },
      theme: user.theme || "default",
      customTheme: user.customTheme || {},
      notifications: user.notifications || {
        email: true,
        push: true,
        comments: true,
        likes: true,
      },
    }

    res.json(settings)
  } catch (error) {
    console.error("Error fetching settings:", error)
    res.status(500).json({ message: "Server error" })
  }
})

export default router

