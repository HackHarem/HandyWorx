import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { services as servicesApi } from '../api';
import ProvidersMap from '../components/ProvidersMap';
import logoPng from '../../imgs/logo.png';

export default function PublicHome() {
  const { user, loading } = useAuth();
  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([servicesApi.publicList(), servicesApi.publicProviders()])
      .then(([svc, prov]) => {
        if (!cancelled) {
          setServices(svc);
          setProviders(prov);
        }
      })
      .catch(() => { if (!cancelled) setLoadingData(false); })
      .finally(() => { if (!cancelled) setLoadingData(false); });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="container" style={{ padding: '4rem', textAlign: 'center' }}>
        Loading...
      </div>
    );
  }

  if (user) {
    const dash = user.role === 'Admin' ? '/admin' : user.role === 'ServiceProvider' ? '/provider' : '/client';
    return (
      <div className="container" style={{ padding: '2rem 1rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 className="brand-sparkle" style={{ marginBottom: '0.5rem', fontSize: '1.75rem' }}>Handy Worx</h1>
          <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>Find trusted handymen for your home.</p>
          <Link to={dash} className="btn btn-primary">Go to my dashboard</Link>
        </div>
        <LandingContent services={services} providers={providers} loading={loadingData} />
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh' }}>
      <div style={{ textAlign: 'center', margin: '2rem auto 1.5rem', padding: 0, width: '100%' }}>
        <img src={logoPng} alt="Handy Worx" className="landing-page-center-logo" />
      </div>
      <div className="container" style={{ padding: '0 1rem 3rem' }}>
        <LandingContent services={services} providers={providers} loading={loadingData} />
      </div>
    </div>
  );
}

function LandingContent({ services, providers, loading }) {
  const [search, setSearch] = useState('');
  const workTiles = (providers || []).flatMap((p) =>
    (p.WorkPhotos || []).map((url, i) => ({ url, providerName: p.BusinessName || p.FullName, key: `${p.Id}-${i}` }))
  );
  const searchLower = (search || '').trim().toLowerCase();
  const filteredServices = !searchLower
    ? (services || []).slice(0, 24)
    : (services || []).filter(
        (s) =>
          (s.Name && s.Name.toLowerCase().includes(searchLower)) ||
          (s.Category && s.Category.toLowerCase().includes(searchLower)) ||
          (s.ServiceArea && s.ServiceArea.toLowerCase().includes(searchLower)) ||
          (s.ProviderName && s.ProviderName.toLowerCase().includes(searchLower))
      );
  const filteredWorkTiles = !searchLower
    ? workTiles
    : workTiles.filter((t) => t.providerName && t.providerName.toLowerCase().includes(searchLower));

  if (loading) return <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>Loading...</p>;

  return (
    <>
      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.35rem' }}>Service providers near you</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.95rem' }}>
          Gold dots on the map show available handymen. Click a dot for details.
        </p>
        <ProvidersMap providers={providers} />
      </section>

      <section style={{ marginBottom: '2.5rem' }}>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.35rem' }}>Services & locations</h2>
        <div style={{ marginBottom: '1rem' }}>
          <input
            type="search"
            className="search-bar"
            placeholder="Search services by name, category, area, provider..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {filteredServices.slice(0, 12).map((s) => (
            <div key={s.Id} className="card" style={{ padding: '1rem' }}>
              <strong style={{ display: 'block', marginBottom: '0.35rem' }}>{s.Name}</strong>
              {s.Category && <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{s.Category}</span>}
              <div style={{ color: 'var(--accent)', fontWeight: 600, marginTop: '0.5rem' }}>R {Number(s.Price).toFixed(2)}</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                {s.ServiceArea || s.ProviderName || '—'}
              </div>
            </div>
          ))}
        </div>
        {(!services || services.length === 0) && (
          <p style={{ color: 'var(--text-muted)' }}>No services listed yet.</p>
        )}
        {services && services.length > 0 && filteredServices.length === 0 && (
          <p style={{ color: 'var(--text-muted)' }}>No services match your search.</p>
        )}
      </section>

      <section>
        <h2 style={{ marginBottom: '1rem', fontSize: '1.35rem' }}>Past work by our handymen</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1rem', fontSize: '0.95rem' }}>
          Photos uploaded by service providers.
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.75rem' }}>
          {filteredWorkTiles.slice(0, 24).map((t) => (
            <div key={t.key} className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <img src={t.url} alt="" style={{ width: '100%', height: '140px', objectFit: 'cover', display: 'block' }} />
              <div style={{ padding: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{t.providerName}</div>
            </div>
          ))}
        </div>
        {workTiles.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No work photos yet.</p>}
        {workTiles.length > 0 && filteredWorkTiles.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No work photos match your search.</p>}
      </section>
    </>
  );
}
