import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';

const ManagerDashboard = () => {
  const [report,  setReport]  = useState(null);
  const [bookings,setBookings]= useState([]);
  const [frauds,  setFrauds]  = useState([]);
  const [fin,     setFin]     = useState(null);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    Promise.all([
      API.get(`/manager/prep-report?date=${today}`),
      API.get(`/manager/bookings?date=${today}`),
      API.get('/manager/fraud-alerts'),
      API.get('/manager/financials'),
    ]).then(([r, b, f, fin]) => {
      setReport(r.data.data);
      setBookings(b.data.data);
      setFrauds(f.data.data);
      setFin(fin.data.data);
    }).finally(() => setLoading(false));
  }, [today]);

  if (loading) return <div className="app-shell"><Sidebar /><main className="main-content"><p className="loader">Loading…</p></main></div>;

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title">📊 Manager Dashboard</h1>

        {/* Prep Report */}
        {report && (
          <div className="card" style={{ background: '#f8fafc', border: '1px solid var(--border)' }}>
            <h2 style={{ marginBottom: 20, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              📋 Tonight's Prep Report <span className="text-muted" style={{ fontSize: '0.9rem', fontWeight: 500 }}>({new Date(today).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })})</span>
            </h2>
            <div className="stat-grid">
              <div className="stat-card"><h3>{report.total_residents}</h3><p>Total Residents</p></div>
              <div className="stat-card"><h3 style={{ color:'var(--warning)' }}>{report.absent_count}</h3><p>Absent (Rebate)</p></div>
              <div className="stat-card"><h3 style={{ color:'var(--success)' }}>{report.guest_count}</h3><p>Incoming Guests</p></div>
              <div className="stat-card" style={{ background: 'var(--primary)', color: '#fff', border: 'none' }}>
                <h3 style={{ fontSize: '2.5rem', color: '#fff' }}>{report.cook_for}</h3>
                <p style={{ color: 'rgba(255,255,255,0.8)' }}>COOK FOR</p>
              </div>
            </div>
            <div style={{ background: '#fff', padding: '12px 16px', borderRadius: '8px', border: '1px solid var(--border)', display: 'inline-block', fontSize: '0.85rem' }}>
              <strong className="text-muted">Formula:</strong> {report.total_residents} residents − {report.absent_count} absent + {report.guest_count} guests = <strong>{report.cook_for} meals</strong>
            </div>
          </div>
        )}

        {/* Financials */}
        {fin && (
          <div className="card">
            <h2 style={{ marginBottom: 16, fontSize: '1.2rem' }}>💰 Hostel Financials</h2>
            <div className="stat-grid">
              <div className="stat-card"><h3>₹{parseFloat(fin.total_revenue).toFixed(0)}</h3><p>Total Revenue</p></div>
              <div className="stat-card"><h3 style={{ color: 'var(--danger)' }}>₹{parseFloat(fin.total_payout).toFixed(0)}</h3><p>Total Transfers Out</p></div>
              <div className="stat-card"><h3 style={{ color: 'var(--success)' }}>₹{parseFloat(fin.balance).toFixed(0)}</h3><p>Net Balance</p></div>
            </div>
          </div>
        )}

        {/* Fraud alerts */}
        {frauds.length > 0 && (
          <div className="card" style={{ border: '1px solid var(--danger)', background: '#fef2f2' }}>
            <h2 style={{ color: 'var(--danger)', marginBottom: 16, fontSize: '1.2rem' }}>⚠️ Fraud Alerts ({frauds.length})</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Student</th><th>Room</th><th>Date</th><th>Reason</th><th>Fine</th><th>Status</th></tr></thead>
                <tbody>
                  {frauds.map(f => (
                    <tr key={f.booking_id}>
                      <td><strong>{f.student_name}</strong></td>
                      <td>{f.room_no || '—'}</td>
                      <td>{new Date(f.meal_date).toLocaleDateString('en-IN')}</td>
                      <td className="text-danger">{f.fraud_reason}</td>
                      <td style={{ fontWeight: 600 }}>₹{f.fine_amount}</td>
                      <td>{f.paid ? <span className="badge badge-green">Paid</span> : <span className="badge badge-red">Unpaid</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Today's bookings */}
        <div className="card">
          <div className="flex justify-between items-center" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Today's Bookings ({bookings.length})</h2>
            <Link to="/scanner" className="btn btn-primary btn-sm">📷 Open Scanner</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Student</th><th>Room</th><th>Type</th><th>Status</th><th>Scanned Time</th></tr></thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id} style={{ background: b.is_fraud ? '#fef2f2' : 'inherit' }}>
                    <td><strong>{b.student_name}</strong> {b.is_fraud && '⚠️'}</td>
                    <td className="text-muted">{b.room_no || '—'}</td>
                    <td>
                      <span className={`badge ${b.meal_type==='home'?'badge-blue':b.meal_type==='guest'?'badge-green':'badge-yellow'}`}>
                        {b.meal_type}
                      </span>
                      {b.guest_hostel_name && <span className="text-muted" style={{ fontSize: '0.85rem' }}> → {b.guest_hostel_name}</span>}
                    </td>
                    <td><span className={`badge ${b.status==='confirmed'?'badge-green':b.status==='flagged'?'badge-red':'badge-gray'}`}>{b.status}</span></td>
                    <td className="text-muted" style={{ fontWeight: 500 }}>{b.scanned_at ? new Date(b.scanned_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : '—'}</td>
                  </tr>
                ))}
                {bookings.length === 0 && (
                  <tr><td colSpan="5" className="empty">No bookings for today.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ManagerDashboard;