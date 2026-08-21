import os
import sqlite3
import pandas as pd

DATA_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DB_PATH = os.path.join(DATA_DIR, 'reconciliation.db')

def init_sql_analytics_db(recon_results, cases_list):
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Convert results to DataFrame
    df_results = pd.DataFrame(recon_results)
    df_cases = pd.DataFrame(cases_list) if len(cases_list) > 0 else pd.DataFrame()

    # Write tables to SQLite
    df_results.to_sql('reconciliation_results', conn, if_exists='replace', index=False)
    if not df_cases.empty:
        df_cases.to_sql('reconciliation_cases', conn, if_exists='replace', index=False)

    # 1. Executive KPIs View
    cursor.execute("DROP VIEW IF EXISTS v_executive_kpis")
    cursor.execute("""
    CREATE VIEW v_executive_kpis AS
    SELECT
        COUNT(*) as total_transactions,
        SUM(CASE WHEN reconciliation_status = 'MATCHED' THEN 1 ELSE 0 END) as matched_transactions,
        SUM(CASE WHEN reconciliation_status != 'MATCHED' THEN 1 ELSE 0 END) as exception_transactions,
        ROUND((CAST(SUM(CASE WHEN reconciliation_status = 'MATCHED' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as match_rate,
        ROUND((CAST(SUM(CASE WHEN reconciliation_status != 'MATCHED' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as exception_rate,
        ROUND(SUM(financial_exposure), 2) as total_financial_exposure,
        ROUND(AVG(CASE WHEN exception_type != 'NONE' THEN financial_exposure END), 2) as avg_exposure_per_exception
    FROM reconciliation_results;
    """)

    # 2. Exception Type Rankings View (Volume vs Cost)
    cursor.execute("DROP VIEW IF EXISTS v_exception_analysis")
    cursor.execute("""
    CREATE VIEW v_exception_analysis AS
    SELECT
        exception_type,
        COUNT(*) as case_volume,
        ROUND((CAST(COUNT(*) AS FLOAT) / (SELECT COUNT(*) FROM reconciliation_results WHERE exception_type != 'NONE')) * 100.0, 2) as pct_of_total_exceptions,
        ROUND(SUM(financial_exposure), 2) as total_financial_exposure,
        ROUND(AVG(financial_exposure), 2) as avg_financial_exposure,
        RANK() OVER (ORDER BY COUNT(*) DESC) as volume_rank,
        RANK() OVER (ORDER BY SUM(financial_exposure) DESC) as financial_impact_rank
    FROM reconciliation_results
    WHERE exception_type != 'NONE'
    GROUP BY exception_type
    ORDER BY total_financial_exposure DESC;
    """)

    # 3. Bank Performance View (Normalized Exception Rates)
    cursor.execute("DROP VIEW IF EXISTS v_bank_performance")
    cursor.execute("""
    CREATE VIEW v_bank_performance AS
    SELECT
        bank,
        COUNT(*) as transaction_volume,
        SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) as exception_count,
        ROUND((CAST(SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as exception_rate,
        ROUND(SUM(financial_exposure), 2) as total_financial_exposure,
        ROUND(AVG(CASE WHEN exception_type != 'NONE' THEN financial_exposure END), 2) as avg_exposure,
        SUM(CASE WHEN priority = 'HIGH' THEN 1 ELSE 0 END) as high_priority_cases
    FROM reconciliation_results
    GROUP BY bank
    ORDER BY exception_rate DESC;
    """)

    # 4. Merchant Performance View (Minimum Volume Threshold >= 20)
    cursor.execute("DROP VIEW IF EXISTS v_merchant_performance")
    cursor.execute("""
    CREATE VIEW v_merchant_performance AS
    SELECT
        merchant,
        COUNT(*) as transaction_volume,
        SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) as exception_count,
        ROUND((CAST(SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as exception_rate,
        ROUND(SUM(financial_exposure), 2) as total_exposure,
        ROUND(AVG(bank_amount), 2) as avg_transaction_amount
    FROM reconciliation_results
    GROUP BY merchant
    HAVING COUNT(*) >= 20
    ORDER BY exception_rate DESC;
    """)

    # 5. Transaction Type View
    cursor.execute("DROP VIEW IF EXISTS v_transaction_type_analysis")
    cursor.execute("""
    CREATE VIEW v_transaction_type_analysis AS
    SELECT
        COALESCE(r.transaction_id, 'P2M') as transaction_type_placeholder,
        COUNT(*) as volume,
        SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) as exception_count,
        ROUND((CAST(SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as exception_rate,
        ROUND(SUM(financial_exposure), 2) as financial_exposure,
        ROUND(AVG(bank_amount), 2) as avg_transaction_value
    FROM reconciliation_results r
    GROUP BY transaction_type_placeholder;
    """)

    # 6. Time-based Trend View (Monthly & Hourly)
    cursor.execute("DROP VIEW IF EXISTS v_time_analysis")
    cursor.execute("""
    CREATE VIEW v_time_analysis AS
    SELECT
        SUBSTR(bank_timestamp, 1, 7) as month_period,
        COUNT(*) as total_volume,
        SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) as exception_volume,
        ROUND((CAST(SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as monthly_exception_rate,
        ROUND(SUM(financial_exposure), 2) as total_exposure
    FROM reconciliation_results
    GROUP BY month_period
    ORDER BY month_period ASC;
    """)

    # 7. Transaction Amount Value Bucket View
    cursor.execute("DROP VIEW IF EXISTS v_value_bucket_analysis")
    cursor.execute("""
    CREATE VIEW v_value_bucket_analysis AS
    SELECT
        CASE
            WHEN bank_amount <= 1000 THEN '1. ₹0–₹1,000'
            WHEN bank_amount <= 5000 THEN '2. ₹1,000–₹5,000'
            WHEN bank_amount <= 10000 THEN '3. ₹5,000–₹10,000'
            WHEN bank_amount <= 50000 THEN '4. ₹10,000–₹50,000'
            ELSE '5. ₹50,000+'
        END as amount_bucket,
        COUNT(*) as transaction_volume,
        SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) as exception_count,
        ROUND((CAST(SUM(CASE WHEN exception_type != 'NONE' THEN 1 ELSE 0 END) AS FLOAT) / COUNT(*)) * 100.0, 2) as exception_rate,
        ROUND(SUM(financial_exposure), 2) as total_exposure,
        ROUND(AVG(financial_exposure), 2) as avg_exposure
    FROM reconciliation_results
    GROUP BY amount_bucket
    ORDER BY amount_bucket ASC;
    """)

    # 8. Operational Bottlenecks View
    cursor.execute("DROP VIEW IF EXISTS v_operational_bottlenecks")
    cursor.execute("""
    CREATE VIEW v_operational_bottlenecks AS
    SELECT
        exception_type,
        COUNT(*) as total_cases,
        ROUND(AVG(priority_score), 1) as avg_priority_score,
        SUM(CASE WHEN priority = 'HIGH' THEN 1 ELSE 0 END) as high_priority_count,
        ROUND(SUM(financial_exposure), 2) as financial_exposure
    FROM reconciliation_results
    WHERE exception_type != 'NONE'
    GROUP BY exception_type
    ORDER BY high_priority_count DESC;
    """)

    # 9. Root Cause Cross-Dimensional View
    cursor.execute("DROP VIEW IF EXISTS v_root_cause_patterns")
    cursor.execute("""
    CREATE VIEW v_root_cause_patterns AS
    SELECT
        bank,
        exception_type,
        COUNT(*) as case_count,
        ROUND(SUM(financial_exposure), 2) as total_exposure,
        ROUND(AVG(financial_exposure), 2) as avg_exposure
    FROM reconciliation_results
    WHERE exception_type != 'NONE'
    GROUP BY bank, exception_type
    ORDER BY case_count DESC;
    """)

    conn.commit()
    conn.close()
    print("SQLite Analytics Database initialized with 9 analytical views.")
    return DB_PATH
