import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const goldIcon = new L.DivIcon({
  className: 'gold-marker',
  html: '<div style="width:16px;height:16px;border-radius:50%;background:#d4af37;border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>',
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function FitBounds({ providers }) {
  const map = useMap();
  const done = useRef(false);
  useEffect(() => {
    const withLoc = (providers || []).filter((p) => p.Location && p.Location.lat != null && p.Location.lng != null);
    if (withLoc.length === 0 || done.current) return;
    const bounds = L.latLngBounds(withLoc.map((p) => [p.Location.lat, p.Location.lng]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    done.current = true;
  }, [map, providers]);
  return null;
}

export default function ProvidersMap({ providers }) {
  const withLocation = (providers || []).filter((p) => p.Location && p.Location.lat != null && p.Location.lng != null);
  const defaultCenter = [-26.2, 28.04];
  const defaultZoom = 6;

  return (
    <div style={{ height: '360px', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--glass-border)' }}>
      <MapContainer
        center={defaultCenter}
        zoom={defaultZoom}
        style={{ height: '100%', width: '100%', background: 'var(--surface)' }}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {withLocation.length > 0 && <FitBounds providers={providers} />}
        {withLocation.map((p) => (
          <Marker
            key={p.Id}
            position={[p.Location.lat, p.Location.lng]}
            icon={goldIcon}
          >
            <Popup>
              <strong>{p.BusinessName || p.FullName}</strong>
              {p.ServiceArea && <div>{p.ServiceArea}</div>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
