import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET() {
  try {
    const response = await axios.get(`${API_BASE_URL}/financial/ap/vendors`, {
      headers: {
        'X-Tenant-Id': '8549'
      }
    });
    
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error fetching vendors:', error);
    const axiosError = error as any;
    const status = axiosError?.response?.status ?? 500;
    const payload = axiosError?.response?.data ?? { error: 'Failed to fetch vendors' };
    return NextResponse.json(
      payload,
      { status }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const cleanedBody = {
      ...(body?.name ? { name: String(body.name).trim() } : {}),
      ...(body?.email ? { email: String(body.email).trim() } : {}),
      ...(body?.phone ? { phone: String(body.phone).trim() } : {}),
      ...(body?.address ? { address: String(body.address).trim() } : {}),
    };
    
    const response = await axios.post(`${API_BASE_URL}/financial/ap/vendors`, cleanedBody, {
      headers: {
        'X-Tenant-Id': '8549',
        'Content-Type': 'application/json'
      }
    });
    
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error creating vendor:', error);
    const axiosError = error as any;
    const status = axiosError?.response?.status ?? 500;
    const payload = axiosError?.response?.data ?? { error: 'Failed to create vendor' };
    return NextResponse.json(
      payload,
      { status }
    );
  }
}
