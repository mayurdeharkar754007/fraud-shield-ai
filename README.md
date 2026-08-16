# Credit Card Fraud Detection Project

This project implements a complete machine learning pipeline to detect fraudulent credit card transactions. 

Due to the extreme class imbalance in credit card fraud (where fraud cases make up only ~0.17% of transactions), this project implements advanced techniques such as **SMOTE** (Synthetic Minority Over-sampling Technique) and custom prediction thresholds to achieve over 98% Precision and 81% Recall using **Random Forest** and **XGBoost** classifiers.

## 📁 Project Structure

- **`main.py`**: The main execution script. Run this to execute the entire end-to-end pipeline.
- **`prepare_data.py`**: Loads the raw dataset, scales features (`Time` and `Amount`), separates the target variable, applies Stratified Splitting, and saves the prepared data into the `data/` folder.
- **`train_model.py`**: Balances the training data using SMOTE to handle the 0.17% class imbalance, and trains the Random Forest model.
- **`evaluate_model.py`**: Loads the trained model and test data, calculates Precision, Recall, F1-Score, MCC, and AUPRC, and generates visual plots.
- **`predict.py`**: A standalone inference script that demonstrates how to load the model in a production environment and analyze a single incoming transaction.
- **`app.py`**: A beautiful, interactive web application built with Streamlit. It provides a UI to randomly load transactions and visualize the model's decision-making process.
- **`data/`**: Contains the processed train and test CSV files.
- **`models/`**: Contains the serialized, trained machine learning models (`.pkl`).
- **`plots/`**: Contains visual artifacts like the Confusion Matrix, Correlation Heatmap, and Precision-Recall Curves.

## 🚀 Setup Instructions

1. Ensure you have Python installed.
2. Create and activate a virtual environment:
   ```bash
   python -m venv venv
   .\venv\Scripts\activate  # Windows
   ```
3. Install the required dependencies:
   ```bash
   pip install pandas numpy scikit-learn imbalanced-learn xgboost matplotlib seaborn streamlit
   ```

## 💻 Usage

### 1. Run the Full Pipeline
To train and evaluate the model from scratch, simply run:
```bash
python main.py
```

### 2. Run the Web Application
To interact with the model via a beautiful web UI in your browser, run:
```bash
streamlit run app.py
```

### 3. Test a Single Transaction
To see how a single transaction is processed by the model programmatically, run:
```bash
python predict.py
```
