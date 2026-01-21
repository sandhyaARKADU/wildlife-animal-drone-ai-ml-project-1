/**
 * WebSocket Service - Real-time batch job progress updates
 * Provides connection management for live job status tracking
 */

// Types for WebSocket messages
export interface JobProgressMessage {
  type: 'job_update' | 'job_complete' | 'job_cancelled' | 'error' | 'pong' | 'timeout';
  job_id?: string;
  status?: string;
  progress_percent?: number;
  current_file?: string;
  total_files?: number;
  processed_files?: number;
  failed_files?: number;
  detection_count?: number;
  video_frames_total?: number;
  video_frames_processed?: number;
  started_at?: string;
  completed_at?: string;
  error_message?: string;
  final_status?: string;
  message?: string;
  timestamp?: string;
}

export interface JobsListMessage {
  type: 'jobs_update';
  active_count: number;
  jobs: Array<{
    job_id: string;
    status: string;
    progress_percent: number;
    total_files: number;
    processed_files: number;
    current_file?: string;
    source_type?: string;
  }>;
  timestamp: string;
}

type MessageHandler = (message: JobProgressMessage | JobsListMessage) => void;
type ConnectionHandler = () => void;
type ErrorHandler = (error: Event) => void;

/**
 * WebSocket connection manager for batch job progress
 */
export class BatchJobWebSocket {
  private ws: WebSocket | null = null;
  private jobId: string;
  private baseUrl: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 1000;
  private pingInterval: ReturnType<typeof setInterval> | null = null;
  
  private onMessageHandler: MessageHandler | null = null;
  private onConnectHandler: ConnectionHandler | null = null;
  private onDisconnectHandler: ConnectionHandler | null = null;
  private onErrorHandler: ErrorHandler | null = null;
  
  constructor(jobId: string, baseUrl?: string) {
    this.jobId = jobId;
    // Convert HTTP URL to WebSocket URL
    const apiUrl = baseUrl || import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
    this.baseUrl = apiUrl.replace(/^http/, 'ws');
  }
  
  /**
   * Connect to WebSocket for job progress updates
   */
  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      console.log('[WS] Already connected');
      return;
    }
    
    const url = `${this.baseUrl}/ws/batch/${this.jobId}`;
    console.log(`[WS] Connecting to ${url}`);
    
    try {
      this.ws = new WebSocket(url);
      
      this.ws.onopen = () => {
        console.log(`[WS] Connected to job ${this.jobId}`);
        this.reconnectAttempts = 0;
        this.startPingInterval();
        this.onConnectHandler?.();
      };
      
      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data) as JobProgressMessage;
          this.onMessageHandler?.(message);
          
          // Auto-disconnect on completion
          if (message.type === 'job_complete' || message.type === 'timeout') {
            this.disconnect();
          }
        } catch (e) {
          console.error('[WS] Failed to parse message:', e);
        }
      };
      
      this.ws.onclose = (event) => {
        console.log(`[WS] Disconnected from job ${this.jobId}`, event.code, event.reason);
        this.stopPingInterval();
        this.onDisconnectHandler?.();
        
        // Attempt reconnect if not intentional
        if (event.code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.scheduleReconnect();
        }
      };
      
      this.ws.onerror = (error) => {
        console.error('[WS] Error:', error);
        this.onErrorHandler?.(error);
      };
      
    } catch (e) {
      console.error('[WS] Failed to create WebSocket:', e);
    }
  }
  
  /**
   * Disconnect from WebSocket
   */
  disconnect(): void {
    this.stopPingInterval();
    
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
  }
  
  /**
   * Send a cancel request for the job
   */
  cancelJob(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'cancel' }));
    }
  }
  
  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
  
  /**
   * Set message handler
   */
  onMessage(handler: MessageHandler): void {
    this.onMessageHandler = handler;
  }
  
  /**
   * Set connect handler
   */
  onConnect(handler: ConnectionHandler): void {
    this.onConnectHandler = handler;
  }
  
  /**
   * Set disconnect handler
   */
  onDisconnect(handler: ConnectionHandler): void {
    this.onDisconnectHandler = handler;
  }
  
  /**
   * Set error handler
   */
  onError(handler: ErrorHandler): void {
    this.onErrorHandler = handler;
  }
  
  private startPingInterval(): void {
    this.pingInterval = setInterval(() => {
      if (this.ws?.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000); // Ping every 30 seconds
  }
  
  private stopPingInterval(): void {
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }
  
  private scheduleReconnect(): void {
    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    console.log(`[WS] Scheduling reconnect in ${delay}ms (attempt ${this.reconnectAttempts})`);
    
    setTimeout(() => {
      if (!this.isConnected()) {
        this.connect();
      }
    }, delay);
  }
}


/**
 * WebSocket connection for monitoring all jobs
 */
export class AllJobsWebSocket {
  private ws: WebSocket | null = null;
  private baseUrl: string;
  private onMessageHandler: ((message: JobsListMessage) => void) | null = null;
  
  constructor(baseUrl?: string) {
    const apiUrl = baseUrl || import.meta.env.VITE_API_URL || 'http://localhost:5001/api/v1';
    this.baseUrl = apiUrl.replace(/^http/, 'ws');
  }
  
  connect(): void {
    if (this.ws?.readyState === WebSocket.OPEN) {
      return;
    }
    
    const url = `${this.baseUrl}/ws/jobs`;
    this.ws = new WebSocket(url);
    
    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data) as JobsListMessage;
        this.onMessageHandler?.(message);
      } catch (e) {
        console.error('[WS] Failed to parse jobs message:', e);
      }
    };
  }
  
  disconnect(): void {
    if (this.ws) {
      this.ws.close(1000, 'Client disconnect');
      this.ws = null;
    }
  }
  
  onMessage(handler: (message: JobsListMessage) => void): void {
    this.onMessageHandler = handler;
  }
}


/**
 * Hook-like function for React components
 * Creates and manages a WebSocket connection for a batch job
 */
export function createJobProgressConnection(
  jobId: string,
  onProgress: (data: JobProgressMessage) => void,
  onComplete?: (data: JobProgressMessage) => void,
  onError?: (error: Event) => void
): { connect: () => void; disconnect: () => void; cancel: () => void } {
  const ws = new BatchJobWebSocket(jobId);
  
  ws.onMessage((message) => {
    if (message.type === 'job_complete') {
      onComplete?.(message);
    } else if (message.type === 'error') {
      console.error('[WS] Server error:', message.message);
    } else {
      onProgress(message);
    }
  });
  
  if (onError) {
    ws.onError(onError);
  }
  
  return {
    connect: () => ws.connect(),
    disconnect: () => ws.disconnect(),
    cancel: () => ws.cancelJob(),
  };
}

export default BatchJobWebSocket;
