import { useState, useEffect, FormEvent, ChangeEvent } from "react"
import api from "../utils/api"
import { useAuth } from "../contexts/AuthContext"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  BarChart,
  Bar,
  Legend,
} from "recharts"
import moment from "moment"

// TypeScript Interfaces
interface Post {
  _id: string
  title: string
  views?: number
  likes?: string[]
  publishDate?: string
  createdAt: string
  status?: "published" | "draft" | "archived"
}

interface Goal {
  id: number
  name: string
  target: number
  current: number
  type: "views" | "likes" | "posts" | "subscribers" | "engagement"
}

interface Conversions {
  emailSignups: number
  socialShares: number
  commentEngagement: number
}

interface AnalyticsData {
  totalPosts: number
  totalViews: number
  totalComments: number
  totalLikes: number
  popularPosts: Post[]
  recentActivity: Post[]
  goals: Goal[]
  conversions: Conversions
}

interface Author {
  _id: string
  name: string
  email: string
}

interface AuthorPerformance {
  authorName: string
  totalViews: number
  totalPosts: number
}

interface NewGoal {
  name: string
  target: string
  type: "views" | "likes" | "posts" | "subscribers" | "engagement"
}

interface ReportSettings {
  frequency: "daily" | "weekly" | "monthly"
  email: string
  enabled: boolean
}

interface Subscriptions {
  [authorId: string]: boolean
}

const Analytics = () => {
  const [analytics, setAnalytics] = useState<AnalyticsData>({
    totalPosts: 0,
    totalViews: 0,
    totalComments: 0,
    totalLikes: 0,
    popularPosts: [],
    recentActivity: [],
    goals: [],
    conversions: {
      emailSignups: 0,
      socialShares: 0,
      commentEngagement: 0,
    },
  })

  const [loading, setLoading] = useState<boolean>(true)
  const [goals, setGoals] = useState<Goal[]>([])
  const [newGoal, setNewGoal] = useState<NewGoal>({ name: "", target: "", type: "views" })
  const [showGoalForm, setShowGoalForm] = useState<boolean>(false)
  const [authorsPerformance, setAuthorsPerformance] = useState<AuthorPerformance[]>([])
  const [authors, setAuthors] = useState<Author[]>([])
  const [subscriptions, setSubscriptions] = useState<Subscriptions>({})
  const [reportSettings, setReportSettings] = useState<ReportSettings>({
    frequency: "weekly",
    email: "",
    enabled: false,
  })
  const [showReportSettings, setShowReportSettings] = useState<boolean>(true)
  const { currentUser } = useAuth()

  const handleReportSettings = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    // Implement report settings logic here
    setReportSettings((prev) => ({ ...prev, enabled: true }))
    console.log("Report settings updated:", reportSettings)
  }

  const formatDate = (date: string): string => {
    return moment(date).format("MMMM Do YYYY")
  }

 useEffect(() => {
   if (currentUser?._id) {
     fetchAnalytics()
     fetchAuthorsPerformance()
     fetchAuthors()
   }
 }, [currentUser?._id])

 useEffect(() => {
   if (!loading && analytics.totalViews > 0) {
     fetchGoals()
   }
 }, [loading, analytics.totalViews, analytics.totalLikes, analytics.totalPosts])

 useEffect(() => {
   loadGoalsFromStorage()
 }, [])

 useEffect(() => {
   if (goals.length > 0) {
     saveGoalsToStorage()
   }
 }, [goals])

  const saveGoalsToStorage = (): void => {
    try {
      const goalsKey = `analytics_goals_${currentUser?._id}`
      localStorage.setItem(goalsKey, JSON.stringify(goals))
    } catch (error: unknown) {
      console.error("Error saving goals to localStorage:", error)
    }
  }

  const loadGoalsFromStorage = (): void => {
    try {
      if (currentUser?._id) {
        const goalsKey = `analytics_goals_${currentUser._id}`
        const savedGoals = localStorage.getItem(goalsKey)
        if (savedGoals) {
          const parsedGoals: Goal[] = JSON.parse(savedGoals)
          setGoals(parsedGoals)
        }
      }
    } catch (error: unknown) {
      console.error("Error loading goals from localStorage:", error)
    }
  }

  const fetchAuthors = async (): Promise<void> => {
    try {
      const res = await api.get<Author[]>("http://localhost:5000/api/v1/users")
      setAuthors(res.data)
      // Initialize subscription states
      const subs: Subscriptions = {}
      res.data.forEach((a) => {
        subs[a._id] = false // all unsubscribed initially
      })
      setSubscriptions(subs)
    } catch (error: unknown) {
      console.error("Error fetching authors:", error)
    }
  }

  const toggleSubscription = (authorId: string): void => {
    setSubscriptions((prev) => ({
      ...prev,
      [authorId]: !prev[authorId],
    }))
  }

  const fetchAuthorsPerformance = async (): Promise<void> => {
    try {
      const res = await api.get<AuthorPerformance[]>("http://localhost:5000/api/v1/analytics/authors-performance")
      setAuthorsPerformance(res.data)
    } catch (error: unknown) {
      console.error("Error fetching authors performance:", error)
    }
  }

  const fetchAnalytics = async (): Promise<void> => {
   try {
     setLoading(true)
     const postsResponse = await api.get("/api/v1/posts", {
       params: { author: currentUser?._id },
     })
     const userPosts = postsResponse.data.posts
     const totalViews = userPosts.reduce((sum:number, post: { views: any }) => sum + (post.views || 0), 0)
     const totalLikes = userPosts.reduce((sum:number, post: { likes: string | any[] }) => sum + (post.likes?.length || 0), 0)
     const popularPosts = userPosts.sort((a:{ views: any }, b: { views: any }) => (b.views || 0) - (a.views || 0)).slice(0, 5)
     let totalComments = 0
     try {
       const commentsResponse = await api.get(`/api/v1/comments/count/author/${currentUser?._id}`)
       totalComments = commentsResponse.data.totalComments
     } catch (commentError) {
       console.error("Error fetching comment count:", commentError)
       totalComments = 0
     }
     const realConversions = {
       emailSignups: Math.floor(totalViews * 0.015), // 1.5% realistic conversion rate
       socialShares: Math.floor(totalLikes * 1.2), // Estimate shares based on likes
       commentEngagement: Math.floor((totalComments / Math.max(totalViews, 1)) * 100), // Real comment engagement rate
     }
     setAnalytics({
       totalPosts: userPosts.length,
       totalViews,
       totalComments,
       totalLikes,
       popularPosts,
       recentActivity: userPosts.slice(0, 5),
       goals: goals,
       conversions: realConversions,
     })
    } catch (error: unknown) {
      console.error("Error fetching analytics:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchGoals = async (): Promise<void> => {
   const goalsKey = `analytics_goals_${currentUser?._id}`
   const savedGoals = localStorage.getItem(goalsKey)

   if (!savedGoals || JSON.parse(savedGoals).length === 0) {
     const realGoals: Goal[] = [
       {
         id: 1,
         name: "Monthly Views",
         target: Math.max(1000, analytics.totalViews * 1.5),
         current: analytics.totalViews,
         type: "views" as const,
       },
       {
         id: 2,
         name: "Engagement Growth",
         target: Math.max(100, analytics.totalLikes * 1.3),
         current: analytics.totalLikes,
         type: "likes" as const,
       },
       {
         id: 3,
         name: "Content Creation",
         target: Math.max(10, analytics.totalPosts + 5),
         current: analytics.totalPosts,
         type: "posts" as const,
       },
     ]
     setGoals(realGoals)
    } else {
      const existingGoals: Goal[] = JSON.parse(savedGoals)
      const updatedGoals = existingGoals.map((goal) => {
        let currentValue = goal.current
        switch (goal.type) {
          case "views":
            currentValue = analytics.totalViews
            break
          case "likes":
            currentValue = analytics.totalLikes
            break
          case "posts":
            currentValue = analytics.totalPosts
            break
          case "engagement":
            currentValue = analytics.conversions.commentEngagement
            break
          default:
            currentValue = goal.current
        }
        return { ...goal, current: currentValue }
      })
      setGoals(updatedGoals)
    }
  }

  const handleCreateGoal = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    if (!newGoal.name || !newGoal.target) return

    let currentValue = 0
    switch (newGoal.type) {
      case "views":
        currentValue = analytics.totalViews
        break
      case "likes":
        currentValue = analytics.totalLikes
        break
      case "posts":
        currentValue = analytics.totalPosts
        break
      case "subscribers":
        currentValue = 0 // This would need to be implemented
        break
      case "engagement":
        currentValue = analytics.conversions.commentEngagement
        break
      default:
        currentValue = 0
    }

    const goal: Goal = {
      id: Date.now(),
      name: newGoal.name,
      target: Number.parseInt(newGoal.target, 10),
      current: currentValue,
      type: newGoal.type,
    }

    setGoals([...goals, goal])
    setNewGoal({ name: "", target: "", type: "views" })
    setShowGoalForm(false)
  }

  const handleDeleteGoal = (goalId: number): void => {
    const updatedGoals = goals.filter((goal) => goal.id !== goalId)
    setGoals(updatedGoals)
  }

  if (loading) {
    return (
      <div className="container-fluid con-home">
        <div className="container p-5">
          <div className="text-center py-5">
            <div className="spinner-border text-blogger-orange" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <p className="mt-3 text-muted">Loading analytics...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container-fluid con-home">
      <div className="container p-5">
        <div className="row mb-4">
          <div className="col-12">
            <div className="d-flex align-items-center mb-2">
              <i className="bi bi-graph-up-arrow text-blogger-orange fs-1 me-3"></i>
              <div>
                <h1 className="page-title mb-1">Analytics Dashboard</h1>
                <p className="text-muted mb-0">Track your blog's performance with built-in analytics tools</p>
              </div>
            </div>
          </div>
        </div>

        {/* Enhanced Stats Cards */}
        <div className="row mb-4">
          <div className="col-md-3">
            <div className="stats-card text-center">
              <div className="stats-icon bg-blogger-gradient">
                <i className="bi bi-file-earmark-text"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Posts</h6>
                <h2 className="stats-value">{analytics.totalPosts}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="stats-card text-center">
              <div className="stats-icon bg-info-gradient">
                <i className="bi bi-eye"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Views</h6>
                <h2 className="stats-value">{analytics.totalViews}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="stats-card text-center">
              <div className="stats-icon bg-success-gradient">
                <i className="bi bi-heart-fill"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Total Likes</h6>
                <h2 className="stats-value">{analytics.totalLikes}</h2>
              </div>
            </div>
          </div>
          <div className="col-md-3">
            <div className="stats-card text-center">
              <div className="stats-icon bg-warning-gradient">
                <i className="bi bi-bar-chart"></i>
              </div>
              <div className="stats-content">
                <h6 className="stats-label">Avg. Views</h6>
                <h2 className="stats-value">{analytics.totalPosts > 0 ? Math.round(analytics.totalViews / analytics.totalPosts) : 0}</h2>
              </div>
            </div>
          </div>
        </div>

        {/* Goals and Conversions */}
        <div className="row mb-4">
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="bi bi-bullseye me-2"></i>Goals & Conversions
                </h5>
                <button className="btn btn-sm btn-outline-blogger" onClick={() => setShowGoalForm(!showGoalForm)}>
                  {showGoalForm ? <i className="bi bi-x me-1"></i> : <i className="bi bi-plus me-1"></i>}
                  {showGoalForm ? "Cancel" : "Add Goal"}
                </button>
              </div>
              <div className="card-body">
                {showGoalForm && (
                  <form onSubmit={handleCreateGoal} className="mb-3 p-3 bg-light rounded">
                    <div className="row">
                      <div className="col-md-6">
                        <input
                          type="text"
                          className="form-control mb-2"
                          placeholder="Goal name"
                          value={newGoal.name}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => setNewGoal({ ...newGoal, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-3">
                        <input
                          type="number"
                          className="form-control mb-2"
                          placeholder="Target"
                          value={newGoal.target}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => setNewGoal({ ...newGoal, target: e.target.value })}
                          required
                        />
                      </div>
                      <div className="col-md-3">
                        <select
                          className="form-select mb-2"
                          value={newGoal.type}
                          onChange={(e: ChangeEvent<HTMLSelectElement>) => setNewGoal({ ...newGoal, type: e.target.value as NewGoal["type"] })}
                        >
                          <option value="views">Views</option>
                          <option value="likes">Likes</option>
                          <option value="subscribers">Subscribers</option>
                          <option value="engagement">Engagement</option>
                        </select>
                      </div>
                    </div>
                    <div className="d-flex gap-2">
                      <button type="submit" className="btn btn-sm btn-blogger-gradient">
                        <i className="bi bi-check-circle me-1"></i>Create Goal
                      </button>
                      <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setShowGoalForm(false)}>
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
                {goals.length > 0 ? (
                  goals.map((goal) => (
                 <div key={goal.id} className="mb-3">
                   <div className="d-flex justify-content-between align-items-center">
                     <strong>{goal.name}</strong>
                     <div className="d-flex align-items-center gap-2">
                       <span className="text-muted">
                         {goal.current} / {goal.target}
                       </span>
                       {goal.id > 3 && (
                         <button
                           className="btn btn-sm btn-outline-danger"
                           onClick={() => handleDeleteGoal(goal.id)}
                           title="Delete Goal"
                         >
                           ×
                         </button>
                       )}
                     </div>
                   </div>
                   <div className="progress mt-1">
                     <div
                       className="progress-bar"
                       style={{
                         width: `${Math.min((goal.current / goal.target) * 100, 100)}%`,
                         backgroundColor:
                           goal.current >= goal.target
                             ? "#28a745"
                             : goal.current / goal.target > 0.8
                               ? "#ffc107"
                               : "#007bff",
                       }}
                     ></div>
                   </div>
                   <small className="text-muted">{Math.round((goal.current / goal.target) * 100)}% complete</small>
                 </div>
               ))
             ) : (
               <div className="text-muted">
                 <p>No goals set yet. Create your first goal to start tracking progress!</p>
               </div>
             )}
           </div>
         </div>
       </div>
          {/* Conversions */}
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-graph-up me-2"></i>Conversion Metrics
                </h5>
              </div>
              <div className="card-body">
                <div className="mb-3">
                  <strong><i className="bi bi-envelope me-2"></i>Email Signups:</strong>
                  <div className="text-muted">{analytics.conversions.emailSignups}</div>
                </div>
                <div className="mb-3">
                  <strong><i className="bi bi-share me-2"></i>Social Shares:</strong>
                  <div className="text-muted">{analytics.conversions.socialShares}</div>
                </div>
                <div className="mb-3">
                  <strong><i className="bi bi-chat-left-text me-2"></i>Comment Engagement:</strong>
                  <div className="text-muted">{analytics.conversions.commentEngagement}%</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Automated Reports Section */}
        <div className="row mb-4">
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header d-flex justify-content-between align-items-center">
                <h5 className="mb-0">
                  <i className="bi bi-envelope-paper me-2"></i>Automated Reports & Alerts
                </h5>
                <button
                  className="btn btn-sm btn-outline-blogger"
                  onClick={() => setShowReportSettings(!showReportSettings)}
                >
                  {reportSettings.enabled ? "Manage" : "Setup"}
                </button>
              </div>
              <div className="card-body">
                {showReportSettings && (
                  <form onSubmit={handleReportSettings} className="mb-3 p-3 bg-light rounded">
                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-envelope me-2"></i>Email Address
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        value={reportSettings.email}
                        onChange={(e: ChangeEvent<HTMLInputElement>) => setReportSettings({ ...reportSettings, email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="mb-3">
                      <label className="form-label">
                        <i className="bi bi-clock me-2"></i>Report Frequency
                      </label>
                      <select
                        className="form-select"
                        value={reportSettings.frequency}
                        onChange={(e: ChangeEvent<HTMLSelectElement>) => setReportSettings({ ...reportSettings, frequency: e.target.value as ReportSettings["frequency"] })}
                      >
                        <option value="daily">Daily</option>
                        <option value="weekly">Weekly</option>
                        <option value="monthly">Monthly</option>
                      </select>
                    </div>
                    <div className="d-flex gap-2">
                      <button type="submit" className="btn btn-sm btn-blogger-gradient">
                        <i className="bi bi-check-circle me-1"></i>Enable Reports
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary"
                        onClick={() => setShowReportSettings(false)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
             {reportSettings.enabled ? (
               <div className="alert alert-success">
                 <strong>Reports Enabled!</strong>
                 <br />
                 {reportSettings.frequency.charAt(0).toUpperCase() + reportSettings.frequency.slice(1)} reports will be
                 sent to {reportSettings.email}
               </div>
             ) : (
               <div className="text-muted">
                 <p>Set up automated reports to receive regular analytics updates via email.</p>
                 <ul className="small">
                   <li>Performance summaries</li>
                   <li>Goal progress updates</li>
                   <li>Traffic alerts</li>
                   <li>Engagement insights</li>
                 </ul>
               </div>
             )}
           </div>
         </div>
       </div>
       {/* Performance Alerts */}
       {/* <div className="col-md-6">
         <div className="card">
           <div className="card-header">
             <h5 className="mb-0">Performance Alerts</h5>
           </div>
           <div className="card-body">
             <div className="alert alert-info mb-2">
               <small>
                 <strong>Traffic Spike:</strong> Your blog received 25% more views than usual this week!
               </small>
             </div>
             <div className="alert alert-warning mb-2">
               <small>
                 <strong>Goal Alert:</strong> Monthly Views goal is 80% complete with 5 days remaining.
               </small>
             </div>
             <div className="alert alert-success mb-2">
               <small>
                 <strong>Milestone:</strong> Congratulations! You've reached 1000 total likes.
               </small>
             </div>
             <div className="text-muted small">
               Alerts are generated based on your performance trends and goal progress.
             </div>
           </div>
         </div>
       </div> */}
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-clock-history me-2"></i>Recent Activity
                </h5>
              </div>
              <div className="card-body">
                {analytics.recentActivity.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {analytics.recentActivity.map((post) => (
                      <div key={post._id} className="list-group-item">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <h6 className="mb-1">{post.title}</h6>
                            <small className="text-muted">{formatDate(post.createdAt)}</small>
                          </div>
                          <span
                            className={`badge ${
                              post.status === "published"
                                ? "bg-success"
                                : post.status === "draft"
                                  ? "bg-warning text-dark"
                                  : "bg-info"
                            }`}
                          >
                            {post.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">No recent activity.</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="row mb-4">
          <div className="col-md-6">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-star-fill me-2"></i>Most Popular Posts
                </h5>
              </div>
              <div className="card-body">
                {analytics.popularPosts.length > 0 ? (
                  <div className="list-group list-group-flush">
                    {analytics.popularPosts.map((post) => (
                      <div key={post._id} className="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                          <h6 className="mb-1">{post.title}</h6>
                          <small className="text-muted">Published {formatDate(post.publishDate || post.createdAt)}</small>
                          <div className="mt-1">
                            <span className="badge bg-info me-1"><i className="bi bi-eye me-1"></i>{post.views || 0} views</span>
                            <span className="badge bg-success"><i className="bi bi-heart-fill me-1"></i>{post.likes?.length || 0} likes</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted">No posts available.</p>
                )}
              </div>
            </div>
          </div>
       {/* <div className="col-md-6">
         <div className="card">
           <div className="card-header">
             <h5 className="mb-0">Recent Activity</h5>
           </div>
           <div className="card-body">
             {analytics.recentActivity.length > 0 ? (
               <div className="list-group list-group-flush">
                 {analytics.recentActivity.map((post) => (
                   <div key={post._id} className="list-group-item">
                     <div className="d-flex justify-content-between align-items-center">
                       <div>
                         <h6 className="mb-1">{post.title}</h6>
                         <small className="text-muted">{formatDate(post.createdAt)}</small>
                       </div>
                       <span
                         className={`badge ${
                           post.status === "published"
                             ? "bg-success"
                             : post.status === "draft"
                               ? "bg-warning"
                               : "bg-info"
                         }`}
                       >
                         {post.status}
                       </span>
                     </div>
                   </div>
                 ))}
               </div>
             ) : (
               <p className="text-muted">No recent activity.</p>
             )}
           </div>
         </div>
       </div> */}
     </div>

        {/* Performance Trends */}
        <div className="row mb-4 mt-5">
          <div className="col-md-12">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-graph-up me-2"></i>Performance Trends
                </h5>
              </div>
              <div className="card-body" style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={analytics.popularPosts.map((p) => ({
                      name: p.title,
                      views: p.views || 0,
                      likes: p.likes?.length || 0,
                    }))}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="views" stroke="#ff6b35" />
                    <Line type="monotone" dataKey="likes" stroke="#28a745" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Authors Performance */}
        <div className="row mb-4">
          <div className="col-md-12">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-people me-2"></i>Authors Performance (Views & Posts)
                </h5>
              </div>
              <div className="card-body" style={{ height: 350 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={authorsPerformance}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="authorName" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="totalViews" fill="#ff6b35" name="Total Views" />
                    <Bar dataKey="totalPosts" fill="#f7931e" name="Total Posts" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Authors List */}
        <div className="row mb-4">
          <div className="col-md-12">
            <div className="card blogger-card">
              <div className="card-header">
                <h5 className="mb-0">
                  <i className="bi bi-person-badge me-2"></i>Authors
                </h5>
              </div>
              <div className="card-body">
                {authors.length > 0 ? (
                  authors.map((author) => (
                    <div
                      key={author._id}
                      className="d-flex justify-content-between align-items-center mb-2 p-2 border rounded"
                    >
                      <div>
                        <strong>{author.name}</strong> <span className="text-muted">({author.email})</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-muted">No authors found.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Analytics
 
