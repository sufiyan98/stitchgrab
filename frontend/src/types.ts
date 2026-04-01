export type JobStatus = 'queued' | 'rendering' | 'recording' | 'encoding' | 'ready' | 'failed';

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
