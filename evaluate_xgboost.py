import pandas as pd
import joblib
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_curve, auc, f1_score
import matplotlib.pyplot as plt
import seaborn as sns
import numpy as np
import os

def evaluate():
    print("Loading XGBoost model and test data...")
    model = joblib.load('models/xgboost_model.pkl')
    X_test = pd.read_csv('data/X_test.csv')
    y_test = pd.read_csv('data/y_test.csv').squeeze()
    
    # Predict probabilities and classes
    y_pred_proba = model.predict_proba(X_test)[:, 1]
    
    # Calculate AUPRC
    precision, recall, thresholds = precision_recall_curve(y_test, y_pred_proba)
    auprc = auc(recall, precision)
    
    print("\n--- XGBoost Evaluation Metrics (Default Threshold 0.5) ---")
    y_pred_default = (y_pred_proba >= 0.5).astype(int)
    print(classification_report(y_test, y_pred_default, target_names=['Normal', 'Fraud']))
    
    # TUNING DECISION THRESHOLD for Optimal F1
    # scale_pos_weight pushes probabilities up, so 0.5 is often a decent threshold,
    # but we can find the one that maximizes F1.
    fscore = (2 * precision * recall) / (precision + recall + 1e-10) # avoid division by zero
    idx = np.argmax(fscore)
    best_threshold = thresholds[idx]
    
    print(f"\n--- Threshold Tuning (Optimal F1) ---")
    print(f"Optimal Threshold: {best_threshold:.4f}")
    
    y_pred_optimal = (y_pred_proba >= best_threshold).astype(int)
    print(classification_report(y_test, y_pred_optimal, target_names=['Normal', 'Fraud']))
    
    print(f"AUPRC (Area Under Precision-Recall Curve): {auprc:.4f}")
    
    # Confusion Matrix Plot (using optimal threshold)
    cm = confusion_matrix(y_test, y_pred_optimal)
    plt.figure(figsize=(8, 6))
    sns.heatmap(cm, annot=True, fmt='d', cmap='Oranges', 
                xticklabels=['Normal', 'Fraud'], yticklabels=['Normal', 'Fraud'])
    plt.ylabel('Actual')
    plt.xlabel('Predicted')
    plt.title(f'XGBoost Confusion Matrix (Threshold={best_threshold:.4f})')
    
    os.makedirs('plots', exist_ok=True)
    plt.savefig('plots/xgb_confusion_matrix.png')
    print("\nConfusion matrix plot saved to 'plots/xgb_confusion_matrix.png'")
    
    # PR Curve Plot
    plt.figure(figsize=(8, 6))
    plt.plot(recall, precision, marker='.', color='orange', label=f'XGBoost (AUPRC = {auprc:.3f})')
    plt.xlabel('Recall')
    plt.ylabel('Precision')
    plt.title('Precision-Recall Curve (XGBoost)')
    plt.legend()
    
    plt.savefig('plots/xgb_pr_curve.png')
    print("Precision-Recall curve saved to 'plots/xgb_pr_curve.png'")

if __name__ == "__main__":
    evaluate()
