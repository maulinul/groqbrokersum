import { relations } from "drizzle-orm";
import { tickerEntries, brokerData } from "./schema";

export const tickerEntriesRelations = relations(tickerEntries, ({ many }) => ({
  brokers: many(brokerData),
}));

export const brokerDataRelations = relations(brokerData, ({ one }) => ({
  entry: one(tickerEntries, {
    fields: [brokerData.entryId],
    references: [tickerEntries.id],
  }),
}));
