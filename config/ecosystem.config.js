module.exports = {
  apps: [
    {
      name: 'claude-otlp-receiver',
      script: 'otlp-receiver.js',
      cwd: '/Users/saul/claude/claude-code-monitor-analysis',
      env: {
        NODE_ENV: 'production',
        OTLP_RECEIVER_PORT: 4318
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '200M',
      log_file: '/Users/saul/.claude/logs/claude-otlp-receiver.log',
      out_file: '/Users/saul/.claude/logs/claude-otlp-receiver-out.log',
      error_file: '/Users/saul/.claude/logs/claude-otlp-receiver-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 4000
    },
    {
      name: 'claude-prometheus-exporter',
      script: 'monitor.js',
      cwd: '/Users/saul/claude/claude-code-monitor-analysis',
      env: {
        NODE_ENV: 'production',
        OTEL_EXPORTER_PROMETHEUS_PORT: 9100
      },
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '100M',
      log_file: '/Users/saul/.claude/logs/claude-prometheus-exporter.log',
      out_file: '/Users/saul/.claude/logs/claude-prometheus-exporter-out.log',
      error_file: '/Users/saul/.claude/logs/claude-prometheus-exporter-error.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      min_uptime: '10s',
      max_restarts: 10,
      restart_delay: 4000
    }
  ]
};