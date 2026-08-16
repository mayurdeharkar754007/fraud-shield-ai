import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
import matplotlib.pyplot as plt
import seaborn as sns
import os

def prepare_data():
    # Ensure data directory exists
    os.makedirs('data', exist_ok=True)
    
    print("Loading real dataset...")
    try:
        df = pd.read_csv('data/creditcard.csv')
    except FileNotFoundError:
        print("Error: data/creditcard.csv not found. Please ensure it's downloaded.")
        return
        
    print(f"Dataset shape: {df.shape}")
    print(f"Class distribution:\n{df['Class'].value_counts(normalize=True)}")
    
    # Analyze Class Distribution
    fraud = df[df['Class'] == 1]
    valid = df[df['Class'] == 0]
    outlierFraction = len(fraud) / float(len(valid))
    print(f"\nOutlier Fraction: {outlierFraction}")
    print('Fraud Cases: {}'.format(len(fraud)))
    print('Valid Transactions: {}\n'.format(len(valid)))
    
    # Analyze Transaction Amounts
    print("Amount details of the fraudulent transactions:")
    print(fraud.Amount.describe())
    print("\nAmount details of the valid transactions:")
    print(valid.Amount.describe())
    
    # Plotting Correlation Matrix
    print("\nPlotting Correlation Matrix...")
    corrmat = df.corr()
    fig = plt.figure(figsize=(12, 9))
    sns.heatmap(corrmat, vmax=.8, square=True)
    os.makedirs('plots', exist_ok=True)
    plt.savefig('plots/correlation_matrix.png')
    print("Correlation matrix saved to 'plots/correlation_matrix.png'")
    
    # Step 6: Preparing Data
    print("\nStep 6: Preparing Data")
    X = df.drop(['Class'], axis=1)
    Y = df["Class"]
    print(f"X shape: {X.shape}")
    print(f"Y shape: {Y.shape}")
    
    xData = X.values
    yData = Y.values
    
    # Scale features: 'Time' and 'Amount' need scaling. V1-V28 are already PCA transformed.
    scaler = StandardScaler()
    X_scaled = X.copy()
    X_scaled['Amount'] = scaler.fit_transform(X['Amount'].values.reshape(-1, 1))
    X_scaled['Time'] = scaler.fit_transform(X['Time'].values.reshape(-1, 1))
    
    print("Splitting data into train/test sets...")
    # Split data into training and testing sets (80% / 20%)
    # We use stratify=Y to ensure both train and test sets have the same ratio of fraud cases!
    xTrain, xTest, yTrain, yTest = train_test_split(
        X_scaled, Y, test_size = 0.2, random_state = 42, stratify=Y)
    
    # Save processed data
    print("Saving processed train/test sets...")
    xTrain.to_csv('data/X_train.csv', index=False)
    xTest.to_csv('data/X_test.csv', index=False)
    yTrain.to_csv('data/y_train.csv', index=False)
    yTest.to_csv('data/y_test.csv', index=False)
    
    print("Data preparation complete. Train and test sets saved to 'data/' directory.")

if __name__ == "__main__":
    prepare_data()
