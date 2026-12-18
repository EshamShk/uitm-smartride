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
import { Layers, Box } from 'lucide-react';
import { buildZonesGeoJson } from '../lib/zones.js';

setWorkerUrl(workerUrl);

const OPENFREEMAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const EMPTY_FC = { type: 'FeatureCollection', features: [] };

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
  badge.style.fontSize = '10px';
  badge.style.fontWeight = '800';
  badge.style.padding = '2px 8px';
  badge.style.borderRadius = '999px';
  badge.style.border = `1.5px solid ${ringColor}`;
  badge.style.boxShadow = '0 2px 6px rgba(0,0,0,0.28)';
  badge.style.whiteSpace = 'nowrap';
  badge.style.marginBottom = '3px';
  badge.style.maxWidth = '155px';
  badge.style.overflow = 'hidden';
  badge.style.textOverflow = 'ellipsis';

  const dot = document.createElement('div');
  dot.style.width = '14px';
  dot.style.height = '14px';
  dot.style.borderRadius = '999px';
  dot.style.background = bg;
  dot.style.border = `3px solid ${ringColor}`;
  dot.style.boxShadow = '0 2px 6px rgba(0,0,0,0.35)';

  wrapper.appendChild(badge);
  wrapper.appendChild(dot);
  return wrapper;
}

export default function SmartRideMap({
  zones,
  pickup,
  destination,
  routeGeoJson,
  pinMode = null,
  onPinCenterChange,
  showControls = true,
  defaultShowZones = false,
  initialPitch = 30,
  height = '320px',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({ pickup: null, destination: null });
  const pinModeRef = useRef(pinMode);
  const onPinChangeRef = useRef(onPinCenterChange);
  const userMovedRef = useRef(false);

  const [mapReady, setMapReady] = useState(false);
  const [isDraggingPin, setIsDraggingPin] = useState(false);
  const [is3D, setIs3D] = useState(initialPitch >= 40);
  const [showZones, setShowZones] = useState(defaultShowZones);

  useEffect(() => {
    pinModeRef.current = pinMode;
    onPinChangeRef.current = onPinCenterChange;
  }, [pinMode, onPinCenterChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new Map({
      container: containerRef.current,
      style: OPENFREEMAP_STYLE,
      center: [101.5037, 3.0698], // UiTM Shah Alam [lng, lat]
      zoom: 14,
      pitch: initialPitch,
      bearing: 0,
      attributionControl: { compact: true },
    });

    map.addControl(
      new NavigationControl({ showCompass: true, visualizePitch: true }),
      'top-right'
    );

    map.on('load', () => {
      const styleLayers = map.getStyle().layers || [];
      const firstLabelLayer = styleLayers.find(
        (l) => l.type === 'symbol' && l.layout?.['text-field']
      )?.id;

      map.addSource('student-zones', {
        type: 'geojson',
        data: buildZonesGeoJson(zones),
      });

      map.addLayer(
        {
          id: 'student-zones-fill',
          type: 'fill',
          source: 'student-zones',
          layout: { visibility: defaultShowZones ? 'visible' : 'none' },
          paint: {
            'fill-color': ['case', ['get', 'isCampus'], '#3B0764', '#7C3AED'],
            'fill-opacity': ['case', ['get', 'isCampus'], 0.14, 0.08],
          },
        },
        firstLabelLayer
      );

      map.addLayer(
        {
          id: 'student-zones-outline',
          type: 'line',
          source: 'student-zones',
          layout: { visibility: defaultShowZones ? 'visible' : 'none' },
          paint: {
            'line-color': ['case', ['get', 'isCampus'], '#3B0764', '#7C3AED'],
            'line-width': 1.5,
            'line-dasharray': [3, 2],
            'line-opacity': 0.72,
          },
        },
        firstLabelLayer
      );

      map.addSource('route', {
        type: 'geojson',
        data: EMPTY_FC,
      });

      map.addLayer(
        {
          id: 'route-casing',
          type: 'line',
          source: 'route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#3B0764',
            'line-width': 7,
            'line-opacity': 0.92,
          },
        },
        firstLabelLayer
      );

      map.addLayer(
        {
          id: 'route-line',
          type: 'line',
          source: 'route',
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: {
            'line-color': '#FACC15',
            'line-width': 3,
            'line-opacity': 0.95,
          },
        },
        firstLabelLayer
      );

      setMapReady(true);
    });

    map.on('movestart', (e) => {
      if (e.originalEvent) {
        userMovedRef.current = true;
        if (pinModeRef.current) setIsDraggingPin(true);
      }
    });

    map.on('moveend', () => {
      const wasUser = userMovedRef.current;
      userMovedRef.current = false;
      setIsDraggingPin(false);
      if (wasUser && pinModeRef.current && onPinChangeRef.current) {
        const c = map.getCenter();
        onPinChangeRef.current(c.lat, c.lng);
      }
    });

    const resizeObserver = new ResizeObserver(() => map.resize());
    resizeObserver.observe(containerRef.current);

    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
      markersRef.current.pickup?.remove();
      markersRef.current.destination?.remove();
      markersRef.current = { pickup: null, destination: null };
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const vis = showZones ? 'visible' : 'none';
    if (map.getLayer('student-zones-fill')) {
      map.setLayoutProperty('student-zones-fill', 'visibility', vis);
    }
    if (map.getLayer('student-zones-outline')) {
      map.setLayoutProperty('student-zones-outline', 'visibility', vis);
    }
  }, [showZones, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('student-zones');
    if (src) src.setData(buildZonesGeoJson(zones));
  }, [zones, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('route');
    if (!src) return;
    src.setData(
      routeGeoJson
        ? { type: 'Feature', properties: {}, geometry: routeGeoJson }
        : EMPTY_FC
    );
  }, [routeGeoJson, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    markersRef.current.pickup?.remove();
    markersRef.current.pickup = null;
    if (pickup && pinMode !== 'pickup') {
      markersRef.current.pickup = new Marker({
        element: createPinEl(`Pickup · ${pickup.short}`, '#059669', '#FFFFFF', '#FFFFFF'),
        anchor: 'bottom',
      })
        .setLngLat([pickup.lng, pickup.lat])
        .addTo(map);
    }

    markersRef.current.destination?.remove();
    markersRef.current.destination = null;
    if (destination && pinMode !== 'destination') {
      markersRef.current.destination = new Marker({
        element: createPinEl(`Drop-off · ${destination.short}`, '#3B0764', '#FACC15', '#FACC15'),
        anchor: 'bottom',
      })
        .setLngLat([destination.lng, destination.lat])
        .addTo(map);
    }
  }, [pickup, destination, pinMode, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !pinMode) return;
    const target = pinMode === 'pickup' ? pickup : destination || pickup;
    if (target) {
      map.easeTo({ center: [target.lng, target.lat], zoom: 16, duration: 450 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pinMode, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || pinMode) return;

    if (pickup && destination) {
      const bounds = new LngLatBounds();
      if (routeGeoJson?.coordinates?.length > 1) {
        routeGeoJson.coordinates.forEach(([lng, lat]) => bounds.extend([lng, lat]));
      } else {
        bounds.extend([pickup.lng, pickup.lat]);
        bounds.extend([destination.lng, destination.lat]);
      }
      map.fitBounds(bounds, { padding: 52, maxZoom: 15.5, duration: 550 });
    } else if (pickup) {
      map.easeTo({ center: [pickup.lng, pickup.lat], zoom: 15, duration: 450 });
    } else if (destination) {
      map.easeTo({ center: [destination.lng, destination.lat], zoom: 15, duration: 450 });
    }
  }, [pickup, destination, routeGeoJson, pinMode, mapReady]);

  const handleToggle3D = () => {
    const map = mapRef.current;
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    map.easeTo({ pitch: next ? 52 : 0, bearing: next ? -15 : 0, duration: 450 });
  };

  const controlBtnStyle = (active) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '6px 10px',
    borderRadius: '10px',
    fontSize: '11px',
    fontWeight: 700,
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
    border: active ? '1px solid #FACC15' : '1px solid #cbd5e1',
    background: active ? '#3B0764' : 'rgba(255,255,255,0.95)',
    color: active ? '#FACC15' : '#1e293b',
  });

  const pinColor = pinMode === 'pickup' ? '#059669' : '#3B0764';
  const pinRing = pinMode === 'pickup' ? '#FFFFFF' : '#FACC15';

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: '14px',
        overflow: 'hidden',
        background: '#e2e8f0',
      }}
      aria-label="Interactive Shah Alam street map"
    >
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />

      {showControls && (
        <div
          style={{
            position: 'absolute',
            top: '10px',
            left: '10px',
            zIndex: 5,
            display: 'flex',
            gap: '6px',
          }}
        >
          <button type="button" onClick={handleToggle3D} style={controlBtnStyle(is3D)}>
            <Box size={13} />
            {is3D ? '3D' : '2D'}
          </button>
          <button
            type="button"
            onClick={() => setShowZones((prev) => !prev)}
            style={controlBtnStyle(showZones)}
          >
            <Layers size={13} />
            Zones
          </button>
        </div>
      )}

      {pinMode && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              transform: 'translateY(-50%)',
            }}
          >
            <span
              style={{
                background: pinColor,
                color: pinRing,
                border: `1.5px solid ${pinRing}`,
                fontSize: '10px',
                fontWeight: 800,
                padding: '3px 9px',
                borderRadius: '999px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.28)',
                whiteSpace: 'nowrap',
                marginBottom: '4px',
              }}
            >
              {isDraggingPin
                ? 'Release to pin'
                : pinMode === 'pickup'
                  ? 'Set Pickup Here'
                  : 'Set Drop-off Here'}
            </span>
            <div
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '999px',
                background: pinColor,
                border: `3px solid ${pinRing}`,
                boxShadow: '0 3px 8px rgba(0,0,0,0.35)',
                transform: isDraggingPin ? 'translateY(-7px) scale(1.08)' : 'translateY(0) scale(1)',
                transition: 'transform 0.14s ease',
              }}
            />
            <div
              style={{
                width: '5px',
                height: '11px',
                borderRadius: '0 0 999px 999px',
                background: 'rgba(15,23,42,0.85)',
                marginTop: '-2px',
              }}
            />
            <div
              style={{
                width: '12px',
                height: '4px',
                borderRadius: '999px',
                background: 'rgba(0,0,0,0.32)',
                filter: 'blur(1px)',
                transform: isDraggingPin ? 'scale(0.7)' : 'scale(1)',
                opacity: isDraggingPin ? 0.45 : 0.75,
                transition: 'all 0.14s ease',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}