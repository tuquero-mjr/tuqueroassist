import { NextResponse } from 'next/server';
import { google } from 'googleapis';

export async function GET() {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/callback';
    const spreadsheetId = process.env.GOOGLE_SHEET_ID;

    if (!clientId || !clientSecret) {
      return NextResponse.json({ error: 'OAuth not configured' }, { status: 500 });
    }

    const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
    if (process.env.GOOGLE_REFRESH_TOKEN) {
      oauth2Client.setCredentials({
        refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      });
    }

    const sheets = google.sheets({ version: 'v4', auth: oauth2Client });

    // Get sheet name
    const sheetMetadata = await sheets.spreadsheets.get({
      spreadsheetId,
    });
    const firstSheet = sheetMetadata.data.sheets?.[0];
    const sheetName = firstSheet?.properties?.title || 'Sheet1';

    // Get header row
    const headerResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:Z1`,
    });

    const headers = (headerResponse.data.values?.[0] || []).map((h: any) => String(h || '').trim());

    // Get first data row to see values
    const dataResponse = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A2:Z2`,
    });

    const firstRow = dataResponse.data.values?.[0] || [];

    return NextResponse.json({
      sheetName,
      headers: headers.map((h, i) => ({
        column: String.fromCharCode(65 + i),
        index: i,
        header: h,
        sampleValue: firstRow[i] || '',
      })),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to read headers' },
      { status: 500 }
    );
  }
}

