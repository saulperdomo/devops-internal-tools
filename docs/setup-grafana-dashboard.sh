#!/bin/bash

#===============================================================================
# GRAFANA CLAUDE CODE DASHBOARD SETUP
#===============================================================================
# Automatically imports the Claude Code productivity dashboard into Grafana
# Uses the provisioned Prometheus data source to display session-scoped metrics

echo "🚀 Setting up Claude Code Dashboard in Grafana..."

# Wait for Grafana to be ready
echo "⏳ Waiting for Grafana to be ready..."
for i in {1..30}; do
    if curl -s http://localhost:3000/api/health >/dev/null; then
        echo "✅ Grafana is ready!"
        break
    fi
    echo "   Attempt $i/30..."
    sleep 2
done

# Test Prometheus data source
echo "🔍 Testing Prometheus connection..."
PROM_TEST=$(curl -s "http://localhost:3000/api/datasources/proxy/2/api/v1/query?query=up" | jq -r '.status' 2>/dev/null)
if [[ "$PROM_TEST" == "success" ]]; then
    echo "✅ Prometheus data source is working!"
else
    echo "❌ Prometheus data source test failed"
    exit 1
fi

# Import the dashboard
echo "📊 Importing Claude Code Dashboard..."
DASHBOARD_RESPONSE=$(curl -s -X POST \
    -H "Content-Type: application/json" \
    -d @/Users/saul/claude/claude-code-dashboard.json \
    "http://localhost:3000/api/dashboards/db" 2>/dev/null)

if echo "$DASHBOARD_RESPONSE" | jq -r '.status' | grep -q "success"; then
    DASHBOARD_URL=$(echo "$DASHBOARD_RESPONSE" | jq -r '.url')
    echo "✅ Dashboard imported successfully!"
    echo "🎯 Dashboard URL: http://localhost:3000${DASHBOARD_URL}"
    
    # Show some metrics info
    echo ""
    echo "📈 Available Metrics:"
    curl -s "http://localhost:3000/api/datasources/proxy/2/api/v1/label/__name__/values" | \
        jq -r '.data[]' | grep claude_code | head -5
    
    echo ""
    echo "🎉 Setup Complete!"
    echo "   📊 Open Grafana: http://localhost:3000"
    echo "   🔑 Login: admin/admin"
    echo "   🎯 Dashboard: http://localhost:3000${DASHBOARD_URL}"
    
else
    echo "❌ Dashboard import failed"
    echo "Response: $DASHBOARD_RESPONSE"
    exit 1
fi