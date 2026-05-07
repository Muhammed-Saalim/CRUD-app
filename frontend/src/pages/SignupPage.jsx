import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * SignupPage
 *
 * Two-column layout (mirrors LoginPage):
 *  - Left panel: app branding (name + description)
 *  - Right card: registration form with first name, last name (side by side),
 *                email, password, and confirm password fields
 *
 * Client-side validation:
 *  - All fields required
 *  - Password must be at least 8 characters
 *  - Password and confirm password must match (checked before submit)
 *
 * On successful signup, navigates to /dashboard.
 * Displays descriptive error messages on failure.
 * Provides a link to /login.
 */
export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ---------------------------------------------------------------------------
  // Client-side validation
  // ---------------------------------------------------------------------------
  function validate() {
    const newErrors = {};

    if (!firstName.trim()) {
      newErrors.firstName = 'First name is required.';
    }

    if (!lastName.trim()) {
      newErrors.lastName = 'Last name is required.';
    }

    if (!email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    return newErrors;
  }

  // ---------------------------------------------------------------------------
  // Submit handler
  // ---------------------------------------------------------------------------
  async function handleSubmit(e) {
    e.preventDefault();
    setServerError('');

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      await signup(email.trim(), password, firstName.trim(), lastName.trim());
      navigate('/dashboard');
    } catch (err) {
      const message =
        err?.response?.data?.error ||
        err?.message ||
        'Signup failed. Please try again.';
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Styles — identical dark theme to LoginPage
  // ---------------------------------------------------------------------------
  const styles = {
    page: {
      display: 'flex',
      minHeight: '100vh',
      backgroundColor: '#0f1117',
      color: '#e2e8f0',
      fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    },
    leftPanel: {
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      padding: '3rem',
      backgroundColor: '#1a1d2e',
      borderRight: '1px solid #2d3148',
    },
    appName: {
      fontSize: '2.5rem',
      fontWeight: '700',
      color: '#818cf8',
      marginBottom: '1rem',
      letterSpacing: '-0.02em',
    },
    appDescription: {
      fontSize: '1.1rem',
      color: '#94a3b8',
      lineHeight: '1.7',
      maxWidth: '380px',
    },
    tagline: {
      marginTop: '2rem',
      fontSize: '0.9rem',
      color: '#64748b',
      fontStyle: 'italic',
    },
    rightPanel: {
      flex: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '2rem',
    },
    card: {
      width: '100%',
      maxWidth: '460px',
      backgroundColor: '#1e2130',
      borderRadius: '12px',
      border: '1px solid #2d3148',
      padding: '2.5rem',
      boxShadow: '0 4px 24px rgba(0, 0, 0, 0.4)',
    },
    cardTitle: {
      fontSize: '1.6rem',
      fontWeight: '600',
      color: '#e2e8f0',
      marginBottom: '0.5rem',
    },
    cardSubtitle: {
      fontSize: '0.9rem',
      color: '#64748b',
      marginBottom: '2rem',
    },
    formGroup: {
      marginBottom: '1.25rem',
    },
    nameRow: {
      display: 'flex',
      gap: '1rem',
      marginBottom: '1.25rem',
    },
    nameField: {
      flex: 1,
    },
    label: {
      display: 'block',
      fontSize: '0.875rem',
      fontWeight: '500',
      color: '#94a3b8',
      marginBottom: '0.4rem',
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
    fieldError: {
      marginTop: '0.35rem',
      fontSize: '0.8rem',
      color: '#f87171',
    },
    serverError: {
      backgroundColor: '#2d1515',
      border: '1px solid #7f1d1d',
      borderRadius: '8px',
      padding: '0.75rem 1rem',
      marginBottom: '1.25rem',
      fontSize: '0.875rem',
      color: '#fca5a5',
    },
    submitButton: {
      width: '100%',
      padding: '0.75rem',
      backgroundColor: '#4f46e5',
      color: '#ffffff',
      border: 'none',
      borderRadius: '8px',
      fontSize: '1rem',
      fontWeight: '600',
      cursor: 'pointer',
      marginTop: '0.5rem',
      transition: 'background-color 0.15s ease',
    },
    submitButtonDisabled: {
      backgroundColor: '#312e81',
      cursor: 'not-allowed',
      opacity: 0.7,
    },
    loginLink: {
      marginTop: '1.5rem',
      textAlign: 'center',
      fontSize: '0.875rem',
      color: '#64748b',
    },
    link: {
      color: '#818cf8',
      textDecoration: 'none',
      fontWeight: '500',
    },
  };

  return (
    <main style={styles.page}>
      {/* ------------------------------------------------------------------ */}
      {/* Left branding panel                                                 */}
      {/* ------------------------------------------------------------------ */}
      <section
        style={styles.leftPanel}
        aria-label="Application branding"
      >
        <h1 style={styles.appName}>My CRUD App</h1>
        <p style={styles.appDescription}>
          A simple, secure place to manage your personal records. Create,
          organise, and track everything that matters to you — all in one
          dashboard.
        </p>
        <p style={styles.tagline}>Your data, your control.</p>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* Right sign-up card                                                  */}
      {/* ------------------------------------------------------------------ */}
      <section
        style={styles.rightPanel}
        aria-label="Create account"
      >
        <div
          style={styles.card}
          role="region"
          aria-labelledby="signup-heading"
        >
          <h2 id="signup-heading" style={styles.cardTitle}>
            Create account
          </h2>
          <p style={styles.cardSubtitle}>
            Sign up to start managing your records.
          </p>

          {/* Server-side / API error */}
          {serverError && (
            <div
              role="alert"
              aria-live="assertive"
              style={styles.serverError}
            >
              {serverError}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-label="Create account form"
          >
            {/* First name + Last name — side by side */}
            <div style={styles.nameRow}>
              {/* First name */}
              <div style={styles.nameField}>
                <label htmlFor="firstName" style={styles.label}>
                  First name
                </label>
                <input
                  id="firstName"
                  type="text"
                  autoComplete="given-name"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    if (errors.firstName)
                      setErrors((prev) => ({ ...prev, firstName: '' }));
                  }}
                  style={{
                    ...styles.input,
                    ...(errors.firstName ? styles.inputError : {}),
                  }}
                  aria-describedby={errors.firstName ? 'firstName-error' : undefined}
                  aria-invalid={!!errors.firstName}
                  aria-required="true"
                  placeholder="Jane"
                />
                {errors.firstName && (
                  <p id="firstName-error" role="alert" style={styles.fieldError}>
                    {errors.firstName}
                  </p>
                )}
              </div>

              {/* Last name */}
              <div style={styles.nameField}>
                <label htmlFor="lastName" style={styles.label}>
                  Last name
                </label>
                <input
                  id="lastName"
                  type="text"
                  autoComplete="family-name"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    if (errors.lastName)
                      setErrors((prev) => ({ ...prev, lastName: '' }));
                  }}
                  style={{
                    ...styles.input,
                    ...(errors.lastName ? styles.inputError : {}),
                  }}
                  aria-describedby={errors.lastName ? 'lastName-error' : undefined}
                  aria-invalid={!!errors.lastName}
                  aria-required="true"
                  placeholder="Doe"
                />
                {errors.lastName && (
                  <p id="lastName-error" role="alert" style={styles.fieldError}>
                    {errors.lastName}
                  </p>
                )}
              </div>
            </div>

            {/* Email field */}
            <div style={styles.formGroup}>
              <label htmlFor="email" style={styles.label}>
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email)
                    setErrors((prev) => ({ ...prev, email: '' }));
                }}
                style={{
                  ...styles.input,
                  ...(errors.email ? styles.inputError : {}),
                }}
                aria-describedby={errors.email ? 'email-error' : undefined}
                aria-invalid={!!errors.email}
                aria-required="true"
                placeholder="you@example.com"
              />
              {errors.email && (
                <p id="email-error" role="alert" style={styles.fieldError}>
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password field */}
            <div style={styles.formGroup}>
              <label htmlFor="password" style={styles.label}>
                Password
                <span
                  style={{ color: '#64748b', fontWeight: '400', marginLeft: '0.4rem' }}
                >
                  (min. 8 characters)
                </span>
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password)
                    setErrors((prev) => ({ ...prev, password: '' }));
                }}
                style={{
                  ...styles.input,
                  ...(errors.password ? styles.inputError : {}),
                }}
                aria-describedby={errors.password ? 'password-error' : undefined}
                aria-invalid={!!errors.password}
                aria-required="true"
                placeholder="At least 8 characters"
                minLength={8}
              />
              {errors.password && (
                <p id="password-error" role="alert" style={styles.fieldError}>
                  {errors.password}
                </p>
              )}
            </div>

            {/* Confirm password field */}
            <div style={styles.formGroup}>
              <label htmlFor="confirmPassword" style={styles.label}>
                Confirm password
              </label>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword)
                    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }}
                style={{
                  ...styles.input,
                  ...(errors.confirmPassword ? styles.inputError : {}),
                }}
                aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                aria-invalid={!!errors.confirmPassword}
                aria-required="true"
                placeholder="Re-enter your password"
              />
              {errors.confirmPassword && (
                <p id="confirmPassword-error" role="alert" style={styles.fieldError}>
                  {errors.confirmPassword}
                </p>
              )}
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                ...styles.submitButton,
                ...(isSubmitting ? styles.submitButtonDisabled : {}),
              }}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>

          {/* Link to login */}
          <p style={styles.loginLink}>
            Already have an account?{' '}
            <Link to="/login" style={styles.link}>
              Sign in
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
