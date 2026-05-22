import { z } from "zod";
import { createRouter, publicQuery } from "./middleware";
import {
  createTickerEntry,
  getAllTickers,
  getTickerEntries,
  getBrokerDataByEntryId,
  getAggregatedBrokerData,
  getEntryByTickerAndDate,
  deleteEntry,
} from "./queries/brokers";

export const brokerRouter = createRouter({
  // Create a new entry with broker data
  create: publicQuery
    .input(
      z.object({
        ticker: z.string().min(1).max(20).toUpperCase(),
        entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        brokers: z.array(
          z.object({
            brokerCode: z.string().min(1).max(10),
            avgBuyPrice: z.string().or(z.number()).default("0"),
            buyLot: z.number().int().min(0).default(0),
            buyValue: z.string().or(z.number()).default("0"),
            buyFreq: z.number().int().min(0).default(0),
            avgSellPrice: z.string().or(z.number()).default("0"),
            sellLot: z.number().int().min(0).default(0),
            sellValue: z.string().or(z.number()).default("0"),
            sellFreq: z.number().int().min(0).default(0),
            netLot: z.number().int().default(0),
            netValue: z.string().or(z.number()).default("0"),
            totalLot: z.number().int().min(0).default(0),
            totalValue: z.string().or(z.number()).default("0"),
            totalFreq: z.number().int().min(0).default(0),
          })
        ),
      })
    )
    .mutation(async ({ input }) => {
      const existing = await getEntryByTickerAndDate(input.ticker, input.entryDate);
      if (existing.length > 0) {
        throw new Error(`Entry already exists for ${input.ticker} on ${input.entryDate}`);
      }

      const brokers = input.brokers.map((b) => ({
        brokerCode: b.brokerCode,
        avgBuyPrice: String(b.avgBuyPrice),
        buyLot: b.buyLot,
        buyValue: String(b.buyValue),
        buyFreq: b.buyFreq,
        avgSellPrice: String(b.avgSellPrice),
        sellLot: b.sellLot,
        sellValue: String(b.sellValue),
        sellFreq: b.sellFreq,
        netLot: b.netLot,
        netValue: String(b.netValue),
        totalLot: b.totalLot,
        totalValue: String(b.totalValue),
        totalFreq: b.totalFreq,
      }));

      return createTickerEntry({
        ticker: input.ticker,
        entryDate: input.entryDate,
        brokers,
      });
    }),

  // Get all tickers
  tickers: publicQuery.query(() => getAllTickers()),

  // Get entries for a ticker
  entries: publicQuery
    .input(
      z.object({
        ticker: z.string().optional(),
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
      })
    )
    .query(({ input }) =>
      getTickerEntries(input.ticker, input.fromDate, input.toDate)
    ),

  // Get broker data for an entry
  brokersByEntry: publicQuery
    .input(z.object({ entryId: z.number().int().positive() }))
    .query(({ input }) => getBrokerDataByEntryId(input.entryId)),

  // Get aggregated broker data for a ticker
  aggregated: publicQuery
    .input(
      z.object({
        ticker: z.string().min(1),
        fromDate: z.string().optional(),
        toDate: z.string().optional(),
      })
    )
    .query(({ input }) =>
      getAggregatedBrokerData(input.ticker, input.fromDate, input.toDate)
    ),

  // Delete an entry
  delete: publicQuery
    .input(z.object({ entryId: z.number().int().positive() }))
    .mutation(({ input }) => deleteEntry(input.entryId)),
});
