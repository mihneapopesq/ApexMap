import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GeoJSONLayer from '@arcgis/core/layers/GeoJSONLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';
import '@arcgis/core/assets/esri/themes/dark/main.css';

const COLORS = { tribuna: '#e10600', poarta: '#00d2be', parcare: '#3b82f6', fanzone: '#f59e0b' };
const CROWD_COLORS = { liber: '#22c55e', moderat: '#f59e0b', aglomerat: '#e10600' };
const API = 'http://localhost:5000/api';

export default function App() {
  const mapRef = useRef(null);
  const viewRef = useRef(null);
  const poiLayerRef = useRef(null);

  const [circuits, setCircuits] = useState([]);
  const [pois, setPois] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [basemap, setBasemap] = useState('dark-gray-vector');

  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'));
  const [showAuth, setShowAuth] = useState(false);
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [authMsg, setAuthMsg] = useState('');

  const [selectedPoi, setSelectedPoi] = useState(null);
  const [poiDetails, setPoiDetails] = useState({ reviews: [], latestCrowd: null });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const authHeader = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

  const loadPoiDetails = async (poiId) => {
    const { data } = await axios.get(`${API}/pois/${poiId}/details`);
    setPoiDetails(data);
  };

  useEffect(() => {
    const poiLayer = new GraphicsLayer();
    poiLayerRef.current = poiLayer;

    const map = new Map({ basemap: 'dark-gray-vector', layers: [poiLayer] });
    const view = new MapView({ container: mapRef.current, map, center: [19.2486, 47.5789], zoom: 14 });
    viewRef.current = view;

    view.on('click', async (event) => {
      const res = await view.hitTest(event);
      const hit = res.results.find((r) => r.graphic?.layer === poiLayer);
      if (hit) {
        const poi = hit.graphic.attributes;
        setSelectedPoi(poi);
        loadPoiDetails(poi.id);
      }
    });

    axios.get(`${API}/circuits`).then(({ data }) => {
      setCircuits(data);
      data.forEach((c) => {
        map.add(new GeoJSONLayer({
          url: c.geojson_url,
          title: c.name,
          renderer: { type: 'simple', symbol: { type: 'simple-line', color: '#e10600', width: 3.5 } },
        }), 0);
      });
    });

    axios.get(`${API}/pois`).then(({ data }) => setPois(data));
    return () => view.destroy();
  }, []);

  useEffect(() => {
    if (!poiLayerRef.current) return;
    poiLayerRef.current.removeAll();
    pois
      .filter((p) => (typeFilter === 'all' || p.type === typeFilter) && (budgetFilter === 'all' || p.budget_tier === budgetFilter))
      .forEach((p) => {
        poiLayerRef.current.add(new Graphic({
          geometry: { type: 'point', longitude: p.lng, latitude: p.lat },
          symbol: { type: 'simple-marker', color: COLORS[p.type] || '#fff', size: 12, outline: { color: '#fff', width: 1.5 } },
          attributes: p,
        }));
      });
  }, [pois, typeFilter, budgetFilter]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthMsg('');
    try {
      if (isRegister) {
        await axios.post(`${API}/auth/register`, form);
        setIsRegister(false);
        setAuthMsg('Cont creat! Te poți loga acum.');
      } else {
        const { data } = await axios.post(`${API}/auth/login`, { email: form.email, password: form.password });
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
        setUser(data.user);
        setShowAuth(false);
      }
    } catch (err) {
      setAuthMsg(err.response?.data?.error || 'Eroare la autentificare');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const submitReview = async (e) => {
    e.preventDefault();
    if (!selectedPoi) return;
    await axios.post(`${API}/reviews`, { poi_id: selectedPoi.id, rating: Number(rating), comment }, authHeader());
    setComment('');
    loadPoiDetails(selectedPoi.id);
  };

  const reportCrowd = async (level) => {
    if (!selectedPoi) return;
    await axios.post(`${API}/crowd-reports`, { poi_id: selectedPoi.id, level }, authHeader());
    loadPoiDetails(selectedPoi.id);
  };

  const goToCircuit = (c) => viewRef.current?.goTo({ center: [c.lng, c.lat], zoom: 14 }, { duration: 1000 });
  const toggleBasemap = () => {
    const next = basemap === 'dark-gray-vector' ? 'satellite' : 'dark-gray-vector';
    setBasemap(next);
    if (viewRef.current) viewRef.current.map.basemap = next;
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', fontFamily: 'sans-serif' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />

      {selectedPoi && (
        <div style={{
          position: 'absolute', top: 16, left: 64, width: 300, maxHeight: '85vh', overflowY: 'auto',
          padding: 16, background: 'rgba(20,20,24,0.94)', color: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>{selectedPoi.name}</h3>
            <button onClick={() => setSelectedPoi(null)} style={{ background: 'none', color: '#aaa', border: 'none', cursor: 'pointer', fontSize: 16 }}>✕</button>
          </div>
          <div style={{ fontSize: 12, color: '#aaa', margin: '6px 0 12px' }}>
            Tip: <b style={{ color: '#fff' }}>{selectedPoi.type}</b>
            {selectedPoi.budget_tier && <> · Buget: <b style={{ color: '#fff' }}>{selectedPoi.budget_tier}</b></>}
            {selectedPoi.visibility_score && <> · Vizibilitate: <b style={{ color: '#fff' }}>{selectedPoi.visibility_score}/10</b></>}
          </div>

          <div style={{ marginBottom: 14, padding: 10, background: '#26262e', borderRadius: 8 }}>
            <div style={{ fontSize: 12, color: '#aaa', marginBottom: 6 }}>
              Aglomerație curentă:{' '}
              <b style={{ color: CROWD_COLORS[poiDetails.latestCrowd?.level] || '#fff' }}>
                {poiDetails.latestCrowd ? poiDetails.latestCrowd.level.toUpperCase() : 'Fără raportări'}
              </b>
            </div>
            {user ? (
              <div style={{ display: 'flex', gap: 6 }}>
                {['liber', 'moderat', 'aglomerat'].map((lvl) => (
                  <button key={lvl} onClick={() => reportCrowd(lvl)} style={{
                    flex: 1, padding: '5px 0', background: CROWD_COLORS[lvl], color: '#000',
                    border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 11, fontWeight: 'bold'
                  }}>
                    {lvl}
                  </button>
                ))}
              </div>
            ) : <div style={{ fontSize: 11, color: '#888' }}>Loghează-te pentru a raporta aglomerația.</div>}
          </div>

          <div style={{ fontSize: 13, fontWeight: 'bold', marginBottom: 8 }}>Recenzii ({poiDetails.reviews.length})</div>
          {user && (
            <form onSubmit={submitReview} style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 12 }}>
              <select value={rating} onChange={(e) => setRating(e.target.value)} style={{ padding: 6, borderRadius: 6 }}>
                {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
              </select>
              <textarea placeholder="Lasă o recenzie..." required value={comment} onChange={(e) => setComment(e.target.value)} rows={2} style={{ padding: 6, borderRadius: 6, resize: 'none' }} />
              <button type="submit" style={{ padding: 7, background: '#e10600', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}>
                Trimite recenzia
              </button>
            </form>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {poiDetails.reviews.length === 0 && <div style={{ fontSize: 12, color: '#888' }}>Nicio recenzie încă.</div>}
            {poiDetails.reviews.map((r) => (
              <div key={r.id} style={{ padding: 8, background: '#26262e', borderRadius: 6, fontSize: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <b>{r.user_name}</b>
                  <span style={{ color: '#f59e0b' }}>{'★'.repeat(r.rating)}</span>
                </div>
                <div style={{ color: '#ddd' }}>{r.comment}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{
        position: 'absolute', top: 16, right: 16, width: 260, padding: 16,
        background: 'rgba(20,20,24,0.92)', color: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h2 style={{ margin: 0, color: '#e10600' }}>ApexMap F1</h2>
          {user ? (
            <button onClick={logout} style={{ padding: '4px 8px', background: '#333', color: '#fff', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 12 }}>
              Logout
            </button>
          ) : (
            <button onClick={() => setShowAuth(true)} style={{ padding: '4px 10px', background: '#e10600', color: '#fff', border: 'none', borderRadius: 5, cursor: 'pointer', fontSize: 12 }}>
              Login
            </button>
          )}
        </div>
        {user && <div style={{ fontSize: 12, color: '#00d2be', marginBottom: 10 }}>Conectat: {user.name}</div>}

        <label style={{ fontSize: 12, color: '#aaa' }}>Circuite ({circuits.length})</label>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, margin: '6px 0 14px' }}>
          {circuits.map((c) => (
            <button key={c.id} onClick={() => goToCircuit(c)} style={{
              padding: '8px 10px', background: '#26262e', color: '#fff', border: '1px solid #3a3a45',
              borderRadius: 6, cursor: 'pointer', textAlign: 'left'
            }}>
              {c.name} <span style={{ color: '#888', fontSize: 12 }}>({c.country})</span>
            </button>
          ))}
        </div>

        <label style={{ fontSize: 12, color: '#aaa' }}>Filtrează POI</label>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: '100%', padding: 6, margin: '6px 0 10px', borderRadius: 6 }}>
          <option value="all">Toate categoriile</option>
          <option value="tribuna">Tribune (Roșu)</option>
          <option value="poarta">Porți acces (Turcoaz)</option>
          <option value="parcare">Parcări (Albastru)</option>
          <option value="fanzone">Fan Zone (Galben)</option>
        </select>

        <label style={{ fontSize: 12, color: '#aaa' }}>Buget tribună</label>
        <select value={budgetFilter} onChange={(e) => setBudgetFilter(e.target.value)} style={{ width: '100%', padding: 6, margin: '6px 0 14px', borderRadius: 6 }}>
          <option value="all">Orice buget</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <button onClick={toggleBasemap} style={{
          width: '100%', padding: 8, background: '#e10600', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold'
        }}>
          Schimbă harta ({basemap === 'satellite' ? 'Dark' : 'Satelit'})
        </button>
      </div>

      {showAuth && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10
        }}>
          <form onSubmit={handleAuth} style={{ background: '#1c1c22', color: '#fff', padding: 24, borderRadius: 10, width: 300, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ margin: 0 }}>{isRegister ? 'Înregistrare' : 'Autentificare'}</h3>
            {isRegister && (
              <input placeholder="Nume" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ padding: 8, borderRadius: 6, border: 'none' }} />
            )}
            <input type="email" placeholder="Email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: 8, borderRadius: 6, border: 'none' }} />
            <input type="password" placeholder="Parolă" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ padding: 8, borderRadius: 6, border: 'none' }} />
            {authMsg && <div style={{ fontSize: 12, color: '#f59e0b' }}>{authMsg}</div>}
            <button type="submit" style={{ padding: 10, background: '#e10600', color: '#fff', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 'bold' }}>
              {isRegister ? 'Creează cont' : 'Intră în cont'}
            </button>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
              <span onClick={() => { setIsRegister(!isRegister); setAuthMsg(''); }} style={{ color: '#00d2be', cursor: 'pointer' }}>
                {isRegister ? 'Ai deja cont? Login' : 'Nu ai cont? Register'}
              </span>
              <span onClick={() => setShowAuth(false)} style={{ color: '#aaa', cursor: 'pointer' }}>Închide</span>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}