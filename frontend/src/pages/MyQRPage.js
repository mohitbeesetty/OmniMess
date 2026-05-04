import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';
import { useAuth } from '../context/AuthContext';

const MyQRPage = () => {
  const { user } = useAuth();
  const [qrData,  setQrData]  = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    API.get('/wallet/qr').then(r => setQrData(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title" style={{ marginBottom: 16 }}>📲 My Digital Pass</h1>
        <p className="text-muted" style={{ marginBottom: 32 }}>Scan this code at the dining hall entrance to access your meal.</p>
        
        <div className="card" style={{ maxWidth: 440, padding: 0, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--card)' }}>
          {/* Pass Header */}
          <div style={{ background: 'var(--primary)', color: '#fff', padding: '24px', textAlign: 'center' }}>
            <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 600 }}>{user?.name || qrData?.name}</h2>
            <p style={{ margin: '4px 0 0', opacity: 0.8, textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '0.05em' }}>{user?.role || 'Student'}</p>
          </div>

          <div style={{ padding: '32px 24px', textAlign: 'center' }}>
            {loading ? <p className="loader" style={{ padding: '40px 0' }}>Generating secure pass…</p> : qrData?.success ? (
              <>
                <div style={{ background: '#fff', padding: 16, display: 'inline-block', borderRadius: 16, boxShadow: 'var(--shadow)', border: '1px solid var(--border)', marginBottom: 24 }}>
                  <img src={qrData.qr} alt="QR Code" style={{ width: 220, height: 220, display: 'block' }} />
                </div>
                
                <p style={{ margin: '0 0 24px', fontSize: '.8rem', color: 'var(--muted)', wordBreak: 'break-all', fontFamily: 'monospace', background: 'var(--bg)', padding: '8px 12px', borderRadius: 6 }}>
                  {qrData.token}
                </p>

                <div style={{ background: '#fefce8', border: '1px solid #fde047', borderRadius: '8px', padding: '16px', fontSize: '.85rem', color: '#854d0e', textAlign: 'left', display: 'flex', gap: 12 }}>
                  <span style={{ fontSize: '1.2rem' }}>⚠️</span>
                  <div>
                    <strong style={{ display: 'block', marginBottom: 4 }}>Important Notice</strong>
                    Do not share your QR code. If you claimed an absence rebate and try to scan in, your rebate will be reversed and a fine will be issued automatically.
                  </div>
                </div>
              </>
            ) : (
              <p className="text-danger" style={{ padding: '40px 0' }}>Failed to load QR code. Please try refreshing.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MyQRPage;