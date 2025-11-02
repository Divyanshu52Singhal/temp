import { BrowserRouter as Router, Routes, Route } from "react-router-dom"
import { AuthProvider } from "./contexts/AuthContext"
import { ThemeProvider } from "./contexts/ThemeContext"
import Navbar from "./components/Navbar"
import ThemePreview from "./components/ThemePreview"
import Home from "./pages/Home"
import Login from "./pages/Login"
import Register from "./pages/Register"
import LandingPage from "./pages/LandingPage"
import Dashboard from "./pages/Dashboard"
import CreatePost from "./pages/CreatePost"
import EditPost from "./pages/EditPost"
import PostDetail from "./pages/PostDetail"
import Profile from "./pages/Profile"
import Categories from "./pages/Categories"
import Tags from "./pages/Tags"
import Analytics from "./pages/Analytics"
import Settings from "./pages/Settings"
import ProtectedRoute from "./components/ProtectedRoute"
import "./App.css"

function App() {
 return (
   <AuthProvider>
     <ThemeProvider>
       <Router>
         <div className="App">
           <Navbar />
           <ThemePreview />
           <main style={{ minHeight: "calc(100vh - 200px)" }}>
             <Routes>
               <Route path="/" element={<LandingPage />} />
               <Route path="/home" element={<Home />} />
               <Route path="/login" element={<Login />} />
               <Route path="/register" element={<Register />} />
               <Route path="/post/:id" element={<PostDetail />} />
               <Route
                 path="/dashboard"
                 element={
                   <ProtectedRoute>
                     <Dashboard />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/create-post"
                 element={
                   <ProtectedRoute>
                     <CreatePost />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/edit-post/:id"
                 element={
                   <ProtectedRoute>
                     <EditPost />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/profile"
                 element={
                   <ProtectedRoute>
                     <Profile />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/categories"
                 element={
                   <ProtectedRoute>
                     <Categories />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/tags"
                 element={
                   <ProtectedRoute>
                     <Tags />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/analytics"
                 element={
                   <ProtectedRoute>
                     <Analytics />
                   </ProtectedRoute>
                 }
               />
               <Route
                 path="/settings"
                 element={
                   <ProtectedRoute>
                     <Settings />
                   </ProtectedRoute>
                 }
               />
             </Routes>
           </main>
         </div>
       </Router>
     </ThemeProvider>
   </AuthProvider>
 )
}

export default App

