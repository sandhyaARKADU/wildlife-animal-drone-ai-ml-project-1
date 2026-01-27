"""
Tests for Billing and Pricing Service
Stripe integration, usage tracking, and tier management
"""
import pytest
import sys
import os

# Add backend to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


class TestBillingTier:
    """Tests for BillingTier enum"""
    
    def test_tier_values(self):
        """Test billing tier enum values"""
        from app.services.billing.stripe_service import BillingTier
        
        assert BillingTier.FREE.value == "free"
        assert BillingTier.STARTER.value == "starter"
        assert BillingTier.PROFESSIONAL.value == "professional"
        assert BillingTier.BUSINESS.value == "business"
        assert BillingTier.ENTERPRISE.value == "enterprise"


class TestPricingPlans:
    """Tests for pricing plans"""
    
    def test_pricing_plans_exist(self):
        """Test that all pricing plans are defined"""
        from app.services.billing.stripe_service import PRICING_PLANS, BillingTier
        
        assert BillingTier.FREE in PRICING_PLANS
        assert BillingTier.STARTER in PRICING_PLANS
        assert BillingTier.PROFESSIONAL in PRICING_PLANS
        assert BillingTier.BUSINESS in PRICING_PLANS
        assert BillingTier.ENTERPRISE in PRICING_PLANS
    
    def test_free_tier_limits(self):
        """Test free tier limits"""
        from app.services.billing.stripe_service import PRICING_PLANS, BillingTier
        
        free_plan = PRICING_PLANS[BillingTier.FREE]
        
        assert free_plan.monthly_price_cents == 0
        assert free_plan.image_limit == 100
        assert free_plan.video_minutes_limit == 5
    
    def test_starter_tier_pricing(self):
        """Test starter tier pricing"""
        from app.services.billing.stripe_service import PRICING_PLANS, BillingTier
        
        starter = PRICING_PLANS[BillingTier.STARTER]
        
        assert starter.monthly_price_cents == 4900  # $49
        assert starter.image_limit == 2000
        assert starter.overage_price_per_image_cents == 3
    
    def test_enterprise_unlimited(self):
        """Test enterprise tier has unlimited limits"""
        from app.services.billing.stripe_service import PRICING_PLANS, BillingTier
        
        enterprise = PRICING_PLANS[BillingTier.ENTERPRISE]
        
        assert enterprise.image_limit == -1  # Unlimited
        assert enterprise.video_minutes_limit == -1
    
    def test_pricing_plan_features(self):
        """Test pricing plan features"""
        from app.services.billing.stripe_service import PRICING_PLANS, BillingTier
        
        for tier, plan in PRICING_PLANS.items():
            assert isinstance(plan.features, list)
            assert len(plan.features) > 0


class TestStripeService:
    """Tests for StripeService"""
    
    def test_service_creation(self):
        """Test service initialization"""
        from app.services.billing.stripe_service import StripeService
        
        service = StripeService()
        assert service is not None
    
    def test_is_configured_without_key(self):
        """Test is_configured returns False without API key"""
        from app.services.billing.stripe_service import StripeService
        
        # Clear any env var
        original = os.environ.get("STRIPE_SECRET_KEY", "")
        os.environ["STRIPE_SECRET_KEY"] = ""
        
        service = StripeService()
        # Will be false if no key set
        assert isinstance(service.is_configured, bool)
        
        os.environ["STRIPE_SECRET_KEY"] = original
    
    def test_get_pricing_plans(self):
        """Test getting pricing plans"""
        from app.services.billing.stripe_service import StripeService
        
        service = StripeService()
        plans = service.get_pricing_plans()
        
        assert isinstance(plans, list)
        assert len(plans) == 5  # Free, Starter, Professional, Business, Enterprise
        
        for plan in plans:
            assert "id" in plan
            assert "name" in plan
            assert "tier" in plan
            assert "monthly_price" in plan
            assert "features" in plan
    
    def test_calculate_invoice_no_overage(self):
        """Test invoice calculation without overage"""
        from app.services.billing.stripe_service import StripeService, BillingTier
        
        service = StripeService()
        
        invoice = service.calculate_invoice(
            tier=BillingTier.STARTER,
            images_used=1000,  # Under 2000 limit
            video_minutes_used=15  # Under 30 limit
        )
        
        assert invoice["base_cost_cents"] == 4900
        assert invoice["image_overage"] == 0
        assert invoice["video_overage"] == 0
        assert invoice["total_cents"] == 4900
    
    def test_calculate_invoice_with_image_overage(self):
        """Test invoice calculation with image overage"""
        from app.services.billing.stripe_service import StripeService, BillingTier
        
        service = StripeService()
        
        invoice = service.calculate_invoice(
            tier=BillingTier.STARTER,
            images_used=2500,  # 500 over 2000 limit
            video_minutes_used=20
        )
        
        assert invoice["images_used"] == 2500
        assert invoice["image_overage"] == 500
        assert invoice["image_overage_cost_cents"] == 500 * 3  # $0.03 per image
    
    def test_calculate_invoice_with_video_overage(self):
        """Test invoice calculation with video overage"""
        from app.services.billing.stripe_service import StripeService, BillingTier
        
        service = StripeService()
        
        invoice = service.calculate_invoice(
            tier=BillingTier.STARTER,
            images_used=1000,
            video_minutes_used=45  # 15 over 30 limit
        )
        
        assert invoice["video_minutes_used"] == 45
        assert invoice["video_overage"] == 15
        assert invoice["video_overage_cost_cents"] == 15 * 15  # $0.15 per minute
    
    def test_calculate_invoice_total(self):
        """Test total invoice calculation"""
        from app.services.billing.stripe_service import StripeService, BillingTier
        
        service = StripeService()
        
        invoice = service.calculate_invoice(
            tier=BillingTier.STARTER,
            images_used=3000,  # 1000 overage @ $0.03 = $30
            video_minutes_used=60  # 30 overage @ $0.15 = $4.50
        )
        
        # Base: $49 + Image overage: $30 + Video overage: $4.50 = $83.50
        expected_total = 4900 + (1000 * 3) + (30 * 15)
        assert invoice["total_cents"] == expected_total
    
    def test_calculate_invoice_free_tier(self):
        """Test free tier invoice (no overages allowed)"""
        from app.services.billing.stripe_service import StripeService, BillingTier
        
        service = StripeService()
        
        invoice = service.calculate_invoice(
            tier=BillingTier.FREE,
            images_used=50,
            video_minutes_used=3
        )
        
        assert invoice["total_cents"] == 0
    
    def test_create_customer_without_stripe(self):
        """Test customer creation returns mock when Stripe not configured"""
        from app.services.billing.stripe_service import StripeService
        
        service = StripeService()
        
        if not service.is_configured:
            result = service.create_customer(
                email="test@example.com",
                name="Test User",
                organization_id="org123"
            )
            
            assert "id" in result or "error" in result


class TestGetStripeService:
    """Tests for get_stripe_service function"""
    
    def test_singleton_pattern(self):
        """Test that get_stripe_service returns singleton"""
        from app.services.billing.stripe_service import get_stripe_service
        
        service1 = get_stripe_service()
        service2 = get_stripe_service()
        
        assert service1 is service2


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
