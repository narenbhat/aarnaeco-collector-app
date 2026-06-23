import React from 'react';
import { StyleSheet } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';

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
  const [routeCoordinates, setRouteCoordinates] = React.useState<{ latitude: number; longitude: number }[]>([]);

  React.useEffect(() => {
    if (currentLatitude === null || currentLongitude === null) {
      setRouteCoordinates([]);
      return;
    }

    let isMounted = true;
    const fetchRoute = async () => {
      try {
        const response = await fetch(
          `https://router.project-osrm.org/route/v1/driving/${currentLongitude},${currentLatitude};${destinationLongitude},${destinationLatitude}?overview=full&geometries=geojson`
        );
        const data = await response.json();
        if (isMounted && data.routes && data.routes.length > 0) {
          const coords = data.routes[0].geometry.coordinates.map(
            ([lng, lat]: [number, number]) => ({
              latitude: lat,
              longitude: lng,
            })
          );
          setRouteCoordinates(coords);
        }
      } catch (error) {
        console.warn('Failed to fetch OSRM route for mobile map:', error);
      }
    };

    fetchRoute();
    return () => {
      isMounted = false;
    };
  }, [currentLatitude, currentLongitude, destinationLatitude, destinationLongitude]);

  // Center map on collector's current position if available, otherwise destination
  let latitude = destinationLatitude;
  let longitude = destinationLongitude;
  let latitudeDelta = 0.015;
  let longitudeDelta = 0.015;

  if (currentLatitude !== null && currentLongitude !== null) {
    const latDiff = Math.abs(currentLatitude - destinationLatitude);
    const lngDiff = Math.abs(currentLongitude - destinationLongitude);

    // If they are close (within ~20km, i.e. ~0.18 degrees), fit both in view
    if (latDiff < 0.18 && lngDiff < 0.18) {
      latitude = (currentLatitude + destinationLatitude) / 2;
      longitude = (currentLongitude + destinationLongitude) / 2;
      latitudeDelta = Math.max(0.005, latDiff * 2.2);
      longitudeDelta = Math.max(0.005, lngDiff * 2.2);
    } else {
      // Otherwise, focus on collector's current position to let them navigate/see where they are
      latitude = currentLatitude;
      longitude = currentLongitude;
      latitudeDelta = 0.015;
      longitudeDelta = 0.015;
    }
  }

  return (
    <MapView
      style={StyleSheet.absoluteFill}
      region={{
        latitude,
        longitude,
        latitudeDelta,
        longitudeDelta,
      }}
      showsUserLocation={false}
      showsMyLocationButton={false}
      zoomEnabled={true}
      scrollEnabled={true}
    >
      {/* Destination Marker */}
      <Marker
        coordinate={{
          latitude: destinationLatitude,
          longitude: destinationLongitude,
        }}
        title="Pickup Point"
        pinColor="#10b981"
      />

      {/* Collector Marker */}
      {(currentLatitude !== null && currentLongitude !== null) && (
        <>
          <Marker
            coordinate={{
              latitude: currentLatitude,
              longitude: currentLongitude,
            }}
            title="My Position"
            pinColor="#3b82f6"
          />
          {/* Route Polyline */}
          <Polyline
            coordinates={routeCoordinates.length > 0 ? routeCoordinates : [
              { latitude: currentLatitude, longitude: currentLongitude },
              { latitude: destinationLatitude, longitude: destinationLongitude }
            ]}
            strokeColor="#3b82f6"
            strokeWidth={4}
            lineDashPattern={routeCoordinates.length > 0 ? undefined : [5, 5]}
          />
        </>
      )}
    </MapView>
  );
}
