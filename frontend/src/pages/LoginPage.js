import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]       = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}!`);
      if (user.role === 'admin')   navigate('/admin');
      else if (user.role === 'manager') navigate('/manager');
      else navigate('/student');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <h1 style={{ fontSize: '2rem', color: 'var(--primary)', marginBottom: '8px' }}>🍽️ OmniMess</h1>
          <p style={{ color: 'var(--muted)', fontSize: '1rem' }}>Smart Hostel Network</p>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Email Address</label>
            <input type="email" placeholder="you@college.edu" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group" style={{ marginBottom: '32px' }}>
            <label>Password</label>
            <input type="password" placeholder="••••••••" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} required />
          </div>
          <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ padding: '14px', fontSize: '1rem' }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
        <p className="mt-4" style={{ fontSize: '0.9rem', color: 'var(--muted)', textAlign: 'center' }}>
          New student? <Link to="/register" style={{ color: 'var(--primary)', fontWeight: '600', textDecoration: 'none' }}>Register here</Link>
        </p>
        <div className="mt-4" style={{ background: 'var(--bg)', borderRadius: '8px', padding: '16px', fontSize: '0.85rem', color: 'var(--muted)', border: '1px solid var(--border)' }}>
          <strong>Demo credentials:</strong><br />
          Admin: admin@omnimess.com / Admin@123
        </div>
      </div>
    </div>
  );
};

export default LoginPage;