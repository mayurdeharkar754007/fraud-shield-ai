import pandas as pd
# pyrefly: ignore [missing-import]
import joblib

def check_transaction(transaction_data):
    """
    Check if a single transaction is fraud or valid using our trained XGBoost model.
    transaction_data should be a dictionary containing 'Time', 'V1' through 'V28', and 'Amount'.
    """
    # 1. Load the trained XGBoost model
    # We use XGBoost because it had the best precision (98%) and recall (81%)
    try:
        model = joblib.load('models/xgboost_model.pkl')
    except FileNotFoundError:
        print("Error: Model not found. Please run main.py first to train the model.")
        return
    
    # 2. Convert the dictionary to a pandas DataFrame (the model expects a DataFrame)
    df = pd.DataFrame([transaction_data])
    
    # NOTE: In a real production environment, you MUST apply the exact same StandardScaler 
    # to the 'Time' and 'Amount' columns that was used during training before calling predict.
    # For this script, we assume the data passed in is already scaled.
    
    # 3. Predict the probability of fraud
    # predict_proba returns [[prob_valid, prob_fraud]]
    probability = model.predict_proba(df)[0][1]
    
    # 4. Apply our custom threshold
    # We found earlier that 0.9862 is the optimal threshold for XGBoost to maximize F1-Score
    threshold = 0.9862
    
    is_fraud = probability >= threshold
    
    print(f"Transaction Analysis:")
    print(f"- Fraud Probability: {probability * 100:.4f}%")
    if is_fraud:
        print("- Result: WARNING! FLAGGED AS FRAUD")
    else:
        print("- Result: VALID TRANSACTION")
        
    return is_fraud

if __name__ == "__main__":
    # Let's test it by pulling real examples from our test set!
    x_test = pd.read_csv('data/X_test.csv')
    y_test = pd.read_csv('data/y_test.csv').squeeze()
    
    print("=== TEST 1: Checking a known VALID transaction ===")
    # Grab the first normal transaction from our test set
    valid_idx = y_test[y_test == 0].index[0]
    sample_valid = x_test.iloc[valid_idx].to_dict()
    check_transaction(sample_valid)
    
    print("\n" + "="*50 + "\n")
    
    print("=== TEST 2: Checking a known FRAUDULENT transaction ===")
    # Grab the first fraudulent transaction from our test set
    fraud_idx = y_test[y_test == 1].index[0]
    sample_fraud = x_test.iloc[fraud_idx].to_dict()
    check_transaction(sample_fraud)
