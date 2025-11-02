import { Link, useNavigate } from "react-router-dom"
import { useState, useEffect } from "react"
import { useAuth } from "../contexts/AuthContext"

// TypeScript Interfaces
interface Testimonial {
  name: string
  role: string
  text: string
  avatar: string
}

interface Feature {
  icon: string
  title: string
  description: string
}

const LandingPage = () => {
  const [currentTestimonial, setCurrentTestimonial] = useState<number>(0)
  const { currentUser } = useAuth()
  const navigate = useNavigate()
  const testimonials: Testimonial[] = [
    {
      name: "Sarah Johnson",
      role: "Content Creator",
      text: "Blogify has transformed how I share my stories. The platform is intuitive and the community is amazing!",
      avatar: "/placeholder.svg?height=80&width=80",
    },
    {
      name: "Michael Chen",
      role: "Tech Blogger",
      text: "The best blogging platform I've ever used. Clean interface, powerful features, and great analytics.",
      avatar: "/placeholder.svg?height=80&width=80",
    },
    {
      name: "Emily Rodriguez",
      role: "Travel Writer",
      text: "I love how easy it is to create beautiful posts and connect with readers who share my passion for travel.",
      avatar: "/placeholder.svg?height=80&width=80",
    },
  ]

  const features: Feature[] = [
  {
    icon: "✍️",
    title: "Rich Text Editor",
    description: "Create beautiful posts with our intuitive editor featuring formatting, images, and media support.",
  },
  {
    icon: "📊",
    title: "Analytics Dashboard",
    description: "Track your post performance, reader engagement, and grow your audience with detailed insights.",
  },
  {
    icon: "🎨",
    title: "Custom Themes",
    description: "Personalize your blog with custom themes, colors, and layouts that reflect your unique style.",
  },
  {
    icon: "👥",
    title: "Community Features",
    description: "Connect with other bloggers, comment on posts, and build meaningful relationships.",
  },
  {
    icon: "🏷️",
    title: "Tags & Categories",
    description: "Organize your content with tags and categories to help readers discover your posts.",
  },
  {
    icon: "📱",
    title: "Mobile Responsive",
    description: "Your blog looks perfect on all devices - desktop, tablet, and mobile.",
  },
]

useEffect(() => {
  if (currentUser) {
    navigate('/home')
  }
  const interval = setInterval(() => {
    setCurrentTestimonial((prev) => (prev + 1) % testimonials.length)
  }, 5000)
  return () => clearInterval(interval)
}, [testimonials.length])

return (
  <div className="landing-page centered-content">
    <section className="hero-section text-white py-5">
      <div className="container">
        <div className="row align-items-center min-vh-100">
          <div className="col-lg fade-in">
            <div className="mb-4">
              <i className="bi bi-journal-richtext display-1"></i>
            </div>
            <h1 className="display-4 fw-bold mb-4">Share Your Stories with the World</h1>
            <p className="lead mb-4">
              Join thousands of writers and creators on Blogify - the modern blogging platform that makes it easy to
              create, share, and discover amazing content.
            </p>
            <div className="d-flex justify-content-center gap-3 flex-wrap">
              <Link to="/register" className="btn btn-light btn-lg px-5 py-3">
                <i className="bi bi-pencil-square me-2"></i>Start Writing Today
              </Link>
              <Link to="/login" className="btn btn-outline-light btn-lg px-5 py-3">
                <i className="bi bi-box-arrow-in-right me-2"></i>Sign In
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="features-section py-5">
      <div className="container">
        <div className="text-center mb-5 fade-in">
          <h2 className="display-5 fw-bold mb-3">Everything You Need to Blog</h2>
          <p className="lead text-muted">Powerful features designed to help you create, manage, and grow your blog</p>
        </div>
        <div className="row g-4">
          {features.map((feature, index) => (
            <div key={index} className="col-md-6 col-lg-4 mb-4">
              <div className="card blogger-card h-100">
                <div className="card-body text-center p-4">
                  <div className="feature-icon mb-3" style={{ fontSize: "3rem" }}>
                    {feature.icon}
                  </div>
                  <h5 className="card-title fw-bold mb-3 text-blogger-orange">{feature.title}</h5>
                  <p className="card-text text-muted">{feature.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Testimonials Section */}
    <section className="testimonials-section py-5">
      <div className="container">
        <div className="text-center mb-5 fade-in">
          <h2 className="display-5 fw-bold mb-3 text-blogger-orange">What Our Writers Say</h2>
          <p className="lead text-muted">Join thousands of satisfied bloggers who trust Blogify</p>
        </div>
        <div className="row justify-content-center">
          <div className="col-lg-8">
            <div className="card blogger-card">
              <div className="card-body p-5 text-center">
                <div className="mb-4">
                  <i className="bi bi-quote display-1 text-blogger-orange mb-3"></i>
                  <blockquote className="blockquote mb-4">
                    <p className="lead">"{testimonials[currentTestimonial].text}"</p>
                  </blockquote>
                  <footer className="blockquote-footer">
                    <strong>{testimonials[currentTestimonial].name}</strong>
                    <br />
                    <small className="text-muted">{testimonials[currentTestimonial].role}</small>
                  </footer>
                </div>
              </div>
            </div>
            <div className="text-center mt-4">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  className={`btn btn-sm mx-1 ${index === currentTestimonial ? "btn-blogger-gradient" : "btn-outline-blogger"}`}
                  onClick={() => setCurrentTestimonial(index)}
                  style={{ width: "12px", height: "12px", borderRadius: "50%", padding: "0" }}
                ></button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Stats Section */}
    <section className="stats-section py-5">
      <div className="container">
        <div className="row text-center">
          <div className="col-md-3 col-6 mb-4">
            <div className="stat-item">
              <h3 className="display-4 fw-bold text-dark mb-2">50K+</h3>
              <p className="text-muted">Active Writers</p>
            </div>
          </div>
          <div className="col-md-3 col-6 mb-4">
            <div className="stat-item">
              <h3 className="display-4 fw-bold text-dark mb-2">1M+</h3>
              <p className="text-muted">Posts Published</p>
            </div>
          </div>
          <div className="col-md-3 col-6 mb-4">
            <div className="stat-item">
              <h3 className="display-4 fw-bold text-dark mb-2">5M+</h3>
              <p className="text-muted">Monthly Readers</p>
            </div>
          </div>
          <div className="col-md-3 col-6 mb-4">
            <div className="stat-item">
              <h3 className="display-4 fw-bold text-dark mb-2">99%</h3>
              <p className="text-muted">Uptime</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section className="cta-section text-white py-5">
      <div className="container">
        <div className="row justify-content-center text-center">
          <div className="col-lg-8 fade-in">
            <h2 className="display-5 fw-bold mb-4">Ready to Start Your Blogging Journey?</h2>
            <p className="lead mb-4">
              Join our community of passionate writers and start sharing your unique voice with the world.
            </p>
            <Link to="/register" className="btn btn-light btn-lg px-5 py-3">
              <i className="bi bi-rocket-takeoff me-2"></i>Get Started for Free
            </Link>
          </div>
        </div>
      </div>
    </section>

    {/* Footer */}
    
  </div>
)
}

export default LandingPage
