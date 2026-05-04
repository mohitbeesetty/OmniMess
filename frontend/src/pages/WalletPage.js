import React, { useState, useEffect } from 'react';
import Sidebar from '../components/Sidebar';
import API from '../utils/api';

const typeBadge = t => {
  const map = { charge:'badge-red', refund:'badge-green', topup:'badge-blue', fine:'badge-red', transfer_out:'badge-yellow', transfer_in:'badge-green' };
  const icons = { charge:'💸', refund:'💚', topup:'➕', fine:'⚠️', transfer_out:'→', transfer_in:'←' };
  return <span className={`badge ${map[t] || 'badge-gray'}`}>{icons[t]} {t.replace('_', ' ')}</span>;
};

const WalletPage = () => {
  const [balance, setBalance] = useState(0);
  const [txns,    setTxns]    = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      API.get('/wallet/balance'),
      API.get('/wallet/transactions'),
    ]).then(([b, t]) => {
      setBalance(b.data.balance);
      setTxns(t.data.data);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-content">
        <h1 className="page-title">💰 Wallet</h1>

        <div className="stat-card" style={{ maxWidth: 260, marginBottom: 24 }}>
          <h3>₹{parseFloat(balance).toFixed(2)}</h3>
          <p>Current Balance</p>
        </div>

        <div className="card">
          <h2 style={{ marginBottom: 16 }}>Transaction History</h2>
          {loading ? <p className="loader">Loading…</p> : txns.length === 0 ? (
            <p className="empty">No transactions yet</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Date</th><th>Type</th><th>Amount</th><th>Description</th></tr>
                </thead>
                <tbody>
                  {txns.map(t => (
                    <tr key={t.id}>
                      <td>{new Date(t.created_at).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })}</td>
                      <td>{typeBadge(t.type)}</td>
                      <td className={['charge','fine','transfer_out'].includes(t.type) ? 'text-danger' : 'text-success'}>
                        {['charge','fine','transfer_out'].includes(t.type) ? '−' : '+'}₹{parseFloat(t.amount).toFixed(2)}
                      </td>
                      <td className="text-muted">{t.description || '—'}</td>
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

export default WalletPage;