import express, { Request, Response } from "express"
import Category from "../models/Category"
import auth from "../middleware/auth"

const router = express.Router()

// Delete category
router.delete("/:id", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const categoryId = req.params.id

    const category = await Category.findById(categoryId)
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      })
    }

    if (category.author.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to delete this category",
      })
    }

    await Category.findByIdAndDelete(categoryId)

    res.json({
      success: true,
      message: "Category deleted successfully",
    })
  } catch (error) {
    console.error("Error deleting category:", error)
    res.status(500).json({
      success: false,
      message: "Failed to delete category",
    })
  }
})

// Update category
router.put("/:id", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { name } = req.body
    const categoryId = req.params.id

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      })
    }

    const category = await Category.findById(categoryId)
    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found",
      })
    }

    if (category.author.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to update this category",
      })
    }

    const existingCategory = await Category.findOne({
      name: name.trim().toLowerCase(),
      _id: { $ne: categoryId },
    })

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category name already exists",
      })
    }

    category.name = name.trim()
    await category.save()
    await category.populate("author", "name firstName lastName email")

    const categoryResponse = category.toObject()

    res.json({
      success: true,
      message: "Category updated successfully",
      category: categoryResponse,
    })
  } catch (error) {
    console.error("Error updating category:", error)
    res.status(500).json({
      success: false,
      message: "Failed to update category",
    })
  }
})

// Create new category
router.post("/", auth, async (req: Request & { user?: any }, res: Response): Promise<any> => {
  try {
    const { name } = req.body

    if (!name || name.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Category name is required",
      })
    }

    const existingCategory = await Category.findOne({
      name: name.trim().toLowerCase(),
    })

    if (existingCategory) {
      return res.status(400).json({
        success: false,
        message: "Category already exists",
      })
    }

    const category = new Category({
      name: name.trim(),
      author: req.user.id,
    })

    await category.save()
    await category.populate("author", "name firstName lastName email")

    const categoryResponse = category.toObject()

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      category: categoryResponse,
    })
  } catch (error) {
    console.error("Error creating category:", error)
    res.status(500).json({
      success: false,
      message: "Failed to create category",
    })
  }
})

// Get all categories
router.get("/", async (_req: Request, res: Response): Promise<any> => {
  try {
    const categories = await Category.find()
      .populate("author", "name firstName lastName email")
      .sort({ createdAt: -1 })
      .lean()

    res.json({
      success: true,
      categories: categories || [],
      count: categories?.length || 0,
    })
  } catch (error) {
    console.error("Error fetching categories:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch categories",
    })
  }
})

export default router

