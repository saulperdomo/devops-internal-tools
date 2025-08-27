# AWS Prometheus Migration - Cheapest Setup

## Instance Setup
```bash
# Launch t4g.nano with Amazon Linux 2023 ARM64
aws ec2 run-instances \
  --image-id ami-0c2d3e23b7b563e6d \
  --instance-type t4g.nano \
  --key-name your-key-pair \
  --security-group-ids sg-xxxxxxxxx \
  --subnet-id subnet-xxxxxxxxx \
  --block-device-mappings '[{
    "DeviceName": "/dev/xvda",
    "Ebs": {"VolumeSize": 8, "VolumeType": "gp3"}
  }]'
```

## Security Group Rules
```
Inbound:
- 22   (SSH) from your IP
- 4318 (OTLP) from 0.0.0.0/0  
- 9464 (Prometheus) from your IP
- 3000 (Grafana) from your IP

Outbound: All traffic
```

## Server Setup Script
```bash
#!/bin/bash
# Install Node.js 18 (ARM64)
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install nodejs git -y

# Install PM2
sudo npm install -g pm2

# Install Prometheus (ARM64)
cd /opt
sudo wget https://github.com/prometheus/prometheus/releases/download/v2.47.0/prometheus-2.47.0.linux-arm64.tar.gz
sudo tar xvf prometheus-2.47.0.linux-arm64.tar.gz
sudo mv prometheus-2.47.0.linux-arm64 prometheus
sudo chown -R ec2-user:ec2-user prometheus

# Install Grafana (ARM64)
sudo yum install -y https://dl.grafana.com/oss/release/grafana-10.1.0-1.aarch64.rpm
sudo systemctl enable grafana-server
sudo systemctl start grafana-server

# Clone monitoring setup
cd /home/ec2-user
git clone <your-monitoring-repo>
cd claude-code-monitor-analysis
npm install

# Configure Prometheus
cat > /opt/prometheus/prometheus.yml << EOF
global:
  scrape_interval: 15s

scrape_configs:
  - job_name: 'claude-code-monitor'
    static_configs:
      - targets: ['localhost:9464']
EOF

# Setup PM2 ecosystem
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [
    {
      name: 'otlp-receiver',
      script: 'otlp-receiver.js',
      env: { PORT: 4318 }
    },
    {
      name: 'prometheus-exporter', 
      script: 'monitor.js',
      env: { PROMETHEUS_PORT: 9464 }
    },
    {
      name: 'prometheus',
      script: '/opt/prometheus/prometheus',
      args: '--config.file=/opt/prometheus/prometheus.yml --storage.tsdb.path=/opt/prometheus/data --web.listen-address=:9090'
    }
  ]
}
EOF

# Start services
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# Configure auto-start
sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u ec2-user --hp /home/ec2-user
```

## Local Configuration Update
```bash
# Update your local Claude Code config
export OTEL_EXPORTER_OTLP_ENDPOINT=http://your-ec2-ip:4318

# Update statusline script endpoint
sed -i 's/localhost:9464/your-ec2-ip:9464/g' ~/.claude/telemetry-statusline.sh
```

## Even Cheaper Options

### Option 1: Spot Instance (-60% cost)
```bash
aws ec2 run-instances \
  --instance-type t4g.nano \
  --instance-market-options '{
    "MarketType": "spot",
    "SpotOptions": {"MaxPrice": "0.002"}
  }'
```
**Risk:** Instance can be terminated, need persistence strategy

### Option 2: Lightsail ($3.50/month)
```bash
aws lightsail create-instances \
  --instance-names prometheus-monitor \
  --availability-zone us-east-1a \
  --blueprint-id amazon_linux_2023 \
  --bundle-id nano_2_0
```
**Pro:** Fixed pricing, simpler  
**Con:** Less flexible than EC2

## Cost Optimization Tips
- Use ARM64 instances (t4g family) - 20% cheaper
- Enable detailed monitoring only if needed (+$2.10/month)
- Use gp3 instead of gp2 for EBS (same price, better performance)
- Consider Reserved Instance after 1 year (40% discount)

## Data Transfer Considerations  
- Ingress: FREE (Claude Code → AWS)
- Egress: $0.09/GB (Grafana dashboard loading)
- Internal AWS traffic: FREE

**Estimated monthly egress:** <100MB = ~$0.01