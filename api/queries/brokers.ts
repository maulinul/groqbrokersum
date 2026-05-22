import { getDb } from "./connection";
import { tickerEntries, brokerData } from "@db/schema";
import { eq, and, desc, asc, gte, lte, sql } from "drizzle-orm";
import type { InsertTickerEntry, InsertBrokerData } from "@db/schema";

// Create a new ticker entry with broker data
export async function createTickerEntry(
  data: InsertTickerEntry & { brokers: Omit<InsertBrokerData, "entryId">[] }
) {
  const db = getDb();

  return db.transaction(async (tx) => {
    // Insert ticker entry
    const [entry] = await tx.insert(tickerEntries).values({
      ticker: data.ticker,
      entryDate: data.entryDate,
    }).$returningId();

    // Insert broker data
    if (data.brokers.length > 0) {
      await tx.insert(brokerData).values(
        data.brokers.map((broker) => ({
          ...broker,
          entryId: entry.id,
        }))
      );
    }

    return { id: entry.id };
  });
}

// Get all unique tickers
export async function getAllTickers() {
  const db = getDb();
  const results = await db
    .select({ ticker: tickerEntries.ticker })
    .from(tickerEntries)
    .groupBy(tickerEntries.ticker)
    .orderBy(asc(tickerEntries.ticker));

  return results.map((r) => r.ticker);
}

// Get ticker entries with optional date range
export async function getTickerEntries(
  ticker?: string,
  fromDate?: string,
  toDate?: string
) {
  const db = getDb();
  const conditions = [];

  if (ticker) {
    conditions.push(eq(tickerEntries.ticker, ticker));
  }
  if (fromDate) {
    conditions.push(gte(tickerEntries.entryDate, fromDate));
  }
  if (toDate) {
    conditions.push(lte(tickerEntries.entryDate, toDate));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  return db
    .select()
    .from(tickerEntries)
    .where(whereClause)
    .orderBy(desc(tickerEntries.entryDate));
}

// Get broker data for a specific entry
export async function getBrokerDataByEntryId(entryId: number) {
  const db = getDb();
  return db
    .select()
    .from(brokerData)
    .where(eq(brokerData.entryId, entryId))
    .orderBy(desc(brokerData.totalValue));
}

// Get aggregated broker data for a ticker across date range
export async function getAggregatedBrokerData(
  ticker: string,
  fromDate?: string,
  toDate?: string
) {
  const db = getDb();

  const conditions = [eq(tickerEntries.ticker, ticker)];
  if (fromDate) {
    conditions.push(gte(tickerEntries.entryDate, fromDate));
  }
  if (toDate) {
    conditions.push(lte(tickerEntries.entryDate, toDate));
  }

  const results = await db
    .select({
      brokerCode: brokerData.brokerCode,
      totalBuyLot: sql<number>`SUM(${brokerData.buyLot})`.as("total_buy_lot"),
      totalBuyValue: sql<string>`SUM(${brokerData.buyValue})`.as("total_buy_value"),
      totalBuyFreq: sql<number>`SUM(${brokerData.buyFreq})`.as("total_buy_freq"),
      totalSellLot: sql<number>`SUM(${brokerData.sellLot})`.as("total_sell_lot"),
      totalSellValue: sql<string>`SUM(${brokerData.sellValue})`.as("total_sell_value"),
      totalSellFreq: sql<number>`SUM(${brokerData.sellFreq})`.as("total_sell_freq"),
      totalNetLot: sql<number>`SUM(${brokerData.netLot})`.as("total_net_lot"),
      totalNetValue: sql<string>`SUM(${brokerData.netValue})`.as("total_net_value"),
      totalNetFreq: sql<number>`SUM(${brokerData.totalFreq})`.as("total_net_freq"),
      avgBuyPrice: sql<string>`SUM(${brokerData.buyValue}) / NULLIF(SUM(${brokerData.buyLot}), 0)`.as("avg_buy_price"),
      avgSellPrice: sql<string>`SUM(${brokerData.sellValue}) / NULLIF(SUM(${brokerData.sellLot}), 0)`.as("avg_sell_price"),
    })
    .from(brokerData)
    .innerJoin(tickerEntries, eq(brokerData.entryId, tickerEntries.id))
    .where(and(...conditions))
    .groupBy(brokerData.brokerCode)
    .orderBy(sql`SUM(${brokerData.totalValue}) DESC`);

  return results;
}

// Get entry by ticker and date
export async function getEntryByTickerAndDate(ticker: string, entryDate: string) {
  const db = getDb();
  return db
    .select()
    .from(tickerEntries)
    .where(
      and(
        eq(tickerEntries.ticker, ticker),
        eq(tickerEntries.entryDate, entryDate)
      )
    )
    .limit(1);
}

// Delete entry and its broker data
export async function deleteEntry(entryId: number) {
  const db = getDb();
  return db.transaction(async (tx) => {
    await tx.delete(brokerData).where(eq(brokerData.entryId, entryId));
    await tx.delete(tickerEntries).where(eq(tickerEntries.id, entryId));
  });
}
