import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { services as servicesApi, profile as profileApi } from '../api';

const TABS = { services: 'My services', profile: 'Profile & location' };

export default function ProviderDashboard() {
  const [tab, setTab] = useState('services');
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', category: '', price: '' });
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [locationForm, setLocationForm] = useState({ lat: '', lng: '', address: '' });
  const [locationSaving, setLocationSaving] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const [workPhotos, setWorkPhotos] = useState([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [search, setSearch] = useState('');
  const avatarInputRef = useRef(null);
  const workInputRef = useRef(null);
  const { updateUser } = useAuth();

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setList(await servicesApi.myList());
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const loadProfile = async () => {
    setProfileLoading(true);
    try {
      const p = await profileApi.get();
      setProfile(p);
      setLocationForm({
        lat: p.providerProfile?.Location?.lat ?? '',
        lng: p.providerProfile?.Location?.lng ?? '',
        address: p.providerProfile?.Location?.address ?? '',
      });
      setWorkPhotos(p.providerProfile?.WorkPhotos ?? []);
    } catch (e) {
      setError(e.message);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { if (tab === 'profile') loadProfile(); }, [tab]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await servicesApi.myCreate(form);
      setForm({ name: '', description: '', category: '', price: '' });
      setEditing(null);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editing || editing === 'new') return;
    setError('');
    try {
      await servicesApi.myUpdate(editing.id, form);
      setEditing(null);
      setForm({ name: '', description: '', category: '', price: '' });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this service?')) return;
    setError('');
    try {
      await servicesApi.myDelete(id);
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const reverseGeocodeAddress = async (lat, lng) => {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) return '';
      const data = await res.json();
      return data?.display_name || '';
    } catch {
      return '';
    }
  };

  const getCurrentCoordinates = () =>
    new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported on this device/browser'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) =>
          resolve({
            lat: Number(pos.coords.latitude).toFixed(6),
            lng: Number(pos.coords.longitude).toFixed(6),
          }),
        () => reject(new Error('Location access denied or unavailable. Allow location permission and try again.')),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
      );
    });

  const useCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setError('Geolocation not supported');
      return;
    }
    setError('');
    setLocationStatus('');
    setLocationSaving(true);
    try {
      const { lat, lng } = await getCurrentCoordinates();
      const guessedAddress = await reverseGeocodeAddress(lat, lng);
      setLocationForm((prev) => ({
        ...prev,
        lat,
        lng,
        address: guessedAddress || prev.address || '',
      }));
      await profileApi.update({
        location: {
          lat: Number(lat),
          lng: Number(lng),
          address: guessedAddress || null,
        },
      });
      await loadProfile();
      setLocationStatus('Location captured and saved. You should appear on the map.');
    } catch (e) {
      setError(e.message || 'Could not get location');
    } finally {
      setLocationSaving(false);
    }
  };

  const saveLocation = async (e) => {
    e.preventDefault();
    setLocationSaving(true);
    setError('');
    setLocationStatus('');
    try {
      let lat = parseFloat(locationForm.lat);
      let lng = parseFloat(locationForm.lng);
      let address = locationForm.address || null;

      // If fields are empty, request location permission and auto-fill them.
      if (Number.isNaN(lat) || Number.isNaN(lng)) {
        const coords = await getCurrentCoordinates();
        lat = Number(coords.lat);
        lng = Number(coords.lng);
        const guessedAddress = await reverseGeocodeAddress(coords.lat, coords.lng);
        if (guessedAddress) address = guessedAddress;
        setLocationForm((prev) => ({
          ...prev,
          lat: coords.lat,
          lng: coords.lng,
          address: guessedAddress || prev.address || '',
        }));
      }

      await profileApi.update({ location: { lat, lng, address } });
      await loadProfile();
      setLocationStatus('Location saved successfully.');
    } catch (e) {
      setError(e.message);
    } finally {
      setLocationSaving(false);
    }
  };

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const fd = new FormData();
    fd.append('avatar', file);
    const data = await profileApi.uploadAvatar(fd);
      updateUser({ avatarUrl: data.AvatarUrl });
      setProfile((p) => (p ? { ...p, AvatarUrl: data.AvatarUrl } : null));
    } catch (e) {
      setError(e.message);
    }
    e.target.value = '';
  };

  const handleWorkPhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('photo', file);
      const data = await profileApi.uploadWorkPhoto(formData);
      setWorkPhotos(data.WorkPhotos ?? []);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingPhoto(false);
    }
    e.target.value = '';
  };

  const removeWorkPhoto = async (url) => {
    const filename = url.split('/').pop();
    if (!filename) return;
    setError('');
    try {
      await profileApi.deleteWorkPhoto(filename);
      setWorkPhotos((prev) => prev.filter((u) => u !== url));
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="container">
      <h1 className="brand-sparkle" style={{ marginBottom: '0.5rem', fontSize: '1.75rem' }}>Handy Worx</h1>
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <button type="button" className={'btn ' + (tab === 'services' ? 'btn-primary' : 'btn-secondary')} onClick={() => setTab('services')}>
          {TABS.services}
        </button>
        <button type="button" className={'btn ' + (tab === 'profile' ? 'btn-primary' : 'btn-secondary')} onClick={() => setTab('profile')}>
          {TABS.profile}
        </button>
      </div>
      {error && <div style={{ color: 'var(--danger)', marginBottom: '1rem' }}>{error}</div>}

      {tab === 'services' && (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Add, edit or remove the services you offer and set your prices.
          </p>
          {!loading && list.length > 0 && (
            <div style={{ marginBottom: '1rem' }}>
              <input
                type="search"
                className="search-bar"
                placeholder="Search your services by name, category..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          )}
          {loading && <p style={{ color: 'var(--text-muted)' }}>Loading...</p>}
          {!loading && (
            <>
              {(!editing || editing !== 'new') && (
                <button type="button" className="btn btn-primary" style={{ marginBottom: '1rem' }} onClick={() => { setEditing('new'); setForm({ name: '', description: '', category: '', price: '' }); }}>
                  Add service
                </button>
              )}
              {(editing === 'new' || (editing && editing !== 'new')) && (
                <form className="card" style={{ marginBottom: '1.5rem' }} onSubmit={editing === 'new' ? handleCreate : handleUpdate}>
                  <h3 style={{ marginTop: 0 }}>{editing === 'new' ? 'New service' : 'Edit service'}</h3>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div className="form-group">
                      <label>Service name</label>
                      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="e.g. Plumbing repair" />
                    </div>
                    <div className="form-group">
                      <label>Category</label>
                      <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="e.g. Plumbing" />
                    </div>
                    <div className="form-group">
                      <label>Price (R)</label>
                      <input type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required placeholder="0.00" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Description</label>
                    <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description" />
                  </div>
                  <button type="submit" className="btn btn-primary">Save</button>
                  <button type="button" className="btn btn-secondary" style={{ marginLeft: '0.5rem' }} onClick={() => { setEditing(null); setForm({ name: '', description: '', category: '', price: '' }); }}>Cancel</button>
                </form>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {list.length === 0 && !editing && <p style={{ color: 'var(--text-muted)' }}>No services yet. Add one above.</p>}
                {(list.filter((s) => !search.trim() || (s.Name && s.Name.toLowerCase().includes(search.trim().toLowerCase())) || (s.Category && s.Category.toLowerCase().includes(search.trim().toLowerCase()))).length === 0 && list.length > 0) && <p style={{ color: 'var(--text-muted)' }}>No services match your search.</p>}
                {list.filter((s) => !search.trim() || (s.Name && s.Name.toLowerCase().includes(search.trim().toLowerCase())) || (s.Category && s.Category.toLowerCase().includes(search.trim().toLowerCase()))).map((s) => (
                  <div key={s.Id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {editing?.id === s.Id ? (
                      <form style={{ flex: 1, minWidth: '200px' }} onSubmit={(e) => { e.preventDefault(); handleUpdate(e); }}>
                        <div className="form-group">
                          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="Name" />
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <input type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required style={{ width: '100px' }} />
                          <button type="submit" className="btn btn-primary btn-sm">Save</button>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>Cancel</button>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div>
                          <strong>{s.Name}</strong>
                          {s.Category && <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>({s.Category})</span>}
                          <div style={{ color: 'var(--accent)', fontWeight: 600, marginTop: '0.25rem' }}>R {Number(s.Price).toFixed(2)}</div>
                          {s.Description && <p style={{ margin: '0.35rem 0 0', fontSize: '0.9rem', color: 'var(--text-muted)' }}>{s.Description}</p>}
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setEditing({ id: s.Id }); setForm({ name: s.Name, description: s.Description || '', category: s.Category || '', price: s.Price }); }}>Update</button>
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(s.Id)}>Remove</button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {tab === 'profile' && (
        <>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>
            Profile picture and location are required so clients can find and contact you. Add photos of your work.
          </p>
          {profileLoading && <p style={{ color: 'var(--text-muted)' }}>Loading...</p>}
          {!profileLoading && (
            <>
              <div className="card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{ marginTop: 0 }}>Profile picture (required for providers)</h3>
                {!profile?.AvatarUrl && <p style={{ color: 'var(--danger)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>Please add a profile picture so clients can recognise you.</p>}
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
                  {profile?.AvatarUrl && <img src={profile.AvatarUrl} alt="" style={{ width: 80, height: 80, borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--glass-border)' }} />}
                  <div>
                    <input ref={avatarInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                    <button type="button" className="btn btn-primary" onClick={() => avatarInputRef.current?.click()}>Upload photo</button>
                  </div>
                </div>
              </div>

              <form className="card" style={{ marginBottom: '1.5rem' }} onSubmit={saveLocation}>
                <h3 style={{ marginTop: 0 }}>Your location (for the map)</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>Add your location so you appear on the landing page map. Use &quot;Use my location&quot; or enter coordinates.</p>
                {locationStatus && <p style={{ color: 'var(--success)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>{locationStatus}</p>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Latitude</label>
                    <input type="number" step="any" value={locationForm.lat} onChange={(e) => setLocationForm({ ...locationForm, lat: e.target.value })} placeholder="e.g. -26.2" />
                  </div>
                  <div className="form-group">
                    <label>Longitude</label>
                    <input type="number" step="any" value={locationForm.lng} onChange={(e) => setLocationForm({ ...locationForm, lng: e.target.value })} placeholder="e.g. 28.04" />
                  </div>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label>Address (optional)</label>
                    <input value={locationForm.address} onChange={(e) => setLocationForm({ ...locationForm, address: e.target.value })} placeholder="e.g. Johannesburg, SA" />
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-secondary" onClick={useCurrentLocation} disabled={locationSaving}>
                    {locationSaving ? 'Detecting…' : 'Use my location'}
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={locationSaving}>{locationSaving ? 'Saving…' : 'Save location'}</button>
                </div>
              </form>

              <div className="card">
                <h3 style={{ marginTop: 0 }}>Photos of your work</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>These appear on the landing page. Upload images of completed jobs.</p>
                <input ref={workInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleWorkPhotoChange} />
                <button type="button" className="btn btn-primary" style={{ marginBottom: '1rem' }} onClick={() => workInputRef.current?.click()} disabled={uploadingPhoto}>
                  {uploadingPhoto ? 'Uploading…' : 'Upload photo'}
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.75rem' }}>
                  {workPhotos.map((url) => (
                    <div key={url} style={{ position: 'relative' }}>
                      <img src={url} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: '8px', display: 'block' }} />
                      <button type="button" className="btn btn-danger btn-sm" style={{ position: 'absolute', top: 4, right: 4 }} onClick={() => removeWorkPhoto(url)}>Remove</button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
