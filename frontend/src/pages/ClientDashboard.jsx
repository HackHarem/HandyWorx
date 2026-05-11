import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { services as servicesApi, complaints as complaintsApi, profile as profileApi } from '../api';
import { whatsAppUrl } from '../utils/whatsapp';

const CLIENT_TABS = { browse: 'Find a handyman', account: 'My account' };

export default function ClientDashboard() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('browse');
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [complaintSent, setComplaintSent] = useState(false);
  const [showComplaint, setShowComplaint] = useState(false);
  const [complaintForm, setComplaintForm] = useState({
    contactName: user?.fullName || '',
    contactEmail: user?.email || '',
    contactPhone: user?.phone || '',
    subject: '',
    message: '',
  });
  // My account state
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [profileSaved, setProfileSaved] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [search, setSearch] = useState('');
  const [galleryProvider, setGalleryProvider] = useState(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const touchStartX = useRef(0);
  const touchDeltaX = useRef(0);

  useEffect(() => {
    if (user) setComplaintForm((f) => ({ ...f, contactName: user.fullName || f.contactName, contactEmail: user.email || f.contactEmail, contactPhone: user.phone || f.contactPhone }));
  }, [user]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await servicesApi.publicProviders();
        if (!cancelled) setProviders(data);
      } catch (e) {
        if (!cancelled) setError(e.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (tab !== 'account') return;
    let cancelled = false;
    setProfileLoading(true);
    profileApi.get()
      .then((data) => {
        if (!cancelled) {
          setProfile(data);
          setProfileForm({ fullName: data.FullName || '', phone: data.Phone || '' });
        }
      })
      .catch((e) => { if (!cancelled) setError(e.message); })
      .finally(() => { if (!cancelled) setProfileLoading(false); });
    return () => { cancelled = true; };
  }, [tab]);

  const handleComplaintSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await complaintsApi.submit(complaintForm);
      setComplaintSent(true);
      setShowComplaint(false);
      setComplaintForm({ contactName: user?.fullName || '', contactEmail: user?.email || '', contactPhone: user?.phone || '', subject: '', message: '' });
    } catch (e) {
      setError(e.message);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setProfileSaved(false);
    try {
      await profileApi.update(profileForm);
      setProfileSaved(true);
      setProfile((p) => p ? { ...p, FullName: profileForm.fullName, Phone: profileForm.phone } : null);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDeleteAccount = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    setError('');
    try {
      await profileApi.deleteSelf();
      logout();
      navigate('/', { replace: true });
    } catch (e) {
      setError(e.message);
      setDeleting(false);
    }
  };

  const searchLower = (search || '').trim().toLowerCase();
  const filteredProviders = !searchLower
    ? providers
    : providers.filter(
        (p) =>
          (p.FullName && p.FullName.toLowerCase().includes(searchLower)) ||
          (p.BusinessName && p.BusinessName.toLowerCase().includes(searchLower)) ||
          (p.ServiceArea && p.ServiceArea.toLowerCase().includes(searchLower)) ||
          (p.services || []).some(
            (s) =>
              (s.name && s.name.toLowerCase().includes(searchLower)) ||
              (s.category && s.category.toLowerCase().includes(searchLower))
          )
      );

  const galleryPhotos = galleryProvider?.WorkPhotos || [];
  const openGallery = (provider) => {
    setGalleryProvider(provider);
    setGalleryIndex(0);
  };
  const closeGallery = () => {
    setGalleryProvider(null);
    setGalleryIndex(0);
    setGalleryPaused(false);
  };
  const nextPhoto = () => {
    if (galleryPhotos.length < 2) return;
    setGalleryIndex((i) => (i + 1) % galleryPhotos.length);
  };
  const prevPhoto = () => {
    if (galleryPhotos.length < 2) return;
    setGalleryIndex((i) => (i - 1 + galleryPhotos.length) % galleryPhotos.length);
  };

  useEffect(() => {
    if (!galleryProvider) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') nextPhoto();
      if (e.key === 'ArrowLeft') prevPhoto();
      if (e.key === 'Escape') closeGallery();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [galleryProvider, galleryPhotos.length]);

  useEffect(() => {
    if (!galleryProvider || galleryPaused || galleryPhotos.length < 2) return undefined;
    const timer = setInterval(() => {
      setGalleryIndex((i) => (i + 1) % galleryPhotos.length);
    }, 1600);
    return () => clearInterval(timer);
  }, [galleryProvider, galleryPaused, galleryPhotos.length]);

  return (
    <div className="container">
      <h1 className="brand-sparkle" style={{ marginBottom: '0.5rem', fontSize: '1.75rem' }}>Handy Worx</h1>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={'btn ' + (tab === 'browse' ? 'btn-primary' : 'btn-secondary')}
          onClick={() => setTab('browse')}
        >
          {CLIENT_TABS.browse}
        </button>
        <button
          type="button"
          className={'btn ' + (tab === 'account' ? 'btn-primary' : 'btn-secondary')}
          onClick={() => setTab('account')}
        >
          {CLIENT_TABS.account}
        </button>
      </div>

      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}

      {tab === 'browse' && (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Browse service providers and use their contact details to get in touch.
          </p>
          <div style={{ marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
            <input
              type="search"
              className="search-bar"
              placeholder="Search providers, services, categories, area..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowComplaint(true)}>
              Submit a complaint or feedback
            </button>
            </div>
          </div>
          {complaintSent && <div style={{ color: 'var(--success)', marginBottom: '1rem' }}>Complaint submitted. We will get back to you.</div>}
          {showComplaint && (
            <form className="card" style={{ marginBottom: '1.5rem' }} onSubmit={handleComplaintSubmit}>
              <h3 style={{ marginTop: 0 }}>Submit complaint / feedback</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label>Your name</label>
                  <input value={complaintForm.contactName} onChange={(e) => setComplaintForm({ ...complaintForm, contactName: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Your email</label>
                  <input type="email" value={complaintForm.contactEmail} onChange={(e) => setComplaintForm({ ...complaintForm, contactEmail: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Your phone (optional)</label>
                  <input value={complaintForm.contactPhone} onChange={(e) => setComplaintForm({ ...complaintForm, contactPhone: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Subject</label>
                  <input value={complaintForm.subject} onChange={(e) => setComplaintForm({ ...complaintForm, subject: e.target.value })} required />
                </div>
              </div>
              <div className="form-group">
                <label>Message</label>
                <textarea value={complaintForm.message} onChange={(e) => setComplaintForm({ ...complaintForm, message: e.target.value })} required />
              </div>
              <button type="submit" className="btn btn-primary">Submit</button>
              <button type="button" className="btn btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={() => setShowComplaint(false)}>Cancel</button>
            </form>
          )}
          {loading && <p style={{ color: 'var(--text-muted)' }}>Loading providers...</p>}
{!loading && providers.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No service providers listed yet.</p>}
      {!loading && providers.length > 0 && (
        <div className="provider-cards-grid">
          {filteredProviders.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No providers match your search.</p>}
          {filteredProviders.map((p) => (
            <div key={p.Id} className="provider-card">
              <div className="provider-card-head">
                {p.AvatarUrl && (
                  <img src={p.AvatarUrl} alt="" className="provider-card-avatar" />
                )}
                <div style={{ flex: 1 }}>
                  <h3 className="provider-card-name">{p.BusinessName || p.FullName}</h3>
                  {p.ServiceArea && <p className="provider-card-meta">📍 {p.ServiceArea}</p>}
                  {(p.services || []).length > 0 && (
                    <p className="provider-card-meta">🛠 {p.services.slice(0, 2).map((s) => s.category || s.name).join(', ')}</p>
                  )}
                </div>
                <span className="provider-available-badge">Available</span>
              </div>

              {p.Bio && <p className="provider-card-bio">{p.Bio}</p>}

              {(p.WorkPhotos || []).length > 0 && (
                <div className="provider-card-photos">
                  {(p.WorkPhotos || []).slice(0, 3).map((url) => (
                    <img key={url} src={url} alt="" className="provider-card-photo" />
                  ))}
                </div>
              )}

              <div className="provider-card-contact">
                <a href={'mailto:' + p.Email}>{p.Email}</a>
                {p.Phone && (whatsAppUrl(p.Phone) ? (
                  <a href={whatsAppUrl(p.Phone)} target="_blank" rel="noopener noreferrer">WhatsApp: {p.Phone}</a>
                ) : (
                  <span>{p.Phone}</span>
                ))}
              </div>

              <div className="provider-card-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: '100%' }}
                  onClick={() => openGallery(p)}
                >
                  See More
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
        </>
      )}

      {galleryProvider && (
        <div className="gallery-modal-overlay" onClick={closeGallery}>
          <div className="gallery-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="gallery-modal-head">
              <h3 style={{ margin: 0 }}>{galleryProvider.BusinessName || galleryProvider.FullName} - Work Gallery</h3>
              <button type="button" className="btn btn-secondary btn-sm" onClick={closeGallery}>Close</button>
            </div>

            {galleryPhotos.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No uploaded pictures yet.</p>
            ) : (
              <>
                <div className="gallery-viewport">
                  <div
                    className="gallery-track"
                    style={{ transform: `translateX(-${galleryIndex * 100}%)` }}
                    onMouseEnter={() => setGalleryPaused(true)}
                    onMouseLeave={() => setGalleryPaused(false)}
                    onTouchStart={(e) => {
                      setGalleryPaused(true);
                      touchStartX.current = e.changedTouches[0].clientX;
                      touchDeltaX.current = 0;
                    }}
                    onTouchMove={(e) => {
                      touchDeltaX.current = e.changedTouches[0].clientX - touchStartX.current;
                    }}
                    onTouchEnd={() => {
                      if (Math.abs(touchDeltaX.current) >= 40) {
                        if (touchDeltaX.current < 0) nextPhoto();
                        else prevPhoto();
                      }
                      setGalleryPaused(false);
                    }}
                  >
                    {galleryPhotos.map((url) => (
                      <div key={url} className="gallery-slide">
                        <img src={url} alt="" className="gallery-image" />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="gallery-controls">
                  <button type="button" className="btn btn-secondary btn-sm" onClick={prevPhoto} disabled={galleryPhotos.length < 2}>
                    ◀ Prev
                  </button>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                    {galleryIndex + 1} / {galleryPhotos.length}
                  </span>
                  <button type="button" className="btn btn-secondary btn-sm" onClick={nextPhoto} disabled={galleryPhotos.length < 2}>
                    Next ▶
                  </button>
                </div>
                <div className="gallery-thumbs">
                  {galleryPhotos.map((url, idx) => (
                    <button
                      key={url}
                      type="button"
                      className={`gallery-thumb-btn ${idx === galleryIndex ? 'active' : ''}`}
                      onClick={() => setGalleryIndex(idx)}
                      aria-label={`Go to photo ${idx + 1}`}
                    >
                      <img src={url} alt="" className="gallery-thumb-image" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {tab === 'account' && (
        <>
          <h2 style={{ marginBottom: '1rem', fontSize: '1.25rem' }}>My account</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
            Keep your details up to date. You can delete your account at any time.
          </p>
          {profileLoading && <p style={{ color: 'var(--text-muted)' }}>Loading...</p>}
          {!profileLoading && profile && (
            <>
              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ marginTop: 0 }}>Profile picture (optional)</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  {profile.AvatarUrl && <img src={profile.AvatarUrl} alt="" style={{ width: 64, height: 64, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--glass-border)' }} />}
                  <div>
                    <input id="client-avatar" type="file" accept="image/*" style={{ display: 'none' }} onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setError('');
                      try {
                        const fd = new FormData();
                        fd.append('avatar', file);
                        const data = await profileApi.uploadAvatar(fd);
                        updateUser({ avatarUrl: data.AvatarUrl });
                        setProfile((p) => (p ? { ...p, AvatarUrl: data.AvatarUrl } : null));
                      } catch (err) { setError(err.message); }
                      e.target.value = '';
                    }} />
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => document.getElementById('client-avatar')?.click()}>Upload photo</button>
                  </div>
                </div>
              </div>
              <form className="card" style={{ marginBottom: '1.5rem' }} onSubmit={handleProfileUpdate}>
                <h3 style={{ marginTop: 0 }}>Your details</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Full name</label>
                    <input value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Email (login)</label>
                    <input type="email" value={profile.Email || ''} disabled style={{ opacity: 0.8, cursor: 'not-allowed' }} title="Email cannot be changed here" />
                  </div>
                  <div className="form-group">
                    <label>Phone</label>
                    <input value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} placeholder="Optional" />
                  </div>
                </div>
                {profileSaved && <div style={{ color: 'var(--success)', marginBottom: '1rem', fontSize: '0.9rem' }}>Details saved.</div>}
                <button type="submit" className="btn btn-primary">Save changes</button>
              </form>
              <div className="card" style={{ borderColor: 'rgba(220, 38, 38, 0.3)' }}>
                <h3 style={{ marginTop: 0, color: 'var(--danger)' }}>Delete account</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  Permanently delete your account and all associated data. This cannot be undone.
                </p>
                {!deleteConfirm ? (
                  <button type="button" className="btn btn-danger" onClick={() => setDeleteConfirm(true)}>
                    I want to delete my account
                  </button>
                ) : (
                  <div>
                    <p style={{ marginBottom: '0.75rem', fontWeight: 600 }}>Are you sure? This cannot be undone.</p>
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={handleDeleteAccount}
                      disabled={deleting}
                    >
                      {deleting ? 'Deleting…' : 'Yes, delete my account'}
                    </button>
                    <button type="button" className="btn btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={() => setDeleteConfirm(false)} disabled={deleting}>
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
