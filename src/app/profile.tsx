import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import {
  User,
  Shield,
  Truck,
  FileText,
  LogOut,
  ExternalLink,
  ChevronRight,
  CheckCircle,
} from 'lucide-react-native';
import { useApp } from '../context/AppContext';

export default function ProfileScreen() {
  const { user, logoutUser } = useApp();

  const collectorInfo = {
    name: user ? `${user.first_name} ${user.last_name}` : 'Anhar Khan',
    email: user?.email || 'anhar@ecoloop.com',
    phone: user?.phone || '+91 98450 12345',
    role: user?.roles?.includes('SUPER_ADMIN') ? 'Super Admin' : 'Logistics Field Agent',
    id: user?.id ? `COL-${user.id.substring(0, 5).toUpperCase()}` : 'COL-897-A',
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm('Are you sure you want to log out of your session?');
      if (confirmLogout) {
        logoutUser();
      }
    } else {
      Alert.alert(
        'Log Out',
        'Are you sure you want to log out of your session?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Log Out',
            style: 'destructive',
            onPress: async () => {
              await logoutUser();
            },
          },
        ]
      );
    }
  };

  const vehicleInfo = {
    model: 'Euler Hilux EV Loader',
    plate: 'KA-03-MM-1290',
    capacity: '300 Liters',
    fuel: 'Electric (Li-ion)',
    status: 'Operational',
  };

  const documents = [
    { name: 'Commercial Driving License', status: 'VERIFIED', type: 'DL' },
    { name: 'Vehicle Registration Certificate', status: 'VERIFIED', type: 'RC' },
    { name: 'Commercial Third-Party Insurance', status: 'VERIFIED', type: 'INS' },
    { name: 'Aadhar Identity KYC Verification', status: 'VERIFIED', type: 'KYC' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      
      {/* Profile Header */}
      <View style={styles.profileHeaderCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(collectorInfo.name)}</Text>
        </View>

        <Text style={styles.name}>{collectorInfo.name}</Text>
        <Text style={styles.role}>{collectorInfo.role}</Text>
        
        <View style={styles.metaRow}>
          <Text style={styles.metaText}>ID: {collectorInfo.id}</Text>
          <Text style={styles.divider}>&bull;</Text>
          <Text style={styles.metaText}>{collectorInfo.phone}</Text>
        </View>
      </View>

      {/* Vehicle details */}
      <Text style={styles.sectionTitle}>Assigned EV Vehicle</Text>
      
      <View style={styles.vehicleCard}>
        <View style={styles.cardHeader}>
          <Truck color="#10b981" size={18} />
          <Text style={styles.cardTitle}>Vehicle Details</Text>
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>{vehicleInfo.status}</Text>
          </View>
        </View>

        <View style={styles.vehicleGrid}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Vehicle Model</Text>
            <Text style={styles.gridValue}>{vehicleInfo.model}</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Registration Plate</Text>
            <Text style={styles.gridValue}>{vehicleInfo.plate}</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Tank Capacity</Text>
            <Text style={styles.gridValue}>{vehicleInfo.capacity}</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Power Source</Text>
            <Text style={styles.gridValue}>{vehicleInfo.fuel}</Text>
          </View>
        </View>
      </View>

      {/* KYC Documents */}
      <Text style={styles.sectionTitle}>Verification Documents</Text>

      <View style={styles.docsList}>
        {documents.map((doc, idx) => (
          <View key={idx} style={styles.docRow}>
            <View style={styles.docLeft}>
              <FileText color="#94a3b8" size={16} />
              <View style={styles.docInfo}>
                <Text style={styles.docName}>{doc.name}</Text>
                <Text style={styles.docType}>{doc.type} &bull; Active</Text>
              </View>
            </View>

            <View style={styles.docRight}>
              <CheckCircle color="#10b981" size={14} />
              <Text style={styles.verifiedText}>Verified</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Support & Logout Options */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
      >
        <LogOut color="#ef4444" size={18} />
        <Text style={styles.logoutText}>Log Out Session</Text>
      </TouchableOpacity>

      <Text style={styles.appVersion}>EcoLoop Logistics v1.2.0 (Stable)</Text>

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
    gap: 16,
  },
  profileHeaderCard: {
    backgroundColor: '#111827',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
    gap: 8,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  name: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  role: {
    color: '#10b981',
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  metaText: {
    color: '#64748b',
    fontSize: 11,
  },
  divider: {
    color: '#64748b',
    fontSize: 11,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  vehicleCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
  },
  statusBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.2)',
  },
  statusBadgeText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold',
  },
  vehicleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  gridItem: {
    width: '50%',
    paddingVertical: 6,
    paddingHorizontal: 4,
    gap: 2,
  },
  gridLabel: {
    color: '#64748b',
    fontSize: 9,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  gridValue: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  docsList: {
    backgroundColor: '#111827',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    overflow: 'hidden',
  },
  docRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  docLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  docInfo: {
    gap: 2,
  },
  docName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  docType: {
    color: '#64748b',
    fontSize: 10,
  },
  docRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 12,
  },
  verifiedText: {
    color: '#10b981',
    fontSize: 9,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  logoutButton: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
  },
  logoutText: {
    color: '#ef4444',
    fontSize: 13,
    fontWeight: 'bold',
  },
  appVersion: {
    color: '#64748b',
    fontSize: 10,
    textAlign: 'center',
    marginTop: 12,
  },
});
