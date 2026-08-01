const cloud = require("wx-server-sdk");

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();
const command = db.command;
const BATCH_SIZE = 50;
const MAX_BATCHES = 5;
const COLLECTIONS = {
  sessions: process.env.UPLOAD_SESSION_COLLECTION || "generation_upload_sessions",
  records: process.env.LOG_COLLECTION || "generation_records",
  usage: process.env.RATE_LIMIT_COLLECTION || "generation_usage",
  cache: process.env.IMAGE_CACHE_COLLECTION || "generation_image_cache"
};

exports.main = async () => {
  const now = new Date();
  const warnings = [];
  const result = {
    deletedFiles: 0,
    deletedSessions: 0,
    deletedRecords: 0,
    deletedUsageRows: 0,
    deletedCacheRows: 0
  };

  result.deletedSessions = await cleanupCollection(COLLECTIONS.sessions, now, async (rows) => {
    const fileIDs = unique(rows.reduce((output, row) => {
      return output.concat(Array.isArray(row.fileIDs) ? row.fileIDs : []);
    }, []).filter(Boolean));

    if (fileIDs.length) {
      const response = await cloud.deleteFile({ fileList: fileIDs });
      const deletedFiles = (response.fileList || []).filter((item) => item.status === 0);
      const failedFiles = (response.fileList || []).filter((item) => item.status !== 0);

      result.deletedFiles += deletedFiles.length;

      if (failedFiles.length) {
        throw new Error(`${failedFiles.length} 个云文件删除失败，将在下次任务重试`);
      }
    }
  }, warnings);

  result.deletedRecords = await cleanupCollection(COLLECTIONS.records, now, null, warnings);
  result.deletedUsageRows = await cleanupCollection(COLLECTIONS.usage, now, null, warnings);
  result.deletedCacheRows = await cleanupCollection(COLLECTIONS.cache, now, null, warnings);

  return {
    ok: warnings.length === 0,
    data: result,
    warnings
  };
};

async function cleanupCollection(collectionName, now, beforeRemove, warnings) {
  let deleted = 0;
  let batch;

  try {
    for (batch = 0; batch < MAX_BATCHES; batch += 1) {
      const response = await db.collection(collectionName)
        .where({ expiresAt: command.lt(now) })
        .limit(BATCH_SIZE)
        .get();
      const rows = response && Array.isArray(response.data) ? response.data : [];

      if (!rows.length) {
        break;
      }

      if (beforeRemove) {
        await beforeRemove(rows);
      }

      await Promise.all(rows.map((row) => {
        return db.collection(collectionName).doc(row._id).remove();
      }));

      deleted += rows.length;

      if (rows.length < BATCH_SIZE) {
        break;
      }
    }
  } catch (error) {
    warnings.push(`${collectionName}: ${error.message || "清理失败"}`);
  }

  return deleted;
}

function unique(values) {
  return Array.from(new Set(values));
}
