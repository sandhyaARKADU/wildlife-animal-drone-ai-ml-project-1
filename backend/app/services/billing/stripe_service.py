"""
Stripe Billing Service
Usage-based billing integration with Stripe
"""
import os
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any, Callable, TypeVar
from dataclasses import dataclass
from enum import Enum

from config import settings
from app.utils.retry import call_with_retry
from app.utils.circuit_breaker import get_circuit

T = TypeVar("T")


class BillingTier(str, Enum):
    """Subscription tiers"""
    FREE = "free"
    STARTER = "starter"
    PROFESSIONAL = "professional"
    BUSINESS = "business"
    ENTERPRISE = "enterprise"


@dataclass
class PricingPlan:
    """Pricing plan definition"""
    id: str
    name: str
    tier: BillingTier
    monthly_price_cents: int
    annual_price_cents: int
    image_limit: int
    video_minutes_limit: int
    overage_price_per_image_cents: int
    overage_price_per_video_minute_cents: int
    features: List[str]


# Pricing plans
PRICING_PLANS = {
    BillingTier.FREE: PricingPlan(
        id="plan_free",
        name="Free",
        tier=BillingTier.FREE,
        monthly_price_cents=0,
        annual_price_cents=0,
        image_limit=100,
        video_minutes_limit=5,
        overage_price_per_image_cents=0,  # No overage allowed
        overage_price_per_video_minute_cents=0,
        features=["Basic analysis", "Community support"]
    ),
    BillingTier.STARTER: PricingPlan(
        id="plan_starter",
        name="Starter",
        tier=BillingTier.STARTER,
        monthly_price_cents=4900,  # $49
        annual_price_cents=47000,  # $470 (2 months free)
        image_limit=2000,
        video_minutes_limit=30,
        overage_price_per_image_cents=3,  # $0.03 per image
        overage_price_per_video_minute_cents=15,  # $0.15 per minute
        features=["Basic analysis", "Batch processing", "Email support", "API access"]
    ),
    BillingTier.PROFESSIONAL: PricingPlan(
        id="plan_professional",
        name="Professional",
        tier=BillingTier.PROFESSIONAL,
        monthly_price_cents=19900,  # $199
        annual_price_cents=190000,  # $1900
        image_limit=15000,
        video_minutes_limit=180,
        overage_price_per_image_cents=2,
        overage_price_per_video_minute_cents=10,
        features=["All Starter features", "Cloud storage", "Reports", "Priority support", "Webhooks"]
    ),
    BillingTier.BUSINESS: PricingPlan(
        id="plan_business",
        name="Business",
        tier=BillingTier.BUSINESS,
        monthly_price_cents=49900,  # $499
        annual_price_cents=479000,  # $4790
        image_limit=50000,
        video_minutes_limit=600,
        overage_price_per_image_cents=1,
        overage_price_per_video_minute_cents=8,
        features=["All Professional features", "Custom models", "Dedicated support", "SLA"]
    ),
    BillingTier.ENTERPRISE: PricingPlan(
        id="plan_enterprise",
        name="Enterprise",
        tier=BillingTier.ENTERPRISE,
        monthly_price_cents=0,  # Custom pricing
        annual_price_cents=0,
        image_limit=-1,  # Unlimited
        video_minutes_limit=-1,
        overage_price_per_image_cents=0,
        overage_price_per_video_minute_cents=0,
        features=["All Business features", "SSO/SAML", "Audit logs", "On-premise", "Custom SLA", "Dedicated infrastructure"]
    ),
}


class StripeService:
    """
    Stripe billing service for subscription and usage-based billing.
    
    Features:
    - Subscription management
    - Usage tracking and metering
    - Invoice generation
    - Payment method management
    """
    
    def __init__(self):
        self.api_key = os.getenv("STRIPE_SECRET_KEY", "")
        self.webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET", "")
        self._stripe = None
        self._initialized = False
    
    @property
    def is_configured(self) -> bool:
        return bool(self.api_key)
    
    def _get_stripe(self):
        """Get Stripe client"""
        if self._stripe is None:
            try:
                import stripe
                stripe.api_key = self.api_key
                self._stripe = stripe
                self._initialized = True
            except ImportError:
                raise ImportError("stripe package not installed")
        return self._stripe

    def _api_call(self, fn: Callable[[], T]) -> T:
        """Run a Stripe API call with retry and circuit breaker."""
        circuit = get_circuit("stripe")
        return circuit.call(lambda: call_with_retry(fn))
    
    # =========================================================================
    # Customer Management
    # =========================================================================
    
    def create_customer(
        self,
        email: str,
        name: Optional[str] = None,
        organization_id: Optional[str] = None,
        metadata: Optional[Dict] = None
    ) -> Dict[str, Any]:
        """Create a Stripe customer"""
        if not self.is_configured:
            return {"error": "Stripe not configured", "id": f"cus_mock_{organization_id}"}
        
        try:
            stripe = self._get_stripe()
            
            customer_data = {
                "email": email,
                "metadata": {
                    "organization_id": organization_id,
                    **(metadata or {})
                }
            }
            
            if name:
                customer_data["name"] = name
            
            customer = self._api_call(lambda: stripe.Customer.create(**customer_data))
            
            return {
                "id": customer.id,
                "email": customer.email,
                "name": customer.name,
                "created": customer.created,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    def get_customer(self, customer_id: str) -> Dict[str, Any]:
        """Get customer details"""
        if not self.is_configured:
            return {"error": "Stripe not configured"}
        
        try:
            stripe = self._get_stripe()
            customer = self._api_call(lambda: stripe.Customer.retrieve(customer_id))
            
            return {
                "id": customer.id,
                "email": customer.email,
                "name": customer.name,
                "created": customer.created,
                "subscriptions": [
                    {"id": sub.id, "status": sub.status, "plan": sub.plan.id}
                    for sub in customer.subscriptions.data
                ] if customer.subscriptions else [],
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    # =========================================================================
    # Subscription Management
    # =========================================================================
    
    def create_subscription(
        self,
        customer_id: str,
        plan_id: str,
        trial_days: int = 0
    ) -> Dict[str, Any]:
        """Create a subscription"""
        if not self.is_configured:
            return {
                "error": "Stripe not configured",
                "id": f"sub_mock_{customer_id}",
                "status": "active"
            }
        
        try:
            stripe = self._get_stripe()
            
            subscription_data = {
                "customer": customer_id,
                "items": [{"price": plan_id}],
            }
            
            if trial_days > 0:
                subscription_data["trial_period_days"] = trial_days
            
            subscription = self._api_call(
                lambda: stripe.Subscription.create(**subscription_data)
            )
            
            return {
                "id": subscription.id,
                "status": subscription.status,
                "current_period_start": subscription.current_period_start,
                "current_period_end": subscription.current_period_end,
                "trial_end": subscription.trial_end,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    def cancel_subscription(
        self,
        subscription_id: str,
        at_period_end: bool = True
    ) -> Dict[str, Any]:
        """Cancel a subscription"""
        if not self.is_configured:
            return {"error": "Stripe not configured", "status": "canceled"}
        
        try:
            stripe = self._get_stripe()
            
            if at_period_end:
                subscription = self._api_call(
                    lambda: stripe.Subscription.modify(
                        subscription_id, cancel_at_period_end=True
                    )
                )
            else:
                subscription = self._api_call(
                    lambda: stripe.Subscription.delete(subscription_id)
                )
            
            return {
                "id": subscription.id,
                "status": subscription.status,
                "cancel_at_period_end": subscription.cancel_at_period_end,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    def update_subscription(
        self,
        subscription_id: str,
        new_plan_id: str
    ) -> Dict[str, Any]:
        """Upgrade/downgrade subscription"""
        if not self.is_configured:
            return {"error": "Stripe not configured"}
        
        try:
            stripe = self._get_stripe()
            
            subscription = self._api_call(
                lambda: stripe.Subscription.retrieve(subscription_id)
            )
            
            self._api_call(
                lambda: stripe.Subscription.modify(
                    subscription_id,
                    items=[{
                        "id": subscription["items"]["data"][0].id,
                        "price": new_plan_id,
                    }],
                    proration_behavior="create_prorations"
                )
            )
            
            return {
                "id": subscription.id,
                "status": "updated",
                "new_plan": new_plan_id,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    # =========================================================================
    # Usage Reporting
    # =========================================================================
    
    def report_usage(
        self,
        subscription_item_id: str,
        quantity: int,
        timestamp: Optional[int] = None,
        action: str = "increment"  # increment or set
    ) -> Dict[str, Any]:
        """Report usage for metered billing"""
        if not self.is_configured:
            return {"error": "Stripe not configured", "quantity": quantity}
        
        try:
            stripe = self._get_stripe()
            
            usage_record = self._api_call(
                lambda: stripe.SubscriptionItem.create_usage_record(
                    subscription_item_id,
                    quantity=quantity,
                    timestamp=timestamp or int(datetime.utcnow().timestamp()),
                    action=action,
                )
            )
            
            return {
                "id": usage_record.id,
                "quantity": usage_record.quantity,
                "timestamp": usage_record.timestamp,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    def get_usage_summary(
        self,
        subscription_item_id: str,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None
    ) -> Dict[str, Any]:
        """Get usage summary for a subscription item"""
        if not self.is_configured:
            return {"error": "Stripe not configured"}
        
        try:
            stripe = self._get_stripe()
            
            # Default to current billing period
            if not start_date:
                start_date = datetime.utcnow().replace(day=1)
            if not end_date:
                end_date = datetime.utcnow()
            
            summaries = self._api_call(
                lambda: stripe.SubscriptionItem.list_usage_record_summaries(
                    subscription_item_id, limit=100
                )
            )
            
            return {
                "subscription_item_id": subscription_item_id,
                "summaries": [
                    {
                        "id": s.id,
                        "total_usage": s.total_usage,
                        "period_start": s.period.start,
                        "period_end": s.period.end,
                    }
                    for s in summaries.data
                ]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    # =========================================================================
    # Invoice Management
    # =========================================================================
    
    def get_upcoming_invoice(self, customer_id: str) -> Dict[str, Any]:
        """Get upcoming invoice for a customer"""
        if not self.is_configured:
            return {"error": "Stripe not configured"}
        
        try:
            stripe = self._get_stripe()
            
            invoice = self._api_call(
                lambda: stripe.Invoice.upcoming(customer=customer_id)
            )
            
            return {
                "amount_due": invoice.amount_due,
                "currency": invoice.currency,
                "period_start": invoice.period_start,
                "period_end": invoice.period_end,
                "lines": [
                    {
                        "description": line.description,
                        "amount": line.amount,
                        "quantity": line.quantity,
                    }
                    for line in invoice.lines.data
                ]
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    def list_invoices(
        self,
        customer_id: str,
        limit: int = 10
    ) -> List[Dict[str, Any]]:
        """List invoices for a customer"""
        if not self.is_configured:
            return [{"error": "Stripe not configured"}]
        
        try:
            stripe = self._get_stripe()
            
            invoices = self._api_call(
                lambda: stripe.Invoice.list(customer=customer_id, limit=limit)
            )
            
            return [
                {
                    "id": inv.id,
                    "amount_due": inv.amount_due,
                    "amount_paid": inv.amount_paid,
                    "status": inv.status,
                    "created": inv.created,
                    "invoice_pdf": inv.invoice_pdf,
                }
                for inv in invoices.data
            ]
            
        except Exception as e:
            return [{"error": str(e)}]
    
    # =========================================================================
    # Webhook Handling
    # =========================================================================
    
    def verify_webhook(self, payload: bytes, signature: str) -> Dict[str, Any]:
        """Verify and parse Stripe webhook"""
        if not self.is_configured or not self.webhook_secret:
            return {"error": "Webhook not configured"}
        
        try:
            stripe = self._get_stripe()
            
            event = self._api_call(
                lambda: stripe.Webhook.construct_event(
                    payload, signature, self.webhook_secret
                )
            )
            
            return {
                "type": event.type,
                "data": event.data.object,
                "id": event.id,
            }
            
        except Exception as e:
            return {"error": str(e)}
    
    # =========================================================================
    # Pricing
    # =========================================================================
    
    def get_pricing_plans(self) -> List[Dict[str, Any]]:
        """Get all pricing plans"""
        return [
            {
                "id": plan.id,
                "name": plan.name,
                "tier": plan.tier.value,
                "monthly_price": plan.monthly_price_cents / 100,
                "annual_price": plan.annual_price_cents / 100,
                "image_limit": plan.image_limit,
                "video_minutes_limit": plan.video_minutes_limit,
                "overage_price_per_image": plan.overage_price_per_image_cents / 100,
                "overage_price_per_video_minute": plan.overage_price_per_video_minute_cents / 100,
                "features": plan.features,
            }
            for plan in PRICING_PLANS.values()
        ]
    
    def calculate_invoice(
        self,
        tier: BillingTier,
        images_used: int,
        video_minutes_used: int
    ) -> Dict[str, Any]:
        """Calculate invoice for usage"""
        plan = PRICING_PLANS[tier]
        
        base_cost = plan.monthly_price_cents
        
        # Calculate overages
        image_overage = max(0, images_used - plan.image_limit)
        video_overage = max(0, video_minutes_used - plan.video_minutes_limit)
        
        image_overage_cost = image_overage * plan.overage_price_per_image_cents
        video_overage_cost = video_overage * plan.overage_price_per_video_minute_cents
        
        total = base_cost + image_overage_cost + video_overage_cost
        
        return {
            "tier": tier.value,
            "base_cost_cents": base_cost,
            "images_used": images_used,
            "images_included": plan.image_limit,
            "image_overage": image_overage,
            "image_overage_cost_cents": image_overage_cost,
            "video_minutes_used": video_minutes_used,
            "video_minutes_included": plan.video_minutes_limit,
            "video_overage": video_overage,
            "video_overage_cost_cents": video_overage_cost,
            "total_cents": total,
            "total_dollars": total / 100,
        }


# Singleton instance
_stripe_service: Optional[StripeService] = None


def get_stripe_service() -> StripeService:
    """Get singleton StripeService instance"""
    global _stripe_service
    if _stripe_service is None:
        _stripe_service = StripeService()
    return _stripe_service
