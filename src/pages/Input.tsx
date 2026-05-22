import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input as UIInput } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import { extractBrokerRows, formatNumber } from "@/lib/parser";
import type { ParsedBrokerRow } from "@contracts/types";
import { Plus, Save, Trash2, FileText } from "lucide-react";
import { toast } from "sonner";

export default function Input() {
  const [ticker, setTicker] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [rawText, setRawText] = useState("");
  const [parsedData, setParsedData] = useState<ParsedBrokerRow[]>([]);
  const [activeTab, setActiveTab] = useState("input");

  const utils = trpc.useUtils();
  const createMutation = trpc.broker.create.useMutation({
    onSuccess: () => {
      toast.success("Data saved successfully!");
      setRawText("");
      setParsedData([]);
      setTicker("");
      utils.broker.tickers.invalidate();
      utils.broker.entries.invalidate();
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const handleParse = () => {
    if (!rawText.trim()) {
      toast.error("Please paste broker summary data");
      return;
    }
    const data = extractBrokerRows(rawText);
    if (data.length === 0) {
      toast.error("Could not parse any broker data. Please check the format.");
      return;
    }
    setParsedData(data);
    setActiveTab("preview");
    toast.success(`Parsed ${data.length} broker rows`);
  };

  const handleSave = () => {
    if (!ticker.trim()) {
      toast.error("Please enter a ticker symbol");
      return;
    }
    if (!date) {
      toast.error("Please select a date");
      return;
    }
    if (parsedData.length === 0) {
      toast.error("No data to save. Parse the data first.");
      return;
    }

    createMutation.mutate({
      ticker: ticker.toUpperCase(),
      entryDate: date,
      brokers: parsedData.map((row) => ({
        brokerCode: row.brokerCode,
        avgBuyPrice: row.avgBuyPrice,
        buyLot: row.buyLot,
        buyValue: row.buyValue,
        buyFreq: row.buyFreq,
        avgSellPrice: row.avgSellPrice,
        sellLot: row.sellLot,
        sellValue: row.sellValue,
        sellFreq: row.sellFreq,
        netLot: row.netLot,
        netValue: row.netValue,
        totalLot: row.totalLot,
        totalValue: row.totalValue,
        totalFreq: row.totalFreq,
      })),
    });
  };

  const handleClearRow = (index: number) => {
    setParsedData((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Input Broker Data</h1>
        <p className="text-muted-foreground">
          Paste your broker summary data to track and analyze.
        </p>
      </div>

      {/* Ticker and Date Inputs */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ticker">Ticker Symbol</Label>
              <UIInput
                id="ticker"
                placeholder="e.g., DFAM, BBCA, BBRI"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <UIInput
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="input">
            <FileText className="w-4 h-4 mr-2" />
            Raw Input
          </TabsTrigger>
          <TabsTrigger value="preview" disabled={parsedData.length === 0}>
            <Plus className="w-4 h-4 mr-2" />
            Preview ({parsedData.length} rows)
          </TabsTrigger>
        </TabsList>

        <TabsContent value="input" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Paste Broker Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder={`Paste broker summary data here...\n\nFormat:\nXA\t109.93\t411,985\t37,477\t142\t118.07\t60,192\t5,098\t17\t351,793\t32,379\t472,177\t42,575\t14,217\nCC\t122.58\t601,267\t49,051\t197\t124.20\t258,584\t20,820\t80\t342,683\t28,231\t859,851\t69,871\t19,780`}
                className="min-h-[300px] font-mono text-sm"
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
              />
              <Button onClick={handleParse} className="w-full">
                <Plus className="w-4 h-4 mr-2" />
                Parse Data
              </Button>
            </CardContent>
          </Card>

          {/* Quick Help */}
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm">Format Guide</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <p>
                Expected format (space or tab separated):
              </p>
              <code className="block bg-background p-3 rounded-md text-xs overflow-x-auto">
                BrokerCode AvgBuyPrice BuyLot BuyValue BuyFreq AvgSellPrice SellLot SellValue SellFreq NetLot NetValue TotalLot TotalValue TotalFreq
              </code>
              <p className="text-xs">
                Example: XA 109.93 411,985 37,477 142 118.07 60,192 5,098 17 ...
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Preview Data</CardTitle>
              <Button
                onClick={handleSave}
                disabled={createMutation.isPending}
                className="gap-2"
              >
                <Save className="w-4 h-4" />
                {createMutation.isPending ? "Saving..." : "Save to Database"}
              </Button>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[60px]">Code</TableHead>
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
                      <TableHead className="text-right">Total Freq</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {parsedData.map((row, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-mono font-semibold">
                          {row.brokerCode}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.avgBuyPrice)}
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          {formatNumber(row.buyLot)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.buyValue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.buyFreq)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.avgSellPrice)}
                        </TableCell>
                        <TableCell className="text-right text-red-600">
                          {formatNumber(row.sellLot)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.sellValue)}
                        </TableCell>
                        <TableCell
                          className={`text-right font-semibold ${
                            row.netLot >= 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {row.netLot >= 0
                            ? `+${formatNumber(row.netLot)}`
                            : formatNumber(row.netLot)}
                        </TableCell>
                        <TableCell
                          className={`text-right ${
                            row.netValue >= 0 ? "text-green-600" : "text-red-600"
                          }`}
                        >
                          {row.netValue >= 0
                            ? `+${formatNumber(row.netValue)}`
                            : formatNumber(row.netValue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.totalLot)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatNumber(row.totalFreq)}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleClearRow(idx)}
                          >
                            <Trash2 className="h-3 w-3 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
