# 🚀 Claude Code Productivity Analytics

A comprehensive telemetry and analytics system for monitoring Claude Code usage, token consumption, and productivity metrics with session-scoped tracking.

## Features

- **Session-Scoped Tracking**: Individual session isolation with unique session IDs
- **Real-time Monitoring**: Live token usage and cost tracking via OpenTelemetry
- **Grafana Dashboard**: 8-panel productivity dashboard with interactive visualizations
- **Cost Analytics**: Per-model cost breakdown with AWS Bedrock integration
- **Prometheus Integration**: Metrics export for enterprise monitoring
- **Bulletproof Services**: Auto-restart with PM2 for maximum uptime

## Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Claude Code   │───▶│  OTLP Receiver  │───▶│    Monitor      │
│   (Telemetry)   │    │   (Port 4318)   │    │   (Storage)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                                        │
                                                        ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Grafana       │◀───│   Prometheus    │◀───│ Metrics Export  │
│  (Port 3000)    │    │   (Port 9090)   │    │  (Port 9464)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Quick Start

### Prerequisites

- Node.js 18+
- Prometheus
- Grafana
- PM2 (for production)

### Installation

```bash
# Clone the repository
git clone [repository-url]
cd claude-code-productivity-analytics

# Install dependencies
npm install --prefix config

# Configure Claude Code
export CLAUDE_CODE_ENABLE_TELEMETRY=1
export OTEL_METRICS_EXPORTER=otlp
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
export OTEL_EXPORTER_OTLP_PROTOCOL=http/json

# Start services
pm2 start config/ecosystem.config.js
```

### Dashboard Access

- **Grafana Dashboard**: http://localhost:3000
- **Prometheus Metrics**: http://localhost:9090
- **Raw Metrics Export**: http://localhost:9464/metrics

## Project Structure

```
claude-code-productivity-analytics/
├── src/                    # Core application code
│   ├── monitor.js         # Main monitoring engine
│   ├── otlp-receiver.js   # OpenTelemetry receiver
│   ├── otel-config.js     # OpenTelemetry configuration
│   └── web-dashboard.js   # Web interface
├── config/                # Configuration files
│   ├── package.json       # Node.js dependencies
│   └── ecosystem.config.js # PM2 service configuration
├── dashboards/            # Grafana dashboard configs
├── docs/                  # Documentation
├── scripts/              # Setup and utility scripts
└── data/                 # Runtime data (gitignored)
```

## Key Metrics Tracked

- **Token Usage**: Input, Output, Cache Read, Cache Creation
- **Costs**: Per-model cost breakdown (AWS Bedrock)
- **Sessions**: Active session count and session-specific metrics
- **Cache Efficiency**: 99%+ cache hit rates achieved
- **Productivity**: ROI tracking and time savings analytics

## Session-Scoped Architecture

This system uses a revolutionary **session_id label architecture** that provides:

- Perfect session isolation without complex time-series queries
- Real-time per-session filtering and analytics
- Scalable monitoring for multiple concurrent users
- Historical session comparison and analysis

## AWS Deployment

For production deployment on AWS, see [aws-prometheus-setup.md](docs/aws-prometheus-setup.md) for a cost-optimized setup (~$4.60/month on t4g.nano).

## Contributing

This is an internal SpryPoint tool. For questions or issues, contact the DevOps team.

## License

Internal use only - SpryPoint Technologies.