import { NextRequest, NextResponse } from 'next/server';
import { updateItem } from '@/lib/sheets';

export async function PATCH(
  request: NextRequest,
  { params }: { params: { rowIndex: string } }
) {
  try {
    const rowIndex = parseInt(params.rowIndex);
    const updates = await request.json();

    await updateItem(rowIndex, updates);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating item:', error);
    return NextResponse.json(
      { error: 'Failed to update item' },
      { status: 500 }
    );
  }
}


