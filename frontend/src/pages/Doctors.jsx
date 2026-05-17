import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import API from '../api/axios'
import DoctorCard from '../components/DoctorCard'

const SPECIALIZATIONS = [
  'All', 'Cardiology', 'Neurology', 'Dermatology', 'Orthopedics',
  'Pediatrics', 'General Medicine', 'Ophthalmology', 'Dentistry', 'Psychiatry',
]

const DoctorsSkeleton = () => (
  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
    {[1, 2, 3, 4, 5, 6].map((i) => (
      <div key={i} className="card" style={{ height: 280 }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <div className="skeleton" style={{ width: 64, height: 64, borderRadius: '50%' }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="skeleton" style={{ height: 18, width: '70%' }} />
            <div className="skeleton" style={{ height: 14, width: '50%' }} />
            <div className="skeleton" style={{ height: 14, width: '60%' }} />
          </div>
        </div>
        <div className="skeleton" style={{ height: 60, borderRadius: 8, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 40, borderRadius: 8 }} />
      </div>
    ))}
  </div>
)

const Doctors = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedSpec, setSelectedSpec] = useState(searchParams.get('specialization') || 'All')
  const [sortBy, setSortBy] = useState('rating')
  const [pagination, setPagination] = useState({ total: 0, pages: 1, page: 1 })

  const fetchDoctors = useCallback(async (page = 1) => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page,
        limit: 9,
        sortBy,
        ...(selectedSpec !== 'All' && { specialization: selectedSpec }),
        ...(search && { search }),
      })
      const { data } = await API.get(`/doctors?${params}`)
      setDoctors(data.doctors)
      setPagination({ total: data.total ?? 0, pages: data.pages ?? 1, page })

    } catch {
      setDoctors([])
    } finally {
      setLoading(false)
    }
  }, [selectedSpec, sortBy, search])

  useEffect(() => {
    const timer = setTimeout(() => fetchDoctors(1), 300)
    return () => clearTimeout(timer)
  }, [fetchDoctors])

  const handleSpecClick = (spec) => {
    setSelectedSpec(spec)
    if (spec !== 'All') setSearchParams({ specialization: spec })
    else setSearchParams({})
  }

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p className="section-tag">Our Doctors</p>
              <h1 className="page-title">Find Your Doctor</h1>
              <p className="page-subtitle">
                {pagination.total} verified doctors available · Book appointments instantly
              </p>
            </div>
          </div>
        </div>

        {/* Search + Sort bar */}
        <div style={styles.searchBar}>
          <div style={styles.searchInput}>
            <span style={styles.searchIcon}>🔍</span>
            <input
              type="text"
              className="form-input"
              placeholder="Search by name, hospital, department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ background: 'transparent', border: 'none', flex: 1, padding: '11px 0' }}
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="form-input"
            style={{ background: 'var(--bg-card)', width: 'auto', minWidth: 160 }}
          >
            <option value="rating">Sort: Highest Rated</option>
            <option value="experience">Sort: Most Experienced</option>
            <option value="consultationFee">Sort: Lowest Fee</option>
          </select>
        </div>

        {/* Specialization filters */}
        <div style={styles.filterRow}>
          {SPECIALIZATIONS.map((spec) => (
            <button
              key={spec}
              onClick={() => handleSpecClick(spec)}
              style={{
                ...styles.filterBtn,
                ...(selectedSpec === spec ? styles.filterBtnActive : {}),
              }}
            >
              {spec}
            </button>
          ))}
        </div>

        {/* Results count */}
        <div style={styles.resultsInfo}>
          {!loading && (
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Showing {doctors.length} of {pagination.total} doctors
              {selectedSpec !== 'All' && ` in ${selectedSpec}`}
            </span>
          )}
        </div>

        {/* Doctors grid */}
        {loading ? (
          <DoctorsSkeleton />
        ) : doctors.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <div className="empty-state-title">No doctors found</div>
            <p>Try adjusting your filters or search term</p>
            <button
              onClick={() => { setSearch(''); setSelectedSpec('All'); setSearchParams({}) }}
              className="btn btn-secondary"
              style={{ marginTop: 16 }}
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <>
            <div style={styles.grid}>
              {doctors.map((doc) => (
                <DoctorCard key={doc._id} doctor={doc} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div style={styles.pagination}>
                {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => fetchDoctors(p)}
                    style={{
                      ...styles.pageBtn,
                      ...(p === pagination.page ? styles.pageBtnActive : {}),
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

const styles = {
  searchBar: {
    display: 'flex',
    gap: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    display: 'flex',
    alignItems: 'center',
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '0 14px',
    gap: 10,
  },
  searchIcon: {
    fontSize: 16,
    opacity: 0.6,
  },
  filterRow: {
    display: 'flex',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 24,
  },
  filterBtn: {
    padding: '7px 16px',
    borderRadius: 99,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    color: 'var(--text-secondary)',
    fontSize: 13,
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all 0.2s',
    whiteSpace: 'nowrap',
  },
  filterBtnActive: {
    background: 'rgba(0,212,255,0.1)',
    border: '1px solid rgba(0,212,255,0.4)',
    color: 'var(--accent-cyan)',
  },
  resultsInfo: {
    marginBottom: 20,
    height: 20,
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
    gap: 20,
    marginBottom: 40,
  },
  pagination: {
    display: 'flex',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 40,
  },
  pageBtn: {
    width: 40, height: 40,
    borderRadius: 8,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    color: 'var(--text-secondary)',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 600,
  },
  pageBtnActive: {
    background: 'var(--accent-cyan)',
    color: '#000',
    borderColor: 'var(--accent-cyan)',
  },
}

export default Doctors