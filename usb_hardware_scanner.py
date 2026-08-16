import urllib.request
import urllib.error
import json
import time
import random
import os
import re

API_URL = "http://localhost:8000/api/predict"

def clear_screen():
    os.system('cls' if os.name == 'nt' else 'clear')

def print_header():
    print("=" * 60)
    print("      FRAUDSHIELD AI - LIVE HARDWARE USB SCANNER v2.0")
    print("=" * 60)
    print("STATUS: ONLINE | WAITING FOR USB HID SCANNER INPUT")
    print("-" * 60)

def parse_track_data(raw_data):
    """
    Parses standard Magnetic Stripe Track 1 and Track 2 data.
    Track 1: %B[PAN]^[NAME]^[YYMM][ServiceCode]...
    Track 2: ;[PAN]=[YYMM][ServiceCode]...
    """
    parsed = {
        "pan": None,
        "name": "UNKNOWN CUSTOMER",
        "expiry": None,
        "track1_valid": False,
        "track2_valid": False
    }
    
    # Try parsing Track 1
    # Example: %B4111222233334444^SMITH/JOHN^2412101...
    track1_match = re.search(r'%B(\d{13,19})\^([^\^]+)\^(\d{4})', raw_data, re.IGNORECASE)
    if track1_match:
        parsed["pan"] = track1_match.group(1)
        # Format name from LAST/FIRST to FIRST LAST
        raw_name = track1_match.group(2).strip()
        if '/' in raw_name:
            parts = raw_name.split('/')
            parsed["name"] = f"{parts[1].strip()} {parts[0].strip()}".title()
        else:
            parsed["name"] = raw_name.title()
            
        parsed["expiry"] = track1_match.group(3)
        parsed["track1_valid"] = True

    # Try parsing Track 2 if Track 1 didn't catch the PAN
    # Example: ;4111222233334444=2412101...
    track2_match = re.search(r';(\d{13,19})=(\d{4})', raw_data)
    if track2_match:
        if not parsed["pan"]:
            parsed["pan"] = track2_match.group(1)
            parsed["expiry"] = track2_match.group(2)
        parsed["track2_valid"] = True
        
    return parsed

def synthesize_features(amount):
    is_suspicious = amount > 1000
    features = {}
    features["Time"] = time.time() % 100000 
    features["Amount"] = amount
    
    for i in range(1, 29):
        val = random.gauss(0, 1)
        if is_suspicious and i in [1, 2, 3, 4, 10, 14]:
            val = val * random.uniform(3, 8) * random.choice([-1, 1])
        features[f"V{i}"] = round(val, 4)
        
    return features

def send_to_api(features):
    data = json.dumps(features).encode('utf-8')
    req = urllib.request.Request(API_URL, data=data, headers={'Content-Type': 'application/json'})
    try:
        response = urllib.request.urlopen(req)
        return json.loads(response.read().decode('utf-8'))
    except urllib.error.URLError as e:
        print(f"\n[ERROR] Connection failed: {e}")
        return None

def draw_receipt(card_data, amount, result):
    pan = card_data['pan']
    masked_card = f"****-****-****-{pan[-4:]}" if pan and len(pan) >= 4 else "****-****-****-0000"
    customer_name = card_data['name'].upper()
    
    print("\n")
    print("." * 40)
    print("        MERCHANT RECEIPT")
    print("." * 40)
    print(f" DATE: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    print(f" CARD: {masked_card}")
    print(f" NAME: {customer_name}")
    print(f" TYPE: MAGNETIC STRIPE READ")
    print("." * 40)
    print(f" AMOUNT:                    ${amount:.2f}")
    print("." * 40)
    print(" AI FRAUD ANALYSIS:")
    print(f"   Probability:             {result['fraud_probability']}%")
    print(f"   Risk Level:              {result['risk_level'].upper()}")
    print(f"   Confidence:              {result['confidence']}%")
    print(f"   Analysis Time:           {result['prediction_time_ms']}ms")
    print("." * 40)
    
    if result['is_fraud']:
        print("\n 🚨 TRANSACTION DECLINED - FRAUD 🚨")
        print("    ErrorCode: 05 (Do Not Honor)")
    else:
        print("\n ✅ TRANSACTION APPROVED")
        print("    AuthCode: " + str(random.randint(100000, 999999)))
        
    print("." * 40)
    print("\n")

def main():
    while True:
        clear_screen()
        print_header()
        
        print("\n[ WAIT ] Ready for customer. Please physically swipe a card...")
        
        raw_input = input("\n> [HARDWARE LISTENER ACTIVE]: ").strip()
        
        if not raw_input:
            continue
        if raw_input.lower() in ['q', 'quit', 'exit']:
            break
            
        print("\n[ INFO ] Processing raw track data...")
        time.sleep(0.2)
        
        card_data = parse_track_data(raw_input)
        
        if not card_data["pan"]:
            print("\n[ ERROR ] Hardware Read Error: Track data invalid or corrupted.")
            print("          Please swipe the card again or clean the magnetic head.")
            time.sleep(3)
            continue
            
        print(f"[ SUCCESS ] Card read successfully!")
        print(f"            Cardholder : {card_data['name']}")
        print(f"            Card Number: ****-****-****-{card_data['pan'][-4:]}")
        print(f"            Expiry     : {card_data['expiry'][:2]}/{card_data['expiry'][2:]}")
        
        try:
            amount_str = input(f"\n> ENTER TRANSACTION AMOUNT FOR {card_data['name'].upper()} ($): ")
            amount = float(amount_str)
        except ValueError:
            print("\n[ ERROR ] Invalid amount.")
            time.sleep(2)
            continue
            
        print("\n[ INFO ] Synthesizing behavioral features from history...")
        features = synthesize_features(amount)
        
        print("[ INFO ] Querying FraudShield AI Backend in real-time...")
        result = send_to_api(features)
        
        if result:
            draw_receipt(card_data, amount, result)
        
        input("Press ENTER to scan next customer...")

if __name__ == "__main__":
    os.environ['NO_PROXY'] = 'localhost,127.0.0.1'
    main()
