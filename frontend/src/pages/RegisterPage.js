import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../utils/api';
import toast from 'react-hot-toast';

const RegisterPage = () => {
  const navigate = useNavigate();
  const [hostels, setHostels] = useState([]);
  const [form, setForm]       = useState({ name: '', email: '', password: '', hostel_id: '', room_no: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    API.get('/auth/hostels').then(r => setHostels(r.data.data)).catch(console.error);
  }, []);

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.post('/auth/register', form);
      toast.success('Registered! Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>🍽️ OmniMess</h1>
        <p>Create your student account</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" placeholder="Rahul Sharma" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>College Email</label>
            <input type="email" placeholder="you@college.edu" value={form.email}
              onChange={e => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" placeholder="Min 6 characters" value={form.password}
              onChange={e => setForm({ ...form, password: e.target.value })} required minLength={6} />
          </div>
          <div className="form-group">
            <label>Home Hostel</label>
            <select value={form.hostel_id} onChange={e => setForm({ ...form, hostel_id: e.target.value })} required>
              <option value="">-- Select Hostel --</option>
              {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Room Number</label>
            <input type="text" placeholder="e.g. A-204" value={form.room_no}
              onChange={e => setForm({ ...form, room_no: e.target.value })} />
          </div>
          <button className="btn btn-primary w-full" type="submit" disabled={loading}>
            {loading ? 'Creating account…' : 'Register'}
          </button>
        </form>
        <p className="mt-4" style={{ fontSize: '.85rem', color: '#64748b', textAlign: 'center' }}>
          Already have an account? <Link to="/login" style={{ color: '#4f46e5' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;