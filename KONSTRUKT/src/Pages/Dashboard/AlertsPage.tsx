import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '../../Navigation/TabNavigator';
import { useSession } from '../../Context/SessionContext';
import alertService, { ALERT_MANAGER_ROLES } from '../../Services/alertService';
import { AlertSeverity, AlertType, TaskAlert } from '../../Types/Alert';

type Props = NativeStackScreenProps<DashboardStackParamList, 'Alerts'>;

type Filter = 'unread' | 'all';

const PAGE_SIZE = 20;

const TYPE_LABELS: Record<AlertType, string> = {
  RETARD: 'Retard',
  SECURITE: 'Sécurité',
  QUALITE: 'Qualité',
  BUDGET: 'Budget',
  AUTRE: 'Autre',
};

const SEVERITY_STYLES: Record<AlertSeverity, { label: string; color: string; background: string }> = {
  LOW: { label: 'Faible', color: '#2563eb', background: '#dbeafe' },
  MEDIUM: { label: 'Moyenne', color: '#b45309', background: '#fef3c7' },
  HIGH: { label: 'Élevée', color: '#c2410c', background: '#ffedd5' },
  CRITICAL: { label: 'Critique', color: '#b91c1c', background: '#fee2e2' },
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });

const AlertsPage: React.FC<Props> = ({ route, navigation }) => {
  const { chantierName, siteId } = route.params;
  const { sites } = useSession();
  const role = sites.find(site => site.id === siteId)?.membershipRole ?? '';
  const canManage = ALERT_MANAGER_ROLES.includes(role);

  const [filter, setFilter] = useState<Filter>('unread');
  const [alerts, setAlerts] = useState<TaskAlert[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  const fetchPage = useCallback(
    async (pageToLoad: number) =>
      alertService.list({
        siteId,
        isRead: filter === 'unread' ? false : undefined,
        page: pageToLoad,
        pageSize: PAGE_SIZE,
      }),
    [siteId, filter]
  );

  const reload = useCallback(async () => {
    setError('');
    try {
      const result = await fetchPage(1);
      setAlerts(result.data);
      setTotal(result.total);
      setPage(1);
    } catch (err) {
      console.error('Erreur chargement alertes:', err);
      setError('Impossible de charger les alertes.');
    }
  }, [fetchPage]);

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [reload]);

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (loadingMore || alerts.length >= total) return;
    setLoadingMore(true);
    try {
      const result = await fetchPage(page + 1);
      setAlerts(current => [...current, ...result.data]);
      setTotal(result.total);
      setPage(page + 1);
    } catch (err) {
      console.error('Erreur chargement alertes:', err);
      setError('Impossible de charger plus d’alertes.');
    } finally {
      setLoadingMore(false);
    }
  };

  const markAsRead = async (alert: TaskAlert) => {
    try {
      await alertService.markAsRead(alert.id);
      setAlerts(current => current.map(item => (item.id === alert.id ? { ...item, isRead: true } : item)));
    } catch (err) {
      console.error('Erreur lecture alerte:', err);
      setError('Impossible de marquer l’alerte comme lue.');
    }
  };

  const markAllAsRead = async () => {
    try {
      await alertService.markAllAsRead(siteId);
      await reload();
    } catch (err) {
      console.error('Erreur lecture alertes:', err);
      setError('Impossible de marquer les alertes comme lues.');
    }
  };

  const hasUnread = alerts.some(alert => !alert.isRead);

  const renderAlert = ({ item }: { item: TaskAlert }) => {
    const severity = SEVERITY_STYLES[item.severity];
    return (
      <View style={[styles.alertCard, item.isRead && styles.alertCardRead]}>
        <View style={styles.alertHeader}>
          <View style={[styles.badge, { backgroundColor: severity.background }]}>
            <Text style={[styles.badgeText, { color: severity.color }]}>{severity.label}</Text>
          </View>
          <Text style={styles.alertType}>{TYPE_LABELS[item.type]}</Text>
          <Text style={styles.alertDate}>{formatDate(item.createdAt)}</Text>
        </View>
        <Text style={styles.alertMessage}>{item.message}</Text>
        <Text style={styles.alertTask}>
          {item.task.name}
          {item.task.siteZone ? ` · ${item.task.siteZone.name}` : ''}
        </Text>
        {canManage && !item.isRead && (
          <TouchableOpacity style={styles.readButton} onPress={() => markAsRead(item)}>
            <MaterialCommunityIcons name="check" size={16} color="#c2410c" />
            <Text style={styles.readButtonText}>Marquer comme lue</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialCommunityIcons name="chevron-left" size={32} color="#c2410c" />
        </TouchableOpacity>
        <View style={styles.headerText}>
          <Text style={styles.title}>Alertes</Text>
          <Text style={styles.subtitle}>{chantierName}</Text>
        </View>
      </View>

      <View style={styles.toolbar}>
        <View style={styles.filters}>
          {(['unread', 'all'] as Filter[]).map(value => (
            <TouchableOpacity
              key={value}
              style={[styles.filterButton, filter === value && styles.filterButtonActive]}
              onPress={() => setFilter(value)}
            >
              <Text style={[styles.filterText, filter === value && styles.filterTextActive]}>
                {value === 'unread' ? 'Non lues' : 'Toutes'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {canManage && hasUnread && (
          <TouchableOpacity onPress={markAllAsRead}>
            <Text style={styles.markAllText}>Tout marquer comme lu</Text>
          </TouchableOpacity>
        )}
      </View>

      {error !== '' && <Text style={styles.error}>{error}</Text>}

      {loading ? (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color="#c2410c" />
        </View>
      ) : (
        <FlatList
          data={alerts}
          keyExtractor={item => item.id}
          renderItem={renderAlert}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons name="bell-check-outline" size={40} color="#9ca3af" />
              <Text style={styles.emptyText}>
                {filter === 'unread' ? 'Aucune alerte non lue' : 'Aucune alerte sur ce chantier'}
              </Text>
            </View>
          }
          ListFooterComponent={
            alerts.length < total ? (
              <TouchableOpacity style={styles.moreButton} onPress={loadMore} disabled={loadingMore}>
                {loadingMore ? (
                  <ActivityIndicator color="#c2410c" />
                ) : (
                  <Text style={styles.moreButtonText}>Charger plus</Text>
                )}
              </TouchableOpacity>
            ) : null
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f3f4f6' },
  loader: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, marginBottom: 12 },
  backButton: { marginRight: 10, marginLeft: -10 },
  headerText: { flex: 1 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#111827' },
  subtitle: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  toolbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 12 },
  filters: { flexDirection: 'row', backgroundColor: '#e5e7eb', borderRadius: 10, padding: 3 },
  filterButton: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 8 },
  filterButtonActive: { backgroundColor: '#ffffff' },
  filterText: { fontSize: 13, color: '#6b7280', fontWeight: '600' },
  filterTextActive: { color: '#111827' },
  markAllText: { fontSize: 13, color: '#c2410c', fontWeight: '600' },
  error: { color: '#b91c1c', paddingHorizontal: 20, marginBottom: 8 },
  list: { paddingHorizontal: 20, paddingBottom: 110 },
  alertCard: { backgroundColor: '#ffffff', borderRadius: 16, padding: 16, marginBottom: 10, borderWidth: 1, borderColor: '#f3f4f6', elevation: 2 },
  alertCardRead: { opacity: 0.6 },
  alertHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  badge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 2, marginRight: 8 },
  badgeText: { fontSize: 11, fontWeight: 'bold' },
  alertType: { fontSize: 13, fontWeight: '600', color: '#374151', flex: 1 },
  alertDate: { fontSize: 11, color: '#9ca3af' },
  alertMessage: { fontSize: 14, color: '#111827', marginBottom: 6 },
  alertTask: { fontSize: 12, color: '#6b7280' },
  readButton: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', marginTop: 10 },
  readButtonText: { fontSize: 13, color: '#c2410c', fontWeight: '600', marginLeft: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 14, color: '#6b7280', marginTop: 10 },
  moreButton: { alignItems: 'center', paddingVertical: 14 },
  moreButtonText: { fontSize: 14, color: '#c2410c', fontWeight: '600' },
});

export default AlertsPage;
