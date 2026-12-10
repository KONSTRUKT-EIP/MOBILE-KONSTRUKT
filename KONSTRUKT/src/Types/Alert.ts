export type AlertType = 'RETARD' | 'SECURITE' | 'QUALITE' | 'BUDGET' | 'AUTRE';

export type AlertSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface TaskAlert {
  id: string;
  taskId: string;
  type: AlertType;
  severity: AlertSeverity;
  message: string;
  isRead: boolean;
  createdAt: string;
  task: {
    id: string;
    name: string;
    siteZone: { id: string; name: string; siteId: string } | null;
  };
}

export interface AlertPage {
  data: TaskAlert[];
  total: number;
  page: number;
  pageSize: number;
}

export interface AlertQuery {
  siteId: string;
  isRead?: boolean;
  page?: number;
  pageSize?: number;
}
