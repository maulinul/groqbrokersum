// Shared types between frontend and backend

export interface ParsedBrokerRow {
  brokerCode: string;
  avgBuyPrice: number;
  buyLot: number;
  buyValue: number;
  buyFreq: number;
  avgSellPrice: number;
  sellLot: number;
  sellValue: number;
  sellFreq: number;
  netLot: number;
  netValue: number;
  totalLot: number;
  totalValue: number;
  totalFreq: number;
}

export interface TickerEntryWithBrokers {
  id: number;
  ticker: string;
  entryDate: string;
  createdAt: Date;
  brokers: ParsedBrokerRow[];
}

export interface TopBroker {
  brokerCode: string;
  lot: number;
  value: number;
  freq: number;
  avgPrice: number;
}
