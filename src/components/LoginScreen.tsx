import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Image,
} from 'react-native';
import { useApp } from '../context/AppContext';
import { Mail, KeyRound, AlertTriangle } from 'lucide-react-native';

export default function LoginScreen() {
  const { loginUser } = useApp();
  const [email, setEmail] = useState('anhar@ecoloop.com');
  const [password, setPassword] = useState('SuperPassword@2026');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Please fill in both email and password.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await loginUser(email.trim(), password);
    } catch (err: any) {
      setError(err?.message || 'Login failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          
          {/* Header branding */}
          <View style={styles.logoContainer}>
            <Image
              source={require('@/assets/images/expo-logo.png')}
              style={{ width: 110, height: 110, resizeMode: 'contain' }}
            />
            <Text style={styles.brandTitle}>EcoLoop Logistics</Text>
            <Text style={styles.brandSubtitle}>Collector Duty Portal</Text>
          </View>

          {/* Error display */}
          {error && (
            <View style={styles.errorBox}>
              <AlertTriangle color="#ef4444" size={16} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          {/* Form fields */}
          <View style={styles.form}>
            <Text style={styles.label}>Email Address</Text>
            <View style={styles.inputWrapper}>
              <Mail color="#64748b" size={16} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="collector@ecoloop.com"
                placeholderTextColor="#475569"
                keyboardType="email-address"
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <Text style={styles.label}>Security Password</Text>
            <View style={styles.inputWrapper}>
              <KeyRound color="#64748b" size={16} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••••••"
                placeholderTextColor="#475569"
                secureTextEntry
                autoCapitalize="none"
                style={styles.input}
              />
            </View>

            <TouchableOpacity
              style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Text style={styles.loginBtnText}>Sign In to Duty</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Seeding Credentials Help Card */}
          <View style={styles.helpCard}>
            <Text style={styles.helpTitle}>💡 Seeding Credentials</Text>
            <Text style={styles.helpDesc}>
              Use the default backend seed credentials to test E2E connectivity:
            </Text>
            <View style={styles.credRow}>
              <Text style={styles.credLabel}>Email:</Text>
              <Text style={styles.credVal}>anhar@ecoloop.com</Text>
            </View>
            <View style={styles.credRow}>
              <Text style={styles.credLabel}>Pass:</Text>
              <Text style={styles.credVal}>SuperPassword@2026</Text>
            </View>
          </View>

        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#090d16',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#1f2937',
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 10,
    gap: 20,
  },
  logoContainer: {
    alignItems: 'center',
    gap: 8,
  },
  logoBg: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  brandTitle: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    letterSpacing: 0.5,
    marginTop: 8,
  },
  brandSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
  },
  errorBox: {
    backgroundColor: 'rgba(239, 68, 68, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  form: {
    gap: 12,
  },
  label: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  inputWrapper: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    height: 48,
    gap: 12,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
  },
  loginBtn: {
    backgroundColor: '#10b981',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
    elevation: 2,
  },
  loginBtnDisabled: {
    backgroundColor: '#065f46',
  },
  loginBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  helpCard: {
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.15)',
    borderRadius: 14,
    padding: 14,
    gap: 6,
    marginTop: 8,
  },
  helpTitle: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: 'bold',
  },
  helpDesc: {
    color: '#64748b',
    fontSize: 11,
    lineHeight: 16,
  },
  credRow: {
    flexDirection: 'row',
    gap: 6,
  },
  credLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  credVal: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: 'bold',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
});
