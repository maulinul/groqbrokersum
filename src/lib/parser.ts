import type { ParsedBrokerRow } from "@contracts/types";

/**
 * Parse broker summary text into structured data.
 * 
 * Expected format (tab or space separated):
 * BrokerCode AvgBuyPrice BuyLot BuyValue BuyFreq AvgSellPrice SellLot SellValue SellFreq NetLot NetValue TotalLot TotalValue TotalFreq
 * 
 * Example:
 * XA  109.93  411,985  37,477  142  118.07  60,192  5,098  17  351,793  32,379  472,177  42,575  14,217
 */
export function parseBrokerSummary(text: string): ParsedBrokerRow[] {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const results: ParsedBrokerRow[] = [];

  for (const line of lines) {
    // Split by whitespace (tabs or multiple spaces)
    const parts = line.split(/\s+/).filter((p) => p.length > 0);

    if (parts.length >= 14) {
      try {
        const row: ParsedBrokerRow = {
          brokerCode: parts[0],
          avgBuyPrice: parseNumber(parts[1]),
          buyLot: parseNumber(parts[2]),
          buyValue: parseNumber(parts[3]),
          buyFreq: parseNumber(parts[4]),
          avgSellPrice: parseNumber(parts[5]),
          sellLot: parseNumber(parts[6]),
          sellValue: parseNumber(parts[7]),
          sellFreq: parseNumber(parts[8]),
          netLot: parseNumber(parts[9]),
          netValue: parseNumber(parts[10]),
          totalLot: parseNumber(parts[11]),
          totalValue: parseNumber(parts[12]),
          totalFreq: parseNumber(parts[13]),
        };
        results.push(row);
      } catch (e) {
        console.warn("Failed to parse line:", line, e);
      }
    } else if (parts.length >= 7) {
      // Try alternative format with fewer columns
      try {
        // Attempt to identify broker code and parse what we can
        const brokerCode = parts[0];
        const nums = parts.slice(1).map(parseNumber);
        
        const row: ParsedBrokerRow = {
          brokerCode,
          avgBuyPrice: nums[0] || 0,
          buyLot: nums[1] || 0,
          buyValue: nums[2] || 0,
          buyFreq: nums[3] || 0,
          avgSellPrice: nums[4] || 0,
          sellLot: nums[5] || 0,
          sellValue: nums[6] || 0,
          sellFreq: nums[7] || 0,
          netLot: nums[8] || 0,
          netValue: nums[9] || 0,
          totalLot: nums[10] || 0,
          totalValue: nums[11] || 0,
          totalFreq: nums[12] || 0,
        };
        results.push(row);
      } catch (e) {
        console.warn("Failed to parse line (alt format):", line, e);
      }
    }
  }

  return results;
}

function parseNumber(str: string): number {
  if (!str || str === "-") return 0;
  // Remove commas and parse
  const cleaned = str.replace(/,/g, "").replace(/\(/g, "-").replace(/\)/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Parse large pastes that may contain multiple tickers or extra text.
 * Extracts just the broker data rows.
 */
export function extractBrokerRows(text: string): ParsedBrokerRow[] {
  // If the text looks like it's already in the right format, parse directly
  const lines = text.split("\n").filter((l) => l.trim());
  
  // Check if first line looks like broker data (starts with broker code)
  const firstLine = lines[0]?.trim() || "";
  const firstParts = firstLine.split(/\s+/);
  
  // If first line has enough numeric columns, treat entire text as broker data
  if (firstParts.length >= 7 && /^[A-Z]{1,4}$/.test(firstParts[0])) {
    return parseBrokerSummary(text);
  }
  
  // Otherwise, try to find sections that look like broker data
  const results: ParsedBrokerRow[] = [];
  let inDataSection = false;
  let currentBlock = "";
  
  for (const line of lines) {
    const trimmed = line.trim();
    const parts = trimmed.split(/\s+/);
    
    // Check if this line looks like broker data
    if (parts.length >= 7 && /^[A-Z]{1,4}$/.test(parts[0])) {
      const restAreNumeric = parts.slice(1).every((p) => 
        /^[\d,\.\-]+$/.test(p) || p === "0.00" || p === "0"
      );
      
      if (restAreNumeric) {
        currentBlock += trimmed + "\n";
        inDataSection = true;
        continue;
      }
    }
    
    // If we were in a data section and hit a non-data line, parse what we have
    if (inDataSection && currentBlock) {
      results.push(...parseBrokerSummary(currentBlock));
      currentBlock = "";
      inDataSection = false;
    }
  }
  
  // Don't forget the last block
  if (currentBlock) {
    results.push(...parseBrokerSummary(currentBlock));
  }
  
  return results;
}

/**
 * Format number to Indonesian Rupiah format (e.g., 1.234.567)
 */
export function formatNumber(num: number | string): string {
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(n)) return "0";
  return n.toLocaleString("id-ID");
}

/**
 * Format value in millions (Jutaan)
 */
export function formatMillion(num: number | string): string {
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(n)) return "0 Jt";
  const million = n / 1000000;
  if (million >= 1000) {
    return `${(million / 1000).toFixed(2)} M`;
  }
  return `${million.toFixed(2)} Jt`;
}

/**
 * Format value in billions (Miliaran)
 */
export function formatBillion(num: number | string): string {
  const n = typeof num === "string" ? parseFloat(num) : num;
  if (isNaN(n)) return "0";
  const billion = n / 1000000000;
  if (billion >= 1) {
    return `${billion.toFixed(2)} M`;
  }
  return formatMillion(n);
}
