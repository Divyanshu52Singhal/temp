import { useState, useEffect, FormEvent, ChangeEvent } from "react"

// TypeScript Interfaces
interface Category {
  _id: string
  name: string
}

interface Tag {
  _id: string
  name: string
}

interface SearchParams {
  search?: string
  category?: string
  tag?: string
  sortBy?: string
  sortOrder?: string
  dateFrom?: string
  dateTo?: string
}

interface SavedSearch extends SearchParams {
  id: number
  name: string
  savedAt: string
}

interface SearchBarProps {
  onSearch: (params: SearchParams) => void
  categories: Category[]
  tags: Tag[]
}

const SearchBar: React.FC<SearchBarProps> = ({ onSearch, categories, tags }) => {
  const [searchTerm, setSearchTerm] = useState<string>("")
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [selectedTag, setSelectedTag] = useState<string>("")
  const [sortBy, setSortBy] = useState<string>("publishDate")
  const [sortOrder, setSortOrder] = useState<string>("desc")
  const [dateFrom, setDateFrom] = useState<string>("")
  const [dateTo, setDateTo] = useState<string>("")
  const [savedSearches, setSavedSearches] = useState<SavedSearch[]>([])
  const [searchName, setSearchName] = useState<string>("")
  const [showSaveForm, setShowSaveForm] = useState<boolean>(false)

  useEffect(() => {
    const saved = localStorage.getItem("blogify_saved_searches")
    if (saved) {
      try {
        setSavedSearches(JSON.parse(saved))
      } catch (error) {
        console.error("Error parsing saved searches:", error)
      }
    }
  }, [])

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    onSearch({
      search: searchTerm,
      category: selectedCategory,
      tag: selectedTag,
      sortBy,
      sortOrder,
      dateFrom,
      dateTo,
    })
  }

  const handleSaveSearch = (): void => {
    if (!searchName.trim()) return

    const searchQuery: SavedSearch = {
      id: Date.now(),
      name: searchName,
      search: searchTerm,
      category: selectedCategory,
      tag: selectedTag,
      sortBy,
      sortOrder,
      dateFrom,
      dateTo,
      savedAt: new Date().toISOString(),
    }

    const updatedSavedSearches = [...savedSearches, searchQuery]
    setSavedSearches(updatedSavedSearches)
    localStorage.setItem(
      "blogify_saved_searches",
      JSON.stringify(updatedSavedSearches)
    )
    setSearchName("")
    setShowSaveForm(false)
  }

  const handleLoadSearch = (savedSearch: SavedSearch): void => {
    setSearchTerm(savedSearch.search || "")
    setSelectedCategory(savedSearch.category || "")
    setSelectedTag(savedSearch.tag || "")
    setSortBy(savedSearch.sortBy || "publishDate")
    setSortOrder(savedSearch.sortOrder || "desc")
    setDateFrom(savedSearch.dateFrom || "")
    setDateTo(savedSearch.dateTo || "")

    // Trigger search with loaded parameters
    onSearch({
      search: savedSearch.search || "",
      category: savedSearch.category || "",
      tag: savedSearch.tag || "",
      sortBy: savedSearch.sortBy || "publishDate",
      sortOrder: savedSearch.sortOrder || "desc",
      dateFrom: savedSearch.dateFrom || "",
      dateTo: savedSearch.dateTo || "",
    })
  }

  const handleDeleteSearch = (searchId: number): void => {
    const updatedSavedSearches = savedSearches.filter(
      (search) => search.id !== searchId
    )
    setSavedSearches(updatedSavedSearches)
    localStorage.setItem(
      "blogify_saved_searches",
      JSON.stringify(updatedSavedSearches)
    )
  }

  return (
    <div className="card blogger-card mb-4">
      <div className="card-body">
        <form onSubmit={handleSubmit}>
          <div className="row">
            <div className="col-md-6 mb-3">
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-search"></i>
                </span>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search posts..."
                  value={searchTerm}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSearchTerm(e.target.value)
                  }
                />
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-folder"></i>
                </span>
                <select
                  className="form-select"
                  value={selectedCategory}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setSelectedCategory(e.target.value)
                  }
                >
                  <option value="">All Categories</option>
                  {categories.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="col-md-3 mb-3">
              <div className="input-group">
                <span className="input-group-text">
                  <i className="bi bi-tags"></i>
                </span>
                <select
                  className="form-select"
                  value={selectedTag}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setSelectedTag(e.target.value)
                  }
                >
                  <option value="">All Tags</option>
                  {tags.map((tag) => (
                    <option key={tag._id} value={tag._id}>
                      {tag.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-md-3 mb-3">
              <label className="form-label">
                <i className="bi bi-sort-alpha-down me-1"></i>Sort By
              </label>
              <select
                className="form-select"
                value={sortBy}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setSortBy(e.target.value)
                }
              >
                <option value="publishDate">Date Published</option>
                <option value="views">Views (Popularity)</option>
                <option value="likes">Likes</option>
                <option value="title">Title</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">
                <i className="bi bi-sort-numeric-down me-1"></i>Order
              </label>
              <select
                className="form-select"
                value={sortOrder}
                onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                  setSortOrder(e.target.value)
                }
              >
                <option value="desc">Descending</option>
                <option value="asc">Ascending</option>
              </select>
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">
                <i className="bi bi-calendar-event me-1"></i>From Date
              </label>
              <input
                type="date"
                className="form-control"
                value={dateFrom}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setDateFrom(e.target.value)
                }
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">
                <i className="bi bi-calendar-check me-1"></i>To Date
              </label>
              <input
                type="date"
                className="form-control"
                value={dateTo}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setDateTo(e.target.value)
                }
              />
            </div>
          </div>

          <div className="d-flex gap-2 mb-3">
            <button type="submit" className="btn btn-blogger-gradient">
              <i className="bi bi-search me-2"></i>Search
            </button>
            <button
              type="button"
              className="btn btn-outline-blogger"
              onClick={() => setShowSaveForm(!showSaveForm)}
            >
              <i className="bi bi-bookmark me-2"></i>Save Search
            </button>
          </div>

          {showSaveForm && (
            <div className="row">
              <div className="col-md-6">
                <div className="input-group">
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter search name..."
                    value={searchName}
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setSearchName(e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="btn btn-blogger-gradient"
                    onClick={handleSaveSearch}
                  >
                    <i className="bi bi-check-lg me-1"></i>Save
                  </button>
                </div>
              </div>
            </div>
          )}
        </form>

        {savedSearches.length > 0 && (
          <div className="mt-4">
            <h6>
              <i className="bi bi-bookmark-star me-2"></i>Saved Searches
            </h6>
            <div className="d-flex flex-wrap gap-2">
              {savedSearches.map((savedSearch) => (
                <div
                  key={savedSearch.id}
                  className="badge bg-blogger-gradient d-flex align-items-center"
                >
                  <span
                    className="me-2"
                    onClick={() => handleLoadSearch(savedSearch)}
                    style={{ cursor: "pointer" }}
                  >
                    {savedSearch.name}
                  </span>
                  <button
                    type="button"
                    className="btn-close btn-close-white btn-close-sm"
                    onClick={() => handleDeleteSearch(savedSearch.id)}
                    style={{ fontSize: "0.7em" }}
                  ></button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default SearchBar
