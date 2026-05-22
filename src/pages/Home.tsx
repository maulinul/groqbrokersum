import { Link } from "react-router";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, TrendingUp, Calendar, Trash2 } from "lucide-react";
import { useState } from "react";
import { formatNumber } from "@/lib/parser";

export default function Home() {
  const [search, setSearch] = useState("");
  const utils = trpc.useUtils();

  const { data: tickers, isLoading } = trpc.broker.tickers.useQuery();
  const { data: entries } = trpc.broker.entries.useQuery({});
  const deleteMutation = trpc.broker.delete.useMutation({
    onSuccess: () => {
      utils.broker.tickers.invalidate();
      utils.broker.entries.invalidate();
    },
  });

  const filteredTickers = tickers?.filter((t) =>
    t.toLowerCase().includes(search.toLowerCase())
  );

  // Group entries by ticker for quick stats
  const entryCountByTicker = entries?.reduce(
    (acc, entry) => {
      acc[entry.ticker] = (acc[entry.ticker] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  const latestEntryDate = entries && entries.length > 0 
    ? entries[0].entryDate 
    : null;

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Track and analyze broker activity for your stock portfolio.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tickers</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Skeleton className="h-8 w-16" /> : tickers?.length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Entries</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? <Skeleton className="h-8 w-16" /> : entries?.length || 0}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Latest Entry</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : latestEntryDate ? (
                latestEntryDate
              ) : (
                "No data"
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Ticker List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Tickers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search ticker..."
              className="pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredTickers && filteredTickers.length > 0 ? (
            <div className="divide-y">
              {filteredTickers.map((ticker) => {
                const count = entryCountByTicker?.[ticker] || 0;
                return (
                  <div
                    key={ticker}
                    className="flex items-center justify-between py-3"
                  >
                    <Link
                      to={`/ticker/${ticker}`}
                      className="flex-1 flex items-center justify-between hover:bg-accent/50 rounded-md px-3 py-2 transition-colors"
                    >
                      <div>
                        <div className="font-semibold text-lg">{ticker}</div>
                        <div className="text-sm text-muted-foreground">
                          {formatNumber(count)} entries
                        </div>
                      </div>
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              {search
                ? "No tickers match your search"
                : "No tickers yet. Add your first broker data!"}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Entries */}
      {entries && entries.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent Entries</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {entries.slice(0, 10).map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between py-3"
                >
                  <Link
                    to={`/ticker/${entry.ticker}?date=${entry.entryDate}`}
                    className="flex-1 hover:bg-accent/50 rounded-md px-3 py-2 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <span className="font-semibold">{entry.ticker}</span>
                        <span className="mx-2 text-muted-foreground">|</span>
                        <span className="text-sm text-muted-foreground">
                          {entry.entryDate}
                        </span>
                      </div>
                    </div>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (confirm("Delete this entry?")) {
                        deleteMutation.mutate({ entryId: entry.id });
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
