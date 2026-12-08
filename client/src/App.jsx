import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GeoJSONLayer from '@arcgis/core/layers/GeoJSONLayer';
import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer';
import Graphic from '@arcgis/core/Graphic';
import '@arcgis/core/assets/esri/themes/dark/main.css';

const COLORS = { tribuna: '#e10600', poarta: '#00d2be', parcare: '#3b82f6', fanzone: '#f59e0b' };

export default function App() {
  const mapRef = useRef(null);
  const viewRef = useRef(null);
  const poiLayerRef = useRef(null);

  const [circuits, setCircuits] = useState([]);
  const [pois, setPois] = useState([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [basemap, setBasemap] = useState('dark-gray-vector');

  useEffect(() => {
    const poiLayer = new GraphicsLayer();
    poiLayerRef.current = poiLayer;

    const map = new Map({ basemap: 'dark-gray-vector', layers: [poiLayer] });
    const view = new MapView({
      container: mapRef.current,
      map,
      center: [19.2486, 47.5789],
      zoom: 14,
    });
    viewRef.current = view;

    axios.get('http://localhost:5000/api/circuits').then(({ data }) => {
      setCircuits(data);
      data.forEach((c) => {
        map.add(new GeoJSONLayer({
          url: c.geojson_url,
          title: c.name,
          renderer: { type: 'simple', symbol: { type: 'simple-line', color: '#e10600', width: 3.5 } },
        }), 0);
      });
    });

    axios.get('http://localhost:5000/api/pois').then(({ data }) => setPois(data));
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
          popupTemplate: {
            title: '{name}',
            content: 'Tip: <b>{type}</b><br/>Buget: <b>{budget_tier}</b><br/>Vizibilitate: <b>{visibility_score}/10</b>',
          },
        }));
      });
  }, [pois, typeFilter, budgetFilter]);

  const goToCircuit = (c) => viewRef.current?.goTo({ center: [c.lng, c.lat], zoom: 14 }, { duration: 1000 });

  const toggleBasemap = () => {
    const next = basemap === 'dark-gray-vector' ? 'satellite' : 'dark-gray-vector';
    setBasemap(next);
    if (viewRef.current) viewRef.current.map.basemap = next;
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', fontFamily: 'sans-serif' }}>
      <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      <div style={{
        position: 'absolute', top: 16, right: 16, width: 260, padding: 16,
        background: 'rgba(20,20,24,0.92)', color: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.5)'
      }}>
        <h2 style={{ margin: '0 0 12px', color: '#e10600' }}>ApexMap F1</h2>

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
    </div>
  );
}