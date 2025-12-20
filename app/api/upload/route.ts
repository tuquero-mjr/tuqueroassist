import { NextRequest, NextResponse } from 'next/server';
import { uploadImageToDrive } from '@/lib/drive';
import { updateItem } from '@/lib/sheets';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const rowIndex = formData.get('rowIndex') as string;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (!rowIndex) {
      return NextResponse.json({ error: 'No rowIndex provided' }, { status: 400 });
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload an image (JPEG, PNG, GIF, or WebP)' },
        { status: 400 }
      );
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 10MB' },
        { status: 400 }
      );
    }

    // Convert file to buffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Generate a unique filename
    const timestamp = Date.now();
    const extension = file.name.split('.').pop() || 'jpg';
    const fileName = `tuquero-item-${rowIndex}-${timestamp}.${extension}`;

    // Upload to Google Drive
    const fileId = await uploadImageToDrive(buffer, fileName, file.type);

    // Update the item in the sheet with the file ID
    await updateItem(parseInt(rowIndex), { Photo: fileId });

    return NextResponse.json({
      success: true,
      fileId: fileId,
      message: 'Image uploaded successfully',
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      {
        error: 'Failed to upload image',
        details: error.message || 'Unknown error',
      },
      { status: 500 }
    );
  }
}

