import api from '../API/Api';
import { AlertPage, AlertQuery, TaskAlert } from '../Types/Alert';

export const ALERT_READER_ROLES = [
  'OWNER',
  'ADMIN_ORGANIZATION',
  'CHEF_PROJET',
  'CONDUCTEUR_TRAVAUX',
  'COLLABORATEUR',
];

export const ALERT_MANAGER_ROLES = [
  'OWNER',
  'ADMIN_ORGANIZATION',
  'CHEF_PROJET',
  'CONDUCTEUR_TRAVAUX',
];

const alertService = {
  list: async (query: AlertQuery): Promise<AlertPage> => {
    const response = await api.get<AlertPage>('/planning/alerts', { params: query });
    return response.data;
  },

  countUnread: async (siteId: string): Promise<number> => {
    const response = await api.get<AlertPage>('/planning/alerts', {
      params: { siteId, isRead: false, pageSize: 1 },
    });
    return response.data.total;
  },

  markAsRead: async (alertId: string): Promise<TaskAlert> => {
    const response = await api.patch<TaskAlert>(`/planning/alerts/${alertId}/read`);
    return response.data;
  },

  markAllAsRead: async (siteId: string): Promise<number> => {
    const response = await api.patch<{ updated: number }>('/planning/alerts/read-all', null, {
      params: { siteId },
    });
    return response.data.updated;
  },
};

export default alertService;
