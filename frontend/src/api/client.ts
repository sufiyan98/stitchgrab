import axios from 'axios';
import type { GenerateResponse, StatusResponse } from '../types';

const client = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message = error.response?.data?.error || 'An error occurred';
    throw new Error(message);
  }
);

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public code?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function generateVideo(url: string): Promise<GenerateResponse> {
  return client.post('/generate', { url });
}

export async function getJobStatus(jobId: string): Promise<StatusResponse> {
  return client.get(`/status/${jobId}`);
}

export function getDownloadUrl(jobId: string): string {
  return `/api/download/${jobId}`;
}

export default client;
