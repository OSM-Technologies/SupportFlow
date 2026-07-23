import { registerEnumType } from '@nestjs/graphql';

export enum IncidentStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  RESOLVED = 'RESOLVED',
  CLOSED = 'CLOSED',
}

export enum IncidentPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  CRITICAL = 'CRITICAL',
}

registerEnumType(IncidentStatus, {
  name: 'IncidentStatus',
  description: 'Incident statuses',
});

registerEnumType(IncidentPriority, {
  name: 'IncidentPriority',
  description: 'Incident priorities',
});
