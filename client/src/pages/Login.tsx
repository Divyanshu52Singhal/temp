import { useState, FormEvent, ChangeEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import "../styles/Login.css"

// TypeScript Interfaces
interface LoginResult {
  success: boolean
  error?: string
}

const Login = () => {
  const [email, setEmail] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [error, setError] = useState<string>("")
  const [loading, setLoading] = useState<boolean>(false)
  const [showPassword, setShowPassword] = useState<boolean>(false)
  const { login } = useAuth()
  const navigate = useNavigate()

  // BACKEND INTEGRATION PRESERVED: Form submission handler
  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()

    if (!email || !password) {
      setError("Please fill in all fields")
      return
    }

    setLoading(true)
    setError("")

    const result: LoginResult = await login(email, password)

    if (result.success) {
      navigate("/dashboard")
    } else {
      setError(result.error || "Login failed")
    }

    setLoading(false)
  }

  const handleEmailChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setEmail(e.target.value)
  }

  const handlePasswordChange = (e: ChangeEvent<HTMLInputElement>): void => {
    setPassword(e.target.value)
  }

  const togglePasswordVisibility = (): void => {
    setShowPassword(!showPassword)
  }

  return (
    <div className="login-page">
      <div className="container">
        <div className="row justify-content-center align-items-center min-vh-100">
          <div className="col-md-10 col-lg-8">
            <div className="login-container">
              {/* Left Side - Branding */}
              <div className="login-branding">
                <div className="branding-content">
                  <div className="blogger-logo mb-4">
                    <i className="bi bi-journal-richtext"></i>
                  </div>
                  <h1 className="branding-title">Welcome to Blogify</h1>
                  <p className="branding-subtitle">
                    Share your stories, connect with readers, and inspire the world with your words.
                  </p>
                  <div className="branding-features mt-4">
                    <div className="feature-item">
                      <i className="bi bi-check-circle-fill"></i>
                      <span>Create beautiful posts</span>
                    </div>
                    <div className="feature-item">
                      <i className="bi bi-check-circle-fill"></i>
                      <span>Engage with community</span>
                    </div>
                    <div className="feature-item">
                      <i className="bi bi-check-circle-fill"></i>
                      <span>Track your analytics</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Side - Login Form */}
              <div className="login-form-section">
                <div className="login-form-content">
                  <div className="text-center mb-4">
                    <h2 className="form-title">Sign In</h2>
                    <p className="form-subtitle text-muted">Enter your credentials to access your account</p>
                  </div>

                  {/* Error Alert */}
                  {error && (
                    <div className="alert alert-danger d-flex align-items-center" role="alert">
                      <i className="bi bi-exclamation-triangle-fill me-2"></i>
                      <div>{error}</div>
                    </div>
                  )}

                  {/* Login Form - BACKEND INTEGRATION PRESERVED */}
                  <form onSubmit={handleSubmit}>
                    {/* Email Input */}
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">
                        <i className="bi bi-envelope me-2"></i>Email Address
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-at"></i>
                        </span>
                        <input
                          type="email"
                          className="form-control"
                          id="email"
                          placeholder="Enter your email"
                          value={email}
                          onChange={handleEmailChange}
                          required
                        />
                      </div>
                    </div>

                    {/* Password Input */}
                    <div className="mb-4">
                      <label htmlFor="password" className="form-label">
                        <i className="bi bi-lock me-2"></i>Password
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <i className="bi bi-key"></i>
                        </span>
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control"
                          id="password"
                          placeholder="Enter your password"
                          value={password}
                          onChange={handlePasswordChange}
                          required
                        />
                        <button
                          className="btn btn-outline-secondary"
                          type="button"
                          onClick={togglePasswordVisibility}
                        >
                          <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
                        </button>
                      </div>
                    </div>

                    {/* Submit Button */}
                    <button type="submit" className="btn btn-blogger-gradient w-100 mb-3" disabled={loading}>
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                          Signing in...
                        </>
                      ) : (
                        <>
                          <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
                        </>
                      )}
                    </button>
                  </form>

                  {/* Register Link */}
                  <div className="text-center mt-4">
                    <p className="mb-0 text-muted">
                      Don't have an account?{" "}
                      <Link to="/register" className="register-link">
                        Create one now <i className="bi bi-arrow-right"></i>
                      </Link>
                    </p>
                  </div>

                  {/* Divider */}
                  <div className="divider my-4">
                    <span>or continue with</span>
                  </div>

                  {/* Social Login Buttons (Optional - UI only) */}
                  <div className="row g-2">
                    <div className="col-6">
                      <button className="btn btn-outline-secondary w-100" disabled>
                        <i className="bi bi-google me-2"></i>Google
                      </button>
                    </div>
                    <div className="col-6">
                      <button className="btn btn-outline-secondary w-100" disabled>
                        <i className="bi bi-github me-2"></i>GitHub
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Login