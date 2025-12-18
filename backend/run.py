"""
Application Entry Point for FastAPI with Uvicorn
"""
import os
import uvicorn
from config import settings

if __name__ == '__main__':
    port = int(os.getenv('PORT', settings.PORT))
    host = os.getenv('HOST', settings.HOST)
    reload = settings.DEBUG
    
    print(f"""
╔══════════════════════════════════════════════════════════════╗
║          EcoScan Drone AI - Backend API Server               ║
║                    Powered by FastAPI                        ║
╠══════════════════════════════════════════════════════════════╣
║  Server running at: http://{host}:{port}                    ║
║  API Base URL: http://localhost:{port}/api/v1                  ║
║  API Docs: http://localhost:{port}/api/docs                    ║
║  Health Check: http://localhost:{port}/health                  ║
║  Environment: {settings.ENVIRONMENT.ljust(47)}║
║  Debug/Reload: {str(reload).ljust(46)}║
╚══════════════════════════════════════════════════════════════╝
    """)
    
    uvicorn.run(
        "app:create_app",
        host=host,
        port=port,
        reload=reload,
        factory=True,
        log_level="info" if settings.DEBUG else "warning",
        access_log=settings.DEBUG,
    )
