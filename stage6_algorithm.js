const LoggingMiddleware = require('./logging_middleware/logger');

// Instantiate the custom logger for the Stage 6 CLI script
const logger = new LoggingMiddleware('script', 'algorithm-evaluator');

// Bearer token from credentials (uses environment variable if present, otherwise fallback)
const BEARER_TOKEN = process.env.BEARER_TOKEN || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJNYXBDbGFpbXMiOnsiZXhwIjoxNzQzNTc0MzQ0LCJpYXQiOjE3NDM1NzQwNDQsImlzcyI6IkFmZm9yZEd1ZCIsImp0aSI6ImQ5Y2JiNjk1LTZhMjctNDRhNS00ZDU1LThiMWJlMTRkYSIsInN1YiI6InJhbWtyaXNobmFAYWJjLmVkdSJ9LCJlbWFpbCI6InJhbWtyaXNobmFAYWJjLmVkdSIsIm5hbWUiOiJyYW1ha3Jpc2huYSIsInJvbGUiOiJzdHVkZW50IiwiYWNjZXNzQ29kZSI6InhnQXNOQyIsImNsaWVudElEIjoiZDljYmI2OTktNmEyNy00NGE1LThkNTktOGIxYmVmYTgxNmRhIiwiY2xpZW50U2VjcmV0IjoiaFZKYWFhUkJTZVhjUlh1TSJ9.YApD98gq0IN_OWw7JMfmuUfK1m4hLTm7AIcLdCLaZVg';

const API_URL = 'http://4.224.186.213/evaluation-service/notifications';

// Priority weight mapping
const getWeight = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('placement')) return 3;
  if (t.includes('result')) return 2;
  if (t.includes('event')) return 1;
  return 0;
};

// Date parser helper supporting 'YYYY-MM-DD HH:MM:SS' and standard ISO formats
const parseTimestamp = (ts) => {
  if (!ts) return 0;
  // Replace space with T for ISO compliance
  const normalized = ts.includes('T') ? ts : ts.replace(' ', 'T');
  const parsed = Date.parse(normalized);
  return isNaN(parsed) ? 0 : parsed;
};

async function run() {
  await logger.LogInfo('Starting Stage 6 Algorithm Evaluation...');

  try {
    await logger.LogInfo(`Fetching notifications from: ${API_URL}`);
    const response = await fetch(API_URL, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${BEARER_TOKEN}`,
        'Accept': 'application/json'
      }
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`HTTP error! Status: ${response.status}. Body: ${errText}`);
    }

    const payload = await response.json();
    await logger.LogInfo('Successfully fetched notifications from live API.');

    // Notifications might be at payload.data, payload.notifications, or payload directly.
    const rawNotifications = payload.data || payload.notifications || (Array.isArray(payload) ? payload : []);
    
    if (rawNotifications.length === 0) {
      await logger.LogWarn('No notifications returned from the API.');
      return;
    }

    await logger.LogInfo(`Fetched ${rawNotifications.length} raw notifications. Filtering unread notifications...`);

    // Filter unread notifications (checking both isRead and is_read)
    const unreadNotifications = rawNotifications.filter(item => {
      const isRead = item.isRead !== undefined ? item.isRead : item.is_read;
      return isRead === false || isRead === 'false' || isRead === 0;
    });

    await logger.LogInfo(`Found ${unreadNotifications.length} unread notifications. Applying priority sorting...`);

    // Sorting algorithm: Weight (Placement > Result > Event) AND Recency (Newer Timestamps first)
    unreadNotifications.sort((a, b) => {
      const typeA = a.notification_type || a.notificationType || a.type || '';
      const typeB = b.notification_type || b.notificationType || b.type || '';
      
      const weightA = getWeight(typeA);
      const weightB = getWeight(typeB);

      // Tie-break by timestamp if weights are equal
      if (weightA !== weightB) {
        return weightB - weightA; // Higher weight takes priority
      }

      const timeA = parseTimestamp(a.created_at || a.createdAt || a.timestamp || '');
      const timeB = parseTimestamp(b.created_at || b.createdAt || b.timestamp || '');
      return timeB - timeA; // Newer timestamp takes priority
    });

    // Extract Top 10
    const top10 = unreadNotifications.slice(0, 10);

    // Format top 10 for structured console logging output
    const outputTable = top10.map((item, index) => {
      return {
        rank: index + 1,
        id: item.id || item.notification_id || item._id,
        receiver: item.receiver || item.student_id,
        type: item.notification_type || item.notificationType || item.type || 'N/A',
        timestamp: item.created_at || item.createdAt || item.timestamp,
        message: (item.message || '').substring(0, 60) + ((item.message || '').length > 60 ? '...' : '')
      };
    });

    // Log the output cleanly in the structured log format
    await logger.LogInfo('TOP 10 PRIORITY UNREAD NOTIFICATIONS:');
    await logger.LogInfo(JSON.stringify(outputTable, null, 2));

  } catch (error) {
    await logger.LogError(`Algorithm Execution Failed: ${error.message}`);
  }
}

run();
