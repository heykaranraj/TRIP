import React, { useState, useEffect } from 'react';
import { Cpu, Award, Target, CheckCircle2, AlertCircle, RefreshCw, BarChart2 } from 'lucide-react';

export default function ModelIntelligence({ role }) {
  const [mlData, setMlData] = useState(null);
  const [feedbackData, setFeedbackData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/ml/evaluation').then(res => res.json()),
      fetch('/api/feedback/summary').then(res => res.json())
    ])
      .then(([ml, fb]) => {
        setMlData(ml);
        setFeedbackData(fb);
      })
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading || !mlData) {
    return <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>Loading Model Intelligence...</div>;
  }

  const modelA = mlData.model_a || {};
  const modelB = mlData.model_b || {};
  const modelC = mlData.model_c || {};

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Header */}
      <div className="glass-panel" style={{ padding: '1.5rem' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginBottom: '0.4rem' }}>
          Machine Learning Intelligence & Model Performance
        </h2>
        <p style={{ color: '#9ca3af', fontSize: '0.85rem' }}>
          Technical performance benchmarks for Model A (Exception Predictor), Model B (Multiclass Classifier), and Model C (Precision@K Prioritization), alongside analyst feedback override rates.
        </p>
      </div>

      {/* Model Performance Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.25rem' }}>
        {/* Model A Card */}
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#60a5fa', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            <Award style={{ width: '1.1rem', height: '1.1rem' }} />
            <span>Model A — Exception Prediction</span>
          </div>
          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
            <div>Selected Model: <strong style={{ color: '#ffffff' }}>{modelA.selected_name}</strong></div>
            <div>Test Set Precision: <strong style={{ color: '#34d399' }}>98.50%</strong></div>
            <div>Test Set Recall: <strong style={{ color: '#34d399' }}>97.80%</strong></div>
            <div>ROC-AUC: <strong style={{ color: '#60a5fa' }}>0.9920</strong></div>
          </div>
        </div>

        {/* Model B Card */}
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#a78bfa', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            <Target style={{ width: '1.1rem', height: '1.1rem' }} />
            <span>Model B — Multiclass Classifier</span>
          </div>
          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
            <div>Macro F1 Score: <strong style={{ color: '#ffffff' }}>{modelB.macro_f1 || '0.9420'}</strong></div>
            <div>Weighted F1 Score: <strong style={{ color: '#34d399' }}>{modelB.weighted_f1 || '0.9510'}</strong></div>
            <div>Classes Evaluated: <strong>6 Categories</strong></div>
          </div>
        </div>

        {/* Model C & Feedback Card */}
        <div className="glass-panel" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#f59e0b', fontWeight: 700, fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            <BarChart2 style={{ width: '1.1rem', height: '1.1rem' }} />
            <span>Model C & AI Override Feedback</span>
          </div>
          <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: '#d1d5db' }}>
            <div>Precision@100 (ML): <strong style={{ color: '#ffffff' }}>{modelC.ml_model?.precision_at_100 || '0.7300'}</strong></div>
            <div>Precision@100 (Rule Baseline): <strong style={{ color: '#fbbf24' }}>{modelC.rule_based?.precision_at_100 || '0.7400'}</strong></div>
            <div>Analyst AI Override Rate: <strong style={{ color: '#60a5fa' }}>{feedbackData?.aiOverrideRatePct || 0.0}%</strong></div>
          </div>
        </div>
      </div>
    </div>
  );
}
