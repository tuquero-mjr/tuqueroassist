import { google } from 'googleapis';

// Initialize Google Drive API client
// Uses the same OAuth credentials as Sheets
function getDriveClient() {
  // Try OAuth 2.0 first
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

    return google.drive({ version: 'v3', auth: oauth2Client });
  }

  // Fallback to Service Account (if available)
  if (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY) {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });

    return google.drive({ version: 'v3', auth });
  }

  throw new Error(
    'Missing Google credentials. Please set up OAuth 2.0 or Service Account'
  );
}

/**
 * Upload an image file to Google Drive
 * @param fileBuffer - The file buffer to upload
 * @param fileName - The name for the file
 * @param mimeType - The MIME type (e.g., 'image/jpeg', 'image/png')
 * @returns The Google Drive file ID
 */
export async function uploadImageToDrive(
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string
): Promise<string> {
  const drive = getDriveClient();

  try {
    // Upload file to Google Drive
    const response = await drive.files.create({
      requestBody: {
        name: fileName,
        mimeType: mimeType,
      },
      media: {
        mimeType: mimeType,
        body: fileBuffer,
      },
      fields: 'id, webViewLink',
    });

    if (!response.data.id) {
      throw new Error('Failed to upload file: No file ID returned');
    }

    const fileId = response.data.id;

    // Make the file publicly viewable (anyone with the link can view)
    await drive.permissions.create({
      fileId: fileId,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    return fileId;
  } catch (error: any) {
    console.error('Error uploading to Google Drive:', error);
    throw new Error(`Failed to upload image: ${error.message || 'Unknown error'}`);
  }
}

