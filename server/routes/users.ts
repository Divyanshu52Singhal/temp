import express, { Request, Response } from "express"
import User from "../models/User"

const router = express.Router()

// Get all authors
router.get("/", async (_req: Request, res: Response): Promise<any> => {
  try {
    const authors = await User.find({}, "_id name email")
    res.json(authors)
  } catch (error) {
    console.error("Error fetching authors:", error)
    res.status(500).json({ error: "Server error" })
  }
})

export default router

