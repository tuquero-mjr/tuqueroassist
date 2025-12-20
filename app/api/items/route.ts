import { NextResponse } from 'next/server';
import { getAllItems } from '@/lib/sheets';

export async function GET() {
  try {
    const items = await getAllItems();
    return NextResponse.json(items);
  } catch (error) {
    console.error('Error fetching items:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch items';
    
    // Provide more helpful error messages
    let userMessage = 'Failed to fetch items from Google Sheet.';
    if (errorMessage.includes('credentials') || errorMessage.includes('auth')) {
      userMessage = 'Authentication error. Please check your OAuth setup and refresh token.';
    } else if (errorMessage.includes('spreadsheet') || errorMessage.includes('Sheet')) {
      userMessage = 'Could not access Google Sheet. Check your Sheet ID and sharing permissions.';
    }
    
    return NextResponse.json(
      { error: userMessage, details: errorMessage },
      { status: 500 }
    );
  }
}

