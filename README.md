# 🦁 EcoScan Drone AI - Wildlife Detection & Monitoring Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![React 19](https://img.shields.io/badge/react-19-blue.svg)](https://react.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green.svg)](https://fastapi.tiangolo.com/)

An advanced AI-powered system for wildlife detection, monitoring, and analysis from drone/aerial imagery. Built for conservation organizations, wildlife researchers, and environmental monitoring agencies.

---

## 🎯 Overview

EcoScan uses cutting-edge AI (Google Gemini Vision) to automatically detect and track wildlife from drone footage, providing real-time insights for conservation efforts. The system supports bulk processing of thousands of videos, custom model training, and precise geospatial mapping.

### Key Features

- 🤖 **AI-Powered Detection** - Automated species identification with confidence scoring
- 📹 **Bulk Video Processing** - Process thousands of videos simultaneously
- 🗺️ **Geospatial Mapping** - Precise GPS tracking and Google Maps integration
- 📊 **Advanced Analytics** - Species trends, population density, behavior analysis
- 🎯 **Custom ML Models** - Train species-specific detection models
- ☁️ **Multi-Cloud Storage** - Support for S3, GCS, Azure, Google Drive
- 📈 **Auto-Scaling** - Kubernetes-based infrastructure for any scale
- 💰 **Cost Optimization** - Adaptive sampling and budget controls

---

## 🚀 Quick Start

### For Users (Run Existing System)

**Option 1: Local Development**
```bash
# 1. Clone repository
git clone https://github.com/your-org/wildlife-animal-drone-ai-ml-project.git
cd wildlife-animal-drone-ai-ml-project

# 2. Start backend
cd backend
pip install -r requirements.txt
cp .env.example .env  # Add your API keys
uvicorn app.main:app --reload --port 5000

# 3. Start frontend (in new terminal)
cd frontend
npm install
npm run dev

# 4. Open browser
open http://localhost:5173
```

**Option 2: Docker Compose**
```bash
docker-compose up -d
open http://localhost:5173
```

📖 **Detailed Setup**: [Backend Setup](./backend/BACKEND_SETUP.md) | [Frontend Setup](./frontend/QUICK_START.md)

---

### For Developers (Scaling & Advanced Features)

**Want to process bulk videos? Train custom models?**

🎯 **Start here**: [Scaling Documentation Index](./docs/SCALING_INDEX.md)

**Choose your path:**

| You want to... | Documentation | Time | Difficulty |
|---------------|---------------|------|------------|
| Test bulk processing locally | [Quick Start Scaling](./docs/QUICK_START_SCALING.md) | 2-4 hours | 🟢 Easy |
| Deploy to cloud (GCP/AWS) | [Implementation Guide](./docs/IMPLEMENTATION_GUIDE.md) | 1-2 weeks | 🟡 Medium |
| Understand full architecture | [System Design](./docs/SCALING_SYSTEM_DESIGN.md) | 2-3 hours reading | 🟡 Medium |
| Train custom AI models | [System Design §3](./docs/SCALING_SYSTEM_DESIGN.md#3-custom-model-training--deployment) | 1-2 weeks | 🔴 Advanced |
| Build production system | All docs + Implementation | 4-8 weeks | 🔴 Advanced |

---

## 📋 System Requirements

### Minimum (Local Development)
- **OS**: macOS, Linux, or Windows with WSL2
- **RAM**: 8GB
- **Storage**: 20GB free space
- **Software**: Python 3.10+, Node.js 18+, Docker (optional)

### Recommended (Cloud Deployment)
- **Cloud**: GCP, AWS, or Azure account
- **Kubernetes**: GKE, EKS, or AKS cluster
- **Database**: PostgreSQL 15+ or MySQL 8+
- **Cache**: Redis 7+
- **Storage**: Cloud object storage (S3/GCS/Azure Blob)

### For Custom Models
- **GPU**: NVIDIA T4 or better
- **RAM**: 16GB+
- **Storage**: 50GB+ for training data

---

## 🏗️ Architecture

### Current POC Architecture
```
┌─────────────┐
│   Browser   │
│  (React)    │──────> Gemini API
│  + Gemini   │        (Vision AI)
└─────────────┘
      │
      └──> localStorage
           (5MB limit)
```

### Production Architecture (After Scaling)
```
┌──────────────┐      ┌───────────────┐      ┌──────────────┐
│   Frontend   │─────▶│   API Server  │─────▶│   Database   │
│   (React)    │      │   (FastAPI)   │      │ (PostgreSQL) │
└──────────────┘      └───────┬───────┘      └──────────────┘
                              │
                    ┌─────────┴─────────┐
                    │   Redis Queue     │
                    └─────────┬─────────┘
                              │
            ┌─────────────────┼─────────────────┐
            │                 │                 │
     ┌──────▼──────┐   ┌──────▼──────┐   ┌──────▼──────┐
     │  Worker 1   │   │  Worker 2   │   │  Worker N   │
     │  (CPU)      │   │  (GPU)      │   │  (GPU)      │
     └─────────────┘   └─────────────┘   └─────────────┘
            │                 │                 │
            └─────────────────┼─────────────────┘
                              │
                    ┌─────────▼─────────┐
                    │  Object Storage   │
                    │  (S3/GCS/Azure)   │
                    └───────────────────┘
```

📖 **Full Architecture**: [High Level Design](./docs/HLD_HIGH_LEVEL_DESIGN.md)

---

## 📊 What Can You Do?

### Current Features (POC)

✅ **Upload & Analyze**
- Upload videos or images
- Real-time AI detection
- Species identification
- Confidence scoring
- Bounding box visualization

✅ **Live Dashboard**
- Real-time detection feed
- Species count statistics
- Recent activity timeline
- Interactive radar map

✅ **Analytics**
- Species breakdown charts
- Time series trends
- Confidence distribution
- Export to CSV/JSON

✅ **Mission Reports**
- Filterable detection history
- Detailed metadata
- Thumbnail previews
- GPS coordinates (if available)

### New Capabilities (After Scaling)

🚀 **Bulk Processing**
- Process 1000s of videos simultaneously
- Automated storage monitoring
- Batch job management
- Progress tracking

🚀 **Custom Models**
- Train species-specific detectors
- Behavior analysis models
- Model versioning & A/B testing
- Performance monitoring

🚀 **Advanced Mapping**
- Multi-source GPS extraction
- Coordinate refinement
- Movement track visualization
- Clustering & heatmaps

🚀 **Cost Optimization**
- Adaptive frame sampling
- Budget limits & alerts
- Cost tracking per job
- Spot instance support

---

## 🎬 Demo & Screenshots

### Dashboard View
![Dashboard](./docs/screenshots/poc-analytics.png)

### Live Operations
![Live Ops](./docs/screenshots/poc-live-ops.png)

### Mission Reports
![Reports](./docs/screenshots/poc-mission-reports.png)

📖 **More Screenshots**: [Screenshots Index](./docs/SCREENSHOTS_INDEX.md)

---

## 📚 Documentation

### Getting Started
- [Project Context](./PROJECT_CONTEXT.md) - Overview and goals
- [Setup Guide](./SETUP.md) - Installation instructions
- [Backend Setup](./backend/BACKEND_SETUP.md) - API server setup
- [Frontend Setup](./frontend/QUICK_START.md) - UI setup

### For Developers
- 🔥 **[Scaling Index](./docs/SCALING_INDEX.md)** - START HERE for bulk processing
- [Quick Start Scaling](./docs/QUICK_START_SCALING.md) - Local bulk processing in 2 hours
- [System Design](./docs/SCALING_SYSTEM_DESIGN.md) - Complete architecture
- [Implementation Guide](./docs/IMPLEMENTATION_GUIDE.md) - Production deployment

### Architecture & Design
- [High Level Design](./docs/HLD_HIGH_LEVEL_DESIGN.md) - System architecture
- [Low Level Design](./docs/LLD_LOW_LEVEL_DESIGN.md) - Component details
- [Architecture & Scaling](./docs/ARCHITECTURE_AND_SCALING.md) - Scaling strategy
- [System Design](./docs/SYSTEM_DESIGN.md) - Technical specifications

### Features & Guides
- [Interactive Flow](./docs/INTERACTIVE_FLOW.md) - User journey
- [Google Maps Integration](./SETUP_GOOGLE_MAPS.md) - Maps setup
- [Roadmap](./docs/ROADMAP_AND_FUTURE_PLAN.md) - Future plans

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19 with TypeScript
- **Build**: Vite 6
- **Styling**: Tailwind CSS v4
- **Maps**: Google Maps JavaScript API
- **Charts**: Recharts
- **State**: React Context + Hooks

### Backend
- **Framework**: FastAPI 0.115
- **Language**: Python 3.10+
- **Database**: PostgreSQL 15 / MySQL 8
- **ORM**: SQLAlchemy 2.0
- **Cache**: Redis 7
- **Queue**: Celery (optional)

### AI & ML
- **Primary**: Google Gemini 2.0 Flash
- **Custom Models**: YOLOv8, PyTorch, ONNX
- **Image Processing**: OpenCV, Pillow
- **Video**: FFmpeg

### Infrastructure
- **Container**: Docker
- **Orchestration**: Kubernetes (GKE/EKS/AKS)
- **Storage**: S3, GCS, Azure Blob, Google Drive
- **Monitoring**: Prometheus, Grafana
- **CI/CD**: GitHub Actions, Cloud Build

---

## 💰 Cost Estimates

### POC (Current)
- **Hosting**: Free (localhost)
- **AI API**: ~$0.002 per frame
- **Storage**: Local (free)
- **Total**: ~$1-5 per 100 videos

### Production (After Scaling)

**Small Scale** (100 videos/day)
- Compute: $50-100/month
- Storage: $10-20/month
- AI API: $20-50/month
- **Total: ~$100-200/month**

**Medium Scale** (1000 videos/day)
- Compute: $500-800/month
- Storage: $100-200/month
- AI API: $200-500/month
- **Total: ~$800-1500/month**

**Large Scale** (10,000 videos/day)
- Compute: $2000-4000/month
- Storage: $500-1000/month
- AI API: $2000-5000/month
- **Total: ~$5000-10,000/month**

💡 **Tip**: Custom models can reduce AI API costs by 60-80%

📖 **More details**: [Cost Optimization](./docs/SCALING_SYSTEM_DESIGN.md#6-cost-optimization)

---

## 🤝 Contributing

We welcome contributions! Whether it's:
- 🐛 Bug reports
- 💡 Feature suggestions
- 📝 Documentation improvements
- 🔧 Code contributions

**Before contributing:**
1. Read [Contributing Guidelines](./CONTRIBUTING.md) (if exists)
2. Check [open issues](https://github.com/your-org/repo/issues)
3. Fork the repository
4. Create a feature branch
5. Submit a pull request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](./LICENSE) file for details.

---

## 🌟 Acknowledgments

- **Google Gemini** - AI Vision capabilities
- **React Team** - Amazing frontend framework
- **FastAPI** - High-performance Python API
- **Wildlife Conservation Community** - Inspiration and feedback

---

## 📞 Support & Contact

### Documentation
- 📖 [Full Documentation](./docs/)
- 🚀 [Quick Start Guide](./docs/QUICK_START_SCALING.md)
- 🏗️ [System Architecture](./docs/SCALING_SYSTEM_DESIGN.md)

### Community
- 💬 [GitHub Discussions](https://github.com/your-org/repo/discussions)
- 🐛 [Issue Tracker](https://github.com/your-org/repo/issues)
- 📧 Email: support@ecoscan.example.com

### For Enterprises
- 📊 Custom deployments
- 🎓 Training & support
- 🔧 Feature development
- 📧 Contact: enterprise@ecoscan.example.com

---

## 🗺️ Roadmap

### ✅ Completed (POC)
- Basic video analysis
- Species detection
- Real-time dashboard
- Mission reports

### 🚧 In Progress (Phase 1)
- Bulk processing system
- Worker auto-scaling
- Progress monitoring
- Cost tracking

### 📅 Planned (Phase 2-3)
- Custom model training
- Advanced GPS mapping
- Real-time streaming
- Multi-region deployment
- Enterprise features

📖 **Detailed Roadmap**: [Roadmap & Future Plan](./docs/ROADMAP_AND_FUTURE_PLAN.md)

---

## ⚡ Quick Links

| I want to... | Link |
|-------------|------|
| Run the app locally | [Backend Setup](./backend/BACKEND_SETUP.md) |
| Process bulk videos | [Scaling Quick Start](./docs/QUICK_START_SCALING.md) |
| Deploy to production | [Implementation Guide](./docs/IMPLEMENTATION_GUIDE.md) |
| Understand architecture | [System Design](./docs/SCALING_SYSTEM_DESIGN.md) |
| Train custom models | [System Design §3](./docs/SCALING_SYSTEM_DESIGN.md#3-custom-model-training--deployment) |
| See screenshots | [Screenshots](./docs/SCREENSHOTS_INDEX.md) |
| Check roadmap | [Roadmap](./docs/ROADMAP_AND_FUTURE_PLAN.md) |
| Report a bug | [Issues](https://github.com/your-org/repo/issues) |

---

<div align="center">

**Built with ❤️ for wildlife conservation**

[⭐ Star on GitHub](https://github.com/your-org/repo) • 
[📖 Documentation](./docs/) • 
[🐛 Report Bug](https://github.com/your-org/repo/issues) • 
[💡 Request Feature](https://github.com/your-org/repo/issues)

</div>
