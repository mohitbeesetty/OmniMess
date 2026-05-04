import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';

const statusBadge = s => {
  const m = { confirmed: 'badge-green', pending: 'badge-yellow', cancelled: 'badge-gray', flagged: 'badge-red' };
  return <span className={`badge ${m[s] || 'badge-gray'}`}>{s}</span>;
};

const typeBadge = t => {
  const m = { home: 'badge-blue', guest: 'badge-green', absent: 'badge-yellow' };
  return <span className={`badge ${m[t] || 'badge-gray'}`}>{t}</span>;
};

const StudentDashboard = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [balance,  setBalance]  = useState(0);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    Promise.all([
      API.get('/bookings/my'),
      API.get('/wallet/balance'),
    ]).then(([b, w]) => {
      setBookings(b.data.data);
      setBalance(w.data.balance);
    }).finally(() => setLoading(false));
  }, []);

  const today      = new Date().toISOString().slice(0, 10);
  const todayBook  = bookings.find(b => b.meal_date === today);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title">👋 Welcome back, {user?.name.split(' ')[0]}</h1>

        {/* Stats */}
        <div className="stat-grid">
          <div className="stat-card">
            <h3 style={{ color: 'var(--primary)' }}>₹{parseFloat(balance).toFixed(0)}</h3>
            <p>Wallet Balance</p>
          </div>
          <div className="stat-card">
            <h3>{bookings.length}</h3>
            <p>Total Bookings</p>
          </div>
          <div className="stat-card">
            <h3>{bookings.filter(b => b.meal_type === 'guest').length}</h3>
            <p>Guest Meals</p>
          </div>
          <div className="stat-card">
            <h3 style={{ color: 'var(--success)' }}>₹{bookings.reduce((s, b) => s + parseFloat(b.refund_amount || 0), 0).toFixed(0)}</h3>
            <p>Total Rebates</p>
          </div>
        </div>

        {/* Today's status */}
        <div className="card" style={{ background: todayBook ? 'var(--card)' : '#f8fafc', border: todayBook ? '1px solid var(--border)' : '1px dashed #cbd5e1' }}>
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div>
              <h2 style={{ marginBottom: 12, fontSize: '1.25rem' }}>Today's Meal Status</h2>
              {todayBook ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div className="flex items-center gap-2">
                    <span className="text-muted" style={{ fontWeight: 500 }}>Type:</span> {typeBadge(todayBook.meal_type)}
                  </div>
                  {todayBook.guest_hostel_name && (
                    <div className="flex items-center gap-2">
                      <span className="text-muted" style={{ fontWeight: 500 }}>Guest at:</span> <strong>{todayBook.guest_hostel_name}</strong>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-muted" style={{ fontWeight: 500 }}>Status:</span> {statusBadge(todayBook.status)}
                  </div>
                  {todayBook.scanned_at && (
                    <div className="mt-2 text-success" style={{ fontWeight: 500, fontSize: '0.9rem' }}>
                      ✅ Entry scanned at {new Date(todayBook.scanned_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-muted" style={{ lineHeight: 1.6 }}>No active booking for today.<br/>You will default to the <strong>home hostel meal</strong> and ₹150 will be charged.</p>
              )}
            </div>
            <Link to="/book" className="btn btn-primary">📅 Book / Change Tomorrow</Link>
          </div>
        </div>

        {/* Recent bookings */}
        <div className="card">
          <h2 style={{ marginBottom: 20, fontSize: '1.2rem' }}>Recent Bookings</h2>
          {loading ? <p className="loader">Loading…</p> : bookings.length === 0 ? (
            <p className="empty">No bookings yet. <br/><br/><Link to="/book" className="btn btn-primary">Book your first meal →</Link></p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Date</th><th>Type</th><th>Status</th><th>Charged</th><th>Refund</th><th>Alerts</th></tr>
                </thead>
                <tbody>
                  {bookings.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 500 }}>{new Date(b.meal_date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                      <td>{typeBadge(b.meal_type)}{b.guest_hostel_name ? ` → ${b.guest_hostel_name}` : ''}</td>
                      <td>{statusBadge(b.status)}</td>
                      <td className="text-danger" style={{ fontWeight: 600 }}>₹{b.meal_type === 'absent' ? b.admin_charge : b.meal_type === 'guest' ? (parseFloat(b.base_charge) + parseFloat(b.convenience_fee)) : b.base_charge}</td>
                      <td className="text-success" style={{ fontWeight: 600 }}>{parseFloat(b.refund_amount) > 0 ? `₹${b.refund_amount}` : '—'}</td>
                      <td>{b.is_fraud ? <span className="badge badge-red">⚠️ FRAUD</span> : <span className="text-muted">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default StudentDashboard;