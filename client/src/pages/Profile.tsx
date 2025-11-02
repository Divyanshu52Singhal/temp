import React, { useState, useEffect, FormEvent, ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import "../styles/blogger-theme.css";

/**
 * TypeScript interfaces for profile data and state
 */
interface ProfileData {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  gender: string;
  country: string;
  city: string;
  occupation?: string;
  interests: string[]; // kept as string array internally
  bio?: string;
  avatar?: string;
  [key: string]: any;
}

interface AuthContextShape {
  currentUser?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    dateOfBirth?: string;
    gender?: string;
    country?: string;
    city?: string;
    occupation?: string;
    interests?: string[];
    bio?: string;
    avatar?: string;
    id?: string;
    _id?: string;
    [key: string]: any;
  } | null;
  updateCurrentUser?: (user: any) => void;
}

/**
 * Profile component (TypeScript)
 */
const Profile: React.FC = () => {
  // Cast to our minimal AuthContext shape to keep typing without changing your actual context.
  const { currentUser, updateCurrentUser } = useAuth() as unknown as AuthContextShape;

  // Helper function to format date for input field
  const formatDateForInput = (date: string | Date | undefined): string => {
    if (!date) return ""
    const d = new Date(date)
    if (isNaN(d.getTime())) return ""
    return d.toISOString().split("T")[0]
  }

  const [profile, setProfile] = useState<ProfileData>({
    firstName: currentUser?.firstName || "",
    lastName: currentUser?.lastName || "",
    email: currentUser?.email || "",
    phoneNumber: currentUser?.phoneNumber || "",
    dateOfBirth: formatDateForInput(currentUser?.dateOfBirth),
    gender: currentUser?.gender || "",
    country: currentUser?.country || "",
    city: currentUser?.city || "",
    occupation: currentUser?.occupation || "",
    interests: currentUser?.interests || [],
    bio: currentUser?.bio || "",
    avatar: currentUser?.avatar || "",
  });

  const [loading, setLoading] = useState<boolean>(false);
  const [message, setMessage] = useState<string>("");

  // Update profile state when currentUser changes
  useEffect(() => {
    if (currentUser) {
      setProfile({
        firstName: currentUser.firstName || "",
        lastName: currentUser.lastName || "",
        email: currentUser.email || "",
        phoneNumber: currentUser.phoneNumber || "",
        dateOfBirth: formatDateForInput(currentUser.dateOfBirth),
        gender: currentUser.gender || "",
        country: currentUser.country || "",
        city: currentUser.city || "",
        occupation: currentUser.occupation || "",
        interests: currentUser.interests || [],
        bio: currentUser.bio || "",
        avatar: currentUser.avatar || "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  // Generic input handler for text/select/textarea
  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setProfile((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Special handler for interests (comma separated input -> string[])
  const handleInterestsChange = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const interestsArray = value
      .split(",")
    setProfile((prev) => ({
      ...prev,
      interests: interestsArray,
    }));
  };

  // Submit handler -- NOTE: backend integration kept exactly as-is
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const base = process.env.REACT_APP_API_URL || "http://localhost:5000";

      const response = await fetch(`${base}/api/v1/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...profile,
          dateOfBirth: profile.dateOfBirth || undefined, // Send as date string or undefined
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage("Profile updated successfully!");
        if (data.user && typeof updateCurrentUser === "function") {
          updateCurrentUser(data.user);
          // replace local profile state with returned server user (preserve structure)
          setProfile({
            firstName: data.user.firstName || "",
            lastName: data.user.lastName || "",
            email: data.user.email || "",
            phoneNumber: data.user.phoneNumber || "",
            dateOfBirth: formatDateForInput(data.user.dateOfBirth),
            gender: data.user.gender || "",
            country: data.user.country || "",
            city: data.user.city || "",
            occupation: data.user.occupation || "",
            interests: data.user.interests || [],
            bio: data.user.bio || "",
            avatar: data.user.avatar || "",
          });
        }
      } else {
        setMessage(data.error || "Error updating profile");
      }
    } catch (error) {
      console.error("Profile update error:", error);
      setMessage("Error updating profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container-fluid con-home blogger-bg">
      <div className="container p-5">
        <div className="row">
          <div className="col-md-10 mx-auto">
            <div className="card blogger-card shadow-lg">
              <div className="card-header text-black d-flex justify-content-between align-items-center">
                <h3 className="mb-0">Profile Settings</h3>
                <img src={profile.avatar || "/blogger-logo.svg"} alt="avatar" className="blogger-logo-sm" />
              </div>

              <div className="card-body p-4">
                {message && (
                  <div className={`alert ${message.includes("Error") ? "alert-danger" : "alert-success"}`}>
                    {message}
                  </div>
                )}

                <form onSubmit={handleSubmit}>
                  <div className="row">
                    <div className="col-md-8 mx-auto">
                      <div className="row mb-3">
                        <div className="col-md-6">
                          <label htmlFor="firstName" className="form-label">
                            First Name <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            id="firstName"
                            name="firstName"
                            value={profile.firstName}
                            onChange={handleInputChange}
                            placeholder="Enter your first name"
                            required
                          />
                        </div>

                        <div className="col-md-6">
                          <label htmlFor="lastName" className="form-label">
                            Last Name <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            id="lastName"
                            name="lastName"
                            value={profile.lastName}
                            onChange={handleInputChange}
                            placeholder="Enter your last name"
                            required
                          />
                        </div>
                      </div>

                      <div className="mb-3">
                        <label htmlFor="email" className="form-label">
                          Email Address <span className="text-danger">*</span>
                        </label>
                        <input
                          type="email"
                          className="form-control"
                          id="email"
                          name="email"
                          value={profile.email}
                          onChange={handleInputChange}
                          placeholder="Enter your email"
                          required
                          disabled
                        />
                      </div>

                      <div className="row mb-3">
                        <div className="col-md-6">
                          <label htmlFor="phoneNumber" className="form-label">
                            Phone Number <span className="text-danger">*</span>
                          </label>
                          <input
                            type="tel"
                            className="form-control"
                            id="phoneNumber"
                            name="phoneNumber"
                            value={profile.phoneNumber}
                            onChange={handleInputChange}
                            placeholder="+1234567890"
                            required
                          />
                        </div>

                        <div className="col-md-6">
                          <label htmlFor="dateOfBirth" className="form-label">
                            Date of Birth <span className="text-danger">*</span>
                          </label>
                          <input
                            type="date"
                            className="form-control"
                            id="dateOfBirth"
                            name="dateOfBirth"
                            value={profile.dateOfBirth}
                            onChange={handleInputChange}
                            required
                          />
                        </div>
                      </div>

                      <div className="mb-3">
                        <label htmlFor="gender" className="form-label">
                          Gender <span className="text-danger">*</span>
                        </label>
                        <select
                          className="form-select"
                          id="gender"
                          name="gender"
                          value={profile.gender}
                          onChange={handleInputChange}
                          required
                        >
                          <option value="">Select Gender</option>
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                          <option value="prefer-not-to-say">Prefer not to say</option>
                        </select>
                      </div>

                      <div className="row mb-3">
                        <div className="col-md-6">
                          <label htmlFor="country" className="form-label">
                            Country <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            id="country"
                            name="country"
                            value={profile.country}
                            onChange={handleInputChange}
                            placeholder="e.g., United States"
                            required
                          />
                        </div>
                        <div className="col-md-6">
                          <label htmlFor="city" className="form-label">
                            City <span className="text-danger">*</span>
                          </label>
                          <input
                            type="text"
                            className="form-control"
                            id="city"
                            name="city"
                            value={profile.city}
                            onChange={handleInputChange}
                            placeholder="e.g., New York"
                            required
                          />
                        </div>
                      </div>

                      <div className="mb-3">
                        <label htmlFor="occupation" className="form-label">
                          Occupation <span className="text-muted">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          id="occupation"
                          name="occupation"
                          value={profile.occupation}
                          onChange={handleInputChange}
                          placeholder="e.g., Software Developer"
                        />
                      </div>

                      <div className="mb-3">
                        <label htmlFor="interests" className="form-label">
                          Interests <span className="text-muted">(Optional - separate with commas)</span>
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          id="interests"
                          name="interests"
                          value={profile.interests}
                          onChange={handleInterestsChange}
                          placeholder="e.g., Technology, Travel, Photography"
                        />
                      </div>

                      <div className="mb-3">
                        <label htmlFor="bio" className="form-label">
                          Bio <span className="text-muted">(Optional)</span>
                        </label>
                        <textarea
                          className="form-control"
                          id="bio"
                          name="bio"
                          rows={4}
                          value={profile.bio}
                          onChange={handleInputChange}
                          placeholder="Tell us about yourself..."
                          maxLength={500}
                        />
                        <small className="text-muted">{(profile.bio || "").length}/500 characters</small>
                      </div>
                    </div>
                  </div>

                  <div className="d-flex justify-content-end">
                    <button type="submit" className="btn blogger-btn px-4" disabled={loading}>
                      {loading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                          Updating...
                        </>
                      ) : (
                        "Update Profile"
                      )}
                    </button>
                  </div>
                </form>

                <div className="mt-3">
                  <Link to="/dashboard" className="text-decoration-none">
                    ← Back to Dashboard
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div> 
    </div>
  );
};

export default Profile;
