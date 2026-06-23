import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  Alert,
  Dimensions,
  Image,
  Switch,
  Modal,
  FlatList,
  Linking,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import TasksMap from '../components/tasks-map';
import { useApp, PickupRequest } from '../context/AppContext';
import {
  MapPin,
  Clock,
  Navigation,
  AlertTriangle,
  Zap,
  Camera,
  ChevronRight,
  ChevronLeft,
  Star,
  CheckCircle,
  TrendingUp,
  Droplets,
  DollarSign,
  Activity,
  X,
  ChevronDown,
  ChevronUp,
  Search,
  Calendar,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

const getBackendUrl = () => {
  if (Platform.OS === 'web') return 'http://localhost:8080/api/v1';
  if (Platform.OS === 'android') return 'http://10.0.2.2:8080/api/v1';
  return 'http://localhost:8080/api/v1';
};
const API_BASE_URL = getBackendUrl();

export default function TasksScreen() {
  const router = useRouter();
  const {
    isOnline,
    flowStep,
    setFlowStep,
    activePickup,
    currentLatitude,
    currentLongitude,
    setActivePickup,
    pickups,
    gpsMockDistance,
    gpsSpeed,
    triggerSOS,
    isSOSActive,
    collectionForm,
    setCollectionForm,
    donorRating,
    setDonorRating,
    selectedTags,
    setSelectedTags,
    recordCollection,
    updatePickupStatus,
    fetchPickupsList,
    toggleOnline,
    assignPickup,
    token,
  } = useApp();

  useEffect(() => {
    fetchPickupsList();
  }, []);

  const [activeTab, setActiveTab] = useState<'today' | 'upcoming' | 'history'>('today');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Pre-shift Checklist state
  const [isChecklistOpen, setIsChecklistOpen] = useState(false);
  const [checklist, setChecklist] = useState({
    scaleCalibrated: false,
    testStripsQty: '10',
    containersLoaded: false,
    safetyGearOK: false,
    fuelOK: false,
    batteryOK: false,
  });

  const handleStartShift = async () => {
    if (
      !checklist.scaleCalibrated ||
      !checklist.containersLoaded ||
      !checklist.safetyGearOK ||
      !checklist.fuelOK ||
      !checklist.batteryOK
    ) {
      Alert.alert('Incomplete Checklist', 'Please verify and check all safety requirements to go online.');
      return;
    }

    try {
      await toggleOnline(checklist);
      setIsChecklistOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to go online.');
    }
  };

  const [showTestGuide, setShowTestGuide] = useState(false);
  const [countdown, setCountdown] = useState(0);

  // Timer loop for test guide strips
  useEffect(() => {
    let timer: any;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleStartCountdown = () => {
    setCountdown(30);
  };

  const triggerSOSAlert = () => {
    triggerSOS();
    Alert.alert('🚨 SOS Alert Sent', 'Emergency coordinates dispatched to dispatch center.');
  };

  // Grade Determination
  const calculateGrade = (ffa: number, moisture: number) => {
    if (ffa > 5.0 || moisture > 2.0) return { name: 'REJECT', color: '#ef4444' };
    if (ffa <= 2.0 && moisture <= 0.5) return { name: 'GRADE_A', color: '#10b981' };
    if (ffa <= 3.5 && moisture <= 1.0) return { name: 'GRADE_B', color: '#3b82f6' };
    return { name: 'GRADE_C', color: '#eab308' };
  };

  const currentGrade = calculateGrade(collectionForm.ffa, collectionForm.moisture);

  // Payout Calculation
  const getPayoutRate = (gradeName: string) => {
    switch (gradeName) {
      case 'GRADE_A': return 65;
      case 'GRADE_B': return 55;
      case 'GRADE_C': return 40;
      default: return 0;
    }
  };

  const payoutRate = getPayoutRate(currentGrade.name);
  const payoutPreview = collectionForm.actualVolume * payoutRate;

  // Directions simulator
  const getSimulatedDirection = () => {
    if (gpsMockDistance > 100) return 'Head north on Residency Rd. Proceed straight.';
    if (gpsMockDistance > 40) return 'Turn left at Ashok Nagar signal. Proceed 60m.';
    if (gpsMockDistance > 0) return 'Arriving at destination on your left.';
    return `You have arrived at ${activePickup?.donorName || 'destination'}!`;
  };

  const handleArrived = async () => {
    if (activePickup) {
      try {
        await updatePickupStatus(activePickup.id, 'ARRIVED');
        setFlowStep('log');
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to update arrival status.');
      }
    }
  };

  const openGoogleMaps = () => {
    if (!activePickup) return;
    const url = `https://www.google.com/maps/dir/?api=1&destination=${activePickup.latitude},${activePickup.longitude}&travelmode=driving`;
    Linking.openURL(url).catch((err) => {
      Alert.alert('Error', 'Could not open Google Maps navigation link.');
      console.warn(err);
    });
  };

  const handleCapturePhoto = async (type: 'scale' | 'oil') => {
    // 1. Request camera permissions
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (permissionResult.granted === false) {
      Alert.alert("Permission Required", "Camera access is needed to capture QA photos.");
      return;
    }

    // 2. Launch native camera
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (result.canceled) return;

    const uri = result.assets[0].uri;

    // 3. Upload to backend
    try {
      const formData = new FormData();
      const uriParts = uri.split('/');
      const filename = uriParts[uriParts.length - 1];
      const fileType = filename.split('.').pop() || 'jpg';

      formData.append('file', {
        uri,
        name: filename,
        type: `image/${fileType}`,
      } as any);

      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'multipart/form-data',
        },
        body: formData,
      });

      const resJson = await response.json();
      if (resJson.status === "success" && resJson.data && resJson.data.url) {
        const uploadedUrl = resJson.data.url;
        if (type === 'scale') {
          setCollectionForm({ ...collectionForm, photoScale: uploadedUrl });
          Alert.alert("Success", "Scale photo captured and uploaded successfully!");
        } else {
          setCollectionForm({ ...collectionForm, photoOil: uploadedUrl });
          Alert.alert("Success", "Oil color photo captured and uploaded successfully!");
        }
      } else {
        throw new Error(resJson.message || "Invalid upload response");
      }
    } catch (err) {
      console.warn("Upload failed:", err);
      Alert.alert("Upload Failed", "Could not upload image. Simulated photo link used instead.");
      const mockUrl = type === 'scale' 
        ? 'https://images.unsplash.com/photo-1599819811279-d5ad9cccf838?auto=format&fit=crop&q=80&w=400' 
        : 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&q=80&w=400';
      if (type === 'scale') {
        setCollectionForm({ ...collectionForm, photoScale: mockUrl });
      } else {
        setCollectionForm({ ...collectionForm, photoOil: mockUrl });
      }
    }
  };

  const handleLogSubmit = () => {
    if (collectionForm.actualVolume <= 0) {
      Alert.alert('Invalid Volume', 'Please enter a valid oil volume collected.');
      return;
    }
    setFlowStep('confirm');
  };

  const handleConfirmSubmit = () => {
    if (activePickup) {
      setFlowStep('feedback');
    }
  };

  const handleFeedbackSubmit = async () => {
    if (activePickup) {
      try {
        await recordCollection(activePickup.id, collectionForm);
        setActivePickup(null);
        setFlowStep('dashboard');
        setSelectedTags([]);
        Alert.alert('Task Completed!', 'Collection details logged and sync complete.', [
          {
            text: 'Back to Dashboard',
            onPress: () => {
              router.push('/');
            },
          },
        ]);
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to finish collection cycle.');
      }
    }
  };

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter((t) => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAcceptTask = async (pickupId: string) => {
    try {
      await assignPickup(pickupId);
      Alert.alert('Task Accepted', 'The collection task has been assigned to your route.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept task.');
    }
  };

  const handleStartTask = async (pickup: PickupRequest) => {
    try {
      await updatePickupStatus(pickup.id, 'EN_ROUTE');
      setActivePickup(pickup);
      setFlowStep('navigate');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to start navigation.');
    }
  };

  if (!isOnline) {
    return (
      <View style={styles.centered}>
        <AlertTriangle color="#ef4444" size={48} style={{ marginBottom: 12 }} />
        <Text style={styles.errorText}>Off-Duty</Text>
        <Text style={styles.errorDesc}>
          Please go Online to start your collection routing. Complete the pre-shift checklist directly below.
        </Text>
        
        <TouchableOpacity
          style={styles.onlineBtn}
          onPress={() => setIsChecklistOpen(true)}
        >
          <Text style={styles.onlineBtnText}>Start Pre-Shift Checklist</Text>
        </TouchableOpacity>

        {/* Checklist Modal */}
        <Modal visible={isChecklistOpen} animationType="slide" transparent>
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>✅ Pre-Shift Checklist</Text>
                <TouchableOpacity onPress={() => setIsChecklistOpen(false)}>
                  <X color="#94a3b8" size={20} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.checklistScroll}>
                <Text style={styles.checklistNotice}>
                  Please confirm all logistics parameters are met prior to toggling GPS location sharing.
                </Text>

                {[
                  { key: 'scaleCalibrated', label: 'Portable weight scale calibrated' },
                  { key: 'containersLoaded', label: 'Empty collections containers loaded' },
                  { key: 'safetyGearOK', label: 'Safety gloves & apron checks OK' },
                  { key: 'fuelOK', label: 'Vehicle battery/fuel checks OK' },
                  { key: 'batteryOK', label: 'Mobile phone battery above 50%' },
                ].map((item) => (
                  <View key={item.key} style={styles.checklistRow}>
                    <Text style={styles.checklistLabel}>{item.label}</Text>
                    <Switch
                      value={(checklist as any)[item.key]}
                      onValueChange={(val) => setChecklist({ ...checklist, [item.key]: val })}
                      trackColor={{ false: '#334155', true: '#10b981' }}
                    />
                  </View>
                ))}

                <View style={styles.checklistRow}>
                  <Text style={styles.checklistLabel}>FFA/moisture test strips (qty):</Text>
                  <TextInput
                    value={checklist.testStripsQty}
                    onChangeText={(val) => setChecklist({ ...checklist, testStripsQty: val })}
                    keyboardType="number-pad"
                    style={styles.stripsInput}
                    placeholder="10"
                    placeholderTextColor="#64748b"
                  />
                </View>
              </ScrollView>

              <TouchableOpacity style={styles.startShiftButton} onPress={handleStartShift}>
                <Text style={styles.startShiftButtonText}>Start Duty Shift</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </View>
    );
  }

  const todayTasks = pickups.filter(
    (p) => p.status === 'ASSIGNED' || p.status === 'ARRIVED' || p.status === 'EN_ROUTE'
  );

  const upcomingTasks = pickups.filter(
    (p) => p.status === 'PENDING'
  );

  const historyTasks = pickups.filter(
    (p) => p.status === 'COMPLETED' || p.status === 'DISPUTED'
  );

  const getFilteredList = () => {
    let list: PickupRequest[] = [];
    if (activeTab === 'today') list = todayTasks;
    else if (activeTab === 'upcoming') list = upcomingTasks;
    else if (activeTab === 'history') list = historyTasks;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (p) =>
          p.donorName.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.oilType.toLowerCase().includes(q)
      );
    }
    return list;
  };

  if (flowStep === 'dashboard') {
    const filteredList = getFilteredList();
    return (
      <View style={styles.feedContainer}>
        {/* Search Bar */}
        <View style={styles.searchWrapper}>
          <Search color="#64748b" size={16} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by donor, address, oil type..."
            placeholderTextColor="#475569"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        {/* Tab switcher */}
        <View style={styles.tabContainer}>
          {(['today', 'upcoming', 'history'] as const).map((tab) => {
            const count = tab === 'today' ? todayTasks.length : tab === 'upcoming' ? upcomingTasks.length : historyTasks.length;
            const label = tab === 'today' ? 'Today' : tab === 'upcoming' ? 'Upcoming' : 'History';
            const isActive = activeTab === tab;
            return (
              <TouchableOpacity
                key={tab}
                style={[styles.tabButton, isActive && styles.tabButtonActive]}
                onPress={() => {
                  setActiveTab(tab);
                  setExpandedTaskId(null);
                }}
              >
                <Text style={[styles.tabButtonText, isActive && styles.tabButtonTextActive]}>
                  {label} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* List of Task Cards */}
        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.feedScrollContent}
          ListEmptyComponent={
            <View style={styles.feedEmpty}>
              <Calendar color="#475569" size={40} />
              <Text style={styles.feedEmptyTitle}>No Tasks Found</Text>
              <Text style={styles.feedEmptyDesc}>
                {activeTab === 'today'
                  ? "You don't have any active pickups assigned for today."
                  : activeTab === 'upcoming'
                  ? "No pending collection requests raised in your zone coordinates."
                  : "You haven't completed or resolved any tasks today."}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const isExpanded = expandedTaskId === item.id;
            return (
              <View style={styles.feedCard}>
                <TouchableOpacity
                  style={styles.feedCardHeader}
                  activeOpacity={0.9}
                  onPress={() => setExpandedTaskId(isExpanded ? null : item.id)}
                >
                  <View style={styles.feedCardHeaderLeft}>
                    <View style={styles.feedIdRow}>
                      <Text style={styles.feedCardId}>#{item.id.substring(0, 8).toUpperCase()}</Text>
                      <View style={[styles.feedStatusBadge, item.status === 'COMPLETED' ? styles.statusCompleted : styles.statusAssigned]}>
                        <Text style={styles.feedStatusBadgeText}>{item.status}</Text>
                      </View>
                    </View>
                    <Text style={styles.feedDonorName}>{item.donorName}</Text>
                    <View style={styles.feedInfoRow}>
                      <MapPin color="#64748b" size={12} style={{ marginRight: 4 }} />
                      <Text style={styles.feedInfoText} numberOfLines={1}>{item.address}</Text>
                    </View>
                  </View>
                  <View style={styles.feedCardHeaderRight}>
                    <ChevronDown color="#64748b" size={20} style={isExpanded && { transform: [{ rotate: '180deg' }] }} />
                  </View>
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.feedCardExpand}>
                    <View style={styles.expandGrid}>
                      <View style={styles.expandGridItem}>
                        <Text style={styles.expandLabel}>Oil Type</Text>
                        <Text style={styles.expandValue}>{item.oilType}</Text>
                      </View>
                      <View style={styles.expandGridItem}>
                        <Text style={styles.expandLabel}>Est. Volume</Text>
                        <Text style={styles.expandValue}>{item.estimatedVolume} L</Text>
                      </View>
                      <View style={styles.expandGridItem}>
                        <Text style={styles.expandLabel}>Scheduled Slot</Text>
                        <Text style={styles.expandValue}>{item.scheduledSlot}</Text>
                      </View>
                      <View style={styles.expandGridItem}>
                        <Text style={styles.expandLabel}>Est. Payout</Text>
                        <Text style={[styles.expandValue, styles.expandPayoutText]}>₹{item.estimatedVolume * 65}</Text>
                      </View>
                    </View>

                    {activeTab === 'today' && (
                      <TouchableOpacity
                        style={styles.feedActionButton}
                        onPress={() => handleStartTask(item)}
                      >
                        <Navigation color="#ffffff" size={14} style={{ marginRight: 6 }} />
                        <Text style={styles.feedActionButtonText}>Start Navigation Flow</Text>
                      </TouchableOpacity>
                    )}

                    {activeTab === 'upcoming' && (
                      <TouchableOpacity
                        style={[styles.feedActionButton, styles.feedAcceptButton]}
                        onPress={() => handleAcceptTask(item.id)}
                      >
                        <CheckCircle color="#ffffff" size={14} style={{ marginRight: 6 }} />
                        <Text style={styles.feedActionButtonText}>Accept & Assign Route</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            );
          }}
        />
      </View>
    );
  }

  if (!activePickup) {
    return (
      <View style={styles.centered}>
        <CheckCircle color="#10b981" size={48} />
        <Text style={styles.successTitle}>All Cleared!</Text>
        <Text style={styles.successDesc}>
          No active pickup request assigned. You can review your completed tasks in the History tab.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      
      {/* Route Details Header */}
      <View style={styles.headerCard}>
        <Text style={styles.headerSubtitle}>ACTIVE PICKUP MISSION</Text>
        <Text style={styles.headerTitle}>{activePickup.donorName}</Text>
        <Text style={styles.headerAddress}>{activePickup.address}</Text>
      </View>

      {/* STEP 1: NAVIGATION SCREEN */}
      {flowStep === 'navigate' && (
        <View style={styles.stepContainer}>
          {/* Real Map Widget with HUD overlays */}
          <View style={styles.mapWidget}>
            <TasksMap
              currentLatitude={currentLatitude}
              currentLongitude={currentLongitude}
              destinationLatitude={activePickup.latitude}
              destinationLongitude={activePickup.longitude}
            />

            {/* Overlay metric box and routing text on top of the Map */}
            <View style={styles.mapOverlayTop}>
              <Text style={styles.mapRouteTitle}>Live GPS Navigation</Text>
              {currentLatitude !== null && currentLongitude !== null ? (
                <Text style={styles.mapCoordsText}>
                  {currentLatitude.toFixed(6)}, {currentLongitude.toFixed(6)}
                </Text>
              ) : (
                <Text style={styles.mapCoordsTextWarning}>
                  No GPS Signal...
                </Text>
              )}
            </View>

            <View style={styles.mapOverlayBottom}>
              <View style={styles.directionBoxOverlay}>
                <Navigation color="#10b981" size={14} style={styles.navIconSmall} />
                <Text style={styles.directionTextSmall}>{getSimulatedDirection()}</Text>
              </View>

              <View style={styles.metricsRowOverlay}>
                <View style={styles.metricItemOverlay}>
                  <Text style={styles.metricValOverlay}>{gpsMockDistance > 1000 ? `${(gpsMockDistance/1000).toFixed(1)}km` : `${gpsMockDistance}m`}</Text>
                  <Text style={styles.metricLabelOverlay}>Distance</Text>
                </View>
                <View style={styles.metricItemOverlay}>
                  <Text style={styles.metricValOverlay}>{gpsSpeed} km/h</Text>
                  <Text style={styles.metricLabelOverlay}>Speed</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Navigate in Google Maps Button */}
          <TouchableOpacity style={styles.googleMapsButton} onPress={openGoogleMaps}>
            <Navigation color="#ffffff" size={16} />
            <Text style={styles.googleMapsText}>NAVIGATE IN GOOGLE MAPS</Text>
          </TouchableOpacity>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.sosButton} onPress={triggerSOSAlert}>
              <Zap color="#ffffff" size={16} />
              <Text style={styles.sosText}>{isSOSActive ? 'DISPATCHING...' : 'TRIGGER SOS'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.arriveButton} onPress={handleArrived}>
              <CheckCircle color="#ffffff" size={16} />
              <Text style={styles.arriveText}>Arrived at Location</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 2: LOG COLLECTION SCREEN (QA & VOLUME LOGGING) */}
      {flowStep === 'log' && (
        <View style={styles.stepContainer}>
          <Text style={styles.subSectionTitle}>Log Collection & QA Parameters</Text>

          <View style={styles.qaCard}>
            {/* Volume Input */}
            <Text style={styles.inputLabel}>Actual Volume Collected (Liters)</Text>
            <View style={styles.inputWrapper}>
              <Droplets color="#94a3b8" size={16} />
              <TextInput
                value={String(collectionForm.actualVolume)}
                onChangeText={(val) => setCollectionForm({ ...collectionForm, actualVolume: Number(val) || 0 })}
                keyboardType="numeric"
                style={styles.textInput}
                placeholder="45"
                placeholderTextColor="#64748b"
              />
            </View>

            {/* Oil Type Button Group */}
            <Text style={styles.inputLabel}>Oil Quality Type</Text>
            <View style={styles.typeSelectorGrid}>
              {['Vegetable Oil', 'Coconut Oil', 'Mustard Oil', 'Animal Fats'].map((type) => (
                <TouchableOpacity
                  key={type}
                  style={[styles.typeChip, collectionForm.oilType === type && styles.typeChipActive]}
                  onPress={() => setCollectionForm({ ...collectionForm, oilType: type })}
                >
                  <Text style={[styles.typeChipText, collectionForm.oilType === type && styles.typeChipTextActive]}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* FFA & Moisture input */}
            <View style={styles.rowInputs}>
              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>FFA (Free Fatty Acid) %</Text>
                <TextInput
                  value={String(collectionForm.ffa)}
                  onChangeText={(val) => setCollectionForm({ ...collectionForm, ffa: Number(val) || 0 })}
                  keyboardType="numeric"
                  style={styles.numericInput}
                  placeholder="1.2"
                  placeholderTextColor="#64748b"
                />
              </View>

              <View style={styles.halfInput}>
                <Text style={styles.inputLabel}>Moisture Content %</Text>
                <TextInput
                  value={String(collectionForm.moisture)}
                  onChangeText={(val) => setCollectionForm({ ...collectionForm, moisture: Number(val) || 0 })}
                  keyboardType="numeric"
                  style={styles.numericInput}
                  placeholder="0.2"
                  placeholderTextColor="#64748b"
                />
              </View>
            </View>

            {/* QA TEST GUIDE ACCORDION */}
            <TouchableOpacity
              style={styles.guideHeader}
              onPress={() => setShowTestGuide(!showTestGuide)}
            >
              <Text style={styles.guideTitle}>📖 FFA & Moisture Strip Guide</Text>
              <Text style={styles.guideToggle}>{showTestGuide ? 'Hide' : 'Show'}</Text>
            </TouchableOpacity>

            {showTestGuide && (
              <View style={styles.guideBox}>
                <Text style={styles.guideStep}>1. Dip the chemical strip into the oil container sample for 2 seconds.</Text>
                <Text style={styles.guideStep}>2. Remove and wait exactly 30 seconds for reaction color changes.</Text>
                <Text style={styles.guideStep}>3. Compare the color against the reference chart to read FFA% & Moisture% levels.</Text>

                <TouchableOpacity
                  style={[styles.timerButton, countdown > 0 && styles.timerButtonActive]}
                  onPress={handleStartCountdown}
                  disabled={countdown > 0}
                >
                  <Clock color="#ffffff" size={16} />
                  <Text style={styles.timerText}>
                    {countdown > 0 ? `Reading Color in ${countdown}s...` : 'Start 30s Strip Timer'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Payout & Grade Preview widget */}
            <View style={styles.previewCard}>
              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>QA GRADE DETERMINED</Text>
                <View style={[styles.gradeBadge, { backgroundColor: `${currentGrade.color}20`, borderColor: currentGrade.color }]}>
                  <Text style={[styles.gradeText, { color: currentGrade.color }]}>{currentGrade.name}</Text>
                </View>
              </View>

              <View style={styles.previewRow}>
                <Text style={styles.previewLabel}>ESTIMATED PAYOUT RATE</Text>
                <Text style={styles.previewVal}>₹{payoutRate} / Liter</Text>
              </View>

              <View style={[styles.previewRow, styles.totalRow]}>
                <Text style={styles.totalLabel}>TOTAL ESTIMATED PAYOUT</Text>
                <Text style={styles.totalVal}>₹{payoutPreview.toLocaleString()}</Text>
              </View>
            </View>

            {/* Photo upload simulator */}
            <Text style={styles.inputLabel}>Required QA Photos Upload</Text>
            <View style={styles.photoUploadRow}>
              <TouchableOpacity 
                style={[styles.photoBtn, collectionForm.photoScale ? styles.photoBtnSuccess : null]} 
                onPress={() => handleCapturePhoto('scale')}
              >
                <Camera color={collectionForm.photoScale ? "#ffffff" : "#10b981"} size={18} />
                <Text style={[styles.photoBtnText, collectionForm.photoScale ? styles.photoBtnTextSuccess : null]}>
                  {collectionForm.photoScale ? "Scale Uploaded" : "Scale Weight"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={[styles.photoBtn, collectionForm.photoOil ? styles.photoBtnSuccess : null]} 
                onPress={() => handleCapturePhoto('oil')}
              >
                <Camera color={collectionForm.photoOil ? "#ffffff" : "#10b981"} size={18} />
                <Text style={[styles.photoBtnText, collectionForm.photoOil ? styles.photoBtnTextSuccess : null]}>
                  {collectionForm.photoOil ? "Oil Uploaded" : "Oil Sample Color"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleLogSubmit}>
            <Text style={styles.primaryBtnText}>Proceed to Confirmation</Text>
            <ChevronRight color="#ffffff" size={18} />
          </TouchableOpacity>
        </View>
      )}

      {/* STEP 3: CONFIRMATION DETAILS */}
      {flowStep === 'confirm' && (
        <View style={styles.stepContainer}>
          <Text style={styles.subSectionTitle}>Confirm Receipt Details</Text>

          <View style={styles.confirmCard}>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Restaurant Name</Text>
              <Text style={styles.confirmValue}>{activePickup.donorName}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Total Volume</Text>
              <Text style={styles.confirmValue}>{collectionForm.actualVolume} Liters</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>Quality Grade</Text>
              <Text style={[styles.confirmValue, { color: currentGrade.color }]}>{currentGrade.name}</Text>
            </View>
            <View style={styles.confirmRow}>
              <Text style={styles.confirmLabel}>FFA / Moisture %</Text>
              <Text style={styles.confirmValue}>{collectionForm.ffa}% / {collectionForm.moisture}%</Text>
            </View>
            <View style={[styles.confirmRow, styles.confirmTotalRow]}>
              <Text style={styles.confirmTotalLabel}>UPI Payout Amount</Text>
              <Text style={styles.confirmTotalValue}>₹{payoutPreview.toLocaleString()}</Text>
            </View>
          </View>

          <View style={styles.buttonGroup}>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => setFlowStep('log')}>
              <ChevronLeft color="#94a3b8" size={16} />
              <Text style={styles.secondaryBtnText}>Back to Logs</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleConfirmSubmit}>
              <Text style={styles.primaryBtnText}>Confirm collection</Text>
              <CheckCircle color="#ffffff" size={16} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 4: CUSTOMER FEEDBACK & STARS RATING */}
      {flowStep === 'feedback' && (
        <View style={styles.stepContainer}>
          <Text style={styles.subSectionTitle}>Donor Partnership Feedback</Text>

          <View style={styles.feedbackCard}>
            <Text style={styles.feedbackNotice}>
              Rate the donor location to complete the pickup process.
            </Text>

            {/* Stars Row */}
            <View style={styles.starsRow}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity key={star} onPress={() => setDonorRating(star)}>
                  <Star
                    color={star <= donorRating ? '#fbbf24' : '#475569'}
                    fill={star <= donorRating ? '#fbbf24' : 'transparent'}
                    size={32}
                    style={styles.starIcon}
                  />
                </TouchableOpacity>
              ))}
            </View>

            {/* Feedback Tags */}
            <Text style={styles.inputLabel}>Add Tags for cooperation</Text>
            <View style={styles.tagsGrid}>
              {[
                'Accurate volume',
                'Clean grease space',
                'Cooperative staff',
                'Easy access',
                'Tidy containers',
                'Accurate location',
              ].map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <TouchableOpacity
                    key={tag}
                    style={[styles.tagChip, isSelected && styles.tagChipActive]}
                    onPress={() => toggleTag(tag)}
                  >
                    <Text style={[styles.tagChipText, isSelected && styles.tagChipTextActive]}>
                      {tag}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <TouchableOpacity style={styles.successBtn} onPress={handleFeedbackSubmit}>
            <Text style={styles.successBtnText}>Finish Collection Cycle</Text>
            <CheckCircle color="#ffffff" size={18} />
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: '#090d16',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    minHeight: 500,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  errorDesc: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
  successTitle: {
    color: '#10b981',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  successDesc: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  headerCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  headerSubtitle: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 6,
  },
  headerAddress: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 16,
  },
  stepContainer: {
    gap: 16,
  },
  subSectionTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  mapWidget: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 16,
    height: 220,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  mapGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(16, 185, 129, 0.04)',
  },
  mapRouteTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  directionBox: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginTop: 12,
  },
  navIcon: {
    marginRight: 10,
  },
  directionText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    flex: 1,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 12,
    marginTop: 12,
  },
  metricItem: {
    alignItems: 'center',
  },
  metricVal: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: 'bold',
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 10,
    marginTop: 2,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  googleMapsButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    marginVertical: 10,
  },
  googleMapsText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  sosButton: {
    flex: 1,
    backgroundColor: '#b91c1c',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
  },
  sosText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  arriveButton: {
    flex: 2,
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
  },
  arriveText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  qaCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 14,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  inputWrapper: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
  },
  textInput: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  typeSelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeChip: {
    backgroundColor: '#1e293b',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  typeChipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  typeChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  typeChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
    gap: 6,
  },
  numericInput: {
    backgroundColor: '#0f172a',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    paddingHorizontal: 12,
    height: 44,
    textAlign: 'center',
  },
  guideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 10,
    marginTop: 4,
  },
  guideTitle: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  guideToggle: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: 'bold',
  },
  guideBox: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    gap: 10,
  },
  guideStep: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
  },
  timerButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 10,
    borderRadius: 8,
    marginTop: 4,
  },
  timerButtonActive: {
    backgroundColor: '#1e3a8a',
  },
  timerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  previewCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    padding: 14,
    gap: 10,
    marginTop: 6,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: 'bold',
  },
  previewVal: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  gradeBadge: {
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
    borderWidth: 1,
  },
  gradeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  totalRow: {
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  totalVal: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: 'bold',
  },
  photoUploadRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    backgroundColor: '#0f172a',
  },
  photoBtnText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  photoBtnSuccess: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  photoBtnTextSuccess: {
    color: '#ffffff',
  },
  primaryBtn: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  primaryBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  confirmCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 12,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  confirmLabel: {
    color: '#94a3b8',
    fontSize: 12,
  },
  confirmValue: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  confirmTotalRow: {
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 12,
    marginTop: 6,
  },
  confirmTotalLabel: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  confirmTotalValue: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonGroup: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 14,
  },
  secondaryBtnText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: 'bold',
  },
  feedbackCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 14,
  },
  feedbackNotice: {
    color: '#ffffff',
    fontSize: 13,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginVertical: 10,
  },
  starIcon: {
    marginHorizontal: 6,
  },
  tagsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  tagChip: {
    backgroundColor: '#1e293b',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  tagChipActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  tagChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  tagChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  successBtn: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  successBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  onlineBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    marginTop: 16,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  onlineBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#0f172a',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  checklistScroll: {
    maxHeight: 320,
  },
  checklistNotice: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  checklistRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  checklistLabel: {
    color: '#ffffff',
    fontSize: 13,
    flex: 1,
  },
  stripsInput: {
    backgroundColor: '#1e293b',
    color: '#ffffff',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 6,
    width: 60,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  startShiftButton: {
    backgroundColor: '#10b981',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
  },
  startShiftButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },

  // ── Task Feed Styles ────────────────────────────────────────────────
  feedContainer: {
    flex: 1,
    backgroundColor: '#0a0f1e',
    paddingTop: 8,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111827',
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#e2e8f0',
    fontSize: 13,
    paddingVertical: 10,
  },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#111827',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  tabButtonActive: {
    backgroundColor: '#10b981',
    borderColor: '#10b981',
  },
  tabButtonText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  tabButtonTextActive: {
    color: '#ffffff',
  },

  // Feed list
  feedScrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 100,
  },
  feedEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  feedEmptyTitle: {
    color: '#e2e8f0',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
  },
  feedEmptyDesc: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 40,
    lineHeight: 18,
  },

  // Task Card
  feedCard: {
    backgroundColor: '#111827',
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    overflow: 'hidden',
  },
  feedCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  feedCardHeaderLeft: {
    flex: 1,
    marginRight: 8,
  },
  feedCardHeaderRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  feedIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  feedCardId: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    fontFamily: 'monospace',
  },
  feedStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  feedStatusBadgeText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  statusCompleted: {
    backgroundColor: 'rgba(16, 185, 129, 0.25)',
  },
  statusAssigned: {
    backgroundColor: 'rgba(59, 130, 246, 0.25)',
  },
  feedDonorName: {
    color: '#e2e8f0',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  feedInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  feedInfoText: {
    color: '#64748b',
    fontSize: 12,
    flex: 1,
  },

  // Expanded card
  feedCardExpand: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    backgroundColor: '#0d1321',
  },
  expandGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 12,
  },
  expandGridItem: {
    width: '47%',
    backgroundColor: '#111827',
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  expandLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  expandValue: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '700',
  },
  expandPayoutText: {
    color: '#10b981',
  },

  // Action buttons
  feedActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 11,
    borderRadius: 10,
  },
  feedAcceptButton: {
    backgroundColor: '#10b981',
  },
  feedActionButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },

  // Live GPS Map HUD styles
  mapOverlayTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  mapCoordsText: {
    color: '#3b82f6',
    fontSize: 9,
    marginTop: 2,
    fontWeight: 'bold',
  },
  mapCoordsTextWarning: {
    color: '#ef4444',
    fontSize: 9,
    marginTop: 2,
    fontWeight: 'bold',
  },
  mapOverlayBottom: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  directionBoxOverlay: {
    flex: 1.2,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    height: 48,
  },
  metricsRowOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    justifyContent: 'space-around',
    height: 48,
    alignItems: 'center',
  },
  metricItemOverlay: {
    alignItems: 'center',
  },
  metricValOverlay: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  metricLabelOverlay: {
    color: '#94a3b8',
    fontSize: 9,
    marginTop: 1,
  },
  navIconSmall: {
    marginRight: 6,
  },
  directionTextSmall: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    flex: 1,
  },
});
