from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pymongo import MongoClient
from bson import ObjectId
import pandas as pd
import io, os
from dotenv import load_dotenv
from datetime import datetime

# ---------------- ENV ----------------
load_dotenv()

# ---------------- APP ----------------
app = FastAPI()

# ---------------- CORS ----------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------- MONGODB ----------------
client = MongoClient(os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017"))
db = client["financeDB"]

transactions_col = db["transactions"]
budgets_col = db["budgets"]

# ---------------- ROOT ----------------
@app.get("/")
def root():
    return {"status": "Backend running"}

# ============================================================
# TRANSACTIONS (USER SCOPED)
# ============================================================

@app.post("/upload-transactions")
async def upload_transactions(
    userEmail: str = Form(...),
    file: UploadFile = File(...)
):
    content = await file.read()
    df = pd.read_csv(io.BytesIO(content))

    records = []
    income_categories = {"salary", "freelance", "bonus", "income"}

    for _, row in df.iterrows():
        try:
            amount = abs(float(row.get("amount", 0)))
        except:
            amount = 0.0

        category = str(row.get("category", "")).strip()

        txn_type = (
            "income"
            if category.lower() in income_categories
            else "expense"
        )

        records.append({
            "userEmail": userEmail,
            "date": row.get("date", datetime.utcnow().isoformat()),
            "category": category or "Unknown",
            "description": row.get("description", ""),
            "paymentMethod": row.get("paymentMethod", ""),
            "amount": amount,
            "type": txn_type,
        })

    if records:
        transactions_col.insert_many(records)

    return {"inserted": len(records)}


@app.get("/transactions")
def get_transactions(userEmail: str):
    data = list(transactions_col.find({"userEmail": userEmail}))
    for t in data:
        t["_id"] = str(t["_id"])
    return data


@app.post("/add-transaction")
def add_transaction(txn: dict):
    transactions_col.insert_one({
        "userEmail": txn["userEmail"],
        "date": txn.get("date", datetime.utcnow().isoformat()),
        "category": txn.get("category", "Unknown"),
        "description": txn.get("description", ""),
        "paymentMethod": txn.get("paymentMethod", ""),
        "amount": abs(float(txn.get("amount", 0))),
        "type": txn.get("type", "expense"),
    })
    return {"status": "success"}


@app.put("/update-transaction")
def update_transaction(txn: dict):
    if "_id" not in txn or "userEmail" not in txn:
        return {"error": "Transaction ID and userEmail required"}

    transactions_col.update_one(
        {
            "_id": ObjectId(txn["_id"]),
            "userEmail": txn["userEmail"],
        },
        {"$set": {
            "date": txn.get("date"),
            "category": txn.get("category"),
            "description": txn.get("description"),
            "paymentMethod": txn.get("paymentMethod"),
            "amount": abs(float(txn.get("amount", 0))),
            "type": txn.get("type", "expense"),
        }}
    )
    return {"status": "updated"}


@app.delete("/delete-transaction/{txn_id}")
def delete_transaction(txn_id: str, userEmail: str):
    transactions_col.delete_one({
        "_id": ObjectId(txn_id),
        "userEmail": userEmail,
    })
    return {"status": "deleted"}

# ============================================================
# BUDGETS (USER SCOPED)
# ============================================================

@app.get("/budgets")
def get_budgets(userEmail: str):
    budgets = list(budgets_col.find({"userEmail": userEmail}))
    txns = list(transactions_col.find({"userEmail": userEmail}))

    result = []

    for b in budgets:
        spent = sum(
            t.get("amount", 0)
            for t in txns
            if t.get("category") == b.get("category")
            and t.get("type") == b.get("type", "expense")
        )

        expired = False
        if b.get("validTill"):
            try:
                expired = (
                    datetime.fromisoformat(b["validTill"])
                    < datetime.utcnow()
                )
            except:
                expired = False

        result.append({
            "_id": str(b["_id"]),
            "category": b.get("category"),
            "budget": b.get("budget", 0),
            "type": b.get("type", "expense"),
            "spent": spent,
            "validTill": b.get("validTill"),
            "expired": expired,
        })

    return result


@app.post("/add-budget")
def add_budget(budget: dict):
    budgets_col.insert_one({
        "userEmail": budget["userEmail"],
        "category": budget["category"],
        "budget": float(budget["budget"]),
        "type": budget.get("type", "expense"),
        "validTill": budget.get("validTill"),
        "createdAt": datetime.utcnow().isoformat(),
    })
    return {"status": "success"}


@app.put("/update-budget")
def update_budget(budget: dict):
    budgets_col.update_one(
        {
            "_id": ObjectId(budget["_id"]),
            "userEmail": budget["userEmail"],
        },
        {"$set": {
            "category": budget["category"],
            "budget": float(budget["budget"]),
            "type": budget["type"],
            "validTill": budget.get("validTill"),
            "updatedAt": datetime.utcnow().isoformat(),
        }}
    )
    return {"status": "updated"}


@app.delete("/delete-budget/{budget_id}")
def delete_budget(budget_id: str, userEmail: str):
    budgets_col.delete_one({
        "_id": ObjectId(budget_id),
        "userEmail": userEmail,
    })
    return {"status": "deleted"}
