import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Switch,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useApp, PickupRequest } from '../context/AppContext';
import {
  Activity,
  Droplets,
  Clock,
  AlertTriangle,
  MapPin,
  ClipboardList,
  DollarSign,
  Play,
  ArrowRight,
  Shield,
  Zap,
  CheckCircle,
  X,
  UserCheck,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const {
    isOnline,
    activeShift,
    flowStep,
    setFlowStep,
    pickups,
    activePickup,
    completedPickups,
    syncQueueCount,
    isOfflineMode,
    setIsOfflineMode,
    gpsSpeed,
    triggerSOS,
    isSOSActive,
    syncLocalQueue,
    toggleOnline,
    reportIssue,
    updatePickupStatus,
    fetchPickupsList,
    setActivePickup,
    depositCollectedOil,
    fetchTanks,
    user,
  } = useApp();

  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [tanks, setTanks] = useState<any[]>([]);
  const [selectedTankId, setSelectedTankId] = useState<string | null>(null);
  const [isSubmittingDeposit, setIsSubmittingDeposit] = useState(false);

  useEffect(() => {
    fetchPickupsList();
  }, []);

  // Math aggregates
  const totalLitersCollected = completedPickups.reduce((acc, p) => acc + (p.actualVolume || 0), 0);
  const totalEarnedToday = completedPickups.length * 450 + totalLitersCollected * 2;
  const currentCapacityPercent = Math.min((totalLitersCollected / 300) * 100, 100);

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

  // Issue reporting modal
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [issueCategory, setIssueCategory] = useState('Wrong address');
  const [issueDescription, setIssueDescription] = useState('');

  const handleOpenDeposit = async () => {
    try {
      const fetchedTanks = await fetchTanks();
      setTanks(fetchedTanks);
      if (fetchedTanks.length > 0) {
        setSelectedTankId(fetchedTanks[0].id);
      } else {
        setSelectedTankId(null);
      }
      setIsDepositModalOpen(true);
    } catch (err) {
      Alert.alert('Error', 'Failed to retrieve warehouse tanks.');
    }
  };

  const handleDepositSubmit = async () => {
    if (!selectedTankId) {
      Alert.alert('Selection Required', 'Please select a warehouse tank.');
      return;
    }
    setIsSubmittingDeposit(true);
    try {
      await depositCollectedOil(selectedTankId, totalLitersCollected);
      Alert.alert('Success', `Successfully deposited ${totalLitersCollected}L UCO to warehouse tank.`);
      setIsDepositModalOpen(false);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit oil deposit.');
    } finally {
      setIsSubmittingDeposit(false);
    }
  };

  const handleOnlineToggle = () => {
    if (isOnline) {
      if (totalLitersCollected > 0) {
        Alert.alert(
          'Go Offline',
          `You have ${totalLitersCollected}L of undeposited oil in your vehicle tank. What would you like to do?`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Deposit Oil Now',
              onPress: handleOpenDeposit,
            },
            {
              text: 'Go Offline Anyway',
              style: 'destructive',
              onPress: async () => {
                try {
                  await toggleOnline();
                } catch (err: any) {
                  Alert.alert('Error', err.message || 'Failed to go offline.');
                }
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Go Offline',
          'Are you sure you want to end your shift and go offline?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'End Shift',
              style: 'destructive',
              onPress: async () => {
                try {
                  await toggleOnline();
                } catch (err: any) {
                  Alert.alert('Error', err.message || 'Failed to go offline.');
                }
              },
            },
          ]
        );
      }
    } else {
      setIsChecklistOpen(true);
    }
  };

  const handleStartShift = async () => {
    if (!user?.vehicle_number) {
      Alert.alert(
        'No Vehicle Assigned',
        'No vehicle registered. Please request a vehicle assignment from your zone manager before starting your shift.'
      );
      return;
    }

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

  const handleSOS = () => {
    triggerSOS();
    Alert.alert(
      '🚨 SOS Alert Active',
      'Emergency coordinates dispatched to dispatch center & nearest emergency unit.',
      [{ text: 'Dismiss' }]
    );
  };

  const handleIssueSubmit = async () => {
    if (!issueDescription.trim()) {
      Alert.alert('Required', 'Please enter a description of the issue.');
      return;
    }
    if (!activePickup) {
      Alert.alert('Error', 'No active pickup request found.');
      return;
    }
    try {
      await reportIssue(activePickup.id, issueCategory, issueDescription);
      Alert.alert(
        'Issue Reported',
        `Ticket category "${issueCategory}" has been submitted to your Zone Manager.`,
        [
          {
            text: 'OK',
            onPress: () => {
              setIsIssueModalOpen(false);
              setIssueDescription('');
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit issue ticket.');
    }
  };



  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      
      {/* Offline Sync Banner */}
      {isOfflineMode && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>
            ⚠️ Offline Mode active ({syncQueueCount} pending syncs)
          </Text>
          <TouchableOpacity
            style={styles.syncButton}
            onPress={() => {
              setIsOfflineMode(false);
              syncLocalQueue();
              Alert.alert('Synchronized', 'All offline collection logs synced to cloud server!');
            }}
          >
            <Text style={styles.syncButtonText}>Sync Online</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Speed Alert */}
      {gpsSpeed > 80 && (
        <View style={styles.speedWarning}>
          <AlertTriangle color="#ffffff" size={18} />
          <Text style={styles.speedWarningText}>
            🚨 SPEED WARNING: Please slow down! current speed is {gpsSpeed} km/h.
          </Text>
        </View>
      )}

      {/* Duty Status Bar */}
      <View style={styles.statusBarCard}>
        <View>
          <Text style={styles.dutyTitle}>Duty Operations Status</Text>
          <Text style={styles.dutySubtitle}>
            {isOnline ? '🟢 Shift Active & Online' : '🔴 Currently Off-Duty'}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.toggleButton, isOnline ? styles.toggleOffline : styles.toggleOnline]}
          onPress={handleOnlineToggle}
        >
          <Text style={styles.toggleButtonText}>{isOnline ? 'Go Offline' : 'Go Online'}</Text>
        </TouchableOpacity>
      </View>

      {/* Today's Summary statistics */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Today's Summary</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <Activity color="#3b82f6" size={20} />
          <Text style={styles.statVal}>{pickups.length}</Text>
          <Text style={styles.statLabel}>Assigned</Text>
        </View>

        <View style={styles.statCard}>
          <CheckCircle color="#10b981" size={20} />
          <Text style={styles.statVal}>{completedPickups.length}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>

        <View style={styles.statCard}>
          <Droplets color="#06b6d4" size={20} />
          <Text style={styles.statVal}>{totalLitersRecycled(totalLitersCollected)}L</Text>
          <Text style={styles.statLabel}>Collected</Text>
        </View>

        <View style={styles.statCard}>
          <DollarSign color="#eab308" size={20} />
          <Text style={styles.statVal}>₹{totalEarnedToday}</Text>
          <Text style={styles.statLabel}>Earned</Text>
        </View>
      </View>

      {/* Capacity Progress Bar */}
      <View style={styles.capacityCard}>
        <View style={styles.capacityHeader}>
          <Text style={styles.capacityTitle}>Vehicle Tank Capacity</Text>
          <Text style={styles.capacityText}>{totalLitersCollected}L / 300L (EV Scooter)</Text>
        </View>
        <View style={styles.progressBarBg}>
          <View style={[styles.progressBarFill, { width: `${currentCapacityPercent}%` }]} />
        </View>
        {totalLitersCollected > 0 && (
          <TouchableOpacity
            style={styles.depositButton}
            onPress={handleOpenDeposit}
          >
            <Text style={styles.depositButtonText}>Deposit Collected Oil</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* SOS Quick Button */}
      {isOnline && (
        <TouchableOpacity
          style={[styles.sosButton, isSOSActive && styles.sosActive]}
          onPress={handleSOS}
          activeOpacity={0.8}
        >
          <Zap color="#ffffff" size={20} />
          <Text style={styles.sosText}>{isSOSActive ? 'DISPATCHING EMERGENCY...' : 'TRIGGER EMERGENCY SOS'}</Text>
        </TouchableOpacity>
      )}

      {/* Active Task cards */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Current Assigned Tasks ({pickups.filter((p) => p.status === 'ASSIGNED' || p.status === 'EN_ROUTE' || p.status === 'ARRIVED').length})
        </Text>
      </View>

      {isOnline && pickups.filter((p) => p.status === 'ASSIGNED' || p.status === 'EN_ROUTE' || p.status === 'ARRIVED').length > 0 ? (
        pickups
          .filter((p) => p.status === 'ASSIGNED' || p.status === 'EN_ROUTE' || p.status === 'ARRIVED')
          .map((pickup) => (
            <View key={pickup.id} style={styles.taskCard}>
              <View style={styles.taskHeader}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{pickup.status}</Text>
                </View>
                <Text style={styles.slotText}>{pickup.scheduledSlot}</Text>
              </View>

              <Text style={styles.donorName}>{pickup.donorName}</Text>

              <View style={styles.infoRow}>
                <MapPin color="#94a3b8" size={14} />
                <Text style={styles.infoText}>{pickup.address}</Text>
              </View>

              <View style={styles.infoRow}>
                <Droplets color="#10b981" size={14} />
                <Text style={styles.infoText}>
                  Est. Volume: <Text style={styles.highlightText}>{pickup.estimatedVolume} Liters</Text> ({pickup.oilType})
                </Text>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.issueButton}
                  onPress={() => {
                    setActivePickup(pickup);
                    setIsIssueModalOpen(true);
                  }}
                >
                  <AlertTriangle color="#ef4444" size={14} />
                  <Text style={styles.issueButtonText}>Report Issue</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.navigateButton}
                  onPress={async () => {
                    try {
                      await updatePickupStatus(pickup.id, 'EN_ROUTE');
                      setActivePickup(pickup);
                      setFlowStep('navigate');
                      router.push('/tasks');
                    } catch (err: any) {
                      Alert.alert('Error', err.message || 'Failed to start duty.');
                    }
                  }}
                >
                  <Text style={styles.navigateButtonText}>Start Duty</Text>
                  <ArrowRight color="#ffffff" size={14} />
                </TouchableOpacity>
              </View>
            </View>
          ))
      ) : (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            {!isOnline
              ? 'Please go Online to view your active route task queue.'
              : 'All collections finished! Waiting for dispatch reassignment.'}
          </Text>
        </View>
      )}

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

              <View style={styles.vehicleField}>
                <Text style={styles.vehicleFieldLabel}>Vehicle Assignment</Text>
                <Text style={styles.vehicleFieldValue}>
                  {user?.vehicle_number ? `Assigned Vehicle: ${user.vehicle_number}` : 'No vehicle registered'}
                </Text>
              </View>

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

      {/* Deposit Oil Modal */}
      <Modal visible={isDepositModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>🛢️ Deposit Collected Oil</Text>
              <TouchableOpacity onPress={() => setIsDepositModalOpen(false)}>
                <X color="#94a3b8" size={20} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.checklistScroll}>
              <Text style={styles.checklistNotice}>
                Select the target warehouse silo or tank to discharge the collected Used Cooking Oil (UCO).
              </Text>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 12 }}>
                <Droplets color="#06b6d4" size={16} />
                <Text style={{ color: '#ffffff', fontSize: 14, fontWeight: 'bold', marginLeft: 8 }}>
                  Total to Deposit: {totalLitersCollected} Liters
                </Text>
              </View>

              <Text style={[styles.inputLabel, { marginTop: 16, marginBottom: 8 }]}>Available Warehouse Tanks</Text>
              
              {tanks.length === 0 ? (
                <Text style={{ color: '#64748b', fontSize: 12, fontStyle: 'italic', marginVertical: 10 }}>
                  No available warehouse tanks found.
                </Text>
              ) : (
                tanks.map((tank) => (
                  <TouchableOpacity
                    key={tank.id}
                    style={[
                      styles.tankItem,
                      selectedTankId === tank.id && styles.tankItemSelected
                    ]}
                    onPress={() => setSelectedTankId(tank.id)}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={styles.tankName}>{tank.name}</Text>
                      <Text style={{ color: '#06b6d4', fontWeight: 'bold', fontSize: 11 }}>
                        {tank.grade.replace('GRADE_', 'Grade ')}
                      </Text>
                    </View>
                    <Text style={styles.tankMeta}>
                      Current Load: {tank.current_volume}L / {tank.capacity}L ({(tank.current_volume / tank.capacity * 100).toFixed(0)}% full)
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>

            <TouchableOpacity 
              style={[
                styles.startShiftButton, 
                { backgroundColor: '#06b6d4' }, 
                (!selectedTankId || isSubmittingDeposit) && { opacity: 0.5 }
              ]} 
              onPress={handleDepositSubmit}
              disabled={!selectedTankId || isSubmittingDeposit}
            >
              <Text style={styles.startShiftButtonText}>
                {isSubmittingDeposit ? 'Submitting Deposit...' : 'Confirm & Submit Deposit'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Issue Reporting Modal */}
      <Modal visible={isIssueModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⚠️ Report Pickup Issue</Text>
              <TouchableOpacity onPress={() => setIsIssueModalOpen(false)}>
                <X color="#94a3b8" size={20} />
              </TouchableOpacity>
            </View>

            <View style={styles.issueForm}>
              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.categoryPicker}>
                {['Wrong address', 'Restaurant Closed', 'Oil contaminated', 'Donor Absent'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.catChip, issueCategory === cat && styles.catChipActive]}
                    onPress={() => setIssueCategory(cat)}
                  >
                    <Text style={[styles.catChipText, issueCategory === cat && styles.catChipTextActive]}>{cat}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Describe Issue</Text>
              <TextInput
                value={issueDescription}
                onChangeText={setIssueDescription}
                multiline
                numberOfLines={4}
                style={styles.textArea}
                placeholder="Details of collection issue..."
                placeholderTextColor="#64748b"
              />

              <TouchableOpacity style={styles.submitIssueButton} onPress={handleIssueSubmit}>
                <Text style={styles.submitIssueText}>Submit Issue Ticket</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

function totalLitersRecycled(liters: number) {
  return liters.toLocaleString();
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
  offlineBanner: {
    backgroundColor: '#f59e0b',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  offlineText: {
    color: '#0f172a',
    fontSize: 12,
    fontWeight: 'bold',
  },
  syncButton: {
    backgroundColor: '#0f172a',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
  },
  syncButtonText: {
    color: '#f59e0b',
    fontSize: 10,
    fontWeight: 'bold',
  },
  speedWarning: {
    backgroundColor: '#dc2626',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  speedWarningText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
    flex: 1,
  },
  statusBarCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  dutyTitle: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  dutySubtitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 4,
  },
  toggleButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  toggleOnline: {
    backgroundColor: '#10b981',
  },
  toggleOffline: {
    backgroundColor: '#ef4444',
  },
  toggleButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  sectionHeader: {
    marginBottom: 12,
    marginTop: 8,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: (width - 44) / 2,
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 8,
  },
  statVal: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  statLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  capacityCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
  },
  capacityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  capacityTitle: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  capacityText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: '#1e293b',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 4,
  },
  sosButton: {
    backgroundColor: '#b91c1c',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  sosActive: {
    backgroundColor: '#ef4444',
  },
  sosText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  taskCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 12,
    marginBottom: 10,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: '#2563eb',
    paddingVertical: 2,
    paddingHorizontal: 6,
    borderRadius: 4,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  slotText: {
    color: '#3b82f6',
    fontSize: 11,
    fontWeight: '600',
  },
  donorName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    color: '#94a3b8',
    fontSize: 12,
    flex: 1,
  },
  highlightText: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 8,
  },
  issueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flex: 1,
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  issueButtonText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: 'bold',
  },
  navigateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    flex: 1,
    backgroundColor: '#10b981',
    padding: 10,
    borderRadius: 10,
  },
  navigateButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  emptyCard: {
    backgroundColor: '#111827',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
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
  issueForm: {
    gap: 16,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  categoryPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    backgroundColor: '#1e293b',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#334155',
  },
  catChipActive: {
    backgroundColor: '#ef4444',
    borderColor: '#ef4444',
  },
  catChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  catChipTextActive: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  textArea: {
    backgroundColor: '#1e293b',
    color: '#ffffff',
    padding: 12,
    borderRadius: 10,
    textAlignVertical: 'top',
    height: 80,
    borderWidth: 1,
    borderColor: '#334155',
  },
  submitIssueButton: {
    backgroundColor: '#ef4444',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  submitIssueText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  depositButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 12,
  },
  depositButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
  },
  tankSelector: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 10,
    padding: 12,
    marginTop: 8,
  },
  tankItem: {
    backgroundColor: '#0f172a',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  tankItemSelected: {
    borderColor: '#06b6d4',
    backgroundColor: '#0c4a6e',
  },
  tankName: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  tankMeta: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 4,
  },
  vehicleField: {
    backgroundColor: '#1e293b',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  vehicleFieldLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  vehicleFieldValue: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
});
