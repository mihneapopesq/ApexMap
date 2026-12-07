import { useEffect, useRef } from 'react';
import axios from 'axios';
import Map from '@arcgis/core/Map';
import MapView from '@arcgis/core/views/MapView';
import GeoJSONLayer from '@arcgis/core/layers/GeoJSONLayer';
import '@arcgis/core/assets/esri/themes/dark/main.css';

export default function App() {
  const mapRef = useRef(null);

  useEffect(() => {
    const map = new Map({ basemap: 'dark-gray-vector' });
    const view = new MapView({
      container: mapRef.current,
      map,
      center: [19.2486, 47.5789],
      zoom: 14,
    });

    axios.get('http://localhost:5000/api/circuits').then(({ data }) => {
      data.forEach((c) => {
        map.add(new GeoJSONLayer({ url: c.geojson_url, title: c.name }));
      });
    });

    return () => view.destroy();
  }, []);

  return <div ref={mapRef} style={{ width: '100vw', height: '100vh' }} />;
}
