import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

const BookingPage = () => {
  const { user } = useAuth();
  const [hostels,      setHostels]      = useState([]);
  const [form,         setForm]         = useState({ meal_type: 'home', guest_hostel_id: '' });
  const [loading,      setLoading]      = useState(false);
  const [submitted,    setSubmitted]    = useState(false);
  const [successMsg,   setSuccessMsg]   = useState('');
  const [timeLeft,     setTimeLeft]     = useState('');
  const [deadlinePassed, setDeadlinePassed] = useState(false);

  // Booking is always for TOMORROW
  // Deadline = 10:00 PM today
  const getTomorrow = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  };
  const tomorrowStr = getTomorrow();

  // Deadline = today at 22:00:00 (10:00 PM)
  const getDeadline = () => {
    const d = new Date();
    d.setHours(22, 0, 0, 0);
    return d;
  };

  // Live countdown to 4 AM tomorrow
  useEffect(() => {
    const tick = () => {
      const now      = new Date();
      const deadline = getDeadline();

      if (now >= deadline) {
        setDeadlinePassed(true);
        setTimeLeft('Deadline passed');
        return;
      }

      const diff    = deadline - now;
      const hours   = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
      setDeadlinePassed(false);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [tomorrowStr]);

  // Load crowd meter for tomorrow
  useEffect(() => {
    API.get(`/bookings/crowd-meter?date=${tomorrowStr}`)
      .then(r => setHostels(r.data.data))
      .catch(() => toast.error('Could not load hostel availability'));
  }, [tomorrowStr]);

  const handleSubmit = async e => {
    e.preventDefault();

    if (deadlinePassed) {
      toast.error('⏰ Booking deadline has passed! It is past 10:00 PM. You cannot book anymore.');
      return;
    }

    setLoading(true);
    try {
      const payload = { meal_type: form.meal_type, date: tomorrowStr };
      if (form.meal_type === 'guest') payload.guest_hostel_id = form.guest_hostel_id;

      const { data } = await API.post('/bookings', payload);
      toast.success(data.message || '✅ Booking confirmed!');
      setSuccessMsg(data.message || 'Booking confirmed!');
      setSubmitted(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Booking failed. Please try again.';
      toast.error(msg);
      if (err.response?.data?.deadline) setDeadlinePassed(true);
    } finally {
      setLoading(false);
    }
  };

  const pct      = (booked, limit) => Math.min(100, Math.round(((booked || 0) / (limit || 1)) * 100));
  const barColor = p => p >= 100 ? 'var(--danger)' : p >= 70 ? 'var(--warning)' : 'var(--success)';

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">

        <h1 className="page-title" style={{ marginBottom: 16 }}>📅 Book Meal for Tomorrow</h1>
        <p className="text-muted" style={{ marginBottom: 32, fontSize: '1rem' }}>Reserve your meal for <strong>{new Date(tomorrowStr).toLocaleDateString('en-IN', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</strong></p>

        {/* ── Deadline banner with live countdown ── */}
        <div style={{
          background:     deadlinePassed ? '#fef2f2' : '#f0fdf4',
          border:         `1px solid ${deadlinePassed ? '#fecaca' : '#bbf7d0'}`,
          borderRadius:   '12px',
          padding:        '16px 24px',
          marginBottom:   '32px',
          display:        'flex',
          alignItems:     'center',
          justifyContent: 'space-between',
          flexWrap:       'wrap',
          gap:            12,
        }}>
          <div>
            <strong style={{ fontSize: '1.05rem', color: deadlinePassed ? 'var(--danger)' : 'var(--success)', display: 'block', marginBottom: 4 }}>
              {deadlinePassed ? '🔴 Booking Window Closed' : '🟢 Booking Window Open'}
            </strong>
            <p style={{ fontSize: '.9rem', color: 'var(--muted)', margin: 0, maxWidth: 600 }}>
              {deadlinePassed
                ? `Bookings for tomorrow are now closed (past 10:00 PM). The mess will prepare the default meal for all residents.`
                : `Book your meal for tomorrow before 10:00 PM tonight. After that, the mess locks the headcount.`}
            </p>
          </div>
          <div style={{
            fontFamily:  'monospace',
            fontSize:    '1.5rem',
            fontWeight:  700,
            color:       deadlinePassed ? 'var(--danger)' : 'var(--success)',
            background:  deadlinePassed ? '#fee2e2' : '#d1fae5',
            padding:     '12px 20px',
            borderRadius: '8px',
            minWidth:    '160px',
            textAlign:   'center',
            boxShadow:   'var(--shadow)'
          }}>
            {deadlinePassed ? 'CLOSED' : timeLeft}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 32 }}>

          {/* ── Booking form ── */}
          <div className="card" style={{ marginBottom: 0 }}>
            <h2 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Your Meal Choice</h2>

            {/* Deadline passed state */}
            {deadlinePassed && !submitted && (
              <div style={{
                background: '#fef2f2', border: '1px solid #fecaca',
                borderRadius: '12px', padding: 32, textAlign: 'center'
              }}>
                <div style={{ fontSize: 56, marginBottom: 16 }}>⏰</div>
                <h3 style={{ color: 'var(--danger)', marginBottom: 12, fontSize: '1.4rem' }}>Booking Window Closed</h3>
                <p style={{ color: 'var(--text)', fontSize: '0.95rem', lineHeight: 1.6, marginBottom: 24 }}>
                  The 10:00 PM deadline has passed.<br />
                  You can no longer change your meal preference for tomorrow.<br /><br />
                  The mess will prepare the <strong>default home meal</strong> and charge <strong>₹150</strong>.
                </p>
                <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 8, padding: 12, fontSize: '.85rem', color: '#92400e' }}>
                  💡 To book for the day after tomorrow, come back after the window opens again at midnight.
                </div>
              </div>
            )}

            {/* Success state */}
            {submitted && (
              <div style={{ textAlign: 'center', padding: '32px 0' }}>
                <div style={{ fontSize: 64, marginBottom: 16 }}>✅</div>
                <h3 style={{ color: 'var(--success)', marginBottom: 8, fontSize: '1.5rem' }}>Booking Confirmed!</h3>
                <p style={{ color: 'var(--muted)', fontSize: '1rem', marginBottom: 32, lineHeight: 1.6 }}>
                  {successMsg}
                </p>
                <button className="btn btn-outline" onClick={() => { setSubmitted(false); setSuccessMsg(''); }}>
                  ✏️ Change Booking
                </button>
              </div>
            )}

            {/* Booking form (only show if deadline not passed and not submitted) */}
            {!deadlinePassed && !submitted && (
              <form onSubmit={handleSubmit}>
                <div className="form-group" style={{ marginBottom: 24 }}>
                  <label>Select Meal Option</label>
                  <select
                    value={form.meal_type}
                    onChange={e => setForm({ meal_type: e.target.value, guest_hostel_id: '' })}
                    style={{ fontSize: '1rem', padding: '14px 16px' }}
                  >
                    <option value="home">🏠 Eat at Home Hostel — ₹150</option>
                    <option value="guest">🔄 Eat at Another Hostel — ₹200 (₹150 + ₹50 fee)</option>
                    <option value="absent">🚫 Going Out / Absent — ₹54 charged, ₹96 refunded</option>
                  </select>
                </div>

                {/* Info boxes per option */}
                {form.meal_type === 'home' && (
                  <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '16px', fontSize: '.9rem', marginBottom: 24, color: '#065f46' }}>
                    ✅ <strong>₹150</strong> will be charged from your wallet tomorrow.<br />
                    This is the default — if you do nothing, this is what happens automatically.
                  </div>
                )}

                {form.meal_type === 'absent' && (
                  <div style={{ background: '#fef3c7', border: '1px solid #fde68a', borderRadius: '8px', padding: '16px', fontSize: '.9rem', marginBottom: 24, color: '#92400e' }}>
                    💰 <strong>₹54</strong> admin fee kept. <strong>₹96</strong> food cost refunded immediately.<br />
                    The mess won't buy groceries for you — saving food waste!<br />
                    <span style={{ color: 'var(--danger)', marginTop: 8, display: 'block', fontWeight: 500 }}>
                      ⚠️ If you try to enter any mess tomorrow after claiming this, your rebate will be reversed and you will be fined ₹150.
                    </span>
                  </div>
                )}

                {form.meal_type === 'guest' && (
                  <>
                    <div className="form-group" style={{ marginBottom: 24 }}>
                      <label>Select Guest Hostel</label>
                      <select
                        value={form.guest_hostel_id}
                        onChange={e => setForm({ ...form, guest_hostel_id: e.target.value })}
                        required
                        style={{ fontSize: '1rem', padding: '14px 16px' }}
                      >
                        <option value="">-- Choose a hostel --</option>
                        {hostels
                          .filter(h => String(h.id) !== String(user?.hostel_id))
                          .map(h => (
                            <option key={h.id} value={h.id} disabled={h.is_full}>
                              {h.name} {h.is_full ? '🔴 FULL' : `— ${h.slots_left} slots left`}
                            </option>
                          ))}
                      </select>
                    </div>
                    <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '8px', padding: '16px', fontSize: '.9rem', marginBottom: 24, color: '#1e40af' }}>
                      💳 <strong>₹200</strong> total (₹150 base + ₹50 convenience fee).<br />
                      Your home hostel transfers ₹150 to the guest hostel.<br />
                      The guest hostel earns a <strong>₹50 bonus</strong> — rewarding better food quality!
                    </div>
                  </>
                )}

                {/* Wallet balance */}
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', padding: '14px 16px', fontSize: '.9rem', color: 'var(--muted)', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>💼 Your wallet balance:</span>
                  <strong style={{ color: 'var(--text)', fontSize: '1.1rem' }}>₹{parseFloat(user?.balance || 0).toFixed(2)}</strong>
                </div>

                <button className="btn btn-primary w-full" type="submit" disabled={loading} style={{ padding: '16px', fontSize: '1.05rem' }}>
                  {loading ? '⏳ Confirming...' : '✅ Confirm Booking'}
                </button>
              </form>
            )}
          </div>

          {/* ── Crowd meter ── */}
          <div className="card" style={{ marginBottom: 0 }}>
            <h2 style={{ marginBottom: 8, fontSize: '1.25rem' }}>📊 Crowd Meter</h2>
            <p className="text-muted" style={{ fontSize: '.9rem', marginBottom: 24 }}>
              Each hostel allows max 30% of its capacity as guests. Book early before slots fill up!
            </p>
            {hostels.length === 0 && <p className="empty">Loading hostel availability...</p>}
            {hostels.map(h => {
              const p = pct(h.booked_guests, h.guest_limit);
              return (
                <div key={h.id} style={{ marginBottom: 28 }}>
                  <div className="flex justify-between items-center" style={{ marginBottom: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text)' }}>{h.name}</span>
                    <span style={{ fontSize: '.85rem', fontWeight: 600, color: h.is_full ? 'var(--danger)' : 'var(--muted)' }}>
                      {h.is_full ? '🔴 FULL' : `${h.slots_left} / ${h.guest_limit} slots`}
                    </span>
                  </div>
                  <div className="crowd-bar-wrap" style={{ height: 12, background: 'var(--bg)', border: '1px solid var(--border)' }}>
                    <div className="crowd-bar-fill" style={{ width: `${p}%`, background: barColor(p) }} />
                  </div>
                  <div style={{ fontSize: '.8rem', color: 'var(--muted)', marginTop: 8, display: 'flex', justifyContent: 'space-between' }}>
                    <span>Capacity: {h.capacity}</span>
                    <span>Guest limit (30%): {h.guest_limit}</span>
                  </div>
                </div>
              );
            })}

            {/* Legend */}
            <div style={{ marginTop: 24, borderTop: '1px solid var(--border)', paddingTop: 16, display: 'flex', gap: 16, fontSize: '.85rem', color: 'var(--muted)', flexWrap: 'wrap' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--success)', fontSize: '1.2rem' }}>●</span> Low (&lt;70%)</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--warning)', fontSize: '1.2rem' }}>●</span> Filling (70-99%)</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>●</span> Full (100%)</span>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default BookingPage;