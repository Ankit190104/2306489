class LoggingMiddleware {
  constructor(stack = 'backend', pkg = 'handler') {
    this.stack = stack;
    this.package = pkg;
    this.logsApiUrl = 'http://4.224.186.213/evaluation-service/logs';
  }

  async log(level, message) {
    const logPayload = {
      stack: this.stack,
      level: level.toLowerCase(),
      package: this.package,
      message: typeof message === 'string' ? message : JSON.stringify(message)
    };

    // Output log message as structured JSON string (no plain console.log)
    process.stdout.write(JSON.stringify(logPayload) + '\n');

    try {
      // Forward to logging API endpoint
      await fetch(this.logsApiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(logPayload)
      });
    } catch (err) {
      // Fail-silent for logs delivery to prevent system crashing
    }
  }

  async LogInfo(message) {
    await this.log('info', message);
  }

  async LogWarn(message) {
    await this.log('warn', message);
  }

  async LogError(message) {
    await this.log('error', message);
  }

  async LogFatal(message) {
    await this.log('fatal', message);
  }
}

module.exports = LoggingMiddleware;
