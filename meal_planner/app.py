from flask import Flask, render_template, request, jsonify
import json, os
from datetime import datetime, date, timedelta

app = Flask(__name__)

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
FOODS_FILE = os.path.join(DATA_DIR, "foods.json")
LOGS_FILE  = os.path.join(DATA_DIR, "logs.json")

# ── helpers ────────────────────────────────────────────────────────────────────
def load_json(path, default):
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return default

def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2)

def get_foods():
    return load_json(FOODS_FILE, DEFAULT_FOODS)

def get_logs():
    return load_json(LOGS_FILE, {})

# ── seed data ──────────────────────────────────────────────────────────────────
# All values are per 100g. Sources: USDA FoodData Central.
DEFAULT_FOODS = [

    # ── GRAINS, CEREALS & STAPLES ─────────────────────────────────────────────
    {"id":"f1", "name":"Oats (rolled)","calories":389,"protein":17,"carbs":66,"fat":7},
    {"id":"f6", "name":"Brown Rice (cooked)","calories":112,"protein":2.6,"carbs":23,"fat":0.9},
    {"id":"f23","name":"White Rice (cooked)","calories":130,"protein":2.7,"carbs":28,"fat":0.3},
    {"id":"f33","name":"Basmati Rice (cooked)","calories":130,"protein":2.7,"carbs":28,"fat":0.3},
    {"id":"f18","name":"Quinoa (cooked)","calories":120,"protein":4.4,"carbs":22,"fat":1.9},
    {"id":"f30","name":"Whole Wheat Flour (atta)","calories":340,"protein":13,"carbs":68,"fat":2.5},
    {"id":"f35","name":"Whole Wheat Roti / Tortilla (cooked)","calories":218,"protein":8,"carbs":40,"fat":4},
    {"id":"f15","name":"Whole Wheat Bread","calories":247,"protein":13,"carbs":41,"fat":4.2},
    {"id":"f36","name":"Whole Wheat Pasta (dry)","calories":348,"protein":13,"carbs":68,"fat":2.5},
    {"id":"f31","name":"Semolina / Rava","calories":360,"protein":13,"carbs":73,"fat":1.1},
    {"id":"f62","name":"Idli (steamed)","calories":58,"protein":2,"carbs":12,"fat":0.2},
    {"id":"f34","name":"Ragi (finger millet) flour","calories":336,"protein":7.3,"carbs":72,"fat":1.5},
    {"id":"f78","name":"Moong Dal Khichdi (cooked)","calories":90,"protein":4,"carbs":16,"fat":1.5},

    # ── DAIRY & PROTEIN SUPPLEMENTS ──────────────────────────────────────────
    {"id":"f26","name":"Milk 2% fat","calories":50,"protein":3.4,"carbs":4.9,"fat":2},
    {"id":"f3", "name":"Whole Milk","calories":61,"protein":3.2,"carbs":4.8,"fat":3.3},
    {"id":"f9", "name":"Greek Yogurt (plain)","calories":59,"protein":10,"carbs":3.6,"fat":0.4},
    {"id":"f29","name":"Curd / Plain Yogurt","calories":60,"protein":3.5,"carbs":4.7,"fat":3.3},
    {"id":"f28","name":"Paneer","calories":265,"protein":18,"carbs":3.4,"fat":20},
    {"id":"f17","name":"Cottage Cheese (low-fat)","calories":98,"protein":11,"carbs":3.4,"fat":4.3},
    {"id":"f27","name":"Whey Protein Powder","calories":375,"protein":75,"carbs":8,"fat":5},

    # ── EGGS, MEAT & SEAFOOD ──────────────────────────────────────────────────
    {"id":"f4", "name":"Egg (whole)","calories":155,"protein":13,"carbs":1.1,"fat":11},
    {"id":"f79","name":"Egg White","calories":52,"protein":11,"carbs":0.7,"fat":0.2},
    {"id":"f5", "name":"Chicken Breast","calories":165,"protein":31,"carbs":0,"fat":3.6},
    {"id":"f66","name":"Chicken Mince","calories":150,"protein":26,"carbs":0,"fat":5},
    {"id":"f65","name":"Lean Mutton","calories":154,"protein":21,"carbs":0,"fat":8},
    {"id":"f8", "name":"Salmon","calories":208,"protein":20,"carbs":0,"fat":13},
    {"id":"f67","name":"White Fish (cod / tilapia)","calories":96,"protein":20,"carbs":0,"fat":1.3},
    {"id":"f68","name":"Fish (generic, cooked)","calories":136,"protein":22,"carbs":0,"fat":5},
    {"id":"f69","name":"Shrimp / Prawns","calories":99,"protein":24,"carbs":0.2,"fat":0.9},
    {"id":"f16","name":"Tuna (canned in water)","calories":116,"protein":26,"carbs":0,"fat":1},
    {"id":"f24","name":"Beef (lean mince)","calories":215,"protein":26,"carbs":0,"fat":12},

    # ── PULSES, LEGUMES & PLANT PROTEIN ──────────────────────────────────────
    {"id":"f19","name":"Lentils / Dal (cooked)","calories":116,"protein":9,"carbs":20,"fat":0.4},
    {"id":"f39","name":"Moong Dal (cooked)","calories":105,"protein":7,"carbs":19,"fat":0.4},
    {"id":"f37","name":"Rajma / Kidney Beans (cooked)","calories":127,"protein":8.7,"carbs":22.8,"fat":0.5},
    {"id":"f38","name":"Chickpeas / Chana (cooked)","calories":164,"protein":8.9,"carbs":27,"fat":2.6},
    {"id":"f41","name":"Roasted Chana","calories":364,"protein":19,"carbs":60,"fat":5},
    {"id":"f42","name":"Dry Roasted Soybeans","calories":471,"protein":39,"carbs":33,"fat":22},
    {"id":"f80","name":"Tofu (firm)","calories":144,"protein":17,"carbs":2.8,"fat":8.7},
    {"id":"f32","name":"Besan (gram flour)","calories":387,"protein":22,"carbs":58,"fat":6},

    # ── NUTS, SEEDS & FATS ────────────────────────────────────────────────────
    {"id":"f10","name":"Almonds","calories":579,"protein":21,"carbs":22,"fat":50},
    {"id":"f81","name":"Cashews","calories":553,"protein":18,"carbs":30,"fat":44},
    {"id":"f76","name":"Chia Seeds","calories":486,"protein":17,"carbs":42,"fat":31},
    {"id":"f82","name":"Flax Seeds","calories":534,"protein":18,"carbs":29,"fat":42},
    {"id":"f83","name":"Pumpkin Seeds","calories":559,"protein":30,"carbs":11,"fat":49},
    {"id":"f84","name":"Sunflower Seeds","calories":584,"protein":21,"carbs":20,"fat":51},
    {"id":"f85","name":"Sesame Seeds","calories":573,"protein":18,"carbs":23,"fat":50},
    {"id":"f14","name":"Peanut Butter","calories":588,"protein":25,"carbs":20,"fat":50},
    {"id":"f86","name":"Butter","calories":717,"protein":0.9,"carbs":0.1,"fat":81},
    {"id":"f70","name":"Ghee","calories":900,"protein":0,"carbs":0,"fat":100},
    {"id":"f20","name":"Olive Oil","calories":884,"protein":0,"carbs":0,"fat":100},
    {"id":"f71","name":"Cooking Oil (vegetable/sunflower)","calories":884,"protein":0,"carbs":0,"fat":100},

    # ── FRUITS ────────────────────────────────────────────────────────────────
    {"id":"f2", "name":"Banana","calories":89,"protein":1.1,"carbs":23,"fat":0.3},
    {"id":"f13","name":"Apple","calories":52,"protein":0.3,"carbs":14,"fat":0.2},
    {"id":"f63","name":"Berries (mixed fresh / frozen)","calories":57,"protein":0.8,"carbs":13,"fat":0.4},
    {"id":"f87","name":"Figs (fresh)","calories":74,"protein":0.8,"carbs":19,"fat":0.3},
    {"id":"f88","name":"Mango","calories":60,"protein":0.8,"carbs":15,"fat":0.4},
    {"id":"f22","name":"Orange","calories":47,"protein":0.9,"carbs":12,"fat":0.1},
    {"id":"f89","name":"Papaya","calories":43,"protein":0.5,"carbs":11,"fat":0.3},
    {"id":"f90","name":"Pomegranate","calories":83,"protein":1.7,"carbs":19,"fat":1.2},
    {"id":"f91","name":"Guava","calories":68,"protein":2.6,"carbs":14,"fat":1},
    {"id":"f92","name":"Watermelon","calories":30,"protein":0.6,"carbs":7.6,"fat":0.2},
    {"id":"f21","name":"Avocado","calories":160,"protein":2,"carbs":9,"fat":15},

    # ── VEGETABLES ────────────────────────────────────────────────────────────
    {"id":"f12","name":"Spinach","calories":23,"protein":2.9,"carbs":3.6,"fat":0.4},
    {"id":"f49","name":"Brinjal / Eggplant","calories":25,"protein":1,"carbs":6,"fat":0.2},
    {"id":"f50","name":"Okra / Bhindi","calories":33,"protein":2,"carbs":7,"fat":0.2},
    {"id":"f51","name":"Bottle Gourd / Lauki","calories":14,"protein":0.6,"carbs":3.4,"fat":0.1},
    {"id":"f52","name":"Cabbage","calories":25,"protein":1.3,"carbs":5.8,"fat":0.1},
    {"id":"f53","name":"Potato","calories":77,"protein":2,"carbs":17,"fat":0.1},
    {"id":"f11","name":"Sweet Potato","calories":86,"protein":1.6,"carbs":20,"fat":0.1},
    {"id":"f54","name":"Fenugreek Leaves / Methi","calories":49,"protein":4.4,"carbs":6,"fat":0.9},
    {"id":"f55","name":"Carrot","calories":41,"protein":0.9,"carbs":10,"fat":0.2},
    {"id":"f58","name":"Beans (green / French)","calories":31,"protein":1.8,"carbs":7,"fat":0.1},
    {"id":"f56","name":"Cauliflower","calories":25,"protein":1.9,"carbs":5,"fat":0.3},
    {"id":"f57","name":"Green Peas","calories":81,"protein":5.4,"carbs":14,"fat":0.4},
    {"id":"f46","name":"Bell Pepper","calories":31,"protein":1,"carbs":6,"fat":0.3},
    {"id":"f7", "name":"Broccoli","calories":34,"protein":2.8,"carbs":7,"fat":0.4},
    {"id":"f47","name":"Mixed Vegetables","calories":35,"protein":2,"carbs":7,"fat":0.3},
    {"id":"f59","name":"Cucumber","calories":15,"protein":0.7,"carbs":3.6,"fat":0.1},

    # ── OTHER FOODS KEPT FROM PREVIOUS LIST ──────────────────────────────────
    {"id":"f25","name":"Cheddar Cheese","calories":402,"protein":25,"carbs":1.3,"fat":33},
    {"id":"f93","name":"Sambar","calories":60,"protein":3,"carbs":9,"fat":1.5},
    {"id":"f40","name":"Toor / Arhar Dal (cooked)","calories":116,"protein":8.5,"carbs":20,"fat":0.4},
    {"id":"f64","name":"Honey","calories":304,"protein":0.3,"carbs":82,"fat":0},
]

# ── routes ─────────────────────────────────────────────────────────────────────
@app.route("/")
def index():
    return render_template("index.html")

# Foods CRUD
@app.route("/api/foods", methods=["GET"])
def api_get_foods():
    return jsonify(get_foods())

@app.route("/api/foods", methods=["POST"])
def api_add_food():
    foods = get_foods()
    data  = request.json
    new_id = "f" + str(int(datetime.now().timestamp() * 1000))
    food = {
        "id":      new_id,
        "name":    data["name"],
        "calories":float(data["calories"]),
        "protein": float(data["protein"]),
        "carbs":   float(data["carbs"]),
        "fat":     float(data["fat"]),
    }
    foods.append(food)
    save_json(FOODS_FILE, foods)
    return jsonify(food), 201

@app.route("/api/foods/<food_id>", methods=["PUT"])
def api_update_food(food_id):
    foods = get_foods()
    data  = request.json
    for f in foods:
        if f["id"] == food_id:
            f["name"]    = data["name"]
            f["calories"]= float(data["calories"])
            f["protein"] = float(data["protein"])
            f["carbs"]   = float(data["carbs"])
            f["fat"]     = float(data["fat"])
            save_json(FOODS_FILE, foods)
            return jsonify(f)
    return jsonify({"error":"not found"}), 404

@app.route("/api/foods/<food_id>", methods=["DELETE"])
def api_delete_food(food_id):
    foods = get_foods()
    foods = [f for f in foods if f["id"] != food_id]
    save_json(FOODS_FILE, foods)
    return jsonify({"ok": True})

# Logs (meal planner + tracker share the same store)
@app.route("/api/logs/<date_str>", methods=["GET"])
def api_get_log(date_str):
    logs = get_logs()
    return jsonify(logs.get(date_str, {}))

@app.route("/api/logs/<date_str>", methods=["POST"])
def api_save_log(date_str):
    logs = get_logs()
    logs[date_str] = request.json
    save_json(LOGS_FILE, logs)
    return jsonify({"ok": True})

@app.route("/api/logs/range/<start>/<end>", methods=["GET"])
def api_logs_range(start, end):
    logs = get_logs()
    result = {}
    s = datetime.strptime(start, "%Y-%m-%d").date()
    e = datetime.strptime(end,   "%Y-%m-%d").date()
    cur = s
    while cur <= e:
        key = cur.strftime("%Y-%m-%d")
        if key in logs:
            result[key] = logs[key]
        cur += timedelta(days=1)
    return jsonify(result)

if __name__ == "__main__":
    os.makedirs(DATA_DIR, exist_ok=True)
    if not os.path.exists(FOODS_FILE):
        save_json(FOODS_FILE, DEFAULT_FOODS)
    import os
app.run(host='0.0.0.0', port=int(os.environ.get('PORT', 5050)))
