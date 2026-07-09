import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';

export interface PickupRequest {
  id: string;
  donorName: string;
  address: string;
  estimatedVolume: number;
  actualVolume?: number;
  oilType: string;
  ffa?: number;
  moisture?: number;
  grade?: string;
  payoutAmount?: number;
  scheduledSlot: string;
  latitude: number;
  longitude: number;
  status: 'PENDING' | 'ASSIGNED' | 'EN_ROUTE' | 'ARRIVED' | 'COMPLETED' | 'DISPUTED';
  phone?: string;
  discharged?: boolean;
}

interface AppContextType {
  isAuthenticated: boolean;
  user: any | null;
  token: string | null;
  isLoading: boolean;
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  activeShift: any;
  setActiveShift: (shift: any) => void;
  flowStep: 'dashboard' | 'navigate' | 'log' | 'confirm' | 'deposit' | 'feedback';
  setFlowStep: (step: 'dashboard' | 'navigate' | 'log' | 'confirm' | 'deposit' | 'feedback') => void;
  pickups: PickupRequest[];
  fetchPickupsList: () => void;
  activePickup: PickupRequest | null;
  setActivePickup: (pickup: PickupRequest | null) => void;
  completedPickups: PickupRequest[];
  syncQueueCount: number;
  setSyncQueueCount: React.Dispatch<React.SetStateAction<number>>;
  isOfflineMode: boolean;
  setIsOfflineMode: (offline: boolean) => void;
  gpsSpeed: number;
  setGpsSpeed: (speed: number) => void;
  gpsMockDistance: number;
  setGpsMockDistance: (distance: number) => void;
  collectionForm: {
    actualVolume: number;
    oilType: string;
    ffa: number;
    moisture: number;
    notes: string;
    photoScale: string;
    photoOil: string;
  };
  setCollectionForm: React.Dispatch<React.SetStateAction<{
    actualVolume: number;
    oilType: string;
    ffa: number;
    moisture: number;
    notes: string;
    photoScale: string;
    photoOil: string;
  }>>;
  donorRating: number;
  setDonorRating: (rating: number) => void;
  selectedTags: string[];
  setSelectedTags: (tags: string[]) => void;
  triggerSOS: () => void;
  isSOSActive: boolean;
  setIsSOSActive: (active: boolean) => void;
  loginUser: (email: string, password: string) => Promise<void>;
  logoutUser: () => Promise<void>;
  toggleOnline: (checklistData?: any) => Promise<void>;
  recordCollection: (pickupId: string, form: any) => Promise<void>;
  reportIssue: (pickupId: string, category: string, description: string) => Promise<void>;
  syncLocalQueue: () => void;
  updateCollectorLocation: (lat: number, lng: number) => Promise<void>;
  updatePickupStatus: (pickupId: string, newStatus: string) => Promise<void>;
  assignPickup: (pickupId: string) => Promise<void>;
  depositCollectedOil: (tankId: string, volume: number) => Promise<void>;
  fetchTanks: () => Promise<any[]>;
  currentLatitude: number | null;
  currentLongitude: number | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Environment helper for Android emulator / local E2E
const getBackendUrl = () => {
  if (Platform.OS === 'web') {
    return 'http://localhost:8080/api/v1';
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8080/api/v1';
  }
  return 'http://localhost:8080/api/v1';
};

const API_BASE_URL = getBackendUrl();

const LOCATION_TRACKING_TASK_NAME = 'background-location-tracking';

if (Platform.OS !== 'web') {
  TaskManager.defineTask(LOCATION_TRACKING_TASK_NAME, async ({ data, error }) => {
    if (error) {
      console.error('Background location task error:', error);
      return;
    }
    if (data) {
      const { locations } = data as any;
      if (locations && locations.length > 0) {
        const { latitude, longitude } = locations[0].coords;
        try {
          const token = await AsyncStorage.getItem('token');
          const activePickupId = await AsyncStorage.getItem('active_pickup_id');
          if (token && activePickupId) {
            await fetch(`${API_BASE_URL}/collector/location`, {
              method: 'PUT',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                latitude,
                longitude,
                pickup_id: activePickupId,
              }),
            });
          }
        } catch (err) {
          console.warn('Background tracking API call failed:', err);
        }
      }
    }
  });
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState<any | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [isOnline, setIsOnline] = useState(false);
  const [activeShift, setActiveShift] = useState<any>(null);
  const [flowStep, setFlowStep] = useState<'dashboard' | 'navigate' | 'log' | 'confirm' | 'deposit' | 'feedback'>('dashboard');
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [activePickup, setActivePickup] = useState<PickupRequest | null>(null);
  const [syncQueueCount, setSyncQueueCount] = useState(0);
  const [isOfflineMode, setIsOfflineMode] = useState(false);
  const [gpsSpeed, setGpsSpeed] = useState(0);
  const [gpsMockDistance, setGpsMockDistance] = useState(150);
  const [isSOSActive, setIsSOSActive] = useState(false);
  const locationSubRef = useRef<any>(null);
  const [currentLatitude, setCurrentLatitude] = useState<number | null>(null);
  const [currentLongitude, setCurrentLongitude] = useState<number | null>(null);
  
  const [collectionForm, setCollectionForm] = useState({
    actualVolume: 45,
    oilType: 'Vegetable Oil',
    ffa: 1.2,
    moisture: 0.2,
    notes: '',
    photoScale: 'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838?auto=format&fit=crop&q=80&w=400',
    photoOil: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400',
  });
  
  const [donorRating, setDonorRating] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  // Restore authenticated session on mount
  useEffect(() => {
    const restoreSession = async () => {
      try {
        const savedToken = await AsyncStorage.getItem('token');
        const savedUserStr = await AsyncStorage.getItem('user');
        if (savedToken && savedUserStr) {
          const savedUser = JSON.parse(savedUserStr);
          setToken(savedToken);
          setUser(savedUser);
          setIsAuthenticated(true);
          
          await checkActiveShift(savedToken);
          await fetchPickups(savedToken, savedUser.id);
        }
      } catch (err) {
        console.error('Failed to restore session:', err);
      } finally {
        setIsLoading(false);
      }
    };
    restoreSession();
  }, []);

  // Haversine formula to compute distance between two coordinates in meters
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // Earth radius in meters
    const phi1 = lat1 * Math.PI / 180;
    const phi2 = lat2 * Math.PI / 180;
    const deltaPhi = (lat2 - lat1) * Math.PI / 180;
    const deltaLambda = (lon2 - lon1) * Math.PI / 180;

    const a = Math.sin(deltaPhi / 2) * Math.sin(deltaPhi / 2) +
              Math.cos(phi1) * Math.cos(phi2) *
              Math.sin(deltaLambda / 2) * Math.sin(deltaLambda / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.round(R * c);
  };

  // Watch real GPS coordinates or fall back to simulation during navigation
  useEffect(() => {
    let timer: any;
    let isSubscribed = true;

    const startTracking = async (pickup: PickupRequest) => {
      try {
        // Save to AsyncStorage for background task access
        await AsyncStorage.setItem('active_pickup_id', pickup.id);

        // Request permissions
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          console.warn('Location permission denied, using mock GPS simulation fallback');
          startMockSimulation(pickup);
          return;
        }

        // Start background location updates if on native platform
        if (Platform.OS !== 'web') {
          const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
          if (bgStatus === 'granted') {
            await Location.startLocationUpdatesAsync(LOCATION_TRACKING_TASK_NAME, {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 4000,
              distanceInterval: 5,
              foregroundService: {
                notificationTitle: "B2B Collector Tracking Active",
                notificationBody: "Live location is streaming in background",
                notificationColor: "#3b82f6",
              }
            }).catch(e => console.warn("Failed to start background location updates:", e));
          } else {
            console.warn('Background location permission denied');
          }
        }

        // Watch position in real-time
        locationSubRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Balanced,
            timeInterval: 4000, // Update every 4 seconds
            distanceInterval: 5, // Update every 5 meters
          },
          (location) => {
            if (!isSubscribed) return;
            const { latitude, longitude, speed } = location.coords;
            
            // 1. Update local state coordinates
            setCurrentLatitude(latitude);
            setCurrentLongitude(longitude);

            // 2. Update backend with coordinates and pickup ID
            updateCollectorLocation(latitude, longitude, pickup.id);
            
            // 3. Set speed state (convert m/s to km/h, fallback to average 28 km/h)
            const currentSpeed = speed && speed > 0 ? Math.round(speed * 3.6) : 28;
            setGpsSpeed(currentSpeed);
            
            // 4. Compute real distance to destination
            const dist = calculateDistance(latitude, longitude, pickup.latitude, pickup.longitude);
            setGpsMockDistance(dist);
          }
        );
      } catch (error) {
        console.warn('Failed to start real GPS tracking, using mock simulation fallback:', error);
        startMockSimulation(pickup);
      }
    };

    const startMockSimulation = (pickup: PickupRequest) => {
      setGpsSpeed(32); // Average scooter speed in km/h
      timer = setInterval(() => {
        setGpsMockDistance((prev) => {
          const nextVal = prev <= 15 ? 0 : prev - 15;
          
          // Calculate simulated current location intermediate steps
          const destLat = pickup.latitude;
          const destLng = pickup.longitude;
          const latOffset = (nextVal / 10000) * 0.05;
          const lngOffset = (nextVal / 10000) * 0.05;
          const currentLat = destLat - latOffset;
          const currentLng = destLng - lngOffset;
          
          // Update local state coordinates
          setCurrentLatitude(currentLat);
          setCurrentLongitude(currentLng);

          // Dispatch live coordinate update to GORM backend
          updateCollectorLocation(currentLat, currentLng, pickup.id);

          if (nextVal === 0) {
            clearInterval(timer);
            setGpsSpeed(0);
          } else if (nextVal < 40) {
            setGpsSpeed(12);
          }
          return nextVal;
        });
      }, 2500);
    };

    if (flowStep === 'navigate' && activePickup) {
      startTracking(activePickup);
    } else {
      setGpsSpeed(0);
      setGpsMockDistance(150);
      setCurrentLatitude(null);
      setCurrentLongitude(null);
    }

    return () => {
      isSubscribed = false;
      if (timer) clearInterval(timer);
      if (locationSubRef.current) {
        locationSubRef.current.remove();
      }

      // Stop background location updates if on native platform
      if (Platform.OS !== 'web') {
        AsyncStorage.removeItem('active_pickup_id');
        Location.hasStartedLocationUpdatesAsync(LOCATION_TRACKING_TASK_NAME)
          .then(started => {
            if (started) {
              Location.stopLocationUpdatesAsync(LOCATION_TRACKING_TASK_NAME);
            }
          })
          .catch(e => console.warn("Error stopping background location updates:", e));
      }  locationSubRef.current = null;
    };
  }, [flowStep, activePickup]);

  const loginUser = async (email: string, password: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      
      if (!json.success || !json.data) {
        throw new Error(json.message || 'Invalid email or password.');
      }
      
      const userData = json.data.user;
      const roles = userData.roles || [];
      const isCollector = roles.includes('COLLECTOR') || roles.includes('SUPER_ADMIN') || roles.includes('ADMIN');
      
      if (!isCollector) {
        throw new Error('Unauthorized: Only field collector agents can sign in here.');
      }

      const tokenData = json.data.access_token;
      setToken(tokenData);
      setUser(userData);
      setIsAuthenticated(true);

      await AsyncStorage.setItem('token', tokenData);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      
      // Load active shift & route tasks
      await checkActiveShift(tokenData);
      await fetchPickups(tokenData, userData.id);
    } catch (err: any) {
      throw err;
    }
  };

  const logoutUser = async () => {
    setIsLoading(true);
    const currentToken = token;
    
    // Clear local state immediately for instant feedback
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
    setIsOnline(false);
    setActiveShift(null);
    setFlowStep('dashboard');
    setPickups([]);
    setActivePickup(null);

    try {
      await AsyncStorage.removeItem('token');
      await AsyncStorage.removeItem('user');
    } catch (e) {
      console.warn('Failed to clear AsyncStorage:', e);
    } finally {
      setIsLoading(false);
    }

    // Call backend API in background
    if (currentToken) {
      fetch(`${API_BASE_URL}/auth/logout`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${currentToken}`,
          'Content-Type': 'application/json',
        },
      }).catch((e) => {
        console.warn('Backend logout call skipped or failed:', e);
      });
    }
  };

  const checkActiveShift = async (authToken: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/collector/shift/active`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setIsOnline(true);
        setActiveShift(json.data);
      } else {
        setIsOnline(false);
        setActiveShift(null);
      }
    } catch (err) {
      console.warn('Failed to retrieve active shift from backend:', err);
    }
  };

  const toggleOnline = async (checklistData?: any) => {
    if (!token) return;
    
    if (isOnline) {
      // End active shift E2E
      try {
        const res = await fetch(`${API_BASE_URL}/collector/shift/end`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
        const json = await res.json();
        if (json.success) {
          setIsOnline(false);
          setActiveShift(null);
          setFlowStep('dashboard');
        } else {
          throw new Error(json.message);
        }
      } catch (err) {
        console.warn('Failed to end shift E2E, falling back to local mode:', err);
        setIsOnline(false);
        setActiveShift(null);
        setFlowStep('dashboard');
      }
    } else if (checklistData) {
      if (user) {
        const now = new Date();
        if (user.license_expiry) {
          const licenseExpiry = new Date(user.license_expiry);
          if (licenseExpiry < now) {
            throw new Error("Cannot go online. Your Driving License or Insurance has expired. Please update your documents in the web portal.");
          }
        }
        if (user.insurance_expiry) {
          const insuranceExpiry = new Date(user.insurance_expiry);
          if (insuranceExpiry < now) {
            throw new Error("Cannot go online. Your Driving License or Insurance has expired. Please update your documents in the web portal.");
          }
        }
      }

      // Start shift E2E
      try {
        const res = await fetch(`${API_BASE_URL}/collector/shift`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            scale_calibrated: checklistData.scaleCalibrated,
            test_strips_qty: Number(checklistData.testStripsQty),
            containers_loaded: checklistData.containersLoaded,
            safety_gear_ok: checklistData.safetyGearOK,
            fuel_ok: checklistData.fuelOK,
            battery_ok: checklistData.batteryOK,
          }),
        });
        const json = await res.json();
        if (json.success) {
          setIsOnline(true);
          setActiveShift(json.data);
          if (user) {
            await fetchPickups(token, user.id);
          }
        } else {
          throw new Error(json.message);
        }
      } catch (err) {
        console.warn('Failed to start shift E2E, falling back to local mode:', err);
        setIsOnline(true);
        setActiveShift({
          startedAt: new Date().toISOString(),
          ...checklistData,
        });
      }
    }
  };

  const fetchPickups = async (authToken: string, currentUserId: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/pickups`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if ((json.success || json.status === 'success') && json.data) {
        const backendPickups = json.data || [];
        const mapped: PickupRequest[] = backendPickups.map((p: any) => ({
          id: p.id,
          donorName: p.donor ? `${p.donor.first_name} ${p.donor.last_name}` : 'EcoLoop Donor',
          address: p.donor?.address || 'Pickup Location Address',
          estimatedVolume: p.estimated_volume,
          actualVolume: p.actual_volume,
          oilType: p.oil_type,
          ffa: p.ffa,
          moisture: p.moisture,
          grade: p.grade,
          payoutAmount: p.payout_amount,
          scheduledSlot: new Date(p.scheduled_slot).toLocaleString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            day: '2-digit',
            month: 'short',
          }),
          latitude: p.latitude,
          longitude: p.longitude,
          status: p.status,
          phone: p.donor?.phone || '+91 99000 12345',
          discharged: p.discharged,
        }));

        setPickups(mapped);
        
        // If there's an active pickup already selected, try to find it in the new list to preserve selection
        setActivePickup((prevActive) => {
          if (prevActive) {
            const found = mapped.find((p) => p.id === prevActive.id);
            if (found) {
              return found;
            }
          }
          // Otherwise, find the most active task: EN_ROUTE or ARRIVED first, then ASSIGNED, then PENDING
          return mapped.find((p) => p.status === 'EN_ROUTE' || p.status === 'ARRIVED')
            || mapped.find((p) => p.status === 'ASSIGNED')
            || mapped.find((p) => p.status === 'PENDING')
            || null;
        });
      }
    } catch (err) {
      console.warn('Failed to fetch pickups list:', err);
    }
  };

  const fetchPickupsList = () => {
    if (token && user) {
      fetchPickups(token, user.id);
    }
  };

  const updateCollectorLocation = async (lat: number, lng: number, pickupId?: string) => {
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/collector/location`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ latitude: lat, longitude: lng, pickup_id: pickupId }),
      });
    } catch (err) {
      console.warn('Failed to update live coordinates on database:', err);
    }
  };

  const recordCollection = async (pickupId: string, form: any) => {
    if (!token || !user) return;
    try {
      const res = await fetch(`${API_BASE_URL}/pickups/${pickupId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'COMPLETED',
          actual_volume: Number(form.actualVolume),
          ffa: Number(form.ffa),
          moisture: Number(form.moisture),
          photo_scale_url: form.photoScale,
          photo_oil_url: form.photoOil,
          latitude: currentLatitude,
          longitude: currentLongitude,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchPickups(token, user.id);
      } else {
        throw new Error(json.message || 'Failed to submit collection logs.');
      }
    } catch (err) {
      console.warn('Failed to log collection logs E2E, falling back to local:', err);
      setPickups((prev) =>
        prev.map((p) =>
          p.id === pickupId
            ? {
                ...p,
                status: 'COMPLETED',
                actualVolume: Number(form.actualVolume),
                ffa: Number(form.ffa),
                moisture: Number(form.moisture),
                grade: form.ffa <= 2.0 && form.moisture <= 1.0 ? 'GRADE_A' : 'GRADE_B',
                payoutAmount: Number(form.actualVolume) * 50,
              }
            : p
        )
      );
    }
  };

  const reportIssue = async (pickupId: string, category: string, description: string) => {
    if (!token || !user || !activePickup) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collector/issues`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          pickup_request_id: pickupId,
          category,
          description,
          photo_url: 'https://images.unsplash.com/photo-1584467541268-b040f83be3fd?auto=format&fit=crop&q=80&w=400',
          latitude: activePickup.latitude,
          longitude: activePickup.longitude,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchPickups(token, user.id);
      } else {
        throw new Error(json.message || 'Failed to submit issue ticket.');
      }
    } catch (err) {
      console.warn('Failed to submit issue E2E, falling back to local:', err);
      if (category === 'Contaminated Oil' || category === 'Oil contaminated') {
        setPickups((prev) =>
          prev.map((p) => (p.id === pickupId ? { ...p, status: 'DISPUTED' } : p))
        );
        setActivePickup((prev) =>
          prev && prev.id === pickupId ? { ...prev, status: 'DISPUTED' } : prev
        );
      }
    }
  };

  const triggerSOS = () => {
    setIsSOSActive(true);
    setTimeout(() => {
      setIsSOSActive(false);
    }, 5000);
  };

  const syncLocalQueue = () => {
    if (syncQueueCount > 0) {
      setSyncQueueCount(0);
    }
  };

  const completedPickups = pickups.filter((p) => p.status === 'COMPLETED' && !p.discharged);

  const depositCollectedOil = async (tankId: string, volume: number) => {
    if (!token || !user) return;
    try {
      const res = await fetch(`${API_BASE_URL}/collector/deposit-oil`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tank_id: tankId, volume }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchPickups(token, user.id);
      } else {
        throw new Error(json.message || 'Failed to submit oil deposit.');
      }
    } catch (err) {
      console.warn('Failed to deposit oil E2E:', err);
      throw err;
    }
  };

  const fetchTanks = async (): Promise<any[]> => {
    if (!token) return [];
    try {
      const res = await fetch(`${API_BASE_URL}/collector/tanks`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const json = await res.json();
      if (json.success && json.data) {
        return json.data;
      }
      return [];
    } catch (err) {
      console.warn('Failed to fetch tanks list:', err);
      return [];
    }
  };

  const updatePickupStatus = async (pickupId: string, newStatus: string) => {
    if (!token || !user) return;
    try {
      const res = await fetch(`${API_BASE_URL}/pickups/${pickupId}/status`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: newStatus,
          latitude: currentLatitude,
          longitude: currentLongitude,
        }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchPickups(token, user.id);
      } else {
        throw new Error(json.message || `Failed to update status to ${newStatus}`);
      }
    } catch (err) {
      console.warn(`Failed to update pickup status to ${newStatus}:`, err);
      throw err;
    }
  };

  const assignPickup = async (pickupId: string) => {
    if (!token || !user) return;
    try {
      const res = await fetch(`${API_BASE_URL}/pickups/${pickupId}/assign`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ collector_id: user.id }),
      });
      const json = await res.json();
      if (json.success) {
        await fetchPickups(token, user.id);
      } else {
        throw new Error(json.message || 'Failed to accept pickup task.');
      }
    } catch (err) {
      console.warn('Failed to assign pickup:', err);
      throw err;
    }
  };

  return (
    <AppContext.Provider
      value={{
        isAuthenticated,
        user,
        token,
        isLoading,
        isOnline,
        setIsOnline,
        activeShift,
        setActiveShift,
        flowStep,
        setFlowStep,
        pickups,
        fetchPickupsList,
        activePickup,
        setActivePickup,
        completedPickups,
        syncQueueCount,
        setSyncQueueCount,
        isOfflineMode,
        setIsOfflineMode,
        gpsSpeed,
        setGpsSpeed,
        gpsMockDistance,
        setGpsMockDistance,
        collectionForm,
        setCollectionForm,
        donorRating,
        setDonorRating,
        selectedTags,
        setSelectedTags,
        triggerSOS,
        isSOSActive,
        setIsSOSActive,
        loginUser,
        logoutUser,
        toggleOnline,
        recordCollection,
        reportIssue,
        syncLocalQueue,
        updateCollectorLocation,
        updatePickupStatus,
        assignPickup,
        depositCollectedOil,
        fetchTanks,
        currentLatitude,
        currentLongitude,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
