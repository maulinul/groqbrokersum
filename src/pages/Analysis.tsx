import { useState } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, formatMillion } from "@/lib/parser";
import {
  Brain,
  Send,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";

export default function Analysis() {
  const [selectedTicker, setSelectedTicker] = useState("");
  const [customPrompt, setCustomPrompt] = useState("");
  const [analysisResult, setAnalysisResult] = useState("");
  const [chatQuestion, setChatQuestion] = useState("");
  const [chatHistory, setChatHistory] = useState<
    { role: "user" | "ai"; content: string }[]
  >([]);

  const { data: tickers } = trpc.broker.tickers.useQuery();

  const analyzeMutation = trpc.groq.analyze.useMutation({
    onSuccess: (data) => {
      setAnalysisResult(data.analysis);
      toast.success("Analysis complete!");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const askMutation = trpc.groq.ask.useMutation({
    onSuccess: (data) => {
      setChatHistory((prev) => [
        ...prev,
        { role: "ai", content: data.answer },
      ]);
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const { data: aggregatedData } = trpc.broker.aggregated.useQuery(
    { ticker: selectedTicker },
    { enabled: !!selectedTicker }
  );

  const handleAnalyze = () => {
    if (!selectedTicker) {
      toast.error("Please select a ticker");
      return;
    }
    if (!aggregatedData || aggregatedData.length === 0) {
      toast.error("No data available for this ticker");
      return;
    }

    // Format data for AI
    const dataText = formatDataForAI(selectedTicker, aggregatedData);

    analyzeMutation.mutate({
      ticker: selectedTicker,
      data: dataText,
      prompt: customPrompt || undefined,
    });
  };

  const handleAsk = () => {
    if (!chatQuestion.trim()) {
      toast.error("Please enter a question");
      return;
    }

    setChatHistory((prev) => [...prev, { role: "user", content: chatQuestion }]);

    const context = selectedTicker && aggregatedData
      ? `Stock: ${selectedTicker}. Broker data: ${formatDataForAI(selectedTicker, aggregatedData)}`
      : "You are a stock market analyst assistant.";

    askMutation.mutate({
      question: chatQuestion,
      context,
    });

    setChatQuestion("");
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Brain className="w-8 h-8 text-primary" />
          AI Analysis
        </h1>
        <p className="text-muted-foreground">
          Leverage Groq AI to analyze broker data and get insights.
        </p>
      </div>

      {/* API Key Warning */}
      {!tickers || tickers.length === 0 ? (
        <Card className="border-yellow-200 bg-yellow-50">
          <CardContent className="flex items-center gap-3 py-4">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <p className="text-sm text-yellow-800">
              No ticker data available. Please add broker data first in the Input
              Data page.
            </p>
          </CardContent>
        </Card>
      ) : null}

      <Tabs defaultValue="analysis">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="analysis">
            <Sparkles className="w-4 h-4 mr-2" />
            Broker Analysis
          </TabsTrigger>
          <TabsTrigger value="chat">
            <Brain className="w-4 h-4 mr-2" />
            AI Chat
          </TabsTrigger>
        </TabsList>

        {/* Broker Analysis Tab */}
        <TabsContent value="analysis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Analyze Broker Data</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Ticker Selection */}
              <div className="space-y-2">
                <Label>Select Ticker</Label>
                <Select
                  value={selectedTicker}
                  onValueChange={setSelectedTicker}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a ticker..." />
                  </SelectTrigger>
                  <SelectContent>
                    {tickers?.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Custom Prompt */}
              <div className="space-y-2">
                <Label>Custom Instructions (Optional)</Label>
                <Textarea
                  placeholder="Add specific instructions for the AI analysis..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="min-h-[80px]"
                />
              </div>

              <Button
                onClick={handleAnalyze}
                disabled={analyzeMutation.isPending || !selectedTicker}
                className="w-full"
              >
                {analyzeMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    Generate Analysis
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Analysis Result */}
          {analyzeMutation.isPending && (
            <Card>
              <CardContent className="py-8 space-y-4">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/6" />
              </CardContent>
            </Card>
          )}

          {analysisResult && !analyzeMutation.isPending && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-primary" />
                  Analysis Result for {selectedTicker}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose prose-sm max-w-none dark:prose-invert">
                  <ReactMarkdown>{analysisResult}</ReactMarkdown>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* AI Chat Tab */}
        <TabsContent value="chat" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Chat with AI Analyst</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Optional Ticker Context */}
              <div className="space-y-2">
                <Label>Context Ticker (Optional)</Label>
                <Select
                  value={selectedTicker}
                  onValueChange={setSelectedTicker}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select ticker for context..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No specific ticker</SelectItem>
                    {tickers?.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Chat Display */}
              {chatHistory.length > 0 && (
                <div className="border rounded-md p-4 space-y-4 max-h-[400px] overflow-y-auto bg-muted/30">
                  {chatHistory.map((msg, idx) => (
                    <div
                      key={idx}
                      className={`flex gap-3 ${
                        msg.role === "user" ? "justify-end" : "justify-start"
                      }`}
                    >
                      {msg.role === "ai" && (
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Brain className="w-4 h-4 text-primary" />
                        </div>
                      )}
                      <div
                        className={`max-w-[80%] p-3 rounded-lg text-sm ${
                          msg.role === "user"
                            ? "bg-primary text-primary-foreground"
                            : "bg-card border"
                        }`}
                      >
                        <div className="markdown-content">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      </div>
                      {msg.role === "user" && (
                        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
                          <span className="text-xs text-primary-foreground font-bold">
                            U
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                  {askMutation.isPending && (
                    <div className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Brain className="w-4 h-4 text-primary animate-pulse" />
                      </div>
                      <div className="bg-card border p-3 rounded-lg">
                        <Loader2 className="w-4 h-4 animate-spin" />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Chat Input */}
              <div className="flex gap-2">
                <Input
                  placeholder="Ask about broker data, market analysis..."
                  value={chatQuestion}
                  onChange={(e) => setChatQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAsk()}
                  className="flex-1"
                />
                <Button
                  onClick={handleAsk}
                  disabled={askMutation.isPending || !chatQuestion.trim()}
                >
                  {askMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper function to format aggregated data for AI
function formatDataForAI(
  ticker: string,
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
  }[]
): string {
  let result = `Broker Summary for ${ticker}:\n\n`;
  result += "Broker | Buy Lot | Buy Value | Buy Freq | Sell Lot | Sell Value | Sell Freq | Net Lot | Net Value | Avg Buy | Avg Sell\n";
  result += "-------|---------|-----------|----------|----------|------------|-----------|---------|-----------|---------|----------\n";

  data.forEach((row) => {
    result += `${row.brokerCode} | ${formatNumber(row.totalBuyLot || 0)} | ${formatMillion(row.totalBuyValue || "0")} | ${formatNumber(row.totalBuyFreq || 0)} | ${formatNumber(row.totalSellLot || 0)} | ${formatMillion(row.totalSellValue || "0")} | ${formatNumber(row.totalSellFreq || 0)} | ${formatNumber(row.totalNetLot || 0)} | ${formatMillion(row.totalNetValue || "0")} | ${formatNumber(row.avgBuyPrice || "0")} | ${formatNumber(row.avgSellPrice || "0")}\n`;
  });

  // Calculate totals
  const totalBuyLot = data.reduce((sum, d) => sum + (d.totalBuyLot || 0), 0);
  const totalSellLot = data.reduce(
    (sum, d) => sum + (d.totalSellLot || 0),
    0
  );
  const totalNetLot = data.reduce((sum, d) => sum + (d.totalNetLot || 0), 0);

  result += `\nTotal Buy Lot: ${formatNumber(totalBuyLot)}\n`;
  result += `Total Sell Lot: ${formatNumber(totalSellLot)}\n`;
  result += `Net Lot: ${formatNumber(totalNetLot)}\n`;
  result += `Sentiment: ${totalNetLot > 0 ? "BULLISH" : totalNetLot < 0 ? "BEARISH" : "NEUTRAL"}\n`;

  return result;
}
