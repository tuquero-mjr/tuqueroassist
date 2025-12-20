import { google } from 'googleapis';

// Initialize Google Sheets API client
// Supports both Service Account and OAuth 2.0
function getSheetsClient() {
  // Try OAuth 2.0 first (for org accounts that block service account keys)
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/callback'
    );

    // Set refresh token if available
    if (process.env.GOOGLE_REFRESH_TOKEN) {
      oauth2Client.setCredentials({
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      });
    }

    return google.sheets({ version: 'v4', auth: oauth2Client });
  }

  // Fallback to Service Account (if available)
  if (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: [
        'https://www.googleapis.com/auth/spreadsheets',
        'https://www.googleapis.com/auth/drive.file',
      ],
    });

    return google.sheets({ version: 'v4', auth });
  }

  throw new Error(
    'Missing Google credentials. Please set up either OAuth 2.0 (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET) or Service Account (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY)'
  );
}

export interface InventoryItem {
  rowIndex: number;
  Type: string;
  Available: string;
  Status: string;
  ClientName: string;
  Room: string;
  Proposed: string;
  Approved: string;
  Condition: string;
  Location: string;
  Photo: string;
  Product: string;
  Mfg: string;
  Dims: string;
  Material: string;
  ProductLink: string;
  SellerLink: string;
  Comparable: string;
  FoundCost: string;
  Savings: string;
  SavingsPercent: string;
  Unit: string;
  Qty: string;
  ContainerMonth: string;
  ContainerID: string;
  DeliveryStatus: string;
  Notes: string;
}

// Column mapping based on ACTUAL sheet structure
// Your sheet columns: Unit (A), Type (B), Available (C), Condition (D), Location (E), Photo (F), Product (G), Mfg (H), Dims (I), Material (J), Product Link (K), Seller Link (L), Comparable (M), Found Cost (N), Savings (O), Savings % (P), Notes (Q)
const COLUMN_MAP: Record<string, number> = {
  Unit: 0,               // Column A - Units
  Type: 1,              // B
  Available: 2,         // C (header says "Availabile" - typo)
  Status: -1,            // Not in your sheet yet
  ClientName: -1,        // Not in your sheet yet
  Room: -1,              // Not in your sheet yet
  Proposed: -1,          // Not in your sheet yet
  Approved: -1,          // Not in your sheet yet
  Condition: 3,          // D
  Location: 4,           // E
  Photo: 5,              // F - THIS IS WHERE PHOTOS ARE!
  Product: 6,            // G
  Mfg: 7,                // H
  Dims: 8,               // I
  Material: 9,           // J
  ProductLink: 10,       // K
  SellerLink: 11,        // L
  Comparable: 12,        // M
  FoundCost: 13,        // N
  Savings: 14,          // O
  SavingsPercent: 15,    // P
  Qty: -1,               // Use dynamic mapping by header name
  ContainerMonth: -1,    // Not in your sheet yet
  ContainerID: -1,       // Not in your sheet yet
  DeliveryStatus: -1,    // Not in your sheet yet
  Notes: 16,             // Q
};

function mapRowToItem(row: any[], rowIndex: number): InventoryItem {
  const getValue = (colIndex: number) => {
    if (colIndex < 0 || colIndex >= row.length) return '';
    return row[colIndex] || '';
  };
  
  return {
    rowIndex: rowIndex + 2, // +2 because rowIndex is 0-based and we skip header
    Type: getValue(COLUMN_MAP.Type),
    Available: getValue(COLUMN_MAP.Available),
    Status: getValue(COLUMN_MAP.Status),
    ClientName: getValue(COLUMN_MAP.ClientName),
    Room: getValue(COLUMN_MAP.Room),
    Proposed: getValue(COLUMN_MAP.Proposed),
    Approved: getValue(COLUMN_MAP.Approved),
    Condition: getValue(COLUMN_MAP.Condition),
    Location: getValue(COLUMN_MAP.Location),
    Photo: getValue(COLUMN_MAP.Photo), // Now correctly mapped to column F!
    Product: getValue(COLUMN_MAP.Product),
    Mfg: getValue(COLUMN_MAP.Mfg),
    Dims: getValue(COLUMN_MAP.Dims),
    Material: getValue(COLUMN_MAP.Material),
    ProductLink: getValue(COLUMN_MAP.ProductLink),
    SellerLink: getValue(COLUMN_MAP.SellerLink),
    Comparable: getValue(COLUMN_MAP.Comparable),
    FoundCost: getValue(COLUMN_MAP.FoundCost),
    Savings: getValue(COLUMN_MAP.Savings),
    SavingsPercent: getValue(COLUMN_MAP.SavingsPercent),
    Unit: getValue(COLUMN_MAP.Unit), // Column A
    Qty: '', // Use dynamic mapping - will be set by mapRowToItemDynamic
    ContainerMonth: getValue(COLUMN_MAP.ContainerMonth),
    ContainerID: getValue(COLUMN_MAP.ContainerID),
    DeliveryStatus: getValue(COLUMN_MAP.DeliveryStatus),
    Notes: getValue(COLUMN_MAP.Notes),
  };
}

export async function getAllItems(): Promise<InventoryItem[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;
  
  // First, try to get the sheet name
  let sheetName = 'Sheet1'; // default
  try {
    const sheetMetadata = await sheets.spreadsheets.get({
      spreadsheetId,
    });
    const firstSheet = sheetMetadata.data.sheets?.[0];
    if (firstSheet?.properties?.title) {
      sheetName = firstSheet.properties.title;
    }
  } catch (error) {
    console.warn('Could not get sheet name, using default "Sheet1"');
  }
  
  // Get header row to detect column order
  let headerRow: string[] = [];
  try {
    const headerResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });
    headerRow = (headerResponse.data.values?.[0] || []).map((h: any) => String(h || '').trim());
  } catch (error) {
    console.warn('Could not read header row');
  }
  
  const range = `${sheetName}!A2:Z`; // Start from row 2 to skip header, go to column Z

  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range,
    });

    const rows = response.data.values || [];
    
    // If we have headers, try to map columns dynamically
    if (headerRow.length > 0) {
      return rows.map((row: any[], index: number) => mapRowToItemDynamic(row, index, headerRow));
    }
    
    // Otherwise use fixed mapping
    return rows.map((row, index) => mapRowToItem(row, index));
  } catch (error: any) {
    console.error('Error fetching items:', error);
    
    // Provide more detailed error information
    if (error?.code === 401 || error?.message?.includes('invalid_grant')) {
      throw new Error('Authentication failed. Please re-authorize the app at /auth. The refresh token may have expired or been revoked.');
    }
    
    if (error?.code === 403) {
      throw new Error('Access denied. Please make sure the Google Sheet is shared with the Google account that authorized the app.');
    }
    
    if (error?.message?.includes('Unable to parse range')) {
      throw new Error(`Could not access sheet "${sheetName}". Please check that the sheet exists and has data starting from row 2.`);
    }
    
    throw error;
  }
}

// Dynamic mapping based on header row
function mapRowToItemDynamic(row: any[], rowIndex: number, headers: string[]): InventoryItem {
  // Helper to find column index by header name (case-insensitive, partial match)
  function findColumn(headerNames: string[]): number {
    for (const headerName of headerNames) {
      const normalizedSearch = headerName.toLowerCase().trim();
      const searchHasPercent = normalizedSearch.includes('%');
      
      const index = headers.findIndex((h) => {
        const normalizedHeader = h.toLowerCase().trim();
        const headerHasPercent = normalizedHeader.includes('%');
        
        // Exact match (after normalization)
        if (normalizedHeader === normalizedSearch) return true;
        
        // If search term has %, prioritize headers that also have %
        if (searchHasPercent && headerHasPercent) {
          // Both have %, check if they match (ignoring exact % placement)
          const headerNoPercent = normalizedHeader.replace(/%/g, '').trim();
          const searchNoPercent = normalizedSearch.replace(/%/g, '').trim();
          if (headerNoPercent === searchNoPercent) return true;
        }
        
        // If search has % but header doesn't, skip this header (we want exact match for % columns)
        if (searchHasPercent && !headerHasPercent) return false;
        
        // If header has % but search doesn't, skip (unless search is a substring)
        if (!searchHasPercent && headerHasPercent) return false;
        
        // For non-% columns, check if header contains search term or vice versa
        if (normalizedHeader.includes(normalizedSearch) || normalizedSearch.includes(normalizedHeader)) return true;
        
        return false;
      });
      if (index >= 0) return index;
    }
    return -1;
  }
  
  const getValue = (headerNames: string[]) => {
    const idx = findColumn(headerNames);
    return idx >= 0 ? (row[idx] || '') : '';
  };
  
  // For Photo, check both "Image Link" and "Photo" columns and use whichever has data
  const getPhotoValue = () => {
    const imageLink = getValue(['image link']);
    const photo = getValue(['photo']);
    // Return whichever has data, prioritizing "Image Link"
    return (imageLink && imageLink.trim()) || (photo && photo.trim()) || '';
  };
  
  return {
    rowIndex: rowIndex + 2,
    Type: getValue(['type', 'area']),
    Available: getValue(['available', 'availabile']), // Handle typo in header
    Status: getValue(['status']),
    ClientName: getValue(['client', 'client name']),
    Room: getValue(['room']),
    Proposed: getValue(['proposed']),
    Approved: getValue(['approved']),
    Condition: getValue(['condition']),
    Location: getValue(['location']),
    Photo: getPhotoValue(), // Check both "Image Link" and "Photo" columns
    Product: getValue(['product']),
    Mfg: getValue(['mfg', 'manufacturer', 'maker']),
    Dims: getValue(['dims', 'dimensions', 'size']),
    Material: getValue(['material']),
    ProductLink: getValue(['product link', 'product url']),
    SellerLink: getValue(['seller link', 'seller url']),
    Comparable: getValue(['comparable']),
    FoundCost: getValue(['found cost', 'cost', 'price']),
    Savings: getValue(['savings']),
    SavingsPercent: getValue(['savings %', 'savings percent', 'savings%', 'savings_percent', 'savingspercent']),
    // Unit: Check column A (index 0) first, then try header name
    Unit: (() => {
      // First check column A (index 0) - this is where Unit values are stored
      if (row.length > 0 && row[0]) {
        const colAValue = String(row[0] || '').trim();
        if (colAValue) return colAValue;
      }
      // Fallback to header name search
      return getValue(['unit', 'units']);
    })(),
    // Qty: Find by header name (qty, quantity) - must match header exactly
    Qty: getValue(['qty', 'quantity', 'qty (column h)', 'quantity (column h)']),
    ContainerMonth: getValue(['container month']),
    ContainerID: getValue(['container id', 'container']),
    DeliveryStatus: getValue(['delivery status', 'delivery']),
    Notes: getValue(['notes', 'note']),
  };
}

// Helper to convert column index to letter (supports up to Z)
function columnIndexToLetter(index: number): string {
  let result = '';
  while (index >= 0) {
    result = String.fromCharCode(65 + (index % 26)) + result;
    index = Math.floor(index / 26) - 1;
  }
  return result;
}

// Helper to add missing columns to the sheet
async function ensureColumnsExist(
  sheets: any,
  spreadsheetId: string,
  sheetName: string,
  requiredColumns: { name: string; position: number }[]
): Promise<void> {
  try {
    // Get current headers
    const headerResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });
    const currentHeaders = (headerResponse.data.values?.[0] || []).map((h: any) => String(h || '').trim().toLowerCase());
    
    // Find missing columns
    const missingColumns: { name: string; position: number }[] = [];
    requiredColumns.forEach(({ name, position }) => {
      const normalizedName = name.toLowerCase();
      const exists = currentHeaders.some((h: string) => 
        h === normalizedName || h.includes(normalizedName) || normalizedName.includes(h)
      );
      if (!exists) {
        missingColumns.push({ name, position });
      }
    });

    if (missingColumns.length === 0) return;

    // Add missing columns by inserting them at the right position
    // We'll add them after the last existing column
    const lastColumnIndex = currentHeaders.length;
    const insertRequests = missingColumns.map((col, idx) => ({
      insertDimension: {
        range: {
          sheetId: 0, // Assuming first sheet
          dimension: 'COLUMNS',
          startIndex: lastColumnIndex + idx,
          endIndex: lastColumnIndex + idx + 1,
        },
        inheritFromBefore: false,
      },
    }));

    // Add header values for new columns
    const headerUpdates = missingColumns.map((col, idx) => ({
      range: `${sheetName}!${columnIndexToLetter(lastColumnIndex + idx)}1`,
      values: [[col.name]],
    }));

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: insertRequests,
      },
    });

    // Update headers
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: headerUpdates,
      },
    });
  } catch (error) {
    console.error('Error ensuring columns exist:', error);
    // Don't throw - allow the update to continue even if column creation fails
  }
}

export async function updateItem(
  rowIndex: number,
  updates: Partial<InventoryItem>
): Promise<void> {
  const sheets = getSheetsClient();
  const spreadsheetId = process.env.GOOGLE_SHEET_ID;

  // Get sheet name and sheet ID
  let sheetName = 'Sheet1';
  let sheetId = 0;
  try {
    const sheetMetadata = await sheets.spreadsheets.get({
      spreadsheetId,
    });
    const firstSheet = sheetMetadata.data.sheets?.[0];
    if (firstSheet?.properties?.title) {
      sheetName = firstSheet.properties.title;
      sheetId = firstSheet.properties.sheetId || 0;
    }
  } catch (error) {
    console.warn('Could not get sheet name, using default "Sheet1"');
  }

  // Get header row to find column indices dynamically
  let headerRow: string[] = [];
  try {
    const headerResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });
    headerRow = (headerResponse.data.values?.[0] || []).map((h: any) => String(h || '').trim());
  } catch (error) {
    console.warn('Could not read header row');
  }

  // Check if we need to add columns for the fields we're updating
  const requiredColumns: { name: string; position: number }[] = [];
  if (updates.ClientName !== undefined && !headerRow.some(h => h.toLowerCase().includes('client'))) {
    requiredColumns.push({ name: 'Client Name', position: headerRow.length });
  }
  if (updates.Proposed !== undefined && !headerRow.some(h => h.toLowerCase().includes('proposed'))) {
    requiredColumns.push({ name: 'Proposed', position: headerRow.length + requiredColumns.length });
  }
  if (updates.Approved !== undefined && !headerRow.some(h => h.toLowerCase().includes('approved'))) {
    requiredColumns.push({ name: 'Approved', position: headerRow.length + requiredColumns.length });
  }
  if (updates.Status !== undefined && !headerRow.some(h => h.toLowerCase().includes('status'))) {
    requiredColumns.push({ name: 'Status', position: headerRow.length + requiredColumns.length });
  }

  // Add missing columns if needed
  if (requiredColumns.length > 0) {
    try {
      // Insert columns at the end
      const insertRequests = requiredColumns.map((col, idx) => ({
        insertDimension: {
          range: {
            sheetId: sheetId,
            dimension: 'COLUMNS',
            startIndex: headerRow.length + idx,
            endIndex: headerRow.length + idx + 1,
          },
          inheritFromBefore: false,
        },
      }));

      await sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: insertRequests,
        },
      });

      // Add header values for new columns
      const headerUpdates = requiredColumns.map((col, idx) => ({
        range: `${sheetName}!${columnIndexToLetter(headerRow.length + idx)}1`,
        values: [[col.name]],
      }));

      await sheets.spreadsheets.values.batchUpdate({
        spreadsheetId,
        requestBody: {
          valueInputOption: 'USER_ENTERED',
          data: headerUpdates,
        },
      });

      // Refresh header row after adding columns
      const headerResponse = await sheets.spreadsheets.values.get({
        spreadsheetId,
        range: `${sheetName}!A1:Z1`,
      });
      headerRow = (headerResponse.data.values?.[0] || []).map((h: any) => String(h || '').trim());
    } catch (error) {
      console.error('Error adding columns:', error);
      // Continue anyway - maybe columns already exist
    }
  }

  const updatesArray: { range: string; values: any[][] }[] = [];

  // Helper to find column index by header name
  function findColumnIndex(headerNames: string[]): number {
    for (const headerName of headerNames) {
      const index = headerRow.findIndex((h) => {
        const normalizedHeader = h.toLowerCase().trim();
        const normalizedSearch = headerName.toLowerCase().trim();
        return normalizedHeader === normalizedSearch || 
               normalizedHeader.includes(normalizedSearch) || 
               normalizedSearch.includes(normalizedHeader);
      });
      if (index >= 0) return index;
    }
    return -1;
  }

  // Map updates to column letters using dynamic mapping
  Object.entries(updates).forEach(([key, value]) => {
    if (key === 'rowIndex') return; // Skip rowIndex

    let colIndex = -1;

    // Try dynamic mapping first if we have headers
    if (headerRow.length > 0) {
      const columnMappings: Record<string, string[]> = {
        ClientName: ['client', 'client name'],
        Proposed: ['proposed'],
        Approved: ['approved'],
        Status: ['status'],
        Room: ['room'],
        Type: ['type', 'area'],
        Available: ['available', 'availabile'],
        Condition: ['condition'],
        Location: ['location'],
        Photo: ['photo', 'image link', 'image', 'img', 'picture'],
        Product: ['product'],
        Mfg: ['mfg', 'manufacturer', 'maker'],
        Dims: ['dims', 'dimensions', 'size'],
        Material: ['material'],
        ProductLink: ['product link', 'product url'],
        SellerLink: ['seller link', 'seller url'],
        Comparable: ['comparable'],
        FoundCost: ['found cost', 'cost', 'price'],
        Savings: ['savings'],
        SavingsPercent: ['savings %', 'savings percent', 'savings%', 'savings_percent', 'savingspercent'],
        Unit: ['unit', 'units'],
        Qty: ['qty', 'quantity'],
        ContainerMonth: ['container month'],
        ContainerID: ['container id', 'container'],
        DeliveryStatus: ['delivery status', 'delivery'],
        Notes: ['notes', 'note'],
      };

      const headerNames = columnMappings[key as keyof typeof columnMappings];
      if (headerNames) {
        colIndex = findColumnIndex(headerNames);
      }
    }

    // Fallback to fixed mapping if dynamic didn't work
    if (colIndex === -1) {
      colIndex = COLUMN_MAP[key as keyof typeof COLUMN_MAP] ?? -1;
    }

    if (colIndex >= 0) {
      const columnLetter = columnIndexToLetter(colIndex);
      updatesArray.push({
        range: `${sheetName}!${columnLetter}${rowIndex}`,
        values: [[value || '']],
      });
    } else {
      console.warn(`Could not find column for field: ${key}`);
    }
  });

  if (updatesArray.length === 0) {
    console.warn('No valid columns found to update');
    return;
  }

  try {
    await sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        valueInputOption: 'USER_ENTERED',
        data: updatesArray,
      },
    });
  } catch (error) {
    console.error('Error updating item:', error);
    throw error;
  }
}

export async function getClients(): Promise<string[]> {
  const items = await getAllItems();
  const clients = new Set<string>();
  items.forEach((item) => {
    if (item.ClientName && item.ClientName.trim()) {
      clients.add(item.ClientName.trim());
    }
  });
  return Array.from(clients).sort();
}

export async function getItemsByClient(clientName: string): Promise<InventoryItem[]> {
  const items = await getAllItems();
  return items.filter((item) => item.ClientName === clientName);
}

