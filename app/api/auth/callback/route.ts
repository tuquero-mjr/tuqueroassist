import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/api/auth/callback';

  // Debug logging
  console.log('Callback received:', {
    hasCode: !!code,
    hasClientId: !!clientId,
    hasClientSecret: !!clientSecret,
    redirectUri,
    clientIdPrefix: clientId?.substring(0, 20),
  });

  if (!code || !clientId || !clientSecret) {
    return NextResponse.json(
      {
        error: 'Missing parameters',
        details: {
          hasCode: !!code,
          hasClientId: !!clientId,
          hasClientSecret: !!clientSecret,
        },
      },
      { status: 400 }
    );
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  try {
    const { tokens } = await oauth2Client.getToken(code);

    if (!tokens.refresh_token) {
      return NextResponse.json(
        {
          error: 'No refresh token received. Please revoke access and try again with prompt=consent',
        },
        { status: 400 }
      );
    }

    // In production, you'd save this to a secure database
    // For MVP, we'll show it to the user to add to .env.local
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Authorization Successful</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              max-width: 800px;
              margin: 50px auto;
              padding: 20px;
              background: #f5f5f5;
            }
            .container {
              background: white;
              padding: 30px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            h1 {
              color: #4CAF50;
            }
            .token-box {
              background: #f9f9f9;
              padding: 15px;
              border-radius: 4px;
              border: 1px solid #ddd;
              font-family: monospace;
              word-break: break-all;
              margin: 20px 0;
            }
            .instructions {
              background: #e3f2fd;
              padding: 15px;
              border-radius: 4px;
              margin: 20px 0;
            }
            .button {
              display: inline-block;
              padding: 10px 20px;
              background: #2196F3;
              color: white;
              text-decoration: none;
              border-radius: 4px;
              margin-top: 20px;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>✅ Authorization Successful!</h1>
            <p>Your refresh token has been generated. Add it to your <code>.env.local</code> file:</p>
            
            <div class="token-box">
              GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}
            </div>

            <div class="instructions">
              <strong>Next steps:</strong>
              <ol>
                <li>Copy the token above</li>
                <li>Open your <code>.env.local</code> file</li>
                <li>Add or update: <code>GOOGLE_REFRESH_TOKEN=</code> followed by the token</li>
                <li>Restart your dev server: <code>npm run dev</code></li>
                <li>Visit <a href="/">the home page</a> to start using the app!</li>
              </ol>
            </div>

            <a href="/" class="button">Go to Home Page</a>
          </div>
        </body>
      </html>
    `;
    return new NextResponse(html, {
      headers: { 'Content-Type': 'text/html' },
    });
  } catch (error: any) {
    console.error('Error getting token:', error);
    
    // Return JSON error with details
    const errorInfo: any = {
      message: error?.message || 'Unknown error',
    };
    
    if (error?.code) {
      errorInfo.code = error.code;
    }
    
    if (error?.response?.data) {
      errorInfo.responseData = error.response.data;
    }
    
    return NextResponse.json(
      {
        error: 'Failed to get access token',
        details: errorInfo,
        troubleshooting: [
          'Make sure the redirect URI in Google Cloud Console matches exactly: http://localhost:3000/api/auth/callback',
          'Verify your Client ID and Client Secret in .env.local are correct',
          'Try revoking access at https://myaccount.google.com/permissions and try again',
          'Check that the authorization code hasn\'t expired (try the flow again)',
        ],
      },
      { status: 500 }
    );
  }
}
