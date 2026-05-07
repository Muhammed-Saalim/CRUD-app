import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useRecords } from '../hooks/useRecords';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const CATEGORIES = ['Work', 'Personal', 'Finance', 'Health', 'Education', 'Other'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const EMPTY_FORM = {
  title: '',
  description: '',
  category: '',
  priority: '',
};

// ---------------------------------------------------------------------------
// Styles — dark theme consistent with LoginPage / SignupPage
// ---------------------------------------------------------------------------
const styles = {
  page: {
    minHeight: '100vh',
    backgroundColor: '#0f1117',
    color: '#e2e8f0',
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    display: 'flex',
    flexDirection: 'column',
  },

  // ── Top navigation ──────────────────────────────────────────────────────
  nav: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '0 2rem',
    height: '60px',
    backgroundColor: '#1a1d2e',
    borderBottom: '1px solid #2d3148',
    flexShrink: 0,
  },
  navAppName: {
    fontSize: '1.3rem',
    fontWeight: '700',
    color: '#818cf8',
    letterSpacing: '-0.02em',
  },
  navRight: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  navUserName: {
    fontSize: '0.9rem',
    color: '#94a3b8',
  },
  signOutButton: {
    padding: '0.4rem 1rem',
    backgroundColor: 'transparent',
    color: '#94a3b8',
    border: '1px solid #2d3148',
    borderRadius: '6px',
    fontSize: '0.875rem',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, color 0.15s ease',
  },

  // ── Main content ─────────────────────────────────────────────────────────
  main: {
    flex: 1,
    padding: '2rem',
    maxWidth: '1100px',
    width: '100%',
    margin: '0 auto',
    boxSizing: 'border-box',
  },

  // ── Flash messages ───────────────────────────────────────────────────────
  flashSuccess: {
    backgroundColor: '#052e16',
    border: '1px solid #166534',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    marginBottom: '1.5rem',
    fontSize: '0.875rem',
    color: '#86efac',
  },
  flashError: {
    backgroundColor: '#2d1515',
    border: '1px solid #7f1d1d',
    borderRadius: '8px',
    padding: '0.75rem 1rem',
    marginBottom: '1.5rem',
    fontSize: '0.875rem',
    color: '#fca5a5',
  },

  // ── Form card ────────────────────────────────────────────────────────────
  formCard: {
    backgroundColor: '#1e2130',
    borderRadius: '12px',
    border: '1px solid #2d3148',
    padding: '1.75rem',
    marginBottom: '2rem',
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
  },
  formTitle: {
    fontSize: '1.1rem',
    fontWeight: '600',
    color: '#e2e8f0',
    marginBottom: '1.25rem',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '1rem',
  },
  formGroupFull: {
    gridColumn: '1 / -1',
  },
  formGroup: {},
  label: {
    display: 'block',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#94a3b8',
    marginBottom: '0.4rem',
  },
  requiredMark: {
    color: '#f87171',
    marginLeft: '2px',
  },
  input: {
    width: '100%',
    padding: '0.65rem 0.875rem',
    backgroundColor: '#0f1117',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    color: '#e2e8f0',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.15s ease',
  },
  inputError: {
    borderColor: '#f87171',
  },
  textarea: {
    width: '100%',
    padding: '0.65rem 0.875rem',
    backgroundColor: '#0f1117',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    color: '#e2e8f0',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
    resize: 'vertical',
    minHeight: '80px',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s ease',
  },
  select: {
    width: '100%',
    padding: '0.65rem 0.875rem',
    backgroundColor: '#0f1117',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    color: '#e2e8f0',
    fontSize: '0.95rem',
    outline: 'none',
    boxSizing: 'border-box',
    cursor: 'pointer',
    appearance: 'none',
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E\")",
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 0.875rem center',
    paddingRight: '2.5rem',
  },
  fieldError: {
    marginTop: '0.35rem',
    fontSize: '0.8rem',
    color: '#f87171',
  },
  formActions: {
    display: 'flex',
    gap: '0.75rem',
    marginTop: '1.25rem',
  },
  primaryButton: {
    padding: '0.65rem 1.5rem',
    backgroundColor: '#4f46e5',
    color: '#ffffff',
    border: 'none',
    borderRadius: '8px',
    fontSize: '0.95rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },
  primaryButtonDisabled: {
    backgroundColor: '#312e81',
    cursor: 'not-allowed',
    opacity: 0.7,
  },
  cancelButton: {
    padding: '0.65rem 1.25rem',
    backgroundColor: 'transparent',
    color: '#94a3b8',
    border: '1px solid #2d3148',
    borderRadius: '8px',
    fontSize: '0.95rem',
    cursor: 'pointer',
    transition: 'border-color 0.15s ease, color 0.15s ease',
  },

  // ── Table section ────────────────────────────────────────────────────────
  tableSection: {
    backgroundColor: '#1e2130',
    borderRadius: '12px',
    border: '1px solid #2d3148',
    overflow: 'hidden',
    boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
  },
  tableSectionHeader: {
    padding: '1.25rem 1.75rem',
    borderBottom: '1px solid #2d3148',
    fontSize: '1.1rem',
    fontWeight: '600',
    color: '#e2e8f0',
  },
  tableWrapper: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.9rem',
  },
  th: {
    padding: '0.75rem 1rem',
    textAlign: 'left',
    fontSize: '0.8rem',
    fontWeight: '600',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    borderBottom: '1px solid #2d3148',
    backgroundColor: '#1a1d2e',
    whiteSpace: 'nowrap',
  },
  td: {
    padding: '0.875rem 1rem',
    color: '#cbd5e1',
    borderBottom: '1px solid #1a1d2e',
    verticalAlign: 'middle',
  },
  tdActions: {
    padding: '0.875rem 1rem',
    borderBottom: '1px solid #1a1d2e',
    verticalAlign: 'middle',
    whiteSpace: 'nowrap',
  },
  editButton: {
    padding: '0.35rem 0.75rem',
    backgroundColor: 'transparent',
    color: '#818cf8',
    border: '1px solid #4f46e5',
    borderRadius: '6px',
    fontSize: '0.8rem',
    cursor: 'pointer',
    marginRight: '0.5rem',
    transition: 'background-color 0.15s ease',
  },
  deleteButton: {
    padding: '0.35rem 0.75rem',
    backgroundColor: 'transparent',
    color: '#f87171',
    border: '1px solid #7f1d1d',
    borderRadius: '6px',
    fontSize: '0.8rem',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease',
  },

  // ── Loading / empty states ───────────────────────────────────────────────
  centeredState: {
    padding: '3rem',
    textAlign: 'center',
    color: '#64748b',
    fontSize: '0.95rem',
  },
  spinner: {
    display: 'inline-block',
    width: '32px',
    height: '32px',
    border: '3px solid #2d3148',
    borderTopColor: '#818cf8',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    marginBottom: '0.75rem',
  },

  // ── Priority badge ───────────────────────────────────────────────────────
  badge: {
    display: 'inline-block',
    padding: '0.2rem 0.6rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
};

// Priority badge colours
function priorityBadgeStyle(priority) {
  const map = {
    Critical: { backgroundColor: '#450a0a', color: '#fca5a5', border: '1px solid #7f1d1d' },
    High:     { backgroundColor: '#431407', color: '#fdba74', border: '1px solid #9a3412' },
    Medium:   { backgroundColor: '#1c1917', color: '#fcd34d', border: '1px solid #78350f' },
    Low:      { backgroundColor: '#052e16', color: '#86efac', border: '1px solid #166534' },
  };
  return { ...styles.badge, ...(map[priority] || { backgroundColor: '#1e2130', color: '#94a3b8', border: '1px solid #2d3148' }) };
}

// Format ISO date string to a readable local date
function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso;
  }
}

// ---------------------------------------------------------------------------
// DashboardPage
// ---------------------------------------------------------------------------
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const {
    records,
    loading,
    createRecord,
    updateRecord,
    deleteRecord,
  } = useRecords();

  // ── Form state ────────────────────────────────────────────────────────────
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null); // null = create mode
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Flash message state ───────────────────────────────────────────────────
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const successTimerRef = useRef(null);

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  // ── Helpers ───────────────────────────────────────────────────────────────
  function showSuccess(msg) {
    setSuccessMsg(msg);
    setErrorMsg('');
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => setSuccessMsg(''), 3000);
  }

  function showError(msg) {
    setErrorMsg(msg);
    setSuccessMsg('');
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setFieldErrors({});
  }

  // ── Sign out ──────────────────────────────────────────────────────────────
  async function handleSignOut() {
    logout();
    navigate('/login');
  }

  // ── Form field change ─────────────────────────────────────────────────────
  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  }

  // ── Client-side validation ────────────────────────────────────────────────
  function validate() {
    const errs = {};
    if (!form.title.trim()) {
      errs.title = 'Title is required.';
    }
    return errs;
  }

  // ── Submit (create or update) ─────────────────────────────────────────────
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setIsSubmitting(true);
    const payload = {
      title: form.title.trim(),
      description: form.description,
      category: form.category,
      priority: form.priority,
    };

    try {
      if (editingId) {
        await updateRecord(editingId, payload);
        showSuccess('Record updated successfully.');
      } else {
        await createRecord(payload);
        showSuccess('Record created successfully.');
      }
      resetForm();
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'An error occurred. Please try again.';
      showError(msg);
    } finally {
      setIsSubmitting(false);
    }
  }

  // ── Edit ──────────────────────────────────────────────────────────────────
  function handleEdit(record) {
    setEditingId(record.id);
    setForm({
      title: record.title || '',
      description: record.description || '',
      category: record.category || '',
      priority: record.priority || '',
    });
    setFieldErrors({});
    setSuccessMsg('');
    setErrorMsg('');
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  async function handleDelete(id) {
    try {
      await deleteRecord(id);
      showSuccess('Record deleted.');
    } catch (err) {
      const msg =
        err?.response?.data?.error ||
        err?.message ||
        'Failed to delete record. Please try again.';
      showError(msg);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  const isEditMode = editingId !== null;

  return (
    <>
      {/* Keyframe animation injected once via a <style> tag */}
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>

      <div style={styles.page}>
        {/* ---------------------------------------------------------------- */}
        {/* Top navigation                                                   */}
        {/* ---------------------------------------------------------------- */}
        <nav style={styles.nav} aria-label="Main navigation">
          <span style={styles.navAppName} aria-label="Application name">
            My CRUD App
          </span>
          <div style={styles.navRight}>
            {user?.firstName && (
              <span style={styles.navUserName} aria-label="Logged in user">
                Hello, {user.firstName}
              </span>
            )}
            <button
              type="button"
              style={styles.signOutButton}
              onClick={handleSignOut}
              aria-label="Sign out"
            >
              Sign Out
            </button>
          </div>
        </nav>

        {/* ---------------------------------------------------------------- */}
        {/* Main content                                                     */}
        {/* ---------------------------------------------------------------- */}
        <main style={styles.main} id="main-content">

          {/* Flash messages */}
          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              style={styles.flashSuccess}
            >
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div
              role="alert"
              aria-live="assertive"
              style={styles.flashError}
            >
              {errorMsg}
            </div>
          )}

          {/* -------------------------------------------------------------- */}
          {/* Record form                                                     */}
          {/* -------------------------------------------------------------- */}
          <section
            aria-labelledby="form-heading"
            style={styles.formCard}
          >
            <h2 id="form-heading" style={styles.formTitle}>
              {isEditMode ? 'Edit Record' : 'New Record'}
            </h2>

            <form
              onSubmit={handleSubmit}
              noValidate
              aria-label={isEditMode ? 'Edit record form' : 'Create record form'}
            >
              <div style={styles.formGrid}>
                {/* Title */}
                <div style={{ ...styles.formGroup, ...styles.formGroupFull }}>
                  <label htmlFor="title" style={styles.label}>
                    Title
                    <span style={styles.requiredMark} aria-hidden="true">*</span>
                  </label>
                  <input
                    id="title"
                    name="title"
                    type="text"
                    value={form.title}
                    onChange={handleChange}
                    placeholder="Enter a title"
                    required
                    aria-required="true"
                    aria-describedby={fieldErrors.title ? 'title-error' : undefined}
                    aria-invalid={!!fieldErrors.title}
                    style={{
                      ...styles.input,
                      ...(fieldErrors.title ? styles.inputError : {}),
                    }}
                  />
                  {fieldErrors.title && (
                    <p id="title-error" role="alert" style={styles.fieldError}>
                      {fieldErrors.title}
                    </p>
                  )}
                </div>

                {/* Description */}
                <div style={{ ...styles.formGroup, ...styles.formGroupFull }}>
                  <label htmlFor="description" style={styles.label}>
                    Description
                    <span style={{ color: '#64748b', fontSize: '0.8rem', marginLeft: '4px' }}>
                      (optional)
                    </span>
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    placeholder="Add a description…"
                    style={styles.textarea}
                    aria-label="Description"
                  />
                </div>

                {/* Category */}
                <div style={styles.formGroup}>
                  <label htmlFor="category" style={styles.label}>
                    Category
                  </label>
                  <select
                    id="category"
                    name="category"
                    value={form.category}
                    onChange={handleChange}
                    style={styles.select}
                    aria-label="Category"
                  >
                    <option value="">— Select category —</option>
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Priority */}
                <div style={styles.formGroup}>
                  <label htmlFor="priority" style={styles.label}>
                    Priority
                  </label>
                  <select
                    id="priority"
                    name="priority"
                    value={form.priority}
                    onChange={handleChange}
                    style={styles.select}
                    aria-label="Priority"
                  >
                    <option value="">— Select priority —</option>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Form action buttons */}
              <div style={styles.formActions}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={isSubmitting}
                  style={{
                    ...styles.primaryButton,
                    ...(isSubmitting ? styles.primaryButtonDisabled : {}),
                  }}
                >
                  {isSubmitting
                    ? isEditMode ? 'Updating…' : 'Saving…'
                    : isEditMode ? 'Update Record' : 'Add New Record'}
                </button>

                {isEditMode && (
                  <button
                    type="button"
                    style={styles.cancelButton}
                    onClick={resetForm}
                    aria-label="Cancel editing"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* -------------------------------------------------------------- */}
          {/* Records table                                                   */}
          {/* -------------------------------------------------------------- */}
          <section
            aria-labelledby="records-heading"
            style={styles.tableSection}
          >
            <h2 id="records-heading" style={styles.tableSectionHeader}>
              Your Records
            </h2>

            {/* Loading spinner */}
            {loading && (
              <div style={styles.centeredState} role="status" aria-label="Loading records">
                <div style={styles.spinner} aria-hidden="true" />
                <p>Loading records…</p>
              </div>
            )}

            {/* Empty state */}
            {!loading && records.length === 0 && (
              <div style={styles.centeredState} aria-label="No records">
                <p>No records yet. Use the form above to create your first one.</p>
              </div>
            )}

            {/* Table */}
            {!loading && records.length > 0 && (
              <div style={styles.tableWrapper}>
                <table
                  style={styles.table}
                  aria-label="Records table"
                >
                  <thead>
                    <tr>
                      <th scope="col" style={styles.th}>Title</th>
                      <th scope="col" style={styles.th}>Category</th>
                      <th scope="col" style={styles.th}>Priority</th>
                      <th scope="col" style={styles.th}>Created Date</th>
                      <th scope="col" style={styles.th}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => (
                      <tr key={record.id}>
                        <td style={styles.td}>{record.title}</td>
                        <td style={styles.td}>{record.category || '—'}</td>
                        <td style={styles.td}>
                          {record.priority ? (
                            <span style={priorityBadgeStyle(record.priority)}>
                              {record.priority}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td style={styles.td}>
                          {formatDate(record.createdAt)}
                        </td>
                        <td style={styles.tdActions}>
                          <button
                            type="button"
                            style={styles.editButton}
                            onClick={() => handleEdit(record)}
                            aria-label={`Edit record: ${record.title}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            style={styles.deleteButton}
                            onClick={() => handleDelete(record.id)}
                            aria-label={`Delete record: ${record.title}`}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </main>
      </div>
    </>
  );
}
