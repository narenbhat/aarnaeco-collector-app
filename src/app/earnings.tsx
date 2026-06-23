import React, { useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useApp } from '../context/AppContext';
import {
  DollarSign,
  TrendingUp,
  Award,
  Zap,
  CheckCircle,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');

export default function EarningsScreen() {
  const { completedPickups, fetchPickupsList } = useApp();

  useEffect(() => {
    fetchPickupsList();
  }, []);

  const totalLitersCollected = completedPickups.reduce((acc, p) => acc + (p.actualVolume || 0), 0);
  
  // Base pay is ₹450 per completed pickup, and incentive is ₹2 per liter collected
  const basePay = completedPickups.length * 450;
  const volumeBonus = totalLitersCollected * 2;
  const totalEarned = basePay + volumeBonus;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      
      {/* Dynamic Summary Card */}
      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>TODAY'S NET STATEMENT</Text>
        <Text style={styles.summaryVal}>₹{totalEarned.toLocaleString()}</Text>
        
        <View style={styles.settlementRow}>
          <CheckCircle color="#10b981" size={14} />
          <Text style={styles.settlementText}>Direct UPI Bank Transfer Complete</Text>
        </View>
      </View>

      {/* Breakdown Grid */}
      <Text style={styles.sectionTitle}>Duty Pay Breakdown</Text>
      
      <View style={styles.breakdownGrid}>
        <View style={styles.breakdownCard}>
          <TrendingUp color="#3b82f6" size={18} />
          <Text style={styles.breakdownVal}>₹{basePay.toLocaleString()}</Text>
          <Text style={styles.breakdownLabel}>Base Duty Pay</Text>
          <Text style={styles.breakdownSub}>₹450 per completed stop</Text>
        </View>

        <View style={styles.breakdownCard}>
          <Award color="#10b981" size={18} />
          <Text style={styles.breakdownVal}>₹{volumeBonus.toLocaleString()}</Text>
          <Text style={styles.breakdownLabel}>Volume Incentive</Text>
          <Text style={styles.breakdownSub}>₹2.00 per liter collected</Text>
        </View>
      </View>

      {/* Earnings ledger transactions */}
      <Text style={styles.sectionTitle}>Duty Collection Ledger</Text>
      
      {completedPickups.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>No collection transactions logged for today yet.</Text>
        </View>
      ) : (
        completedPickups.map((p) => {
          const stopBase = 450;
          const stopIncentive = (p.actualVolume || 0) * 2;
          const stopTotal = stopBase + stopIncentive;
          
          return (
            <View key={p.id} style={styles.ledgerCard}>
              <View style={styles.ledgerHeader}>
                <Text style={styles.ledgerName}>{p.donorName}</Text>
                <Text style={styles.ledgerAmt}>+₹{stopTotal}</Text>
              </View>

              <View style={styles.ledgerFooter}>
                <Text style={styles.ledgerDetails}>
                  {p.actualVolume}L &bull; {p.grade?.replace('GRADE_', 'Grade ')}
                </Text>
                <Text style={styles.ledgerSubText}>
                  Base: ₹{stopBase} &bull; Vol: ₹{stopIncentive}
                </Text>
              </View>
            </View>
          );
        })
      )}

      {/* Weekly Incentives Scheme Info */}
      <View style={styles.incentivesInfoCard}>
        <Zap color="#eab308" size={20} />
        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>Weekly Volume Bonus Target</Text>
          <Text style={styles.infoDesc}>
            Collect over 500 Liters of Grade A oil this week to earn an additional bonus of ₹2,500!
          </Text>
        </View>
      </View>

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
  summaryCard: {
    backgroundColor: '#111827',
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
    gap: 8,
  },
  summaryLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  summaryVal: {
    color: '#ffffff',
    fontSize: 36,
    fontWeight: '900',
  },
  settlementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 20,
  },
  settlementText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold',
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  breakdownGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  breakdownCard: {
    flex: 1,
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 6,
  },
  breakdownVal: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  breakdownLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
  },
  breakdownSub: {
    color: '#64748b',
    fontSize: 9,
    lineHeight: 12,
  },
  emptyCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748b',
    fontSize: 12,
  },
  ledgerCard: {
    backgroundColor: '#111827',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 8,
  },
  ledgerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ledgerName: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: 'bold',
    flex: 1,
  },
  ledgerAmt: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: 'bold',
  },
  ledgerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 8,
  },
  ledgerDetails: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '500',
  },
  ledgerSubText: {
    color: '#64748b',
    fontSize: 10,
  },
  incentivesInfoCard: {
    backgroundColor: 'rgba(234, 179, 8, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(234, 179, 8, 0.2)',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: '#eab308',
    fontSize: 12,
    fontWeight: 'bold',
  },
  infoDesc: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
});
