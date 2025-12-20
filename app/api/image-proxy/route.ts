import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy route to fetch Google Drive images server-side
 * This bypasses CORS issues by fetching on the server
 */
export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const fileId = searchParams.get('id');
  const format = searchParams.get('format') || 'view'; // view, thumbnail, download

  if (!fileId) {
    return NextResponse.json({ error: 'File ID required' }, { status: 400 });
  }

  try {
    let imageUrl: string;
    
    switch (format) {
      case 'thumbnail':
        imageUrl = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`;
        break;
      case 'download':
        imageUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
        break;
      case 'view':
      default:
        imageUrl = `https://drive.google.com/uc?export=view&id=${fileId}`;
        break;
    }

    // Fetch the image from Google Drive
    const response = await fetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
      redirect: 'follow',
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch image', status: response.status },
        { status: response.status }
      );
    }

    // Get the image data
    const imageBuffer = await response.arrayBuffer();
    const contentType = response.headers.get('content-type') || 'image/jpeg';

    // Return the image with appropriate headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
        'Access-Control-Allow-Origin': '*',
      },
    });
  } catch (error: any) {
    console.error('Image proxy error:', error);
    return NextResponse.json(
      { error: 'Failed to proxy image', message: error.message },
      { status: 500 }
    );
  }
}

