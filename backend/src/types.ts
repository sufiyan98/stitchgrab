export type JobStatus = 'queued' | 'rendering' | 'recording' | 'encoding' | 'ready' | 'failed';

export interface Job {
  jobId: string;
  url: string;
  status: JobStatus;
  progress: number;
  tier: 'free' | 'pro';
  downloadUrl: string | null;
  error: string | null;
  createdAt: string;
  expiresAt: string | null;
}

export interface GenerateRequest {
  url: string;
}

export interface GenerateResponse {
  jobId: string;
  status: JobStatus;
  estimatedTime: number;
}

export interface StatusResponse {
  jobId: string;
  status: JobStatus;
  progress: number;
  stage?: string;
  downloadUrl?: string;
  error?: string;
  expiresAt?: string;
}

export interface ErrorResponse {
  error: string;
  code?: string;
}
