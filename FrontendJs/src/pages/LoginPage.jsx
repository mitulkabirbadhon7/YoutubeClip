import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { fadeSlideUp, tactileTap } from '../motion/presets.js';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login({ email, password });
      navigate('/');
    } catch (err) {
      setError(err.message || 'Unable to sign in');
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

        <h1 style={{ fontSize: '1.45rem' }}>Sign in to your studio</h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem', marginTop: 6 }}>
          Turn long YouTube videos into captioned 9:16 reels.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 20 }}>
          {error && <div className="alert-error">{error}</div>}

          <label className="field-group">
            <span className="field-label">Email</span>
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.com"
            />
          </label>

          <label className="field-group">
            <span className="field-label">Password</span>
            <input
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            {submitting ? 'Signing in...' : 'Sign in'}
          </motion.button>
        </form>

        <p style={{ marginTop: 18, fontSize: '0.86rem', color: 'var(--ink-secondary)' }}>
          New here?{' '}
          <Link to="/register" style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>
            Create an account
          </Link>
        </p>
      </motion.section>
    </main>
  );
}
