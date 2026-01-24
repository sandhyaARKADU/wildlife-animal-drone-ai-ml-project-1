# VisionAI Platform - On-Premise Deployment Guide

This guide covers deploying VisionAI Platform in your own infrastructure for enterprise customers.

## Prerequisites

### Hardware Requirements

| Component | Minimum | Recommended |
|-----------|---------|-------------|
| CPU | 8 cores | 16+ cores |
| RAM | 32 GB | 64+ GB |
| Storage | 500 GB SSD | 2+ TB NVMe |
| GPU (optional) | NVIDIA T4 | NVIDIA A10/A100 |

### Software Requirements

- Docker 24.0+
- Docker Compose 2.20+
- Kubernetes 1.28+ (for production)
- MySQL 8.0+ or PostgreSQL 14+
- Redis 7.0+
- NGINX or HAProxy (load balancer)

## Quick Start with Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/visionai-platform.git
cd visionai-platform
```

### 2. Configure Environment

```bash
# Copy production environment template
cp backend/env.production.example backend/.env

# Generate secure secrets
python -c "import secrets; print('SECRET_KEY=' + secrets.token_urlsafe(64))" >> backend/.env
python -c "import secrets; print('JWT_SECRET_KEY=' + secrets.token_urlsafe(64))" >> backend/.env

# Edit configuration
nano backend/.env
```

**Required Configuration:**

```env
ENVIRONMENT=production
DEBUG=false

# Security (REQUIRED - replace with your own)
SECRET_KEY=<your-64-char-secret>
JWT_SECRET_KEY=<your-64-char-secret>

# Database
DATABASE_URL=mysql+pymysql://visionai:password@db:3306/visionai_prod

# AI Services
GEMINI_API_KEY=<your-gemini-api-key>

# CORS (your frontend domain)
CORS_ORIGINS=https://app.yourdomain.com
```

### 3. Deploy with Docker Compose

```bash
# Build and start services
docker-compose -f docker-compose.yml up -d

# Check status
docker-compose ps

# View logs
docker-compose logs -f api
```

### 4. Initialize Database

```bash
# Run migrations
docker-compose exec api python -m alembic upgrade head

# Create admin user
docker-compose exec api python scripts/create_admin.py
```

### 5. Configure SSL/TLS

We recommend using a reverse proxy (NGINX, Traefik, or Caddy) for SSL termination:

```nginx
# /etc/nginx/sites-available/visionai
server {
    listen 443 ssl http2;
    server_name api.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/api.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.yourdomain.com/privkey.pem;

    location / {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }

    # Upload size limit
    client_max_body_size 500M;
}
```

---

## Production Kubernetes Deployment

### Architecture

```
                    ┌─────────────────────────────────────────┐
                    │           Ingress Controller            │
                    │         (NGINX/Traefik/Istio)           │
                    └────────────────┬────────────────────────┘
                                     │
                    ┌────────────────┴────────────────────────┐
                    │                                         │
           ┌────────▼────────┐                    ┌───────────▼───────────┐
           │   API Service   │                    │   Frontend Service    │
           │   (FastAPI)     │                    │   (React/Nginx)       │
           │   Replicas: 3+  │                    │   Replicas: 2+        │
           └────────┬────────┘                    └───────────────────────┘
                    │
    ┌───────────────┼───────────────────────────────────┐
    │               │                                   │
┌───▼───┐    ┌──────▼──────┐    ┌──────────┐    ┌───────▼───────┐
│ Redis │    │   MySQL     │    │   S3     │    │  ML Workers   │
│       │    │  (Primary)  │    │ Storage  │    │  (GPU Nodes)  │
└───────┘    └──────┬──────┘    └──────────┘    └───────────────┘
                    │
             ┌──────▼──────┐
             │   MySQL     │
             │  (Replica)  │
             └─────────────┘
```

### Helm Chart Values

```yaml
# values.yaml
replicaCount: 3

image:
  repository: your-registry/visionai-api
  tag: "3.0.0"
  pullPolicy: IfNotPresent

resources:
  requests:
    memory: "2Gi"
    cpu: "1000m"
  limits:
    memory: "8Gi"
    cpu: "4000m"

env:
  ENVIRONMENT: production
  DEBUG: "false"
  DATABASE_URL: "mysql+pymysql://user:pass@mysql:3306/visionai"
  REDIS_URL: "redis://redis:6379/0"

secrets:
  - name: visionai-secrets
    keys:
      - SECRET_KEY
      - JWT_SECRET_KEY
      - GEMINI_API_KEY

ingress:
  enabled: true
  className: nginx
  annotations:
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/proxy-body-size: 500m
  hosts:
    - host: api.yourdomain.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: visionai-tls
      hosts:
        - api.yourdomain.com

autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70
```

### Deploy to Kubernetes

```bash
# Create namespace
kubectl create namespace visionai

# Create secrets
kubectl create secret generic visionai-secrets \
  --from-literal=SECRET_KEY="$(openssl rand -base64 64)" \
  --from-literal=JWT_SECRET_KEY="$(openssl rand -base64 64)" \
  --from-literal=GEMINI_API_KEY="your-api-key" \
  -n visionai

# Deploy with Helm
helm install visionai ./helm/visionai \
  -f values.yaml \
  -n visionai
```

---

## GPU Configuration

For ML inference acceleration, configure GPU nodes:

### Docker with NVIDIA

```yaml
# docker-compose.gpu.yml
services:
  ml-worker:
    image: visionai-ml:latest
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
    environment:
      - CUDA_VISIBLE_DEVICES=0
```

### Kubernetes GPU Nodes

```yaml
# gpu-nodepool.yaml
apiVersion: v1
kind: Pod
metadata:
  name: ml-worker
spec:
  containers:
  - name: ml-worker
    image: visionai-ml:latest
    resources:
      limits:
        nvidia.com/gpu: 1
  tolerations:
  - key: nvidia.com/gpu
    operator: Exists
    effect: NoSchedule
  nodeSelector:
    cloud.google.com/gke-accelerator: nvidia-tesla-t4
```

---

## High Availability Configuration

### Database HA

```yaml
# MySQL Group Replication
mysql:
  replication:
    mode: group
    members: 3
  primary:
    persistence:
      size: 100Gi
  secondary:
    replicaCount: 2
    persistence:
      size: 100Gi
```

### Redis HA

```yaml
# Redis Sentinel
redis:
  sentinel:
    enabled: true
    quorum: 2
  master:
    persistence:
      size: 10Gi
  replica:
    replicaCount: 2
```

---

## Monitoring & Observability

### Prometheus Metrics

The API exposes Prometheus metrics at `/metrics`:

```yaml
# ServiceMonitor for Prometheus Operator
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: visionai-api
spec:
  selector:
    matchLabels:
      app: visionai-api
  endpoints:
  - port: http
    path: /metrics
    interval: 15s
```

### Grafana Dashboards

Import the provided dashboards from `monitoring/dashboards/`:
- `api-overview.json` - API request metrics
- `ml-inference.json` - ML model performance
- `batch-processing.json` - Batch job metrics

---

## Security Hardening

### Network Policies

```yaml
# Restrict API pod traffic
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: visionai-api-policy
spec:
  podSelector:
    matchLabels:
      app: visionai-api
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: ingress-nginx
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          name: visionai
  - to:
    - ipBlock:
        cidr: 0.0.0.0/0
    ports:
    - port: 443
      protocol: TCP
```

### Pod Security

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 1000
  fsGroup: 1000
  readOnlyRootFilesystem: true

containers:
- name: api
  securityContext:
    allowPrivilegeEscalation: false
    capabilities:
      drop:
        - ALL
```

---

## Backup & Recovery

### Database Backup

```bash
# Automated MySQL backup
kubectl create cronjob mysql-backup \
  --schedule="0 2 * * *" \
  --image=mysql:8.0 \
  -- /bin/sh -c 'mysqldump -h $MYSQL_HOST -u $MYSQL_USER -p$MYSQL_PASSWORD visionai | gzip > /backups/visionai-$(date +%Y%m%d).sql.gz'
```

### Media Storage Backup

```bash
# Sync to backup location
rclone sync /var/lib/visionai/uploads backup:visionai-backups/uploads
```

---

## Support

For enterprise support:
- Email: enterprise@visionai-platform.com
- SLA: 99.9% uptime guarantee
- Response: < 1 hour for critical issues
