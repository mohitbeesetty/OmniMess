import React, { useState } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ScannerPage = () => {
  const { user } = useAuth();
  const [token,   setToken]   = useState('');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);

  const handleScan = async e => {
    e.preventDefault();
    if (!token.trim()) return;
    setLoading(true);
    setResult(null);
    try {
      const { data } = await API.post('/bookings/scan', {
        qr_token:      token.trim(),
        scan_hostel_id: user.hostel_id,
      });
      setResult(data);
      if (data.allowed) toast.success(data.message);
      else              toast.error(data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Scan failed');
    } finally {
      setLoading(false);
      setToken('');
    }
  };

  const colorMap = { green: 'var(--success)', red: 'var(--danger)', orange: 'var(--warning)' };
  const bgMap    = { green: '#d1fae5', red: '#fee2e2', orange: '#fef3c7' };
  const borderMap = { green: '#34d399', red: '#f87171', orange: '#fbbf24' };

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title" style={{ marginBottom: 16 }}>📷 QR Verification Terminal</h1>
        <p className="text-muted" style={{ marginBottom: 32, fontSize: '1rem' }}>
          Hostel: <strong>{user?.hostel_name || `ID ${user?.hostel_id}`}</strong> — Scan student QR passes to verify meal access.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: 32 }}>
          {/* Scanner input */}
          <div className="card" style={{ marginBottom: 0 }}>
            <h2 style={{ marginBottom: 24, fontSize: '1.25rem' }}>Scan Pass</h2>
            <form onSubmit={handleScan}>
              <div className="form-group" style={{ marginBottom: 24 }}>
                <label>QR Token ID</label>
                <input
                  type="text"
                  placeholder="Focus here and scan..."
                  value={token}
                  onChange={e => setToken(e.target.value)}
                  autoFocus
                  style={{ fontFamily: 'monospace', fontSize: '1.1rem', padding: '16px', textAlign: 'center', letterSpacing: '0.05em' }}
                />
              </div>
              <button className="btn btn-primary w-full" type="submit" disabled={loading || !token.trim()} style={{ padding: '16px', fontSize: '1.05rem' }}>
                {loading ? 'Verifying…' : '🔍 Verify Entry'}
              </button>
            </form>

            <div className="mt-4" style={{ fontSize: '.85rem', color: 'var(--muted)', lineHeight: 1.7, background: 'var(--bg)', padding: '16px', borderRadius: '8px', border: '1px solid var(--border)' }}>
              <strong style={{ display: 'block', marginBottom: 8, color: 'var(--text)' }}>Status Indicators:</strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><span style={{ color: 'var(--success)', fontSize: '1.2rem' }}>●</span> Entry Allowed</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}><span style={{ color: 'var(--danger)', fontSize: '1.2rem' }}>●</span> Entry Denied / Fraud</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ color: 'var(--warning)', fontSize: '1.2rem' }}>●</span> Already Scanned</div>
            </div>
          </div>

          {/* Result display */}
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {result ? (
              <div className="card" style={{
                border: `2px solid ${borderMap[result.color] || 'var(--border)'}`,
                background: bgMap[result.color] || 'var(--bg)',
                textAlign: 'center',
                padding: '48px 32px',
                flex: 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center',
                boxShadow: 'var(--shadow-lg)'
              }}>
                <div style={{ fontSize: 80, marginBottom: 16 }}>
                  {result.color === 'green' ? '✅' : result.color === 'orange' ? '🟠' : '🚫'}
                </div>
                <h2 style={{ color: colorMap[result.color], marginBottom: 12, fontSize: '1.75rem', fontWeight: 800 }}>
                  {result.allowed ? 'ENTRY ALLOWED' : 'ENTRY DENIED'}
                </h2>
                <p style={{ fontSize: '1.1rem', color: 'var(--text)', fontWeight: 500 }}>{result.message}</p>
              </div>
            ) : (
              <div className="card" style={{ 
                textAlign: 'center', color: 'var(--muted)', padding: '64px 32px', flex: 1, 
                display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
                border: '1px dashed #cbd5e1', background: '#f8fafc'
              }}>
                <div style={{ fontSize: 64, marginBottom: 16, opacity: 0.5 }}>📷</div>
                <p style={{ fontSize: '1.1rem', fontWeight: 500 }}>Waiting for scan...</p>
              </div>
            )}
          </div>
        </div>

        {/* Keyboard shortcut hint */}
        <div className="card" style={{ marginTop: 32, background: 'var(--bg)', fontSize: '.9rem', color: 'var(--muted)', display: 'flex', gap: 12 }}>
          <span style={{ fontSize: '1.2rem' }}>💡</span>
          <div>
            <strong style={{ color: 'var(--text)' }}>Scanner Integration:</strong> USB barcode scanners act as a keyboard. Keep the cursor focused in the input field above. When you scan a physical code, it will automatically type the token and press Enter.
          </div>
        </div>
      </main>
    </div>
  );
};

export default ScannerPage;