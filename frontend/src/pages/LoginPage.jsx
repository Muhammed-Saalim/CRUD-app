import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

/**
 * LoginPage
 *
 * Two-column layout:
 *  - Left panel: app branding (name + description)
 *  - Right card: sign-in form with email + password fields
 *
 * On successful login, navigates to /dashboard.
 * Displays descriptive error messages on failure.
 * Provides a link to /signup.
 */
export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ---------------------------------------------------------------------------
  // Client-side validation
  // ---------------------------------------------------------------------------
  function validate() {
    const newErrors = {};

    if (!email.trim()) {
      newErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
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
      await login(email.trim(), password);
      navigate('/dashboard');
    } catch (err) {
      const message =
        err?.response?.data?.error ||
        err?.message ||
        'Login failed. Please check your credentials and try again.';
      setServerError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  // ---------------------------------------------------------------------------
  // Styles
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
      maxWidth: '420px',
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
    signupLink: {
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
      {/* Right sign-in card                                                  */}
      {/* ------------------------------------------------------------------ */}
      <section
        style={styles.rightPanel}
        aria-label="Sign in"
      >
        <div
          style={styles.card}
          role="region"
          aria-labelledby="signin-heading"
        >
          <h2 id="signin-heading" style={styles.cardTitle}>
            Sign in
          </h2>
          <p style={styles.cardSubtitle}>
            Welcome back — enter your credentials to continue.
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
            aria-label="Sign in form"
          >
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
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                style={{
                  ...styles.input,
                  ...(errors.email ? styles.inputError : {}),
                }}
                aria-describedby={errors.email ? 'email-error' : undefined}
                aria-invalid={!!errors.email}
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
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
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
                placeholder="Enter your password"
              />
              {errors.password && (
                <p id="password-error" role="alert" style={styles.fieldError}>
                  {errors.password}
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
              {isSubmitting ? 'Signing in…' : 'Sign In'}
            </button>
          </form>

          {/* Link to signup */}
          <p style={styles.signupLink}>
            Don&apos;t have an account?{' '}
            <Link to="/signup" style={styles.link}>
              Create one
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
