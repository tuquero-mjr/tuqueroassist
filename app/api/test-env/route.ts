import { NextResponse } from 'next/server';

export async function GET() {
  // Only show partial values for security
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  const sheetId = process.env.GOOGLE_SHEET_ID;

  return NextResponse.json({
    hasClientId: !!clientId,
    clientIdLength: clientId?.length || 0,
    clientIdPrefix: clientId?.substring(0, 30) + '...',
    hasClientSecret: !!clientSecret,
    clientSecretLength: clientSecret?.length || 0,
    clientSecretPrefix: clientSecret?.substring(0, 10) + '...',
    redirectUri,
    hasSheetId: !!sheetId,
    sheetIdPrefix: sheetId?.substring(0, 20) + '...',
  });
}

