import pandas as pd
from xgboost import XGBClassifier
import joblib
import os
import time
import matplotlib.pyplot as plt
from sklearn.model_selection import GridSearchCV, StratifiedKFold

def train():
    print("Loading training data...")
    X_train = pd.read_csv('data/X_train.csv')
    y_train = pd.read_csv('data/y_train.csv').squeeze()
    
    print(f"Original training class distribution:\n{y_train.value_counts()}")
    
    # Calculate scale_pos_weight for XGBoost (ratio of negative class to positive class)
    neg_count = (y_train == 0).sum()
    pos_count = (y_train == 1).sum()
    scale_pos_weight = neg_count / pos_count
    print(f"Calculated scale_pos_weight: {scale_pos_weight:.2f}")
    
    print("\nStarting Hyperparameter Tuning with GridSearchCV...")
    start_time = time.time()
    
    base_model = XGBClassifier(
        scale_pos_weight=scale_pos_weight,
        random_state=42, 
        n_jobs=-1,
        eval_metric='logloss'
    )

    param_grid = {
        'max_depth': [4, 6],
        'n_estimators': [50, 100],
        'learning_rate': [0.1, 0.2]
    }
    
    cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=42)
    
    # We use recall as scoring because fraud detection is highly imbalanced
    grid_search = GridSearchCV(
        estimator=base_model,
        param_grid=param_grid,
        scoring='recall', # Prioritize catching fraud
        cv=cv,
        verbose=1,
        n_jobs=-1
    )
    
    grid_search.fit(X_train, y_train)
    end_time = time.time()
    
    print(f"\nHyperparameter tuning completed in {end_time - start_time:.2f} seconds.")
    print(f"Best Parameters: {grid_search.best_params_}")
    print(f"Best Cross-Validation Recall Score: {grid_search.best_score_:.4f}")
    
    best_model = grid_search.best_estimator_
    
    # Save Model
    os.makedirs('models', exist_ok=True)
    joblib.dump(best_model, 'models/xgboost_model.pkl')
    print("Best Model saved to 'models/xgboost_model.pkl'")
    
    # Generate Feature Importance
    print("Generating Feature Importance Plot...")
    os.makedirs('plots', exist_ok=True)
    
    importances = best_model.feature_importances_
    features = X_train.columns
    imp_df = pd.DataFrame({'Feature': features, 'Importance': importances})
    imp_df = imp_df.sort_values(by='Importance', ascending=False).head(15)
    
    plt.figure(figsize=(10, 6))
    plt.barh(imp_df['Feature'], imp_df['Importance'], color='skyblue')
    plt.gca().invert_yaxis()
    plt.xlabel('Importance')
    plt.title('Top 15 Feature Importances (XGBoost)')
    plt.tight_layout()
    plt.savefig('plots/feature_importance.png')
    print("Plot saved to 'plots/feature_importance.png'")

if __name__ == "__main__":
    train()
