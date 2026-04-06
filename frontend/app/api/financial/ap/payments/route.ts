import { NextRequest, NextResponse } from 'next/server';
import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export async function GET() {
  try {
    const response = await axios.get(`${API_BASE_URL}/financial/ap/payments`, {
      headers: {
        'X-Tenant-Id': '8549'
      }
    });
    
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error fetching payments:', error);
    const axiosError = error as any;
    const status = axiosError?.response?.status ?? 500;
    const payload = axiosError?.response?.data ?? { error: 'Failed to fetch payments' };
    return NextResponse.json(
      payload,
      { status }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    const response = await axios.post(`${API_BASE_URL}/financial/ap/payments`, body, {
      headers: {
        'X-Tenant-Id': '8549',
        'Content-Type': 'application/json'
      }
    });
    
    return NextResponse.json(response.data);
  } catch (error) {
    console.error('Error creating payment:', error);
    const axiosError = error as any;
    const status = axiosError?.response?.status ?? 500;
    const payload = axiosError?.response?.data ?? { error: 'Failed to create payment' };
    return NextResponse.json(
      payload,
      { status }
    );
  }
}
