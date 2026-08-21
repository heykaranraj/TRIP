import fs from 'fs';
import path from 'path';
import csv from 'csv-parser';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '../..');

function readCsv(filePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', (err) => reject(err));
  });
}

export async function evaluateGroundTruth(reconciliationResults) {
  const gtPath = path.join(DATA_DIR, 'reconciliation_ground_truth.csv');
  if (!fs.existsSync(gtPath)) {
    throw new Error('Validation Error: reconciliation_ground_truth.csv not found.');
  }

  const gtData = await readCsv(gtPath);
  const gtMap = new Map();
  gtData.forEach(row => {
    gtMap.set(row.transaction_id.trim(), row.exception_type.trim());
  });

  const exceptionTypes = [
    'NONE',
    'MISSING_GATEWAY',
    'MISSING_SETTLEMENT',
    'AMOUNT_MISMATCH',
    'STATUS_MISMATCH',
    'DUPLICATE_GATEWAY',
    'SETTLEMENT_DELAY'
  ];

  // Initialize Confusion Matrix: [actual_gt][predicted_engine]
  const confusionMatrix = {};
  exceptionTypes.forEach(actual => {
    confusionMatrix[actual] = {};
    exceptionTypes.forEach(pred => {
      confusionMatrix[actual][pred] = 0;
    });
  });

  let totalTransactions = 0;
  let correctClassifications = 0;
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let trueNegatives = 0;

  reconciliationResults.forEach(res => {
    totalTransactions++;
    const txId = res.transaction_id;
    const predType = res.exception_type;
    const actualType = gtMap.get(txId) || 'NONE';

    if (confusionMatrix[actualType] && confusionMatrix[actualType][predType] !== undefined) {
      confusionMatrix[actualType][predType]++;
    }

    const isGtException = actualType !== 'NONE';
    const isPredException = predType !== 'NONE';

    if (predType === actualType) {
      correctClassifications++;
    }

    if (isGtException && isPredException) {
      truePositives++;
    } else if (!isGtException && isPredException) {
      falsePositives++;
    } else if (isGtException && !isPredException) {
      falseNegatives++;
    } else if (!isGtException && !isPredException) {
      trueNegatives++;
    }
  });

  const accuracy = ((correctClassifications / totalTransactions) * 100).toFixed(2);
  const totalGtExceptions = truePositives + falseNegatives;
  const detectionRate = ((truePositives / totalGtExceptions) * 100).toFixed(2);
  const falsePositiveRate = (((falsePositives) / (falsePositives + trueNegatives)) * 100).toFixed(2);
  const falseNegativeRate = (((falseNegatives) / (truePositives + falseNegatives)) * 100).toFixed(2);
  const precision = (((truePositives) / (truePositives + falsePositives)) * 100).toFixed(2);
  const recall = detectionRate;

  // Per-Exception-Type accuracy
  const categoryAccuracy = {};
  exceptionTypes.forEach(type => {
    let totalType = 0;
    let correctType = 0;
    exceptionTypes.forEach(pred => {
      totalType += confusionMatrix[type][pred];
    });
    correctType = confusionMatrix[type][type];
    categoryAccuracy[type] = totalType > 0 ? ((correctType / totalType) * 100).toFixed(2) : '100.00';
  });

  return {
    totalTransactions,
    matchedCount: totalTransactions - (truePositives + falsePositives),
    exceptionCount: truePositives + falsePositives,
    groundTruthExceptionsCount: totalGtExceptions,
    overallAccuracy: `${accuracy}%`,
    detectionRate: `${detectionRate}%`,
    falsePositiveRate: `${falsePositiveRate}%`,
    falseNegativeRate: `${falseNegativeRate}%`,
    precision: `${precision}%`,
    recall: `${recall}%`,
    categoryAccuracy,
    confusionMatrix
  };
}
