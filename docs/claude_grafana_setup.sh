#!/bin/bash
# Claude Code Metrics for Grafana Dashboard

# Enable telemetry
export CLAUDE_CODE_ENABLE_TELEMETRY=1

# Export to file to avoid console spam
export OTEL_METRICS_EXPORTER=prometheus
export OTEL_EXPORTER_PROMETHEUS_ENDPOINT=file:///Users/saul/claude/claude_otel_metrics.prom

# Configure export interval (30 seconds)
export OTEL_METRIC_EXPORT_INTERVAL=30000

# Include session ID and custom attributes
export OTEL_METRICS_INCLUDE_SESSION_ID=true
export OTEL_RESOURCE_ATTRIBUTES="service.name=claude-code,service.version=latest,user=$(whoami),environment=local"

# Create metrics directory if it doesn't exist
mkdir -p /Users/saul/claude/metrics

echo "🎯 Claude Code + Grafana metrics setup complete!"
echo ""
echo "📊 Metrics file: /Users/saul/claude/claude_otel_metrics.prom"
echo "⏱️  Export interval: 30 seconds"
echo ""
echo "Next steps:"
echo "1. Add this to your Prometheus config:"
echo "   - job_name: 'claude-code'"
echo "     file_sd_configs:"
echo "       - files: ['/Users/saul/claude/claude_otel_metrics.prom']"
echo ""
echo "2. Import the Grafana dashboard from claude_grafana_dashboard.json"
echo ""
echo "To use: source ./claude_grafana_setup.sh"