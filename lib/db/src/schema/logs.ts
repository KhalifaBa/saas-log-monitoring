import { pgTable, serial, integer, text, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { servicesTable } from "./services";

export const logLevelEnum = ["error", "warn", "info", "debug"] as const;
export type LogLevel = (typeof logLevelEnum)[number];

export const logsTable = pgTable(
  "logs",
  {
    id: serial("id").primaryKey(),
    serviceId: integer("service_id")
      .notNull()
      .references(() => servicesTable.id, { onDelete: "cascade" }),
    level: text("level").notNull().$type<LogLevel>(),
    message: text("message").notNull(),
    timestamp: timestamp("timestamp").defaultNow().notNull(),
    traceId: text("trace_id"),
    metadata: jsonb("metadata"),
  },
  (table) => [
    index("logs_service_id_idx").on(table.serviceId),
    index("logs_level_idx").on(table.level),
    index("logs_timestamp_idx").on(table.timestamp),
  ],
);

export const insertLogSchema = createInsertSchema(logsTable).omit({
  id: true,
  timestamp: true,
});

export type InsertLog = z.infer<typeof insertLogSchema>;
export type Log = typeof logsTable.$inferSelect;
