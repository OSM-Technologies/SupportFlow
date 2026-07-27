import re

file_path = "/home/lobilux/.gemini/antigravity-cli/brain/e3713959-1bac-493f-b667-9210f540bc93/.system_generated/worktrees/subagent-SLA-Architect-self-9f98e1de/api/prisma/schema.prisma"
with open(file_path, "r") as f:
    content = f.read()

incident_addition = """  incidentFeedbacks IncidentFeedback[]

  slaResponseAt DateTime?
  slaResolveAt  DateTime?
  slaEscalated  Boolean @default(false)
  slaBreached   Boolean @default(false)

  parentIncidentId String?   @db.ObjectId
  parentIncident   Incident? @relation("SubTasks", fields: [parentIncidentId], references: [id], onDelete: NoAction, onUpdate: NoAction)
  subTasks         Incident[] @relation("SubTasks")

  relatedFrom IncidentRelation[] @relation("RelatedFrom")
  relatedTo   IncidentRelation[] @relation("RelatedTo")"""

content = content.replace("  incidentFeedbacks IncidentFeedback[]", incident_addition)

relation_addition = """  @@map("incident_feedback")
}

model IncidentRelation {
  id                String   @id @default(auto()) @map("_id") @db.ObjectId
  relationType      String
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  incident          Incident @relation("RelatedFrom", fields: [incidentId], references: [id])
  incidentId        String   @db.ObjectId

  relatedIncident   Incident @relation("RelatedTo", fields: [relatedIncidentId], references: [id])
  relatedIncidentId String   @db.ObjectId

  @@index([incidentId])
  @@index([relatedIncidentId])
  @@unique([incidentId, relatedIncidentId])
  @@map("incident_relations")
}"""

content = content.replace("  @@map(\"incident_feedback\")\n}", relation_addition)

with open(file_path, "w") as f:
    f.write(content)

print("Schema updated successfully.")
