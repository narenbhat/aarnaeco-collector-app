import React from 'react';
import { StyleSheet, View } from 'react-native';

interface TasksMapProps {
  currentLatitude: number | null;
  currentLongitude: number | null;
  destinationLatitude: number;
  destinationLongitude: number;
}

export default function TasksMap({
  currentLatitude,
  currentLongitude,
  destinationLatitude,
  destinationLongitude,
}: TasksMapProps) {
  // Build a self-contained Leaflet HTML template showing both locations
  const htmlDoc = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="" />
      <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""></script>
      <style>
        html, body, #map { height: 100%; margin: 0; padding: 0; background: #0f172a; }
        .leaflet-container { background: #0f172a; }
        .leaflet-bar { border: 1px solid #1e293b !important; }
        .leaflet-bar a { background-color: #0f172a !important; color: #94a3b8 !important; border-bottom: 1px solid #1e293b !important; }
        .leaflet-bar a:hover { background-color: #1e293b !important; color: #fff !important; }
      </style>
    </head>
    <body>
      <div id="map"></div>
      <script>
        const map = L.map('map', { zoomControl: false });
        
        // Use cartodb dark matter tile layers for a premium matching aesthetic
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; OpenStreetMap contributors &copy; CARTO'
        }).addTo(map);

        const destLat = ${destinationLatitude};
        const destLng = ${destinationLongitude};
        const colLat = ${currentLatitude !== null ? currentLatitude : 'null'};
        const colLng = ${currentLongitude !== null ? currentLongitude : 'null'};

        // Custom DivIcon for the Donor (Destination) - Emerald Green
        const donorIcon = L.divIcon({
          className: 'custom-donor-icon',
          html: \`
            <div style="
              background-color: #10B981;
              width: 14px;
              height: 14px;
              border-radius: 50%;
              border: 2px solid #FFF;
              box-shadow: 0 0 10px rgba(16, 185, 129, 0.6);
            "></div>
          \`,
          iconSize: [14, 14],
          iconAnchor: [7, 7]
        });

        // Custom DivIcon for the Collector - Pulsing Blue
        const collectorIcon = L.divIcon({
          className: 'custom-collector-icon',
          html: \`
            <div style="
              background-color: #3B82F6;
              width: 16px;
              height: 16px;
              border-radius: 50%;
              border: 2px solid #FFF;
              box-shadow: 0 0 12px rgba(59, 130, 246, 0.7);
            "></div>
          \`,
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        });

        // Add Donor marker
        L.marker([destLat, destLng], { icon: donorIcon }).addTo(map).bindPopup('Pickup Point');
        const boundsPoints = [[destLat, destLng]];

        if (colLat !== null && colLng !== null) {
          // Add Collector marker
          L.marker([colLat, colLng], { icon: collectorIcon }).addTo(map).bindPopup('My Position');
          boundsPoints.push([colLat, colLng]);

          // Fetch driving route from OSRM
          fetch('https://router.project-osrm.org/route/v1/driving/' + colLng + ',' + colLat + ';' + destLng + ',' + destLat + '?overview=full&geometries=geojson')
            .then(res => res.json())
            .then(data => {
              if (data.routes && data.routes.length > 0) {
                const coords = data.routes[0].geometry.coordinates.map(coord => [coord[1], coord[0]]);
                L.polyline(coords, {
                  color: '#3B82F6',
                  weight: 4,
                  opacity: 0.9
                }).addTo(map);
              } else {
                throw new Error("No routes found");
              }
            })
            .catch(err => {
              console.warn("OSRM route fetch failed, using straight line fallback:", err);
              // Draw dashed polyline linking the points
              L.polyline([[colLat, colLng], [destLat, destLng]], {
                color: '#3B82F6',
                weight: 3,
                dashArray: '6, 6',
                opacity: 0.85
              }).addTo(map);
            })
            .finally(() => {
              // Center and zoom map to fit both markers
              map.fitBounds(L.latLngBounds(boundsPoints), { padding: [30, 30] });
            });
        } else {
          // If no collector coordinates, center directly on destination
          map.setView([destLat, destLng], 15);
        }
      </script>
    </body>
    </html>
  `;

  return (
    <View style={StyleSheet.absoluteFill}>
      <iframe
        srcDoc={htmlDoc}
        style={{
          border: 0,
          width: '100%',
          height: '100%',
        }}
        title="Live Navigation Map"
      />
    </View>
  );
}
