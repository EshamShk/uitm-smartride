import React, { useEffect, useRef, useState } from 'react';
import {
  Map,
  Marker,
  NavigationControl,
  LngLatBounds,
  setWorkerUrl,
} from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Box, Layers } from 'lucide-react';
import { buildZonesGeoJson } from './lib/zones.js';

setWorkerUrl(workerUrl);

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const ZONE_LAYER_IDS = ['smartride-zones-fill', 'smartride-zones-outline'];

function createPinEl(label, bg, textColor, ringColor) {
  const wrapper = document.createElement('div');
  wrapper.style.display = 'flex';
  wrapper.style.flexDirection = 'column';
  wrapper.style.alignItems = 'center';
  wrapper.style.pointerEvents = 'none';

  const badge = document.createElement('div');
  badge.textContent = label;
  badge.style.background = bg;
  badge.style.color = textColor;
  badge.style.fontSize = '11px';
  badge.style.fontWeight = '700';
  badge.style.padding = '3px 9px';
  badge.style.borderRadius = '999px';
  badge.style.border = '2px solid #ffffff';
  badge.style.boxShadow = '0 2px 6px rgba(15, 23, 42, 0.25)';
  badge.style.whiteSpace = 'nowrap';
  badge.style.maxWidth = '190px';
  badge.style.overflow = 'hidden';
  badge.style.textOverflow = 'ellipsis';
  badge.style.marginBottom = '4px';

  const dot = document.createElement('div');
  dot.style.width = '12px';
  dot.style.height = '12px';
  dot.style.borderRadius = '999px';
  dot.style.background = ringColor;
  dot.style.border = '2.5px solid #ffffff';
  dot.style.boxShadow = '0 1px 4px rgba(15, 23, 42, 0.35)';

  wrapper.appendChild(badge);
  wrapper.appendChild(dot);
  return wrapper;
}

const pillStyle = (active) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '5px 10px',
  fontSize: 12,
  fontWeight: 700,
  borderRadius: 999,
  border: '1px solid rgba(15, 23, 42, 0.14)',
  background: active ? '#4c1d95' : 'rgba(255, 255, 255, 0.94)',
  color: active ? '#ffffff' : '#1e293b',
  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.15)',
  cursor: 'pointer',
});

export default function RoadMap({ route, pickup, destination, driver, t }) {
  const tRef = useRef(t);
  tRef.current = t; // t changes on every App render; keeping it out of the effect deps stops the map being rebuilt
  const driverMarker = useRef(null);
  const host = useRef(null);
  const mapRef = useRef(null);
  const is3DRef = useRef(false);
  const showZonesRef = useRef(false);
  const [tileError, setTileError] = useState(false);
  const [is3D, setIs3D] = useState(false);
  const [showZones, setShowZones] = useState(false);

  useEffect(() => {
    if (!host.current || !route || !pickup || !destination) return;

    let disposed = false;
    setTileError(false);

    const map = new Map({
      container: host.current,
      style: OPENFREEMAP_STYLE,
      center: [pickup.lon, pickup.lat],
      zoom: 14,
      pitch: is3DRef.current ? 52 : 0,
      scrollZoom: false,
    });
    mapRef.current = map;

    map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');

    // Ignore harmless missing-sprite/filter warnings from OpenFreeMap Liberty
    map.on('error', (e) => {
      const status = Number(e?.error?.status);
      const msg = String(e?.error?.message || '');
      if (
        status >= 400 ||
        (!map.isStyleLoaded() && /failed to fetch|load/i.test(msg))
      ) {
        if (!disposed) setTileError(true);
      }
    });

    const markers = [];

    map.on('load', () => {
      if (disposed) return;

      const initialZonesVis = showZonesRef.current ? 'visible' : 'none';
      map.addSource('smartride-zones', {
        type: 'geojson',
        data: buildZonesGeoJson(),
      });
      map.addLayer({
        id: 'smartride-zones-fill',
        type: 'fill',
        source: 'smartride-zones',
        layout: { visibility: initialZonesVis },
        paint: {
          'fill-color': ['case', ['get', 'isCampus'], '#15803d', '#6d3ed2'],
          'fill-opacity': 0.14,
        },
      });
      map.addLayer({
        id: 'smartride-zones-outline',
        type: 'line',
        source: 'smartride-zones',
        layout: { visibility: initialZonesVis },
        paint: {
          'line-color': ['case', ['get', 'isCampus'], '#15803d', '#6d3ed2'],
          'line-width': 1.5,
          'line-opacity': 0.65,
        },
      });

      const lines = Array.isArray(route.lines) ? route.lines : [];
      map.addSource('smartride-route', {
        type: 'geojson',
        data: {
          type: 'Feature',
          properties: {},
          geometry: {
            type: 'MultiLineString',
            coordinates: lines,
          },
        },
      });
      map.addLayer({
        id: 'smartride-route-casing',
        type: 'line',
        source: 'smartride-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#facc15',
          'line-width': 9,
          'line-opacity': 0.9,
        },
      });
      map.addLayer({
        id: 'smartride-route-line',
        type: 'line',
        source: 'smartride-route',
        layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: {
          'line-color': '#6d3ed2',
          'line-width': 5,
          'line-opacity': 0.95,
        },
      });

      markers.push(
        new Marker({
          element: createPinEl(tRef.current('Pickup'), '#15803d', '#ffffff', '#15803d'),
          anchor: 'bottom',
        })
          .setLngLat([pickup.lon, pickup.lat])
          .addTo(map),
        new Marker({
          element: createPinEl(tRef.current('Destination'), '#4c1d95', '#fde047', '#c2410c'),
          anchor: 'bottom',
        })
          .setLngLat([destination.lon, destination.lat])
          .addTo(map)
      );

      const bounds = new LngLatBounds();
      bounds.extend([pickup.lon, pickup.lat]);
      bounds.extend([destination.lon, destination.lat]);
      lines.forEach((segment) => {
        if (Array.isArray(segment)) {
          segment.forEach(([lon, lat]) => bounds.extend([lon, lat]));
        }
      });

      if (!bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 16, duration: 0 });
      }
    });

    const resize = new ResizeObserver(() => map.resize());
    resize.observe(host.current);

    return () => {
      disposed = true;
      resize.disconnect();
      markers.forEach((m) => m.remove());
      driverMarker.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, [route, pickup, destination]);

  // Live driver marker. Re-runs after the map is rebuilt because it shares the same deps.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !driver) {
      driverMarker.current?.remove();
      driverMarker.current = null;
      return;
    }
    if (!driverMarker.current) {
      driverMarker.current = new Marker({
        element: createPinEl(tRef.current('Driver'), '#1d4ed8', '#ffffff', '#1d4ed8'),
        anchor: 'bottom',
      }).addTo(map);
    }
    driverMarker.current.setLngLat([driver.lon, driver.lat]);
    // Only move the camera when the driver drifts out of view, so panning by hand still works.
    if (!map.getBounds().contains([driver.lon, driver.lat])) {
      const b = new LngLatBounds([driver.lon, driver.lat], [driver.lon, driver.lat]);
      b.extend([pickup.lon, pickup.lat]);
      map.fitBounds(b, { padding: 70, maxZoom: 16, duration: 500 });
    }
  }, [driver, route, pickup, destination]);

  useEffect(() => {
    is3DRef.current = is3D;
    mapRef.current?.easeTo({ pitch: is3D ? 52 : 0, duration: 450 });
  }, [is3D]);

  useEffect(() => {
    showZonesRef.current = showZones;
    const map = mapRef.current;
    if (!map) return;
    const visibility = showZones ? 'visible' : 'none';
    ZONE_LAYER_IDS.forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', visibility);
    });
  }, [showZones]);

  return (
    <>
      <div style={{ position: 'relative' }}>
        <div
          className="road-map"
          ref={host}
          aria-label={t('Road route map')}
        />
        <div
          style={{
            position: 'absolute',
            top: 10,
            left: 10,
            zIndex: 2,
            display: 'flex',
            gap: 6,
          }}
        >
          <button
            type="button"
            onClick={() => setIs3D((prev) => !prev)}
            aria-pressed={is3D}
            style={pillStyle(is3D)}
          >
            <Box size={14} />
            {is3D ? '3D' : '2D'}
          </button>
          <button
            type="button"
            onClick={() => setShowZones((prev) => !prev)}
            aria-pressed={showZones}
            style={pillStyle(showZones)}
          >
            <Layers size={14} />
            {t('Zones')}
          </button>
        </div>
      </div>
      {tileError && (
        <p className="fine-print" role="status">
          {t('Street map tiles could not load. Route estimates are still shown.')}
        </p>
      )}
      <div className="road-map-legend">
        <span>
          <i className="road-dot start" />
          {t('Pickup')}
        </span>
        <span>
          <i className="road-dot end" />
          {t('Destination')}
        </span>
      </div>
    </>
  );
}