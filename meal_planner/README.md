# 🥗 NutriPlan — Meal Planner & Calorie Tracker

A full-stack personal nutrition web app built with Flask + vanilla JS.

## Quick Start (Jupyter)
1. Open `NutriPlan.ipynb` in Jupyter
2. Run all cells — the app launches at http://127.0.0.1:5050

## Quick Start (Terminal)
```bash
pip install flask
python app.py
# Open http://127.0.0.1:5050
```

## Project Structure
```
meal_planner/
├── app.py                  ← Flask backend (API + routes)
├── NutriPlan.ipynb         ← Jupyter launcher notebook
├── requirements.txt
├── templates/
│   └── index.html          ← Single-page app shell
├── static/
│   ├── css/style.css       ← Full stylesheet
│   └── js/app.js           ← All frontend logic
└── data/                   ← Auto-created on first run
    ├── foods.json           ← Food database
    └── logs.json            ← Daily meal logs
```

## Features
- **Meal Logger** — Plan up to 14 days ahead with 5 meals/day
- **Food Search** — Searchable dropdown with instant macro calculation
- **Gram-based quantities** — Enter exact grams per food item
- **Per-food macros** — Calories, protein, carbs, fat shown live
- **Meal totals** — Aggregate macros per meal
- **Day totals** — Full day summary bar
- **Calorie Tracker** — Pick any past date range, see full breakdown
- **Food Database** — Add/Edit/Delete foods (name + macros per 100g)
- **25 pre-loaded foods** — Common whole foods included out of the box
- **Persistent data** — All saved to local JSON files
