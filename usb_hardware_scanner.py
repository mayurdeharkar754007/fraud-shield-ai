"""
FraudShield AI — Magnetic Stripe Track 1/2 Parser & API Demo Simulator.

IMPORTANT LIMITATION:
Real PCA features (V1–V28) come from a bank's anonymized feature pipeline and
CANNOT be derived from a physical magnetic stripe read. This CLI parses Track 1/2
input, synthesizes placeholder PCA vectors purely for DEMO purposes, and sends
RAW `Time` and `Amount` (USD) to the FastAPI backend (which applies the saved
train-only StandardScalers before scoring).
"""

import json
import os
import random
import re
import time
import urllib.error
import urllib.request

API_URL = os.getenv("FRAUD_API_URL", "http://localhost:8000/api/predict")


def clear_screen() -> None:
    os.system("cls" if os.name == "nt" else "clear")


def print_header() -> None:
    print("=" * 64)
    print("  FRAUDSHIELD AI — USB MAGSTRIPE PARSER [SIMULATION / DEMO]")
    print("=" * 64)
    print("NOTE: V1–V28 PCA features are synthesized (not from card data).")
    print(f"API Target: {API_URL}")
    print("-" * 64)


def parse_track_data(raw_data: str) -> dict:
    parsed = {
        "pan": None,
        "name": "UNKNOWN CUSTOMER",
        "expiry": None,
        "track1_valid": False,
        "track2_valid": False,
    }

    track1_match = re.search(r"%B(\d{13,19})\^([^\^]+)\^(\d{4})", raw_data, re.IGNORECASE)
    if track1_match:
        parsed["pan"] = track1_match.group(1)
        raw_name = track1_match.group(2).strip()
        if "/" in raw_name:
            parts = raw_name.split("/")
            parsed["name"] = f"{parts[1].strip()} {parts[0].strip()}".title()
        else:
            parsed["name"] = raw_name.title()
        parsed["expiry"] = track1_match.group(3)
        parsed["track1_valid"] = True

    track2_match = re.search(r";(\d{13,19})=(\d{4})", raw_data)
    if track2_match:
        if not parsed["pan"]:
            parsed["pan"] = track2_match.group(1)
            parsed["expiry"] = track2_match.group(2)
        parsed["track2_valid"] = True

    return parsed


def synthesize_demo_features(amount: float) -> dict:
    """Generate zero-mean synthetic PCA vectors for API demo testing (raw Time & Amount)."""
    features = {
        "Time": round(time.time() % 172800, 2),
        "Amount": round(amount, 2),
    }
    for i in range(1, 29):
        features[f"V{i}"] = round(random.gauss(0, 1), 4)
    return features


def send_to_api(features: dict) -> dict | None:
    data = json.dumps(features).encode("utf-8")
    req = urllib.request.Request(API_URL, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.URLError as e:
        print(f"\n[ERROR] Connection failed: {e}")
        return None


def draw_receipt(card_data: dict, amount: float, result: dict) -> None:
    pan = card_data["pan"]
    masked_card = f"****-****-****-{pan[-4:]}" if pan and len(pan) >= 4 else "****-****-****-0000"

    print("\n" + "." * 44)
    print("      SIMULATED DEMO RECEIPT (NOT LIVE BANK)")
    print("." * 44)
    print(f" DATE: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print(f" CARD: {masked_card}")
    print(f" NAME: {card_data['name'].upper()}")
    print(f" TXN : {result.get('transaction_id', 'N/A')}")
    print("." * 44)
    print(f" AMOUNT:                    ${amount:.2f}")
    print("." * 44)
    print(" MODEL ANALYSIS (synthetic PCA demo input):")
    print(f"   Fraud Probability:       {result['fraud_probability']:.2f}%")
    print(f"   Risk Level:              {result['risk_level'].upper()}")
    print(f"   Active Threshold:        {result['threshold'] * 100:.2f}%")
    print(f"   Model/SHAP Time:         {result['prediction_time_ms']} ms")
    print("." * 44)
    if result["is_fraud"]:
        print("\n [FLAGGED] WOULD DECLINE AS POTENTIAL FRAUD")
    else:
        print("\n [OK] BELOW FRAUD THRESHOLD")
    print("." * 44 + "\n")


def main() -> None:
    while True:
        clear_screen()
        print_header()
        raw_input = input("\n> Swipe card (Track 1/2) or type 'q' to quit: ").strip()
        if not raw_input:
            continue
        if raw_input.lower() in {"q", "quit", "exit"}:
            break

        card_data = parse_track_data(raw_input)
        if not card_data["pan"]:
            print("\n[ERROR] Could not parse Track 1 or Track 2 card data.")
            time.sleep(2)
            continue

        print(f"[OK] Cardholder: {card_data['name']} | Card: ****-{card_data['pan'][-4:]}")
        try:
            amount = float(input("\n> Enter transaction amount ($ USD): "))
            if amount < 0:
                raise ValueError("negative")
        except ValueError:
            print("\n[ERROR] Invalid non-negative amount.")
            time.sleep(2)
            continue

        print("\n[SIMULATION] Generating random V1–V28 PCA vectors (demo only)...")
        features = synthesize_demo_features(amount)

        print(f"[INFO] Sending raw Time/Amount + demo PCA vectors to {API_URL}...")
        result = send_to_api(features)
        if result:
            draw_receipt(card_data, amount, result)

        input("Press ENTER to continue...")


if __name__ == "__main__":
    os.environ["NO_PROXY"] = "localhost,127.0.0.1"
    main()
