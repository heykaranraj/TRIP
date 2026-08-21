def get_product_strategy_data():
    positioning = {
        "productName": "Transaction Reconciliation Intelligence Platform",
        "targetCustomer": "Financial Institutions, Commercial Banks, Payment Processors, FinTech Aggregators, Large Merchants",
        "valueProposition": "Help financial operations teams identify and prioritize the reconciliation issues that matter most, instead of manually investigating thousands of transactions.",
        "northStarMetric": "High-impact financial exposure resolved within SLA"
    }

    personas = [
        {
            "role": "Reconciliation Analyst",
            "workflow": "Detect -> Investigate -> Resolve",
            "keyPainPoints": "Overwhelmed by high volume of low-impact alerts; manual 3-system log cross-referencing; unclear SLA urgency."
        },
        {
            "role": "Operations Manager",
            "workflow": "Monitor -> Allocate -> Optimize",
            "keyPainPoints": "Unpredictable analyst capacity bottlenecks; SLA breach risk; inability to quantify financial risk coverage."
        },
        {
            "role": "Finance Manager",
            "workflow": "Monitor Exposure -> Track Financial Impact",
            "keyPainPoints": "Unresolved financial exposure leakage; delayed ledger reconciliation during month-end closing."
        },
        {
            "role": "Data Scientist / Risk Team",
            "workflow": "Monitor Models -> Evaluate Predictions -> Improve Intelligence",
            "keyPainPoints": "Model drift; lack of explainability for banking auditors; measuring actual operational uplift vs rule baselines."
        }
    ]

    roadmap = [
        {
            "phase": "V1 — Reconciliation Foundation",
            "status": "COMPLETED",
            "capabilities": [
                "Multi-system CSV ingestion (Bank, Gateway, Settlement)",
                "Deterministic 6-rule reconciliation engine",
                "Operational case creation & audit logging",
                "Baseline KPI analytics dashboard"
            ]
        },
        {
            "phase": "V2 — Operational Intelligence",
            "status": "COMPLETED (CURRENT MVP)",
            "capabilities": [
                "Intelligent 0-100 priority scoring engine",
                "Machine learning prediction models (Model A, B, C)",
                "Precision@K & Recall@K capacity evaluation",
                "Contextual recommended next actions & explainability"
            ]
        },
        {
            "phase": "V3 — Workflow Automation",
            "status": "PLANNED (NEXT 3-6 MONTHS)",
            "capabilities": [
                "Auto-resolution for low-risk exceptions (amount <= ₹100 & high confidence)",
                "Automated evidence aggregation from core banking logs",
                "Smart case routing based on team workload",
                "Webhook notifications to Slack/Teams/Jira"
            ]
        },
        {
            "phase": "V4 — Real-Time Reconciliation",
            "status": "PLANNED (6-12 MONTHS)",
            "capabilities": [
                "Streaming Kafka / Flink transaction ingestion",
                "Near-real-time exception detection (< 5s latency)",
                "Real-time SLA breach alert routing",
                "Live operational dashboards"
            ]
        },
        {
            "phase": "V5 — Enterprise Platform",
            "status": "FUTURE VISION (12+ MONTHS)",
            "capabilities": [
                "Multi-tenant bank enterprise isolation",
                "Multi-region data residency compliance (SOC-2, ISO 27001)",
                "Configurable visual rule builder",
                "Enterprise Core Banking API adapters"
            ]
        }
    ]

    rice_backlog = [
        {
            "feature": "Auto-Resolution for Low-Risk Exceptions (<= ₹100)",
            "reach": 3000,
            "impact": 3.0,
            "confidence": 0.8,
            "effort": 2.0,
            "rice_score": 3600.0,
            "priority": "P1 - HIGH"
        },
        {
            "feature": "Real-Time Streaming Ingestion Engine (Kafka/Flink)",
            "reach": 100000,
            "impact": 2.5,
            "confidence": 0.9,
            "effort": 5.0,
            "rice_score": 45000.0,
            "priority": "P1 - HIGH"
        },
        {
            "feature": "Contextual Investigation Guidance & Log Highlight",
            "reach": 3000,
            "impact": 2.0,
            "confidence": 0.9,
            "effort": 1.5,
            "rice_score": 3600.0,
            "priority": "P2 - MEDIUM"
        },
        {
            "feature": "Core Banking API Adapters (ISO 20022 / SWIFT)",
            "reach": 100000,
            "impact": 3.0,
            "confidence": 0.7,
            "effort": 6.0,
            "rice_score": 35000.0,
            "priority": "P2 - MEDIUM"
        }
    ]

    risks = [
        {
            "category": "Data Quality Risk",
            "description": "Incomplete or corrupted timestamps across gateway CSV files.",
            "impact": "HIGH",
            "likelihood": "MEDIUM",
            "mitigation": "Ingestion layer schema validation & missing timestamp fallback logic."
        },
        {
            "category": "Model Risk",
            "description": "Concept drift during peak holiday shopping volumes.",
            "impact": "MEDIUM",
            "likelihood": "HIGH",
            "mitigation": "Automated retraining triggers & rule-based priority fallback."
        },
        {
            "category": "Automation Risk",
            "description": "Erroneous auto-resolution of genuine financial discrepancies.",
            "impact": "CRITICAL",
            "likelihood": "LOW",
            "mitigation": "Strict exposure cap (<= ₹100) & human-in-the-loop approval requirement."
        },
        {
            "category": "Security & Compliance Risk",
            "description": "Unauthorized access to sensitive PII/bank account numbers.",
            "impact": "CRITICAL",
            "likelihood": "LOW",
            "mitigation": "Synthetic data in prototype; AES-256 encryption & RBAC in production."
        }
    ]

    recommendation = {
        "decision": "OPTION B: DEPLOY HYBRID INTELLIGENT PRIORITIZATION",
        "rationale": "Empirical evaluation proves that deterministic rules ensure 100% ground-truth accuracy and safety, while Intelligent Priority Scoring (0-100) optimizes daily analyst investigation capacity and captures > 84% of high-impact financial risk within top K cases."
    }

    return {
        "positioning": positioning,
        "personas": personas,
        "roadmap": roadmap,
        "rice_backlog": rice_backlog,
        "risks": risks,
        "recommendation": recommendation
    }
