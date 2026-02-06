# VisionAI Platform - Project Overview

## What is VisionAI Platform?

VisionAI Platform is an **enterprise-grade AI-powered image and video analysis platform**. Originally designed for wildlife detection (EcoScan Drone AI), it has evolved into a versatile platform supporting multiple use cases including security surveillance, retail analytics, traffic monitoring, and industrial inspection.

## Core Value Proposition

**"The only video analytics platform with Hybrid AI (ML + LLM) and automatic method selection"**

Unlike traditional video analytics that rely solely on ML models limited to trained classes, VisionAI combines:
- **YOLO11** for fast, accurate object detection with bounding boxes
- **Multi-Provider LLM** (Gemini, OpenAI, Anthropic) for scene understanding, context, and natural language descriptions
- **Smart Analysis Engine** that automatically selects the optimal method

## Key Features (v4.0.0)

| Feature | Description |
|---------|-------------|
| **Smart Analysis Engine** | Decision Engine auto-selects ML, LLM, or Hybrid mode |
| **Universal Object Detection** | Detect animals, vehicles, buildings, people, text, and more |
| **Video Analysis** | Process video streams with activity detection and people tracking |
| **Streaming Video Analysis** | Real-time SSE streaming - see results as each frame completes |
| **Multi-Provider LLM** | Gemini, OpenAI GPT-4V, Anthropic Claude with automatic fallback |
| **Activity Detection** | Zone-based monitoring, intrusion alerts, crowd analysis |
| **People Counting** | Unique tracking, entry/exit counting, heatmaps, dwell time |
| **Multi-Tenancy** | Organizations, team management, API keys, usage quotas |
| **Batch Processing** | Process multiple images from cloud storage automatically |
| **Cloud Storage Integration** | AWS S3, Google Drive, Azure Blob, Google Cloud Storage |
| **Enterprise Security** | JWT auth, API keys, audit logging, GDPR/CCPA compliance |
| **Billing Integration** | Stripe integration, usage metering, tiered pricing |
| **REST API & SDK** | Complete API with Python SDK for integration |

## Target Markets

| Industry | Application |
|----------|-------------|
| **Wildlife Conservation** | Species detection, population monitoring, habitat analysis |
| **Security & Surveillance** | Intrusion detection, perimeter monitoring, anomaly alerts |
| **Retail Analytics** | Customer counting, traffic flow, heatmaps, dwell time |
| **Smart Cities** | Traffic monitoring, crowd management, parking analysis |
| **Industrial** | Equipment inspection, safety compliance, defect detection |
| **Agriculture** | Crop health, pest detection, livestock monitoring |

## Smart Analysis Engine

The system automatically decides the best analysis approach:

| Image Type | Auto-Selected Method | Reason |
|------------|---------------------|--------|
| Simple urban scenes | **ML** (YOLO11) | Fast, accurate object detection |
| Wildlife/nature | **LLM** (Gemini) | Detailed species identification |
| Complex scenes | **Hybrid** | Best of both: ML boxes + LLM descriptions |
| Low complexity | **ML** | Quick processing |
| Text-heavy images | **LLM** | OCR capabilities |

## Pricing Tiers

| Tier | Monthly | Images | Video | Features |
|------|---------|--------|-------|----------|
| **Free** | $0 | 100 | 5 min | Basic analysis |
| **Starter** | $49 | 2,000 | 30 min | Standard analysis |
| **Professional** | $149 | 10,000 | 120 min | All modes, API access |
| **Business** | $399 | 50,000 | 500 min | Multi-user, priority support |
| **Enterprise** | Custom | Unlimited | Unlimited | SSO, SLA, dedicated support |

## Version History

- **v1.0** - Basic detection with manual mode selection
- **v2.0** - Added mangrove health analysis, environment comparison
- **v3.0** - Smart Analysis Engine, batch processing, cloud storage
- **v4.0** - Multi-provider LLM, activity detection, people counting, multi-tenancy, billing, enterprise features
- **v4.1** - Streaming video analysis with Server-Sent Events (SSE) for real-time progressive results

## Target Users

### Primary
- Security operations teams
- Retail analytics managers
- Smart city administrators
- Industrial operations managers

### Secondary
- Wildlife researchers and conservationists
- Drone operators for environmental surveys
- Government agencies
- Research institutions
