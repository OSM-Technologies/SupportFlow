import { PubSub } from 'graphql-subscriptions';

const pubsub = new PubSub();

export const NOTIFICATION_RECEIVED = 'NOTIFICATION_RECEIVED';
export const COMMENT_ADDED = 'COMMENT_ADDED';
export const INCIDENT_UPDATED = 'INCIDENT_UPDATED';

export function publishNotification(notification: { id: string; type: string; title: string; message: string; read: boolean; createdAt: Date }) {
  pubsub.publish(NOTIFICATION_RECEIVED, { notificationReceived: notification }).catch(() => {});
}

export function publishComment(comment: { id: string; content: string; authorId: string; incidentId: string }) {
  pubsub.publish(COMMENT_ADDED, { commentAdded: comment, incidentId: comment.incidentId }).catch(() => {});
}

export function publishIncidentUpdate(incident: { id: string; statusId: string }) {
  pubsub.publish(INCIDENT_UPDATED, { incidentUpdated: incident }).catch(() => {});
}

export { pubsub };
