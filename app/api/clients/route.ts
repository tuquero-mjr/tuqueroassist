import { NextResponse } from 'next/server';
import { getClients, getItemsByClient } from '@/lib/sheets';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const clientName = searchParams.get('name');

    if (clientName) {
      const items = await getItemsByClient(clientName);
      return NextResponse.json(items);
    }

    const clients = await getClients();
    return NextResponse.json(clients);
  } catch (error) {
    console.error('Error fetching clients:', error);
    return NextResponse.json(
      { error: 'Failed to fetch clients' },
      { status: 500 }
    );
  }
}


