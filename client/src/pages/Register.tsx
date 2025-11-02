import { useState, ChangeEvent, FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import "../styles/Register.css"

// TypeScript Interfaces
interface FormData {
  email: string
  password: string
  confirmPassword: string
  firstName: string
  lastName: string
  phoneNumber: string
  dateOfBirth: string
  gender: string
  country: string
  city: string
  occupation: string
  interests: string[]
}

interface FormErrors {
  [key: string]: string
}

interface RegistrationData {
  email: string
  password: string
  firstName: string
  lastName: string
  phoneNumber: string
  dateOfBirth: string
  gender: string
  country: string
  city: string
  occupation: string
  interests: [string]
}

interface RegisterResult {
  success: boolean
  error?: string
}

type ValidatorFunction = (value: string) => string | true

const Register = () => {
  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
    dateOfBirth: "",
    gender: "",
    country: "",
    city: "",
    occupation: "",
    interests: [""],
  })

  const [errors, setErrors] = useState<FormErrors>({})
  const [loading, setLoading] = useState<boolean>(false)
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState<boolean>(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  // BACKEND INTEGRATION PRESERVED: Validation rules (required by backend)
  const validators: Record<string, ValidatorFunction> = {
    email: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || "Invalid email format",
    password: (value: string) =>
      /^(?=.*[A-Za-z])(?=.*\d)(?=.*[@$!%*?&]).{6,}$/.test(value) ||
      "Password must be at least 6 characters, include letters, numbers, and 1 special character",
    confirmPassword: (value: string) => value === formData.password || "Passwords do not match",
    firstName: (value: string) =>
      /^[A-Za-z]{3,}$/.test(value) || "First name must be at least 3 letters and contain only letters",
    lastName: (value: string) =>
      /^[A-Za-z]{3,}$/.test(value) || "Last name must be at least 3 letters and contain only letters",
    phoneNumber: (value: string) => /^[1-9][0-9]{9}$/.test(value) || "Phone number must be 10 digits and not start with 0",
    dateOfBirth: (value: string) => {
      if (!value) return "Date of Birth is required"
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const dob = new Date(value)
      return dob < today || "Date of Birth cannot be today or future"
    },
    gender: (value: string) => value !== "" || "Gender is required",
    country: (value: string) => /^[A-Za-z\s]+$/.test(value) || "Country must contain only letters",
    city: (value: string) => /^[A-Za-z\s]+$/.test(value) || "City must contain only letters",
    occupation: (value: string) => value === "" || /^[A-Za-z\s]+$/.test(value) || "Occupation must contain only letters",
    interests: (value: string) => value === "" || /^([A-Za-z\s]+,?\s?)*$/.test(value) || "Interests must contain only letters",
  }

  // Handle input change with validation
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>): void => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (validators[name]) {
      const validation = validators[name](value)
      setErrors((prev) => ({
        ...prev,
        [name]: validation === true ? "" : validation as string,
      }))
    }
  }

  // Interests handled separately
  const handleInterestsChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const { value } = e.target
    setFormData((prev) => ({ ...prev, interests: value.split(",").map((interest) => interest.trim()) as string[] }))
    const validation = validators.interests(value)
    setErrors((prev) => ({
      ...prev,
      interests: validation === true ? "" : validation as string,
    }))
  }

  // Check if form is valid
  const requiredFields: Partial<FormData> = {
    email: formData.email,
    password: formData.password,
    confirmPassword: formData.confirmPassword,
    firstName: formData.firstName,
    lastName: formData.lastName,
    phoneNumber: formData.phoneNumber,
    dateOfBirth: formData.dateOfBirth,
    gender: formData.gender,
    country: formData.country,
    city: formData.city,
  }

  const isFormValid: boolean =
    Object.values(requiredFields).every((field) => field !== "") && Object.values(errors).every((err) => err === "")

  // BACKEND INTEGRATION PRESERVED: Form submission handler
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    if (!isFormValid) {
      return
    }
    setLoading(true)
    const { confirmPassword, ...registrationData } = formData
    const result: RegisterResult = await register(registrationData as RegistrationData)
    if (result.success) {
      navigate("/login")
    } else {
      setErrors({ submit: result.error || "Registration failed" })
    }

    setLoading(false)
  }

  const togglePasswordVisibility = (): void => {
    setShowPassword(!showPassword)
  }

  const toggleConfirmPasswordVisibility = (): void => {
    setShowConfirmPassword(!showConfirmPassword)
  }

  return (
    <div className="register-page">
      <div className="container py-5">
        <div className="row justify-content-center">
          <div className="col-lg-10 col-xl-9">
            <div className="register-card">
              {/* Header */}
              <div className="register-header">
                <div className="text-center mb-4">
                  <div className="blogger-logo-register mb-3">
                    <i className="bi bi-journal-richtext"></i>
                  </div>
                  <h2 className="register-title">Join Blogify Community</h2>
                  <p className="register-subtitle">Create your account and start sharing your stories with the world</p>
                </div>
              </div>

              {/* Error Alert */}
              {errors.submit && (
                <div className="alert alert-danger d-flex align-items-center mb-4" role="alert">
                  <i className="bi bi-exclamation-triangle-fill me-2"></i>
                  <div>{errors.submit}</div>
                </div>
              )}

              {/* Registration Form - BACKEND INTEGRATION PRESERVED */}
              <form onSubmit={handleSubmit} className="register-form">
                {/* Personal Information Section */}
                <div className="form-section">
                  <h5 className="section-title">
                    <i className="bi bi-person-circle me-2"></i>Personal Information
                  </h5>

                  <div className="row g-3">
                    {/* First Name & Last Name */}
                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-person me-1"></i>First Name *
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.firstName ? "is-invalid" : ""}`}
                        name="firstName"
                        placeholder="Enter first name"
                        value={formData.firstName}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.firstName && <div className="invalid-feedback">{errors.firstName}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-person me-1"></i>Last Name *
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.lastName ? "is-invalid" : ""}`}
                        name="lastName"
                        placeholder="Enter last name"
                        value={formData.lastName}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.lastName && <div className="invalid-feedback">{errors.lastName}</div>}
                    </div>

                    {/* Email */}
                    <div className="col-12">
                      <label className="form-label">
                        <i className="bi bi-envelope me-1"></i>Email Address *
                      </label>
                      <input
                        type="email"
                        className={`form-control ${errors.email ? "is-invalid" : ""}`}
                        name="email"
                        placeholder="your.email@example.com"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>

                    {/* Phone & DOB */}
                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-telephone me-1"></i>Phone Number *
                      </label>
                      <input
                        type="tel"
                        className={`form-control ${errors.phoneNumber ? "is-invalid" : ""}`}
                        name="phoneNumber"
                        placeholder="9876543210"
                        value={formData.phoneNumber}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.phoneNumber && <div className="invalid-feedback">{errors.phoneNumber}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-calendar-event me-1"></i>Date of Birth *
                      </label>
                      <input
                        type="date"
                        className={`form-control ${errors.dateOfBirth ? "is-invalid" : ""}`}
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.dateOfBirth && <div className="invalid-feedback">{errors.dateOfBirth}</div>}
                    </div>

                    {/* Gender */}
                    <div className="col-12">
                      <label className="form-label">
                        <i className="bi bi-gender-ambiguous me-1"></i>Gender *
                      </label>
                      <select
                        className={`form-select ${errors.gender ? "is-invalid" : ""}`}
                        name="gender"
                        value={formData.gender}
                        onChange={handleInputChange}
                        required
                      >
                        <option value="">Select Gender</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                        <option value="prefer-not-to-say">Prefer not to say</option>
                      </select>
                      {errors.gender && <div className="invalid-feedback">{errors.gender}</div>}
                    </div>
                  </div>
                </div>

                {/* Location Section */}
                <div className="form-section">
                  <h5 className="section-title">
                    <i className="bi bi-geo-alt me-2"></i>Location
                  </h5>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-globe me-1"></i>Country *
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.country ? "is-invalid" : ""}`}
                        name="country"
                        placeholder="Enter country"
                        value={formData.country}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.country && <div className="invalid-feedback">{errors.country}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-building me-1"></i>City *
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.city ? "is-invalid" : ""}`}
                        name="city"
                        placeholder="Enter city"
                        value={formData.city}
                        onChange={handleInputChange}
                        required
                      />
                      {errors.city && <div className="invalid-feedback">{errors.city}</div>}
                    </div>
                  </div>
                </div>

                {/* Additional Information Section */}
                <div className="form-section">
                  <h5 className="section-title">
                    <i className="bi bi-info-circle me-2"></i>Additional Information (Optional)
                  </h5>

                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label">
                        <i className="bi bi-briefcase me-1"></i>Occupation
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.occupation ? "is-invalid" : ""}`}
                        name="occupation"
                        placeholder="Your profession or occupation"
                        value={formData.occupation}
                        onChange={handleInputChange}
                      />
                      {errors.occupation && <div className="invalid-feedback">{errors.occupation}</div>}
                    </div>

                    <div className="col-12">
                      <label className="form-label">
                        <i className="bi bi-star me-1"></i>Interests
                      </label>
                      <input
                        type="text"
                        className={`form-control ${errors.interests ? "is-invalid" : ""}`}
                        name="interests"
                        placeholder="Technology, Writing, Travel (comma separated)"
                        value={formData.interests.join(", ")}
                        onChange={handleInterestsChange}
                      />
                      {errors.interests && <div className="invalid-feedback">{errors.interests}</div>}
                      <small className="form-text text-muted">Separate multiple interests with commas</small>
                    </div>
                  </div>
                </div>

                {/* Security Section */}
                <div className="form-section">
                  <h5 className="section-title">
                    <i className="bi bi-shield-lock me-2"></i>Security
                  </h5>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-lock me-1"></i>Password *
                      </label>
                      <div className="input-group">
                        <input
                          type={showPassword ? "text" : "password"}
                          className={`form-control ${errors.password ? "is-invalid" : ""}`}
                          name="password"
                          placeholder="Create a strong password"
                          value={formData.password}
                          onChange={handleInputChange}
                          required
                        />
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={togglePasswordVisibility}
                        >
                          <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                        {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                      </div>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">
                        <i className="bi bi-lock-fill me-1"></i>Confirm Password *
                      </label>
                      <div className="input-group">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          className={`form-control ${errors.confirmPassword ? "is-invalid" : ""}`}
                          name="confirmPassword"
                          placeholder="Confirm your password"
                          value={formData.confirmPassword}
                          onChange={handleInputChange}
                          required
                        />
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={toggleConfirmPasswordVisibility}
                        >
                          <i className={`bi ${showConfirmPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                        {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="form-section">
                  <button
                    type="submit"
                    className="btn btn-blogger-gradient w-100 py-3"
                    disabled={!isFormValid || loading}
                  >
                    {loading ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                        Creating Your Account...
                      </>
                    ) : (
                      <>
                        <i className="bi bi-person-plus me-2"></i>Create Account
                      </>
                    )}
                  </button>
                </div>
              </form>

              {/* Login Link */}
              <div className="text-center mt-4">
                <p className="mb-0">
                  Already have an account?{" "}
                  <Link to="/login" className="login-link">
                    Sign in here <i className="bi bi-arrow-right"></i>
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Register