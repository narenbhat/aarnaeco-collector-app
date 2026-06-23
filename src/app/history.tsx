import React, { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useApp, PickupRequest } from '../context/AppContext';
import {
  ClipboardList,
  Droplets,
  Calendar,
  DollarSign,
  TrendingUp,
  Image as ImageIcon,
} from 'lucide-react-native';

export default function HistoryScreen() {
  const { completedPickups, fetchPickupsList } = useApp();

  useEffect(() => {
    fetchPickupsList();
  }, []);

  const getGradeColor = (grade?: string) => {
    switch (grade) {
      case 'GRADE_A': return '#10b981';
      case 'GRADE_B': return '#3b82f6';
      case 'GRADE_C': return '#eab308';
      default: return '#ef4444';
    }
  };

  const renderHistoryItem = ({ item }: { item: PickupRequest }) => {
    const gradeColor = getGradeColor(item.grade);
    
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.donorName}>{item.donorName}</Text>
          <View style={[styles.gradeBadge, { backgroundColor: `${gradeColor}20`, borderColor: gradeColor }]}>
            <Text style={[styles.gradeText, { color: gradeColor }]}>
              {item.grade?.replace('GRADE_', '')}
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Calendar color="#64748b" size={14} />
          <Text style={styles.detailText}>{item.scheduledSlot}</Text>
        </View>

        <View style={styles.gridDetails}>
          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Volume Collected</Text>
            <Text style={styles.gridValue}>{item.actualVolume} L</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Oil Type</Text>
            <Text style={styles.gridValue}>{item.oilType}</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>FFA / Moisture</Text>
            <Text style={styles.gridValue}>{item.ffa}% / {item.moisture}%</Text>
          </View>

          <View style={styles.gridItem}>
            <Text style={styles.gridLabel}>Total Payout</Text>
            <Text style={[styles.gridValue, styles.payoutText]}>₹{item.payoutAmount?.toLocaleString()}</Text>
          </View>
        </View>

        {/* View Photos buttons */}
        <View style={styles.photoRow}>
          <TouchableOpacity
            style={styles.photoBtn}
            onPress={() => Alert.alert('QA Photos', 'Opening verification photo of weight scale...')}
          >
            <ImageIcon color="#94a3b8" size={14} />
            <Text style={styles.photoBtnText}>Scale Photo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.photoBtn}
            onPress={() => Alert.alert('QA Photos', 'Opening verification photo of oil color...')}
          >
            <ImageIcon color="#94a3b8" size={14} />
            <Text style={styles.photoBtnText}>Oil sample Photo</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {completedPickups.length === 0 ? (
        <View style={styles.emptyContainer}>
          <ClipboardList color="#475569" size={48} />
          <Text style={styles.emptyTitle}>No Collections Logged</Text>
          <Text style={styles.emptyDesc}>
            Your completed collection missions will be archived here with detailed quality grade logs.
          </Text>
        </View>
      ) : (
        <FlatList
          data={completedPickups}
          keyExtractor={(item) => item.id}
          renderItem={renderHistoryItem}
          contentContainerStyle={styles.listContent}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDesc: {
    color: '#64748b',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 260,
  },
  card: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    marginBottom: 16,
    gap: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  donorName: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
    flex: 1,
  },
  gradeBadge: {
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  gradeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    color: '#64748b',
    fontSize: 12,
  },
  gridDetails: {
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
  payoutText: {
    color: '#10b981',
    fontWeight: 'bold',
  },
  photoRow: {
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
    backgroundColor: '#1e293b',
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  photoBtnText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
});
