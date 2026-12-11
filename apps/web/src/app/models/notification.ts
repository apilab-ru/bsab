export interface NotificationLinkParam {
   url: string;
   label: string;
}

export interface NotificationParam {
   type: 'success' | 'info' | 'warning' | 'error';
   message: string;
   autoHideDuration?: number;
   link?: NotificationLinkParam;
}

export interface Notification extends NotificationParam {
   id: number;
}
