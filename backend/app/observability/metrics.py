"""
Prometheus Metrics - Application metrics for monitoring
Provides counters, histograms, and gauges for key operations
"""
import time
from typing import Optional, Callable
from functools import wraps

try:
    from prometheus_client import Counter, Histogram, Gauge, Info, generate_latest, CONTENT_TYPE_LATEST
    PROMETHEUS_AVAILABLE = True
except ImportError:
    PROMETHEUS_AVAILABLE = False


class MetricsCollector:
    """
    Collects and exposes application metrics for Prometheus.
    Implements common metrics for API, ML, and batch processing.
    """
    
    def __init__(self):
        if not PROMETHEUS_AVAILABLE:
            self._enabled = False
            return
        
        self._enabled = True
        
        # Application info
        self.app_info = Info(
            'ecoscan_app',
            'Application information'
        )
        self.app_info.info({
            'version': '3.0.0',
            'component': 'api'
        })
        
        # =============================================================================
        # HTTP Request Metrics
        # =============================================================================
        self.http_requests_total = Counter(
            'ecoscan_http_requests_total',
            'Total HTTP requests',
            ['method', 'endpoint', 'status_code']
        )
        
        self.http_request_duration_seconds = Histogram(
            'ecoscan_http_request_duration_seconds',
            'HTTP request duration in seconds',
            ['method', 'endpoint'],
            buckets=(0.01, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0, 10.0)
        )
        
        self.http_requests_in_progress = Gauge(
            'ecoscan_http_requests_in_progress',
            'Number of HTTP requests in progress',
            ['method']
        )
        
        # =============================================================================
        # Analysis Metrics
        # =============================================================================
        self.analysis_total = Counter(
            'ecoscan_analysis_total',
            'Total analyses performed',
            ['type', 'method']  # type: image/video, method: ml/llm/hybrid
        )
        
        self.analysis_duration_seconds = Histogram(
            'ecoscan_analysis_duration_seconds',
            'Analysis duration in seconds',
            ['type', 'method'],
            buckets=(0.1, 0.5, 1.0, 2.5, 5.0, 10.0, 30.0, 60.0)
        )
        
        self.analysis_errors_total = Counter(
            'ecoscan_analysis_errors_total',
            'Total analysis errors',
            ['type', 'error_type']
        )
        
        self.detections_total = Counter(
            'ecoscan_detections_total',
            'Total objects detected',
            ['category']  # animal, person, vehicle, etc.
        )
        
        # =============================================================================
        # Batch Processing Metrics
        # =============================================================================
        self.batch_jobs_total = Counter(
            'ecoscan_batch_jobs_total',
            'Total batch jobs',
            ['status']  # completed, failed, cancelled
        )
        
        self.batch_jobs_in_progress = Gauge(
            'ecoscan_batch_jobs_in_progress',
            'Number of batch jobs in progress'
        )
        
        self.batch_files_processed_total = Counter(
            'ecoscan_batch_files_processed_total',
            'Total files processed in batch jobs',
            ['file_type']  # image, video
        )
        
        self.batch_job_duration_seconds = Histogram(
            'ecoscan_batch_job_duration_seconds',
            'Batch job duration in seconds',
            buckets=(10.0, 30.0, 60.0, 120.0, 300.0, 600.0, 1800.0, 3600.0)
        )
        
        # =============================================================================
        # ML Model Metrics
        # =============================================================================
        self.ml_inference_total = Counter(
            'ecoscan_ml_inference_total',
            'Total ML inferences',
            ['model']
        )
        
        self.ml_inference_duration_seconds = Histogram(
            'ecoscan_ml_inference_duration_seconds',
            'ML inference duration in seconds',
            ['model'],
            buckets=(0.01, 0.05, 0.1, 0.25, 0.5, 1.0, 2.5, 5.0)
        )
        
        self.ml_model_loaded = Gauge(
            'ecoscan_ml_model_loaded',
            'Whether ML model is loaded',
            ['model']
        )
        
        # =============================================================================
        # LLM Metrics
        # =============================================================================
        self.llm_requests_total = Counter(
            'ecoscan_llm_requests_total',
            'Total LLM API requests',
            ['model', 'status']
        )
        
        self.llm_request_duration_seconds = Histogram(
            'ecoscan_llm_request_duration_seconds',
            'LLM request duration in seconds',
            ['model'],
            buckets=(0.5, 1.0, 2.5, 5.0, 10.0, 30.0)
        )
        
        self.llm_tokens_used = Counter(
            'ecoscan_llm_tokens_used_total',
            'Total LLM tokens used',
            ['model', 'type']  # type: input, output
        )
        
        # =============================================================================
        # Storage Metrics
        # =============================================================================
        self.storage_operations_total = Counter(
            'ecoscan_storage_operations_total',
            'Total storage operations',
            ['provider', 'operation']  # operation: upload, download, list
        )
        
        self.storage_bytes_transferred = Counter(
            'ecoscan_storage_bytes_transferred_total',
            'Total bytes transferred',
            ['provider', 'direction']  # direction: upload, download
        )

        # =============================================================================
        # Cache Metrics
        # =============================================================================
        self.cache_hits_total = Counter(
            'ecoscan_cache_hits_total',
            'Analysis cache hits'
        )
        self.cache_misses_total = Counter(
            'ecoscan_cache_misses_total',
            'Analysis cache misses'
        )

    def record_http_request(
        self,
        method: str,
        endpoint: str,
        status_code: int,
        duration: float
    ) -> None:
        """Record HTTP request metrics"""
        if not self._enabled:
            return
        
        self.http_requests_total.labels(
            method=method,
            endpoint=endpoint,
            status_code=str(status_code)
        ).inc()
        
        self.http_request_duration_seconds.labels(
            method=method,
            endpoint=endpoint
        ).observe(duration)
    
    def record_analysis(
        self,
        analysis_type: str,
        method: str,
        duration: float,
        detections: dict = None
    ) -> None:
        """Record analysis metrics"""
        if not self._enabled:
            return
        
        self.analysis_total.labels(type=analysis_type, method=method).inc()
        self.analysis_duration_seconds.labels(
            type=analysis_type,
            method=method
        ).observe(duration)
        
        # Record detections by category
        if detections:
            for category, count in detections.items():
                self.detections_total.labels(category=category).inc(count)
    
    def record_analysis_error(
        self,
        analysis_type: str,
        error_type: str
    ) -> None:
        """Record analysis error"""
        if not self._enabled:
            return
        
        self.analysis_errors_total.labels(
            type=analysis_type,
            error_type=error_type
        ).inc()
    
    def record_batch_job(
        self,
        status: str,
        duration: float = None,
        files_processed: dict = None
    ) -> None:
        """Record batch job metrics"""
        if not self._enabled:
            return
        
        self.batch_jobs_total.labels(status=status).inc()
        
        if duration:
            self.batch_job_duration_seconds.observe(duration)
        
        if files_processed:
            for file_type, count in files_processed.items():
                self.batch_files_processed_total.labels(
                    file_type=file_type
                ).inc(count)
    
    def set_batch_jobs_in_progress(self, count: int) -> None:
        """Set number of batch jobs in progress"""
        if not self._enabled:
            return
        
        self.batch_jobs_in_progress.set(count)
    
    def record_ml_inference(
        self,
        model: str,
        duration: float
    ) -> None:
        """Record ML inference metrics"""
        if not self._enabled:
            return
        
        self.ml_inference_total.labels(model=model).inc()
        self.ml_inference_duration_seconds.labels(model=model).observe(duration)
    
    def set_ml_model_loaded(self, model: str, loaded: bool) -> None:
        """Set ML model loaded status"""
        if not self._enabled:
            return
        
        self.ml_model_loaded.labels(model=model).set(1 if loaded else 0)
    
    def record_llm_request(
        self,
        model: str,
        status: str,
        duration: float,
        input_tokens: int = 0,
        output_tokens: int = 0
    ) -> None:
        """Record LLM request metrics"""
        if not self._enabled:
            return
        
        self.llm_requests_total.labels(model=model, status=status).inc()
        self.llm_request_duration_seconds.labels(model=model).observe(duration)
        
        if input_tokens > 0:
            self.llm_tokens_used.labels(model=model, type='input').inc(input_tokens)
        if output_tokens > 0:
            self.llm_tokens_used.labels(model=model, type='output').inc(output_tokens)
    
    def record_storage_operation(
        self,
        provider: str,
        operation: str,
        bytes_count: int = 0,
        direction: str = None
    ) -> None:
        """Record storage operation metrics"""
        if not self._enabled:
            return
        
        self.storage_operations_total.labels(
            provider=provider,
            operation=operation
        ).inc()
        
        if bytes_count > 0 and direction:
            self.storage_bytes_transferred.labels(
                provider=provider,
                direction=direction
            ).inc(bytes_count)


# Singleton instance
_metrics_collector: Optional[MetricsCollector] = None


def get_metrics_collector() -> MetricsCollector:
    """Get singleton MetricsCollector instance"""
    global _metrics_collector
    if _metrics_collector is None:
        _metrics_collector = MetricsCollector()
    return _metrics_collector


def metrics_endpoint():
    """
    Generate Prometheus metrics endpoint response.
    
    Usage in FastAPI:
        @app.get("/metrics")
        async def metrics():
            return metrics_endpoint()
    """
    if not PROMETHEUS_AVAILABLE:
        from fastapi.responses import PlainTextResponse
        return PlainTextResponse("# Prometheus not available\n")
    
    from fastapi.responses import Response
    return Response(
        content=generate_latest(),
        media_type=CONTENT_TYPE_LATEST
    )


def track_time(metric_name: str = None):
    """
    Decorator to track function execution time.
    
    Usage:
        @track_time("analysis")
        def analyze_image(image):
            ...
    """
    def decorator(func: Callable):
        @wraps(func)
        def wrapper(*args, **kwargs):
            start = time.perf_counter()
            try:
                result = func(*args, **kwargs)
                return result
            finally:
                duration = time.perf_counter() - start
                # Log duration (metrics recording would go here)
                if metric_name:
                    print(f"[METRIC] {metric_name}: {duration:.3f}s")
        
        @wraps(func)
        async def async_wrapper(*args, **kwargs):
            start = time.perf_counter()
            try:
                result = await func(*args, **kwargs)
                return result
            finally:
                duration = time.perf_counter() - start
                if metric_name:
                    print(f"[METRIC] {metric_name}: {duration:.3f}s")
        
        import asyncio
        if asyncio.iscoroutinefunction(func):
            return async_wrapper
        return wrapper
    
    return decorator
