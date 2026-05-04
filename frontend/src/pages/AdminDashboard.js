import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

const AdminDashboard = () => {
  const [stats,    setStats]    = useState(null);
  const [users,    setUsers]    = useState([]);
  const [hostels,  setHostels]  = useState([]);
  const [txns,     setTxns]     = useState([]);
  const [tab,      setTab]      = useState('overview');
  const [loading,  setLoading]  = useState(true);

  // New user form
  const [newUser, setNewUser] = useState({ name:'', email:'', password:'', role:'student', hostel_id:'', room_no:'' });
  const [topupForm, setTopupForm] = useState({ user_id:'', amount:'' });

  useEffect(() => {
    Promise.all([
      API.get('/admin/dashboard'),
      API.get('/admin/users'),
      API.get('/admin/hostels'),
      API.get('/admin/transactions'),
    ]).then(([s, u, h, t]) => {
      setStats(s.data.data);
      setUsers(u.data.data);
      setHostels(h.data.data);
      setTxns(t.data.data);
    }).finally(() => setLoading(false));
  }, []);

  const handleCreateUser = async e => {
    e.preventDefault();
    try {
      await API.post('/admin/users', newUser);
      toast.success('User created!');
      const { data } = await API.get('/admin/users');
      setUsers(data.data);
      setNewUser({ name:'', email:'', password:'', role:'student', hostel_id:'', room_no:'' });
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const handleTopup = async e => {
    e.preventDefault();
    try {
      await API.patch(`/admin/users/${topupForm.user_id}/topup`, { amount: parseFloat(topupForm.amount) });
      toast.success(`₹${topupForm.amount} topped up!`);
      setTopupForm({ user_id:'', amount:'' });
      const { data } = await API.get('/admin/users');
      setUsers(data.data);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  const handleGenReports = async () => {
    try {
      const { data } = await API.post('/admin/generate-prep-reports', {});
      toast.success('Prep reports generated!');
      console.log(data.data);
    } catch (err) { toast.error(err.response?.data?.message || 'Error'); }
  };

  if (loading) return <div className="app-shell"><Sidebar /><main className="main-content"><p className="loader">Loading…</p></main></div>;

  const tabs = ['overview', 'users', 'hostels', 'transactions', 'tools'];

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title">⚙️ Admin Panel</h1>

        {/* Tab nav */}
        <div style={{ display:'flex', gap: 12, marginBottom: 32, flexWrap:'wrap', paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
          {tabs.map(t => (
            <button key={t} className={`btn ${tab===t?'btn-primary':'btn-outline'}`} style={{ padding: '8px 20px', borderRadius: '99px' }} onClick={() => setTab(t)}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>

        {/* ── Overview ── */}
        {tab === 'overview' && stats && (
          <>
            <div className="stat-grid">
              <div className="stat-card"><h3>{stats.students}</h3><p>Total Students</p></div>
              <div className="stat-card"><h3>{stats.bookings_today}</h3><p>Bookings Today</p></div>
              <div className="stat-card"><h3 style={{color:'var(--danger)'}}>{stats.frauds}</h3><p>Fraud Cases</p></div>
              <div className="stat-card"><h3>{stats.hostels?.length}</h3><p>Hostels Network</p></div>
            </div>

            <div className="card">
              <h2 style={{ marginBottom: 24, fontSize: '1.2rem' }}>Hostel Financial Overview (Balance vs Revenue)</h2>
              <div style={{ width: '100%', height: 350 }}>
                <ResponsiveContainer>
                  <BarChart data={stats.hostels} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="name" tick={{ fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: 'var(--muted)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                    <RechartsTooltip cursor={{fill: 'var(--bg)'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: 'var(--shadow-lg)'}} />
                    <Bar dataKey="total_revenue" name="Total Revenue" fill="var(--info)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="balance" name="Net Balance" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginBottom: 16 }}>Hostel Summary</h2>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Hostel</th><th>Capacity</th><th>Guest Limit</th><th>Revenue</th><th>Balance</th></tr></thead>
                  <tbody>
                    {stats.hostels?.map(h => (
                      <tr key={h.id}>
                        <td><strong>{h.name}</strong></td>
                        <td>{h.capacity}</td>
                        <td>{h.guest_limit}</td>
                        <td>₹{parseFloat(h.total_revenue).toFixed(0)}</td>
                        <td className={h.balance >= 0 ? 'text-success' : 'text-danger'} style={{ fontWeight: 600 }}>₹{parseFloat(h.balance).toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ── Users ── */}
        {tab === 'users' && (
          <>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(350px, 1fr))', gap:24, marginBottom: 24 }}>
              {/* Create user */}
              <div className="card" style={{ marginBottom: 0 }}>
                <h2 style={{ marginBottom:20 }}>➕ Create User</h2>
                <form onSubmit={handleCreateUser}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {['name','email'].map(f => (
                      <div className="form-group" key={f} style={{ marginBottom: 12 }}>
                        <label>{f.charAt(0).toUpperCase()+f.slice(1)}</label>
                        <input type="text" value={newUser[f]}
                          onChange={e => setNewUser({...newUser,[f]:e.target.value})} required />
                      </div>
                    ))}
                  </div>
                  <div className="form-group" style={{ marginBottom: 12 }}>
                    <label>Password</label>
                    <input type="password" value={newUser.password}
                      onChange={e => setNewUser({...newUser,password:e.target.value})} required />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    <div className="form-group" style={{ marginBottom: 12 }}>
                      <label>Role</label>
                      <select value={newUser.role} onChange={e => setNewUser({...newUser,role:e.target.value})}>
                        <option value="student">Student</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 12 }}>
                      <label>Hostel</label>
                      <select value={newUser.hostel_id} onChange={e => setNewUser({...newUser,hostel_id:e.target.value})}>
                        <option value="">-- None --</option>
                        {hostels.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                      </select>
                    </div>
                  </div>
                  <button className="btn btn-primary w-full mt-2" type="submit">Create User</button>
                </form>
              </div>

              {/* Top up wallet */}
              <div className="card" style={{ marginBottom: 0 }}>
                <h2 style={{ marginBottom:20 }}>💰 Top Up Wallet</h2>
                <form onSubmit={handleTopup}>
                  <div className="form-group">
                    <label>Select Student</label>
                    <select value={topupForm.user_id} onChange={e => setTopupForm({...topupForm,user_id:e.target.value})} required>
                      <option value="">-- Select Student --</option>
                      {users.filter(u=>u.role==='student').map(u => (
                        <option key={u.id} value={u.id}>{u.name} — ₹{parseFloat(u.balance).toFixed(0)}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Amount (₹)</label>
                    <input type="number" min="1" value={topupForm.amount} placeholder="e.g. 500"
                      onChange={e => setTopupForm({...topupForm,amount:e.target.value})} required />
                  </div>
                  <button className="btn btn-success w-full mt-4" type="submit">Add Money to Wallet</button>
                </form>
              </div>
            </div>

            <div className="card">
              <h2 style={{ marginBottom:16 }}>All Users ({users.length})</h2>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Hostel</th><th>Balance</th><th>Status</th></tr></thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u.id}>
                        <td><strong>{u.name}</strong></td>
                        <td className="text-muted">{u.email}</td>
                        <td><span className={`badge ${u.role==='admin'?'badge-red':u.role==='manager'?'badge-blue':'badge-gray'}`}>{u.role}</span></td>
                        <td>{u.hostel_name || '—'}</td>
                        <td style={{ fontWeight: 500 }}>₹{parseFloat(u.balance).toFixed(0)}</td>
                        <td><span className={`badge ${u.is_active?'badge-green':'badge-red'}`}>{u.is_active?'Active':'Inactive'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ── Hostels ── */}
        {tab === 'hostels' && (
          <div className="card">
            <h2 style={{ marginBottom:16 }}>All Hostels</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Capacity</th><th>Guest Limit (30%)</th><th>Revenue</th><th>Payout</th><th>Balance</th></tr></thead>
                <tbody>
                  {hostels.map(h => (
                    <tr key={h.id}>
                      <td><strong>{h.name}</strong></td>
                      <td>{h.capacity}</td>
                      <td>{h.guest_limit}</td>
                      <td>₹{parseFloat(h.total_revenue).toFixed(0)}</td>
                      <td className="text-danger">₹{parseFloat(h.total_payout).toFixed(0)}</td>
                      <td className={h.balance>=0?'text-success':'text-danger'} style={{ fontWeight: 600 }}>₹{parseFloat(h.balance).toFixed(0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Transactions ── */}
        {tab === 'transactions' && (
          <div className="card">
            <h2 style={{ marginBottom:16 }}>Recent Transactions (200)</h2>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>User</th><th>Type</th><th>Amount</th><th>Description</th></tr></thead>
                <tbody>
                  {txns.map(t => (
                    <tr key={t.id}>
                      <td className="text-muted" style={{ whiteSpace: 'nowrap' }}>{new Date(t.created_at).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                      <td><strong>{t.user_name}</strong></td>
                      <td><span className="badge badge-gray">{t.type}</span></td>
                      <td className={['charge','fine','transfer_out'].includes(t.type)?'text-danger':'text-success'} style={{ fontWeight: 600 }}>
                        {['charge','fine','transfer_out'].includes(t.type)?'−':'+'}₹{parseFloat(t.amount).toFixed(2)}
                      </td>
                      <td className="text-muted">{t.description||'—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Tools ── */}
        {tab === 'tools' && (
          <div className="card" style={{ maxWidth: 500 }}>
            <h2 style={{ marginBottom:16 }}>🛠️ Admin Tools</h2>
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div style={{ padding: 24, border:'1px solid var(--border)', borderRadius: 12, background: 'var(--bg)' }}>
                <h3 style={{ marginBottom:8 }}>Generate Prep Reports</h3>
                <p className="text-muted" style={{ fontSize:'.9rem', marginBottom:20 }}>
                  Manually generate cooking reports for all hostels. This normally runs automatically at 10:01 PM every day via cron job.
                </p>
                <button className="btn btn-primary" onClick={handleGenReports}>📋 Generate Now</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;