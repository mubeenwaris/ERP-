import { NextRequest, NextResponse } from "next/server";
import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

type Context = {
  params: {
    id: string;
  };
};

export async function GET(_request: NextRequest, context: Context) {
  try {
    const { id } = context.params;
    const response = await axios.get(`${API_BASE_URL}/financial/ap/payments/${id}`, {
      headers: {
        "X-Tenant-Id": "8549",
      },
    });
    return NextResponse.json(response.data);
  } catch (error) {
    console.error("Error fetching payment:", error);
    const axiosError = error as any;
    const status = axiosError?.response?.status ?? 500;
    const payload = axiosError?.response?.data ?? { error: "Failed to fetch payment" };
    return NextResponse.json(payload, { status });
  }
}
