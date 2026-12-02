import { Link } from 'react-router-dom';
import { Film, LogOut } from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../context/AuthContext.jsx';
import { tactileTap } from '../motion/presets.js';

export function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark">
            <Film size={15} />
          </span>
          <span>Clipframe</span>
        </Link>

        {user && (
          <div className="nav-actions">
            <span className="quota-pill" title="Monthly clip quota">
              {user.clipsUsedThisMonth ?? 0} / {user.monthlyClipQuota ?? 20} clips
            </span>
            <span style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
              @{user.username}
            </span>
            <motion.button
              type="button"
              className="btn btn-ghost"
              onClick={logout}
              {...tactileTap}
            >
              <LogOut size={15} />
              <span>Sign out</span>
            </motion.button>
          </div>
        )}
      </div>
    </header>
  );
}
