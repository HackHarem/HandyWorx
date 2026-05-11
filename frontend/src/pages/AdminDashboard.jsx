import { useState, useEffect } from 'react';
import { users as usersApi, complaints as complaintsApi, services as servicesApi } from '../api';

const TABS = ['Users', 'Complaints', 'Services'];

export default function AdminDashboard() {
  const [tab, setTab] = useState('Users');
  const [users, setUsers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editingUser, setEditingUser] = useState(null);
  const [editingComplaint, setEditingComplaint] = useState(null);
  const [form, setForm] = useState({});
  const [search, setSearch] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'Users') setUsers(await usersApi.list());
      if (tab === 'Complaints') setComplaints(await complaintsApi.list());
      if (tab === 'Services') setServices(await servicesApi.adminList());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [tab]);

  const searchLower = (search || '').trim().toLowerCase();
  const filteredUsers = !searchLower
    ? users
    : users.filter(
        (u) =>
          (u.FullName && u.FullName.toLowerCase().includes(searchLower)) ||
          (u.Email && u.Email.toLowerCase().includes(searchLower)) ||
          (u.Role && u.Role.toLowerCase().includes(searchLower))
      );
  const filteredComplaints = !searchLower
    ? complaints
    : complaints.filter(
        (c) =>
          (c.Subject && c.Subject.toLowerCase().includes(searchLower)) ||
          (c.ContactName && c.ContactName.toLowerCase().includes(searchLower)) ||
          (c.ContactEmail && c.ContactEmail.toLowerCase().includes(searchLower)) ||
          (c.Message && c.Message.toLowerCase().includes(searchLower))
      );
  const filteredServices = !searchLower
    ? services
    : services.filter(
        (s) =>
          (s.Name && s.Name.toLowerCase().includes(searchLower)) ||
          (s.Category && s.Category.toLowerCase().includes(searchLower)) ||
          (s.ProviderName && s.ProviderName.toLowerCase().includes(searchLower))
      );

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await usersApi.create(form);
      setForm({});
      setEditingUser(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setError('');
    try {
      await usersApi.update(editingUser.id, form);
      setEditingUser(null);
      setForm({});
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!confirm('Delete this user?')) return;
    setError('');
    try {
      await usersApi.remove(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleComplaintStatus = async (id, status) => {
    setError('');
    try {
      await complaintsApi.updateStatus(id, status);
      setEditingComplaint(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleServiceUpdate = async (id, body) => {
    setError('');
    try {
      await servicesApi.adminUpdate(id, body);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleServiceDelete = async (id) => {
    if (!confirm('Delete this service?')) return;
    setError('');
    try {
      await servicesApi.adminDelete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container">
      <h1 className="brand-sparkle" style={{ marginBottom: '0.5rem', fontSize: '1.75rem' }}>Handy Worx</h1>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            className={'btn ' + (tab === t ? 'btn-primary' : 'btn-secondary')}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      <div style={{ marginBottom: '1.5rem' }}>
        <input
          type="search"
          className="search-bar"
          placeholder={tab === 'Users' ? 'Search users by name, email, role...' : tab === 'Complaints' ? 'Search complaints by subject, contact...' : 'Search services by name, category, provider...'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}
      {loading && <p style={{ color: 'var(--text-muted)' }}>Loading...</p>}

      {tab === 'Users' && !loading && (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.25rem' }}>All users</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setEditingUser('new'); setForm({ fullName: '', email: '', password: '', phone: '', role: 'Client' }); }}>
              Add user
            </button>
          </div>
          {(editingUser === 'new' || editingUser) && (
            <form className="card" style={{ marginBottom: '1rem' }} onSubmit={editingUser === 'new' ? handleCreateUser : handleUpdateUser}>
              <h3 style={{ marginTop: 0 }}>{editingUser === 'new' ? 'New user' : 'Edit user'}</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Full name</label>
                  <input value={form.fullName || ''} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} required disabled={editingUser !== 'new'} />
                </div>
                <div className="form-group">
                  <label>{editingUser === 'new' ? 'Password' : 'New password (leave blank to keep)'}</label>
                  <input type="password" value={form.password || ''} onChange={(e) => setForm({ ...form, password: e.target.value })} required={editingUser === 'new'} minLength={6} />
                </div>
                <div className="form-group">
                  <label>Phone</label>
                  <input value={form.phone || ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Role</label>
                  <select value={form.role || 'Client'} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="Admin">Admin</option>
                    <option value="Client">Client</option>
                    <option value="ServiceProvider">Service provider</option>
                  </select>
                </div>
                {editingUser !== 'new' && (
                  <div className="form-group">
                    <label>Active</label>
                    <select value={form.isActive === false ? '0' : '1'} onChange={(e) => setForm({ ...form, isActive: e.target.value === '1' })}>
                      <option value="1">Yes</option>
                      <option value="0">No</option>
                    </select>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="submit" className="btn btn-primary">Save</button>
                <button type="button" className="btn btn-secondary" onClick={() => { setEditingUser(null); setForm({}); }}>Cancel</button>
              </div>
            </form>
          )}
          <div className="card" style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem' }}>Name</th>
                  <th style={{ padding: '0.6rem' }}>Email</th>
                  <th style={{ padding: '0.6rem' }}>Phone</th>
                  <th style={{ padding: '0.6rem' }}>Role</th>
                  <th style={{ padding: '0.6rem' }}>Active</th>
                  <th style={{ padding: '0.6rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.Id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.6rem' }}>{u.FullName}</td>
                    <td style={{ padding: '0.6rem' }}>{u.Email}</td>
                    <td style={{ padding: '0.6rem' }}>{u.Phone || '–'}</td>
                    <td style={{ padding: '0.6rem' }}>{u.Role}</td>
                    <td style={{ padding: '0.6rem' }}>{u.IsActive ? 'Yes' : 'No'}</td>
                    <td style={{ padding: '0.6rem' }}>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditingUser({ id: u.Id }); setForm({ fullName: u.FullName, email: u.Email, phone: u.Phone || '', role: u.Role, isActive: u.IsActive }); }}>Edit</button>
                      {' '}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteUser(u.Id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'Complaints' && !loading && (
        <>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>Complaints (with contact details)</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {filteredComplaints.length === 0 && <p style={{ color: 'var(--text-muted)' }}>{complaints.length === 0 ? 'No complaints yet.' : 'No complaints match your search.'}</p>}
            {filteredComplaints.map((c) => (
              <div key={c.Id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <strong>{c.Subject}</strong>
                  <span className={'badge badge-' + (c.Status || 'open').toLowerCase().replace(' ', '')}>{c.Status}</span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: '0.5rem 0' }}>{c.Message}</p>
                <div style={{ fontSize: '0.9rem', marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border)' }}>
                  <strong>Contact details:</strong> {c.ContactName} · {c.ContactEmail} {c.ContactPhone ? '· ' + c.ContactPhone : ''}
                  {c.clientAccount && <span style={{ color: 'var(--text-muted)' }}> (registered user)</span>}
                </div>
                {editingComplaint === c.Id ? (
                  <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {['Open', 'InProgress', 'Resolved', 'Closed'].map((s) => (
                      <button key={s} type="button" className="btn btn-secondary btn-sm" onClick={() => handleComplaintStatus(c.Id, s)}>{s}</button>
                    ))}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditingComplaint(null)}>Cancel</button>
                  </div>
                ) : (
                  <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: '0.5rem' }} onClick={() => setEditingComplaint(c.Id)}>Update status</button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'Services' && !loading && (
        <>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>All services (read-only list; edit/delete below)</h2>
          <div className="card" style={{ overflow: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', textAlign: 'left' }}>
                  <th style={{ padding: '0.6rem' }}>Service</th>
                  <th style={{ padding: '0.6rem' }}>Category</th>
                  <th style={{ padding: '0.6rem' }}>Price</th>
                  <th style={{ padding: '0.6rem' }}>Provider</th>
                  <th style={{ padding: '0.6rem' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredServices.map((s) => (
                  <tr key={s.Id} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '0.6rem' }}>{s.Name}</td>
                    <td style={{ padding: '0.6rem' }}>{s.Category || '–'}</td>
                    <td style={{ padding: '0.6rem' }}>R {Number(s.Price).toFixed(2)}</td>
                    <td style={{ padding: '0.6rem' }}>{s.ProviderName} ({s.ProviderEmail})</td>
                    <td style={{ padding: '0.6rem' }}>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleServiceDelete(s.Id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
