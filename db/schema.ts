import {
  mysqlTable,
  serial,
  varchar,
  text,
  decimal,
  int,
  bigint,
  timestamp,
  index,
} from "drizzle-orm/mysql-core";

// Ticker entries - one row per ticker per date
export const tickerEntries = mysqlTable(
  "ticker_entries",
  {
    id: serial("id").primaryKey(),
    ticker: varchar("ticker", { length: 20 }).notNull(),
    entryDate: varchar("entry_date", { length: 10 }).notNull(), // YYYY-MM-DD format
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    tickerIdx: index("ticker_idx").on(table.ticker),
    dateIdx: index("date_idx").on(table.entryDate),
    tickerDateIdx: index("ticker_date_idx").on(table.ticker, table.entryDate),
  })
);

export type TickerEntry = typeof tickerEntries.$inferSelect;
export type InsertTickerEntry = typeof tickerEntries.$inferInsert;

// Broker data - one row per broker per ticker entry
export const brokerData = mysqlTable(
  "broker_data",
  {
    id: serial("id").primaryKey(),
    entryId: bigint("entry_id", { mode: "number", unsigned: true }).notNull(),
    brokerCode: varchar("broker_code", { length: 10 }).notNull(),

    // Buy data
    avgBuyPrice: decimal("avg_buy_price", { precision: 12, scale: 2 }).notNull().default("0"),
    buyLot: bigint("buy_lot", { mode: "number", unsigned: true }).notNull().default(0),
    buyValue: decimal("buy_value", { precision: 15, scale: 2 }).notNull().default("0"),
    buyFreq: int("buy_freq").notNull().default(0),

    // Sell data
    avgSellPrice: decimal("avg_sell_price", { precision: 12, scale: 2 }).notNull().default("0"),
    sellLot: bigint("sell_lot", { mode: "number", unsigned: true }).notNull().default(0),
    sellValue: decimal("sell_value", { precision: 15, scale: 2 }).notNull().default("0"),
    sellFreq: int("sell_freq").notNull().default(0),

    // Net data
    netLot: bigint("net_lot", { mode: "number" }).notNull().default(0),
    netValue: decimal("net_value", { precision: 15, scale: 2 }).notNull().default("0"),

    // Total data
    totalLot: bigint("total_lot", { mode: "number", unsigned: true }).notNull().default(0),
    totalValue: decimal("total_value", { precision: 15, scale: 2 }).notNull().default("0"),
    totalFreq: int("total_freq").notNull().default(0),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => ({
    entryIdx: index("entry_idx").on(table.entryId),
    brokerIdx: index("broker_idx").on(table.brokerCode),
  })
);

export type BrokerData = typeof brokerData.$inferSelect;
export type InsertBrokerData = typeof brokerData.$inferInsert;

// Settings for Groq API key
export const settings = mysqlTable("settings", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 100 }).notNull().unique(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type Setting = typeof settings.$inferSelect;
export type InsertSetting = typeof settings.$inferInsert;
