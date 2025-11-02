import { Request, Response, NextFunction } from "express"
import jwt from "jsonwebtoken"
import User from "../models/User"

interface AuthRequest extends Request {
  user?: any
}

const auth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<any> => {
  try {
    const authHeader = req.header("Authorization")
    const token = authHeader?.replace("Bearer ", "")

    if (!token) {
      res.status(401).json({ error: "No token, authorization denied" })
      return
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || "") as { userId: string }
    const user = await User.findById(decoded.userId).select("-password")

    if (!user) {
      res.status(401).json({ error: "Token is not valid" })
      return
    }

    req.user = user
    next()
  } catch (error) {
    res.status(401).json({ error: "Token is not valid" })
  }
}

export default auth

