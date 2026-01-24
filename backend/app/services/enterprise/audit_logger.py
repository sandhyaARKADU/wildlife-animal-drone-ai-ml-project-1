"""
Audit Logging Service
Enterprise-grade audit trail for compliance and security
"""
import uuid
import json
from datetime import datetime
from typing import Optional, Dict, Any, List
from dataclasses import dataclass, asdict
from enum import Enum
from sqlalchemy import Column, String, DateTime, Text, JSON, Enum as SQLEnum
from sqlalchemy.orm import Session

from app.database import Base


class AuditAction(str, Enum):
    """Types of auditable actions"""
    # Authentication
    LOGIN = "auth.login"
    LOGOUT = "auth.logout"
    LOGIN_FAILED = "auth.login_failed"
    PASSWORD_CHANGE = "auth.password_change"
    TOKEN_REFRESH = "auth.token_refresh"
    
    # User Management
    USER_CREATE = "user.create"
    USER_UPDATE = "user.update"
    USER_DELETE = "user.delete"
    USER_ROLE_CHANGE = "user.role_change"
    
    # Organization
    ORG_CREATE = "org.create"
    ORG_UPDATE = "org.update"
    ORG_DELETE = "org.delete"
    ORG_MEMBER_ADD = "org.member_add"
    ORG_MEMBER_REMOVE = "org.member_remove"
    ORG_MEMBER_ROLE_CHANGE = "org.member_role_change"
    
    # API Keys
    API_KEY_CREATE = "api_key.create"
    API_KEY_REVOKE = "api_key.revoke"
    API_KEY_USE = "api_key.use"
    
    # Analysis
    ANALYSIS_IMAGE = "analysis.image"
    ANALYSIS_VIDEO = "analysis.video"
    ANALYSIS_BATCH = "analysis.batch"
    
    # Data
    DATA_EXPORT = "data.export"
    DATA_DELETE = "data.delete"
    DATA_ACCESS = "data.access"
    
    # Settings
    SETTINGS_CHANGE = "settings.change"
    STORAGE_CONFIG_CREATE = "storage.config_create"
    STORAGE_CONFIG_DELETE = "storage.config_delete"
    
    # Security
    PERMISSION_DENIED = "security.permission_denied"
    RATE_LIMIT_EXCEEDED = "security.rate_limit"
    SUSPICIOUS_ACTIVITY = "security.suspicious"


class AuditLog(Base):
    """Audit log database model"""
    __tablename__ = 'audit_logs'
    
    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Actor
    user_id = Column(String(36), nullable=True, index=True)
    user_email = Column(String(255), nullable=True)
    organization_id = Column(String(36), nullable=True, index=True)
    api_key_id = Column(String(36), nullable=True)
    
    # Action
    action = Column(String(50), nullable=False, index=True)
    resource_type = Column(String(50), nullable=True)
    resource_id = Column(String(100), nullable=True, index=True)
    
    # Request context
    ip_address = Column(String(45), nullable=True)
    user_agent = Column(String(500), nullable=True)
    request_id = Column(String(36), nullable=True)
    
    # Result
    success = Column(String(10), default="true")
    error_message = Column(Text, nullable=True)
    
    # Details
    details = Column(JSON, default=dict)
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "user_id": self.user_id,
            "user_email": self.user_email,
            "organization_id": self.organization_id,
            "action": self.action,
            "resource_type": self.resource_type,
            "resource_id": self.resource_id,
            "ip_address": self.ip_address,
            "success": self.success,
            "error_message": self.error_message,
            "details": self.details,
        }


@dataclass
class AuditContext:
    """Context for audit logging"""
    user_id: Optional[str] = None
    user_email: Optional[str] = None
    organization_id: Optional[str] = None
    api_key_id: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    request_id: Optional[str] = None


class AuditLogger:
    """
    Enterprise audit logging service.
    
    Features:
    - Comprehensive action tracking
    - User and organization context
    - IP and request tracking
    - Search and filtering
    - Retention policies
    """
    
    def __init__(self, db_session: Optional[Session] = None):
        self._db = db_session
        self._context: Optional[AuditContext] = None
    
    def set_context(self, context: AuditContext):
        """Set the current audit context"""
        self._context = context
    
    def clear_context(self):
        """Clear the current audit context"""
        self._context = None
    
    def log(
        self,
        action: AuditAction,
        resource_type: Optional[str] = None,
        resource_id: Optional[str] = None,
        success: bool = True,
        error_message: Optional[str] = None,
        details: Optional[Dict[str, Any]] = None,
        context: Optional[AuditContext] = None,
        db: Optional[Session] = None
    ) -> Optional[str]:
        """
        Log an audit event.
        
        Args:
            action: The action being logged
            resource_type: Type of resource affected
            resource_id: ID of the resource
            success: Whether the action succeeded
            error_message: Error message if failed
            details: Additional details
            context: Optional context override
            db: Database session
        
        Returns:
            Audit log entry ID
        """
        ctx = context or self._context or AuditContext()
        session = db or self._db
        
        if session is None:
            # If no DB session, just print (for development)
            print(f"[AUDIT] {action.value}: {resource_type}/{resource_id} - {success}")
            return None
        
        try:
            entry = AuditLog(
                user_id=ctx.user_id,
                user_email=ctx.user_email,
                organization_id=ctx.organization_id,
                api_key_id=ctx.api_key_id,
                action=action.value,
                resource_type=resource_type,
                resource_id=resource_id,
                ip_address=ctx.ip_address,
                user_agent=ctx.user_agent,
                request_id=ctx.request_id,
                success="true" if success else "false",
                error_message=error_message,
                details=details or {},
            )
            
            session.add(entry)
            session.commit()
            
            return entry.id
            
        except Exception as e:
            print(f"[AUDIT ERROR] Failed to log: {e}")
            return None
    
    # Convenience methods for common actions
    
    def log_login(
        self, 
        user_id: str, 
        user_email: str, 
        success: bool = True,
        error: Optional[str] = None,
        db: Optional[Session] = None
    ):
        """Log a login attempt"""
        action = AuditAction.LOGIN if success else AuditAction.LOGIN_FAILED
        return self.log(
            action=action,
            resource_type="user",
            resource_id=user_id,
            success=success,
            error_message=error,
            details={"email": user_email},
            db=db
        )
    
    def log_analysis(
        self,
        analysis_type: str,  # image, video, batch
        mission_id: str,
        file_count: int = 1,
        db: Optional[Session] = None
    ):
        """Log an analysis action"""
        action_map = {
            "image": AuditAction.ANALYSIS_IMAGE,
            "video": AuditAction.ANALYSIS_VIDEO,
            "batch": AuditAction.ANALYSIS_BATCH,
        }
        return self.log(
            action=action_map.get(analysis_type, AuditAction.ANALYSIS_IMAGE),
            resource_type="mission",
            resource_id=mission_id,
            details={"file_count": file_count, "type": analysis_type},
            db=db
        )
    
    def log_data_export(
        self,
        user_id: str,
        export_type: str,
        db: Optional[Session] = None
    ):
        """Log a data export"""
        return self.log(
            action=AuditAction.DATA_EXPORT,
            resource_type="user",
            resource_id=user_id,
            details={"export_type": export_type},
            db=db
        )
    
    def log_data_deletion(
        self,
        user_id: str,
        items_deleted: Dict[str, int],
        db: Optional[Session] = None
    ):
        """Log data deletion"""
        return self.log(
            action=AuditAction.DATA_DELETE,
            resource_type="user",
            resource_id=user_id,
            details={"items_deleted": items_deleted},
            db=db
        )
    
    def log_permission_denied(
        self,
        resource_type: str,
        resource_id: str,
        required_permission: str,
        db: Optional[Session] = None
    ):
        """Log a permission denied event"""
        return self.log(
            action=AuditAction.PERMISSION_DENIED,
            resource_type=resource_type,
            resource_id=resource_id,
            success=False,
            details={"required_permission": required_permission},
            db=db
        )
    
    # Query methods
    
    def get_logs(
        self,
        db: Session,
        user_id: Optional[str] = None,
        organization_id: Optional[str] = None,
        action: Optional[str] = None,
        resource_type: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0
    ) -> List[Dict[str, Any]]:
        """Query audit logs with filters"""
        query = db.query(AuditLog)
        
        if user_id:
            query = query.filter(AuditLog.user_id == user_id)
        if organization_id:
            query = query.filter(AuditLog.organization_id == organization_id)
        if action:
            query = query.filter(AuditLog.action == action)
        if resource_type:
            query = query.filter(AuditLog.resource_type == resource_type)
        if start_date:
            query = query.filter(AuditLog.timestamp >= start_date)
        if end_date:
            query = query.filter(AuditLog.timestamp <= end_date)
        
        logs = query.order_by(AuditLog.timestamp.desc()).limit(limit).offset(offset).all()
        
        return [log.to_dict() for log in logs]
    
    def get_user_activity(
        self,
        db: Session,
        user_id: str,
        days: int = 30,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """Get activity for a specific user"""
        from datetime import timedelta
        start_date = datetime.utcnow() - timedelta(days=days)
        
        return self.get_logs(
            db=db,
            user_id=user_id,
            start_date=start_date,
            limit=limit
        )
    
    def get_organization_activity(
        self,
        db: Session,
        organization_id: str,
        days: int = 30,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """Get activity for an organization"""
        from datetime import timedelta
        start_date = datetime.utcnow() - timedelta(days=days)
        
        return self.get_logs(
            db=db,
            organization_id=organization_id,
            start_date=start_date,
            limit=limit
        )
    
    def get_security_events(
        self,
        db: Session,
        organization_id: Optional[str] = None,
        days: int = 7,
        limit: int = 100
    ) -> List[Dict[str, Any]]:
        """Get security-related events"""
        from datetime import timedelta
        start_date = datetime.utcnow() - timedelta(days=days)
        
        security_actions = [
            AuditAction.LOGIN_FAILED.value,
            AuditAction.PERMISSION_DENIED.value,
            AuditAction.RATE_LIMIT_EXCEEDED.value,
            AuditAction.SUSPICIOUS_ACTIVITY.value,
        ]
        
        query = db.query(AuditLog).filter(
            AuditLog.action.in_(security_actions),
            AuditLog.timestamp >= start_date
        )
        
        if organization_id:
            query = query.filter(AuditLog.organization_id == organization_id)
        
        logs = query.order_by(AuditLog.timestamp.desc()).limit(limit).all()
        
        return [log.to_dict() for log in logs]


# Singleton instance
_audit_logger: Optional[AuditLogger] = None


def get_audit_logger() -> AuditLogger:
    """Get singleton AuditLogger instance"""
    global _audit_logger
    if _audit_logger is None:
        _audit_logger = AuditLogger()
    return _audit_logger
