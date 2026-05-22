import { useState, useEffect } from "react";
import { trpc } from "@/providers/trpc";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Key, Check, X, Loader2, Brain, Trash2, Save } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [validationResult, setValidationResult] = useState<{
    valid: boolean;
    message: string;
  } | null>(null);

  const utils = trpc.useUtils();

  const { data: savedKey, isLoading } = trpc.settings.get.useQuery({
    key: "groq_api_key",
  });

  const setKeyMutation = trpc.settings.set.useMutation({
    onSuccess: () => {
      toast.success("API key saved successfully!");
      utils.settings.get.invalidate({ key: "groq_api_key" });
      setApiKey("");
    },
    onError: (err) => {
      toast.error(err.message);
    },
  });

  const deleteKeyMutation = trpc.settings.delete.useMutation({
    onSuccess: () => {
      toast.success("API key removed!");
      utils.settings.get.invalidate({ key: "groq_api_key" });
      setValidationResult(null);
    },
  });

  const validateMutation = trpc.settings.validateGroqKey.useMutation({
    onSuccess: (data) => {
      setValidationResult(data);
      if (data.valid) {
        setKeyMutation.mutate({ key: "groq_api_key", value: apiKey });
      }
    },
    onError: (err) => {
      setValidationResult({ valid: false, message: err.message });
    },
  });

  useEffect(() => {
    if (savedKey) {
      setValidationResult({ valid: true, message: "API key is configured" });
    }
  }, [savedKey]);

  const handleValidate = async () => {
    if (!apiKey.trim()) {
      toast.error("Please enter an API key");
      return;
    }
    setIsValidating(true);
    setValidationResult(null);

    try {
      await validateMutation.mutateAsync({ apiKey });
    } catch (error: any) {
      setValidationResult({ valid: false, message: error.message || "Validation failed" });
    } finally {
      setIsValidating(false);
    }
  };

  const handleSave = () => {
    if (!apiKey.trim()) {
      toast.error("Please enter an API key");
      return;
    }
    setKeyMutation.mutate({ key: "groq_api_key", value: apiKey });
  };

  const handleDelete = () => {
    if (confirm("Remove API key?")) {
      deleteKeyMutation.mutate({ key: "groq_api_key" });
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Configure your Groq AI API key and application settings.
        </p>
      </div>

      <Tabs defaultValue="apikey">
        <TabsList>
          <TabsTrigger value="apikey">
            <Key className="w-4 h-4 mr-2" />
            Groq API Key
          </TabsTrigger>
          <TabsTrigger value="about">
            <Brain className="w-4 h-4 mr-2" />
            About
          </TabsTrigger>
        </TabsList>

        <TabsContent value="apikey" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="w-5 h-5" />
                Groq API Key Configuration
              </CardTitle>
              <CardDescription>
                Enter your Groq API key to enable AI-powered broker analysis.
                Your key is stored securely in the database.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Status Badge */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Status:</span>
                {isLoading ? (
                  <Badge variant="outline">
                    <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                    Loading...
                  </Badge>
                ) : savedKey ? (
                  <Badge variant="default" className="bg-green-600">
                    <Check className="w-3 h-3 mr-1" />
                    Configured
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <X className="w-3 h-3 mr-1" />
                    Not Configured
                  </Badge>
                )}
              </div>

              {/* API Key Input */}
              <div className="space-y-2">
                <Label htmlFor="apikey">API Key</Label>
                <div className="flex gap-2">
                  <Input
                    id="apikey"
                    type="password"
                    placeholder="gsk_..."
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="flex-1"
                  />
                  <Button
                    onClick={handleValidate}
                    disabled={isValidating || !apiKey.trim()}
                    variant="secondary"
                  >
                    {isValidating ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Validating...
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Validate & Save
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Validation Result */}
              {validationResult && (
                <div
                  className={`p-3 rounded-md ${
                    validationResult.valid
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {validationResult.valid ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <X className="w-4 h-4" />
                    )}
                    <span className="text-sm font-medium">
                      {validationResult.message}
                    </span>
                  </div>
                </div>
              )}

              {/* Saved Key Info */}
              {savedKey && (
                <div className="pt-4 border-t space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">Saved API Key</p>
                      <p className="text-xs text-muted-foreground">
                        Key ending in ...{savedKey.slice(-4)}
                      </p>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={handleDelete}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Remove
                    </Button>
                  </div>
                </div>
              )}

              {/* Alternative: Just Save */}
              {apiKey.trim() && !validationResult?.valid && (
                <Button onClick={handleSave} className="w-full" variant="outline">
                  <Save className="w-4 h-4 mr-2" />
                  Save Without Validation
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Help Card */}
          <Card className="bg-muted/50">
            <CardHeader>
              <CardTitle className="text-sm">How to get a Groq API Key</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-2">
              <ol className="list-decimal list-inside space-y-1">
                <li>
                  Visit{" "}
                  <a
                    href="https://console.groq.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary hover:underline"
                  >
                    Groq Console
                  </a>
                </li>
                <li>Create a free account or sign in</li>
                <li>Navigate to API Keys section</li>
                <li>Create a new API key</li>
                <li>Copy and paste the key here</li>
              </ol>
              <p className="text-xs mt-2">
                Note: Free tier includes generous limits for AI analysis.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="about">
          <Card>
            <CardHeader>
              <CardTitle>About BrokerTracker</CardTitle>
              <CardDescription>
                A comprehensive tool for tracking and analyzing stock broker
                activity.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm text-muted-foreground">
              <p>
                BrokerTracker helps you monitor broker activity for Indonesian
                stocks. Features include:
              </p>
              <ul className="list-disc list-inside space-y-1">
                <li>Paste and parse broker summary data</li>
                <li>Track multiple tickers over time</li>
                <li>View top 10 buyers and sellers</li>
                <li>Analyze net positions by broker</li>
                <li>AI-powered analysis with Groq</li>
                <li>Date range filtering for historical analysis</li>
              </ul>
              <p className="pt-4 border-t">
                Version 1.0.0 - Built with React, tRPC, Drizzle ORM, and Groq AI.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
