import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { fadeSlideUp, tactileTap } from '../motion/presets.js';

export function RegisterPage() {
  const { register, login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await register(form);
      await login({ email: form.email, password: form.password });
      navigate('/');
    } catch (err) {
      const detail = err.errors?.[0]?.message;
      setError(detail || err.message || 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-wrap">
      <motion.section className="card auth-card" {...fadeSlideUp}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <span className="brand-mark">
            <Film size={15} />
          </span>
          <span style={{ fontWeight: 700, fontSize: '1.05rem' }}>Clipframe</span>
        </div>

        <h1 style={{ fontSize: '1.45rem' }}>Create your account</h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
          Start generating vertical reels with burned-in captions.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 20 }}>
          {error && <div className="alert-error">{error}</div>}

          <label className="field-group">
            <span className="field-label">Username</span>
            <input
              className="input"
              required
              value={form.username}
              onChange={updateField('username')}
              placeholder="creator_handle"
            />
          </label>

          <label className="field-group">
            <span className="field-label">Full name</span>
            <input
              className="input"
              required
              value={form.fullName}
              onChange={updateField('fullName')}
              placeholder="Alex Rivera"
            />
          </label>

          <label className="field-group">
            <span className="field-label">Email</span>
            <input
              className="input"
              type="email"
              required
              value={form.email}
              onChange={updateField('email')}
              placeholder="alex@studio.com"
            />
          </label>

          <label className="field-group">
            <span className="field-label">Password (min 8 chars)</span>
            <input
              className="input"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={updateField('password')}
              placeholder="••••••••"
            />
          </label>

          <motion.button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
            style={{ marginTop: 4 }}
            {...tactileTap}
          >
            {submitting ? 'Creating account...' : 'Create account'}
          </motion.button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </motion.section>
    </main>
  );
}
