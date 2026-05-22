import { useParams, useSearchParams } from "react-router";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatMillion } from "@/lib/parser";
import { useState, useMemo } from "react";
import {
  ArrowUpDown,
  TrendingUp,
  TrendingDown,
  Calendar,
  Filter,
} from "lucide-react";

export default function TickerDetail() {
  const { ticker } = useParams<{ ticker: string }>();
  const [searchParams] = useSearchParams();
  const initialDate = searchParams.get("date") || "";

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(null);

  const { data: entries, isLoading: entriesLoading } = trpc.broker.entries.useQuery({
    ticker,
  });

  const { data: aggregated, isLoading: aggLoading } = trpc.broker.aggregated.useQuery(
    {
      ticker: ticker || "",
      fromDate: fromDate || undefined,
      toDate: toDate || undefined,
    },
    { enabled: !!ticker }
  );

  const { data: brokersByEntry, isLoading: brokersLoading } =
    trpc.broker.brokersByEntry.useQuery(
      { entryId: selectedEntryId! },
      { enabled: !!selectedEntryId }
    );

  // Set initial selected entry
  useMemo(() => {
    if (entries && entries.length > 0 && !selectedEntryId) {
      if (initialDate) {
        const entry = entries.find((e) => e.entryDate === initialDate);
        if (entry) {
          setSelectedEntryId(entry.id);
          return;
        }
      }
      setSelectedEntryId(entries[0].id);
    }
  }, [entries, initialDate]);

  // Top 10 calculations for aggregated view
  const topBuyers = useMemo(() => {
    if (!aggregated) return [];
    return [...aggregated]
      .sort((a, b) => (b.totalBuyLot || 0) - (a.totalBuyLot || 0))
      .slice(0, 10);
  }, [aggregated]);

  const topSellers = useMemo(() => {
    if (!aggregated) return [];
    return [...aggregated]
      .sort((a, b) => (b.totalSellLot || 0) - (a.totalSellLot || 0))
      .slice(0, 10);
  }, [aggregated]);

  const topNetBuyers = useMemo(() => {
    if (!aggregated) return [];
    return [...aggregated]
      .filter((a) => (a.totalNetLot || 0) > 0)
      .sort((a, b) => (b.totalNetLot || 0) - (a.totalNetLot || 0))
      .slice(0, 10);
  }, [aggregated]);

  const topNetSellers = useMemo(() => {
    if (!aggregated) return [];
    return [...aggregated]
      .filter((a) => (a.totalNetLot || 0) < 0)
      .sort((a, b) => (a.totalNetLot || 0) - (b.totalNetLot || 0))
      .slice(0, 10);
  }, [aggregated]);

  const selectedEntry = entries?.find((e) => e.id === selectedEntryId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold tracking-tight">{ticker}</h1>
          <span className="text-sm text-muted-foreground bg-muted px-2 py-1 rounded-md">
            {aggregated?.length || 0} brokers tracked
          </span>
        </div>
        <p className="text-muted-foreground">
          View broker activity, top buyers/sellers, and historical data.
        </p>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4" />
            <span className="font-medium">Date Range Filter</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="from">From</Label>
              <Input
                id="from"
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to">To</Label>
              <Input
                id="to"
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="aggregated">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="aggregated">
            <TrendingUp className="w-4 h-4 mr-2" />
            Aggregated ({fromDate || toDate ? "filtered" : "all time"})
          </TabsTrigger>
          <TabsTrigger value="daily">
            <Calendar className="w-4 h-4 mr-2" />
            Daily View
          </TabsTrigger>
          <TabsTrigger value="history">
            <ArrowUpDown className="w-4 h-4 mr-2" />
            History ({entries?.length || 0})
          </TabsTrigger>
        </TabsList>

        {/* Aggregated View */}
        <TabsContent value="aggregated" className="space-y-4">
          {aggLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <>
              {/* Summary Stats */}
              <div className="grid gap-4 md:grid-cols-4">
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-green-600" />
                      Total Buy Lot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-green-600">
                      {formatNumber(
                        aggregated?.reduce((sum, a) => sum + (a.totalBuyLot || 0), 0) || 0
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <TrendingDown className="w-4 h-4 text-red-600" />
                      Total Sell Lot
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold text-red-600">
                      {formatNumber(
                        aggregated?.reduce((sum, a) => sum + (a.totalSellLot || 0), 0) || 0
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Net Lot</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div
                      className={`text-2xl font-bold ${
                        (aggregated?.reduce((sum, a) => sum + (a.totalNetLot || 0), 0) || 0) >=
                        0
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {formatNumber(
                        aggregated?.reduce((sum, a) => sum + (a.totalNetLot || 0), 0) || 0
                      )}
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Total Value</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatMillion(
                        aggregated?.reduce(
                          (sum, a) => sum + parseFloat(a.totalBuyValue || "0"),
                          0
                        ) || 0
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Top 10 Tables */}
              <div className="grid gap-4 md:grid-cols-2">
                {/* Top 10 Net Buyers */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-green-600 flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Top 10 Net Buyers
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TopBrokerTable
                      data={topNetBuyers.map((d) => ({
                        brokerCode: d.brokerCode,
                        lot: d.totalNetLot || 0,
                        value: parseFloat(d.totalNetValue || "0"),
                        freq: d.totalNetFreq || 0,
                        avgPrice: parseFloat(d.avgBuyPrice || "0"),
                      }))}
                      type="buy"
                    />
                  </CardContent>
                </Card>

                {/* Top 10 Net Sellers */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-red-600 flex items-center gap-2">
                      <TrendingDown className="w-5 h-5" />
                      Top 10 Net Sellers
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TopBrokerTable
                      data={topNetSellers.map((d) => ({
                        brokerCode: d.brokerCode,
                        lot: Math.abs(d.totalNetLot || 0),
                        value: Math.abs(parseFloat(d.totalNetValue || "0")),
                        freq: d.totalNetFreq || 0,
                        avgPrice: parseFloat(d.avgSellPrice || "0"),
                      }))}
                      type="sell"
                    />
                  </CardContent>
                </Card>

                {/* Top 10 Buyers by Volume */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                      Top 10 Buy Volume
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TopBrokerTable
                      data={topBuyers.map((d) => ({
                        brokerCode: d.brokerCode,
                        lot: d.totalBuyLot || 0,
                        value: parseFloat(d.totalBuyValue || "0"),
                        freq: d.totalBuyFreq || 0,
                        avgPrice: parseFloat(d.avgBuyPrice || "0"),
                      }))}
                      type="buy"
                    />
                  </CardContent>
                </Card>

                {/* Top 10 Sellers by Volume */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingDown className="w-5 h-5 text-red-600" />
                      Top 10 Sell Volume
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <TopBrokerTable
                      data={topSellers.map((d) => ({
                        brokerCode: d.brokerCode,
                        lot: d.totalSellLot || 0,
                        value: parseFloat(d.totalSellValue || "0"),
                        freq: d.totalSellFreq || 0,
                        avgPrice: parseFloat(d.avgSellPrice || "0"),
                      }))}
                      type="sell"
                    />
                  </CardContent>
                </Card>
              </div>

              {/* All Brokers Table */}
              <Card>
                <CardHeader>
                  <CardTitle>All Brokers Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="overflow-x-auto">
                    <AllBrokersTable data={aggregated || []} />
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Daily View */}
        <TabsContent value="daily" className="space-y-4">
          {entriesLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <>
              {/* Entry Selector */}
              <div className="flex flex-wrap gap-2">
                {entries?.map((entry) => (
                  <Button
                    key={entry.id}
                    variant={selectedEntryId === entry.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setSelectedEntryId(entry.id)}
                  >
                    {entry.entryDate}
                  </Button>
                ))}
              </div>

              {selectedEntry && (
                <div className="text-sm text-muted-foreground">
                  Showing data for {ticker} on {selectedEntry.entryDate}
                </div>
              )}

              {brokersLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : brokersByEntry && brokersByEntry.length > 0 ? (
                <Card>
                  <CardContent className="pt-6">
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Code</TableHead>
                            <TableHead className="text-right">Avg Buy</TableHead>
                            <TableHead className="text-right">Buy Lot</TableHead>
                            <TableHead className="text-right">Buy Value</TableHead>
                            <TableHead className="text-right">Freq</TableHead>
                            <TableHead className="text-right">Avg Sell</TableHead>
                            <TableHead className="text-right">Sell Lot</TableHead>
                            <TableHead className="text-right">Sell Value</TableHead>
                            <TableHead className="text-right">Net Lot</TableHead>
                            <TableHead className="text-right">Net Value</TableHead>
                            <TableHead className="text-right">Total Lot</TableHead>
                            <TableHead className="text-right">Total Value</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {brokersByEntry.map((broker) => (
                            <TableRow key={broker.id}>
                              <TableCell className="font-mono font-semibold">
                                {broker.brokerCode}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.avgBuyPrice)}
                              </TableCell>
                              <TableCell className="text-right text-green-600">
                                {formatNumber(broker.buyLot)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.buyValue)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.buyFreq)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.avgSellPrice)}
                              </TableCell>
                              <TableCell className="text-right text-red-600">
                                {formatNumber(broker.sellLot)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.sellValue)}
                              </TableCell>
                              <TableCell
                                className={`text-right font-semibold ${
                                  broker.netLot >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {broker.netLot >= 0
                                  ? `+${formatNumber(broker.netLot)}`
                                  : formatNumber(broker.netLot)}
                              </TableCell>
                              <TableCell
                                className={`text-right ${
                                  parseFloat(broker.netValue) >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {parseFloat(broker.netValue) >= 0
                                  ? `+${formatNumber(broker.netValue)}`
                                  : formatNumber(broker.netValue)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.totalLot)}
                              </TableCell>
                              <TableCell className="text-right">
                                {formatNumber(broker.totalValue)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="py-8 text-center text-muted-foreground">
                    Select a date to view broker data
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </TabsContent>

        {/* History View */}
        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Entry History</CardTitle>
            </CardHeader>
            <CardContent>
              {entriesLoading ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-12 w-full" />
                  ))}
                </div>
              ) : entries && entries.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Brokers</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {entries.map((entry) => (
                      <TableRow key={entry.id}>
                        <TableCell className="font-medium">
                          {entry.entryDate}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="link"
                            onClick={() => {
                              setSelectedEntryId(entry.id);
                              const tabs = document.querySelectorAll(
                                '[role="tab"]'
                              );
                              (tabs[1] as HTMLElement)?.click();
                            }}
                          >
                            View Details
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No entries found for {ticker}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper component for top broker tables
function TopBrokerTable({
  data,
  type,
}: {
  data: {
    brokerCode: string;
    lot: number;
    value: number;
    freq: number;
    avgPrice: number;
  }[];
  type: "buy" | "sell";
}) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[50px]">#</TableHead>
            <TableHead>Code</TableHead>
            <TableHead className="text-right">Lot</TableHead>
            <TableHead className="text-right">Value</TableHead>
            <TableHead className="text-right">Avg Price</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.map((row, idx) => (
            <TableRow key={row.brokerCode}>
              <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
              <TableCell className="font-mono font-semibold">
                {row.brokerCode}
              </TableCell>
              <TableCell
                className={`text-right font-semibold ${
                  type === "buy" ? "text-green-600" : "text-red-600"
                }`}
              >
                {formatNumber(row.lot)}
              </TableCell>
              <TableCell className="text-right">
                {formatMillion(row.value)}
              </TableCell>
              <TableCell className="text-right">
                {formatNumber(row.avgPrice)}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

// All brokers table
function AllBrokersTable({
  data,
}: {
  data: {
    brokerCode: string;
    totalBuyLot: number | null;
    totalBuyValue: string | null;
    totalBuyFreq: number | null;
    totalSellLot: number | null;
    totalSellValue: string | null;
    totalSellFreq: number | null;
    totalNetLot: number | null;
    totalNetValue: string | null;
    avgBuyPrice: string | null;
    avgSellPrice: string | null;
  }[];
}) {
  if (data.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">No data</div>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Code</TableHead>
          <TableHead className="text-right">Buy Lot</TableHead>
          <TableHead className="text-right">Buy Value</TableHead>
          <TableHead className="text-right">Sell Lot</TableHead>
          <TableHead className="text-right">Sell Value</TableHead>
          <TableHead className="text-right">Net Lot</TableHead>
          <TableHead className="text-right">Net Value</TableHead>
          <TableHead className="text-right">Avg Buy</TableHead>
          <TableHead className="text-right">Avg Sell</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.map((row) => (
          <TableRow key={row.brokerCode}>
            <TableCell className="font-mono font-semibold">
              {row.brokerCode}
            </TableCell>
            <TableCell className="text-right text-green-600">
              {formatNumber(row.totalBuyLot || 0)}
            </TableCell>
            <TableCell className="text-right">
              {formatMillion(row.totalBuyValue || "0")}
            </TableCell>
            <TableCell className="text-right text-red-600">
              {formatNumber(row.totalSellLot || 0)}
            </TableCell>
            <TableCell className="text-right">
              {formatMillion(row.totalSellValue || "0")}
            </TableCell>
            <TableCell
              className={`text-right font-semibold ${
                (row.totalNetLot || 0) >= 0 ? "text-green-600" : "text-red-600"
              }`}
            >
              {(row.totalNetLot || 0) >= 0
                ? `+${formatNumber(row.totalNetLot || 0)}`
                : formatNumber(row.totalNetLot || 0)}
            </TableCell>
            <TableCell
              className={`text-right ${
                parseFloat(row.totalNetValue || "0") >= 0
                  ? "text-green-600"
                  : "text-red-600"
              }`}
            >
              {parseFloat(row.totalNetValue || "0") >= 0
                ? `+${formatMillion(row.totalNetValue || "0")}`
                : formatMillion(row.totalNetValue || "0")}
            </TableCell>
            <TableCell className="text-right">
              {formatNumber(row.avgBuyPrice || "0")}
            </TableCell>
            <TableCell className="text-right">
              {formatNumber(row.avgSellPrice || "0")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
