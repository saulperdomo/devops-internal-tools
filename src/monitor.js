const OTelConfig = require('./otel-config');
const cron = require('node-cron');
const fs = require('fs').promises;
const path = require('path');

class TokenMonitor {
  constructor() {
    this.otelConfig = new OTelConfig();
    this.meter = null;
    this.tokenCounter = null;
    this.dailyData = new Map();
    this.dataFile = path.join(__dirname, 'daily-usage.json');
  }

  async initialize() {
    this.meter = this.otelConfig.initialize();
    
    this.tokenCounter = this.meter.createCounter('claude_code_token_usage', {
      description: 'Token usage from Claude Code sessions',
    });

    this.costCounter = this.meter.createCounter('claude_code_cost_usage', {
      description: 'Cost usage from Claude Code sessions in USD',
    });

    await this.loadDailyData();
    this.setupMetricsCollection();
    this.setupDailyReset();
    
    console.log('Token and cost monitoring started');
  }

  async loadDailyData() {
    try {
      const data = await fs.readFile(this.dataFile, 'utf8');
      const parsed = JSON.parse(data);
      this.dailyData = new Map(Object.entries(parsed));
    } catch (error) {
      this.dailyData = new Map();
    }
  }

  async saveDailyData() {
    const dataObj = Object.fromEntries(this.dailyData);
    await fs.writeFile(this.dataFile, JSON.stringify(dataObj, null, 2));
  }

  setupMetricsCollection() {
    setInterval(() => {
      this.collectTokenMetrics();
      this.collectCostMetrics();
    }, 10000);
  }

  collectTokenMetrics(sessionId = 'unknown') {
    // This method is for internal collection only, not Prometheus export
    // Session-specific exports happen in addTokenUsage() method
    const today = new Date().toISOString().split('T')[0];
    
    if (!this.dailyData.has(today)) {
      this.dailyData.set(today, {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheCreationTokens: 0,
        totalTokens: 0,
        sessions: 0
      });
    }

    // No Prometheus exports here - these would pollute session-specific metrics
    // All Prometheus exports should be session-specific from addTokenUsage()
  }

  collectCostMetrics(sessionId = 'unknown') {
    // This method is for internal collection only, not Prometheus export
    // Session-specific cost exports happen in addCostUsage() method
    const today = new Date().toISOString().split('T')[0];
    
    if (!this.dailyData.has(today)) {
      return;
    }

    const todayData = this.dailyData.get(today);
    if (!todayData.modelCosts) {
      return;
    }
    
    // No Prometheus exports here - these would pollute session-specific metrics
    // All Prometheus cost exports should be session-specific from addCostUsage()
  }

  setupDailyReset() {
    cron.schedule('0 0 * * *', async () => {
      console.log('Daily reset - saving data');
      await this.saveDailyData();
    });
  }

  async addTokenUsage(inputTokens, outputTokens, cacheReadTokens = 0, cacheCreationTokens = 0, sessionId = 'unknown') {
    const today = new Date().toISOString().split('T')[0];
    
    if (!this.dailyData.has(today)) {
      this.dailyData.set(today, {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheCreationTokens: 0,
        totalTokens: 0,
        sessions: 0,
        modelCosts: {}
      });
    }

    const todayData = this.dailyData.get(today);
    todayData.inputTokens += inputTokens;
    todayData.outputTokens += outputTokens;
    todayData.cacheReadTokens += cacheReadTokens;
    todayData.cacheCreationTokens += cacheCreationTokens;
    todayData.totalTokens = todayData.inputTokens + todayData.outputTokens + 
                           todayData.cacheReadTokens + todayData.cacheCreationTokens;
    todayData.sessions += 1;

    console.log(`📈 Session ${sessionId}: Added tokens - input=${inputTokens}, output=${outputTokens}, cache_read=${cacheReadTokens}, cache_creation=${cacheCreationTokens}`);

    // Immediately update Prometheus counters with session_id
    if (inputTokens > 0) {
      this.tokenCounter.add(inputTokens, {
        token_type: 'input',
        date: today,
        session_id: sessionId
      });
    }
    
    if (outputTokens > 0) {
      this.tokenCounter.add(outputTokens, {
        token_type: 'output',
        date: today,
        session_id: sessionId
      });
    }
    
    if (cacheReadTokens > 0) {
      this.tokenCounter.add(cacheReadTokens, {
        token_type: 'cacheRead',
        date: today,
        session_id: sessionId
      });
    }
    
    if (cacheCreationTokens > 0) {
      this.tokenCounter.add(cacheCreationTokens, {
        token_type: 'cacheCreation',
        date: today,
        session_id: sessionId
      });
    }

    await this.saveDailyData();
  }

  async addCostUsage(model, cost, sessionId = 'unknown') {
    const today = new Date().toISOString().split('T')[0];
    
    if (!this.dailyData.has(today)) {
      this.dailyData.set(today, {
        inputTokens: 0,
        outputTokens: 0,
        cacheReadTokens: 0,
        cacheCreationTokens: 0,
        totalTokens: 0,
        sessions: 0,
        modelCosts: {}
      });
    }

    const todayData = this.dailyData.get(today);
    if (!todayData.modelCosts) {
      todayData.modelCosts = {};
    }
    
    if (!todayData.modelCosts[model]) {
      todayData.modelCosts[model] = 0;
    }
    
    todayData.modelCosts[model] += cost;
    console.log(`💰 Session ${sessionId}: Added cost for ${model} - $${cost.toFixed(6)} (Total: $${todayData.modelCosts[model].toFixed(6)})`);

    // Immediately update Prometheus counter
    this.costCounter.add(cost, {
      model: model,
      date: today,
      session_id: sessionId
    });

    await this.saveDailyData();
  }

  getDailyUsage(date = null) {
    const targetDate = date || new Date().toISOString().split('T')[0];
    return this.dailyData.get(targetDate) || {
      inputTokens: 0,
      outputTokens: 0,
      cacheReadTokens: 0,
      cacheCreationTokens: 0,
      totalTokens: 0,
      sessions: 0,
      modelCosts: {}
    };
  }

  async shutdown() {
    await this.saveDailyData();
    await this.otelConfig.shutdown();
  }
}

if (require.main === module) {
  const monitor = new TokenMonitor();
  
  process.on('SIGINT', async () => {
    console.log('Shutting down monitor...');
    await monitor.shutdown();
    process.exit(0);
  });

  monitor.initialize().catch(console.error);
}

module.exports = TokenMonitor;