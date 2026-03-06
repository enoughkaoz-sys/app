from fastapi import FastAPI, APIRouter, HTTPException, Header, Response, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import socketio
from emergentintegrations.llm.chat import LlmChat, UserMessage
import requests

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Emergent LLM Key
EMERGENT_LLM_KEY = os.getenv('EMERGENT_LLM_KEY')

# Socket.IO setup
sio = socketio.AsyncServer(async_mode='asgi', cors_allowed_origins='*')

# Create the main app without a prefix
fastapi_app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)

# ==================== MODELS ====================

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    role: str = "client"  # client or admin
    company_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    permissions: Dict[str, bool] = Field(default_factory=lambda: {
        "inventory": True,
        "recipes": True,
        "kpis": True,
        "chat": True
    })

class Product(BaseModel):
    product_id: str = Field(default_factory=lambda: f"prod_{uuid.uuid4().hex[:12]}")
    user_id: str
    name: str
    barcode: Optional[str] = None
    category: str
    quantity: float
    unit: str  # kg, L, units, etc.
    purchase_price: float
    sale_price: Optional[float] = None
    expiration_date: Optional[str] = None
    min_stock_level: float = 0
    supplier: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Recipe(BaseModel):
    recipe_id: str = Field(default_factory=lambda: f"recipe_{uuid.uuid4().hex[:12]}")
    user_id: str
    name: str
    description: Optional[str] = None
    category: str
    ingredients: List[Dict[str, Any]]  # [{product_id, quantity, unit}]
    yield_quantity: float
    yield_unit: str
    preparation_time: Optional[int] = None  # minutes
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Transaction(BaseModel):
    transaction_id: str = Field(default_factory=lambda: f"trans_{uuid.uuid4().hex[:12]}")
    user_id: str
    type: str  # purchase, sale, adjustment
    product_id: str
    quantity: float
    amount: float
    date: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    notes: Optional[str] = None

class Message(BaseModel):
    message_id: str = Field(default_factory=lambda: f"msg_{uuid.uuid4().hex[:12]}")
    from_user_id: str
    to_user_id: str
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    read: bool = False

class KPI(BaseModel):
    kpi_id: str = Field(default_factory=lambda: f"kpi_{uuid.uuid4().hex[:12]}")
    user_id: str
    period: str  # daily, weekly, monthly
    start_date: str
    end_date: str
    revenue: float = 0
    costs: float = 0
    cmv: float = 0  # Cost of Merchandise Sold
    cmo: float = 0  # Cost of Materials and Operations
    average_ticket: float = 0
    total_transactions: int = 0
    profit_margin: float = 0
    calculated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== AUTH HELPERS ====================

async def get_current_user(authorization: Optional[str] = Header(None), request: Request = None) -> User:
    """Get current user from session token (cookie or Authorization header)"""
    session_token = None
    
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    # Try to get from cookie first
    if request and request.cookies.get("session_token"):
        session_token = request.cookies.get("session_token")
    # Fallback to Authorization header
    elif authorization:
        session_token = authorization.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Find session in database
    session_doc = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check if session expired
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    # Get user
    user_doc = await db.users.find_one(
        {"user_id": session_doc["user_id"]},
        {"_id": 0}
    )
    
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    return User(**user_doc)

async def require_admin(user: User):
    """Check if user has admin role"""
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")

# ==================== AUTHENTICATION ROUTES ====================

@api_router.get("/")
async def root():
    return {"message": "SATIS API v1.0", "status": "operational"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "database": "connected"}

@api_router.post("/auth/session")
async def create_session(data: dict, response: Response):
    """Exchange session_id for user data and create session"""
    session_id = data.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Call Emergent Auth API
    try:
        auth_response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
            timeout=10
        )
        auth_response.raise_for_status()
        user_data = auth_response.json()
    except Exception as e:
        logger.error(f"Auth error: {e}")
        raise HTTPException(status_code=401, detail="Invalid session_id")
    
    # Check if user exists
    existing_user = await db.users.find_one(
        {"email": user_data["email"]},
        {"_id": 0}
    )
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": user_data["name"],
                "picture": user_data.get("picture")
            }}
        )
    else:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = User(
            user_id=user_id,
            email=user_data["email"],
            name=user_data["name"],
            picture=user_data.get("picture"),
            role="client"
        )
        await db.users.insert_one(new_user.dict())
    
    # Create session
    session_token = user_data.get("session_token") or f"session_{uuid.uuid4().hex}"
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc)
    })
    
    # Set httpOnly cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    # Get full user data
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    # Return user data WITH session_token for web clients
    return {
        **user,
        "session_token": session_token
    }

@api_router.get("/auth/me")
async def get_me(user: User = None, authorization: Optional[str] = Header(None), request: Request = None):
    """Get current user info"""
    user = await get_current_user(authorization, request)
    return user

@api_router.post("/auth/logout")
async def logout(response: Response, user: User = None, authorization: Optional[str] = Header(None), request: Request = None):
    """Logout user"""
    user = await get_current_user(authorization, request)
    
    # Get session token
    session_token = None
    if request and request.cookies.get("session_token"):
        session_token = request.cookies.get("session_token")
    elif authorization:
        session_token = authorization.replace("Bearer ", "")
    
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    # Clear cookie
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    
    return {"message": "Logged out successfully"}

# ==================== PRODUCTS ROUTES ====================

@api_router.post("/products", response_model=Product)
async def create_product(product_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Create a new product"""
    user = await get_current_user(authorization, request)
    
    product = Product(**product_data, user_id=user.user_id)
    await db.products.insert_one(product.dict())
    
    return product

@api_router.get("/products", response_model=List[Product])
async def get_products(authorization: Optional[str] = Header(None), request: Request = None):
    """Get all products for current user"""
    user = await get_current_user(authorization, request)
    
    products = await db.products.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    return [Product(**p) for p in products]

@api_router.get("/products/{product_id}", response_model=Product)
async def get_product(product_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Get a specific product"""
    user = await get_current_user(authorization, request)
    
    product = await db.products.find_one(
        {"product_id": product_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return Product(**product)

@api_router.put("/products/{product_id}", response_model=Product)
async def update_product(product_id: str, product_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Update a product"""
    user = await get_current_user(authorization, request)
    
    product_data["updated_at"] = datetime.now(timezone.utc)
    
    result = await db.products.update_one(
        {"product_id": product_id, "user_id": user.user_id},
        {"$set": product_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    updated = await db.products.find_one(
        {"product_id": product_id},
        {"_id": 0}
    )
    
    return Product(**updated)

@api_router.delete("/products/{product_id}")
async def delete_product(product_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Delete a product"""
    user = await get_current_user(authorization, request)
    
    result = await db.products.delete_one({
        "product_id": product_id,
        "user_id": user.user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return {"message": "Product deleted"}

@api_router.get("/products/barcode/{barcode}")
async def get_product_by_barcode(barcode: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Get product by barcode"""
    user = await get_current_user(authorization, request)
    
    product = await db.products.find_one(
        {"barcode": barcode, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    return Product(**product)

@api_router.get("/products/expiring/soon")
async def get_expiring_products(days: int = 7, authorization: Optional[str] = Header(None), request: Request = None):
    """Get products expiring soon"""
    user = await get_current_user(authorization, request)
    
    # Get all products with expiration dates
    products = await db.products.find(
        {"user_id": user.user_id, "expiration_date": {"$exists": True, "$ne": None}},
        {"_id": 0}
    ).to_list(1000)
    
    today = datetime.now().date()
    expiring_soon = []
    
    for p in products:
        if p.get("expiration_date"):
            try:
                exp_date = datetime.fromisoformat(p["expiration_date"]).date()
                days_until_expiry = (exp_date - today).days
                if 0 <= days_until_expiry <= days:
                    p["days_until_expiry"] = days_until_expiry
                    expiring_soon.append(p)
            except:
                pass
    
    return expiring_soon

@api_router.get("/products/low-stock")
async def get_low_stock_products(authorization: Optional[str] = Header(None), request: Request = None):
    """Get products below minimum stock level"""
    user = await get_current_user(authorization, request)
    
    products = await db.products.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    low_stock = [p for p in products if p.get("quantity", 0) <= p.get("min_stock_level", 0)]
    
    return low_stock

# ==================== RECIPES ROUTES ====================

@api_router.post("/recipes", response_model=Recipe)
async def create_recipe(recipe_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Create a new recipe"""
    user = await get_current_user(authorization, request)
    
    recipe = Recipe(**recipe_data, user_id=user.user_id)
    await db.recipes.insert_one(recipe.dict())
    
    return recipe

@api_router.get("/recipes", response_model=List[Recipe])
async def get_recipes(authorization: Optional[str] = Header(None), request: Request = None):
    """Get all recipes for current user"""
    user = await get_current_user(authorization, request)
    
    recipes = await db.recipes.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    return [Recipe(**r) for r in recipes]

@api_router.get("/recipes/{recipe_id}", response_model=Recipe)
async def get_recipe(recipe_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Get a specific recipe"""
    user = await get_current_user(authorization, request)
    
    recipe = await db.recipes.find_one(
        {"recipe_id": recipe_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    return Recipe(**recipe)

@api_router.put("/recipes/{recipe_id}", response_model=Recipe)
async def update_recipe(recipe_id: str, recipe_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Update a recipe"""
    user = await get_current_user(authorization, request)
    
    recipe_data["updated_at"] = datetime.now(timezone.utc)
    
    result = await db.recipes.update_one(
        {"recipe_id": recipe_id, "user_id": user.user_id},
        {"$set": recipe_data}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    updated = await db.recipes.find_one(
        {"recipe_id": recipe_id},
        {"_id": 0}
    )
    
    return Recipe(**updated)

@api_router.delete("/recipes/{recipe_id}")
async def delete_recipe(recipe_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Delete a recipe"""
    user = await get_current_user(authorization, request)
    
    result = await db.recipes.delete_one({
        "recipe_id": recipe_id,
        "user_id": user.user_id
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    return {"message": "Recipe deleted"}

@api_router.get("/recipes/{recipe_id}/check")
async def check_recipe_ingredients(recipe_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Check if user has enough ingredients for a recipe"""
    user = await get_current_user(authorization, request)
    
    recipe = await db.recipes.find_one(
        {"recipe_id": recipe_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    
    # Get all products
    products = await db.products.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).to_list(1000)
    
    product_dict = {p["product_id"]: p for p in products}
    
    missing_ingredients = []
    available_ingredients = []
    max_batches = float('inf')
    
    for ingredient in recipe.get("ingredients", []):
        product_id = ingredient.get("product_id")
        required_qty = ingredient.get("quantity", 0)
        
        if product_id not in product_dict:
            missing_ingredients.append({
                "product_id": product_id,
                "required": required_qty,
                "available": 0,
                "unit": ingredient.get("unit")
            })
            max_batches = 0
        else:
            product = product_dict[product_id]
            available_qty = product.get("quantity", 0)
            
            if available_qty < required_qty:
                missing_ingredients.append({
                    "product_id": product_id,
                    "product_name": product.get("name"),
                    "required": required_qty,
                    "available": available_qty,
                    "unit": ingredient.get("unit")
                })
                max_batches = 0
            else:
                available_ingredients.append({
                    "product_id": product_id,
                    "product_name": product.get("name"),
                    "required": required_qty,
                    "available": available_qty,
                    "unit": ingredient.get("unit")
                })
                
                # Calculate how many batches we can make with this ingredient
                if required_qty > 0:
                    batches = available_qty / required_qty
                    max_batches = min(max_batches, batches)
    
    if max_batches == float('inf'):
        max_batches = 0
    
    return {
        "recipe_id": recipe_id,
        "recipe_name": recipe.get("name"),
        "can_make": len(missing_ingredients) == 0,
        "max_batches": int(max_batches),
        "missing_ingredients": missing_ingredients,
        "available_ingredients": available_ingredients
    }

# ==================== TRANSACTIONS ROUTES ====================

@api_router.post("/transactions", response_model=Transaction)
async def create_transaction(trans_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Create a new transaction"""
    user = await get_current_user(authorization, request)
    
    transaction = Transaction(**trans_data, user_id=user.user_id)
    await db.transactions.insert_one(transaction.dict())
    
    # Update product quantity
    product = await db.products.find_one(
        {"product_id": transaction.product_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if product:
        current_qty = product.get("quantity", 0)
        if transaction.type == "purchase":
            new_qty = current_qty + transaction.quantity
        elif transaction.type == "sale":
            new_qty = current_qty - transaction.quantity
        else:  # adjustment
            new_qty = transaction.quantity
        
        await db.products.update_one(
            {"product_id": transaction.product_id},
            {"$set": {"quantity": new_qty, "updated_at": datetime.now(timezone.utc)}}
        )
    
    return transaction

@api_router.get("/transactions", response_model=List[Transaction])
async def get_transactions(authorization: Optional[str] = Header(None), request: Request = None):
    """Get all transactions for current user"""
    user = await get_current_user(authorization, request)
    
    transactions = await db.transactions.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("date", -1).to_list(1000)
    
    return [Transaction(**t) for t in transactions]

# ==================== KPIs & ANALYTICS ROUTES ====================

@api_router.post("/kpis/calculate")
async def calculate_kpis(data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Calculate KPIs for a period"""
    user = await get_current_user(authorization, request)
    
    period = data.get("period", "monthly")
    start_date = data.get("start_date")
    end_date = data.get("end_date")
    
    # Get transactions for the period
    query = {"user_id": user.user_id}
    if start_date and end_date:
        query["date"] = {
            "$gte": datetime.fromisoformat(start_date),
            "$lte": datetime.fromisoformat(end_date)
        }
    
    transactions = await db.transactions.find(query, {"_id": 0}).to_list(10000)
    
    # Calculate metrics
    revenue = sum(t.get("amount", 0) for t in transactions if t.get("type") == "sale")
    costs = sum(t.get("amount", 0) for t in transactions if t.get("type") == "purchase")
    sales_count = len([t for t in transactions if t.get("type") == "sale"])
    
    cmv = costs
    cmo = costs
    average_ticket = revenue / sales_count if sales_count > 0 else 0
    profit_margin = ((revenue - costs) / revenue * 100) if revenue > 0 else 0
    
    kpi = KPI(
        user_id=user.user_id,
        period=period,
        start_date=start_date or "",
        end_date=end_date or "",
        revenue=revenue,
        costs=costs,
        cmv=cmv,
        cmo=cmo,
        average_ticket=average_ticket,
        total_transactions=sales_count,
        profit_margin=profit_margin
    )
    
    await db.kpis.insert_one(kpi.dict())
    
    return kpi

@api_router.get("/kpis/latest")
async def get_latest_kpis(authorization: Optional[str] = Header(None), request: Request = None):
    """Get latest KPIs"""
    user = await get_current_user(authorization, request)
    
    kpis = await db.kpis.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).sort("calculated_at", -1).limit(10).to_list(10)
    
    return [KPI(**k) for k in kpis]

@api_router.post("/kpis/insights")
async def generate_insights(data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Generate AI insights for KPIs using Gemini and Claude"""
    user = await get_current_user(authorization, request)
    
    kpi_data = data.get("kpi_data", {})
    
    # Prepare data summary
    summary = f"""
    Financial Performance Summary:
    - Revenue: ${kpi_data.get('revenue', 0):.2f}
    - Costs: ${kpi_data.get('costs', 0):.2f}
    - CMV: ${kpi_data.get('cmv', 0):.2f}
    - CMO: ${kpi_data.get('cmo', 0):.2f}
    - Average Ticket: ${kpi_data.get('average_ticket', 0):.2f}
    - Profit Margin: {kpi_data.get('profit_margin', 0):.1f}%
    - Total Transactions: {kpi_data.get('total_transactions', 0)}
    
    Analyze this data and provide:
    1. Key insights about the business performance
    2. Recommendations for improvement
    3. Areas of concern
    4. Opportunities for growth
    """
    
    insights = {}
    
    # Get Gemini insights
    try:
        gemini_chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"kpi_{user.user_id}",
            system_message="You are a business consultant specializing in restaurant and bar management."
        ).with_model("gemini", "gemini-2.5-pro")
        
        gemini_message = UserMessage(text=summary)
        gemini_response = await gemini_chat.send_message(gemini_message)
        insights["gemini"] = gemini_response
    except Exception as e:
        logger.error(f"Gemini error: {e}")
        insights["gemini"] = "Unable to generate Gemini insights"
    
    # Get Claude insights
    try:
        claude_chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"kpi_claude_{user.user_id}",
            system_message="You are a financial analyst specializing in food and beverage businesses."
        ).with_model("anthropic", "claude-4-sonnet-20250514")
        
        claude_message = UserMessage(text=summary)
        claude_response = await claude_chat.send_message(claude_message)
        insights["claude"] = claude_response
    except Exception as e:
        logger.error(f"Claude error: {e}")
        insights["claude"] = "Unable to generate Claude insights"
    
    return insights

@api_router.get("/dashboard/summary")
async def get_dashboard_summary(authorization: Optional[str] = Header(None), request: Request = None):
    """Get dashboard summary data"""
    user = await get_current_user(authorization, request)
    
    # Get counts
    products_count = await db.products.count_documents({"user_id": user.user_id})
    recipes_count = await db.recipes.count_documents({"user_id": user.user_id})
    low_stock_count = len(await get_low_stock_products(authorization, request))
    expiring_count = len(await get_expiring_products(7, authorization, request))
    
    # Get latest KPI
    latest_kpi = await db.kpis.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    return {
        "products_count": products_count,
        "recipes_count": recipes_count,
        "low_stock_count": low_stock_count,
        "expiring_soon_count": expiring_count,
        "latest_kpi": latest_kpi
    }

# ==================== PURCHASE RECOMMENDATIONS ====================

@api_router.get("/purchases/recommendations")
async def get_purchase_recommendations(authorization: Optional[str] = Header(None), request: Request = None):
    """Get AI-powered purchase recommendations"""
    user = await get_current_user(authorization, request)
    
    # Get low stock products
    low_stock = await get_low_stock_products(authorization, request)
    
    # Get expiring products
    expiring = await get_expiring_products(7, authorization, request)
    
    # Get recipes to check frequently used ingredients
    recipes = await db.recipes.find({"user_id": user.user_id}, {"_id": 0}).to_list(100)
    
    recommendations = {
        "urgent": [],
        "recommended": [],
        "optional": []
    }
    
    # Urgent: Low stock items
    for product in low_stock:
        recommendations["urgent"].append({
            "product_id": product.get("product_id"),
            "product_name": product.get("name"),
            "current_stock": product.get("quantity", 0),
            "min_stock": product.get("min_stock_level", 0),
            "suggested_order": product.get("min_stock_level", 0) * 2,
            "reason": "Below minimum stock level"
        })
    
    # Recommended: Products used in multiple recipes
    ingredient_usage = {}
    for recipe in recipes:
        for ing in recipe.get("ingredients", []):
            prod_id = ing.get("product_id")
            ingredient_usage[prod_id] = ingredient_usage.get(prod_id, 0) + 1
    
    # Get products used in multiple recipes
    products = await db.products.find({"user_id": user.user_id}, {"_id": 0}).to_list(1000)
    for product in products:
        prod_id = product.get("product_id")
        if ingredient_usage.get(prod_id, 0) >= 2 and product.get("quantity", 0) < product.get("min_stock_level", 0) * 1.5:
            recommendations["recommended"].append({
                "product_id": prod_id,
                "product_name": product.get("name"),
                "current_stock": product.get("quantity", 0),
                "used_in_recipes": ingredient_usage.get(prod_id, 0),
                "suggested_order": product.get("min_stock_level", 0),
                "reason": f"Used in {ingredient_usage.get(prod_id, 0)} recipes"
            })
    
    return recommendations

# ==================== MESSAGES & CHAT ROUTES ====================

@api_router.post("/messages", response_model=Message)
async def send_message(message_data: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Send a message"""
    user = await get_current_user(authorization, request)
    
    message = Message(**message_data, from_user_id=user.user_id)
    await db.messages.insert_one(message.dict())
    
    # Emit socket event
    await sio.emit('new_message', message.dict(), room=message.to_user_id)
    
    return message

@api_router.get("/messages/conversations")
async def get_conversations(authorization: Optional[str] = Header(None), request: Request = None):
    """Get all conversations for current user"""
    user = await get_current_user(authorization, request)
    
    # Get all messages where user is sender or receiver
    messages = await db.messages.find(
        {"$or": [
            {"from_user_id": user.user_id},
            {"to_user_id": user.user_id}
        ]},
        {"_id": 0}
    ).to_list(10000)
    
    # Group by conversation partner
    conversations = {}
    for msg in messages:
        other_user_id = msg["to_user_id"] if msg["from_user_id"] == user.user_id else msg["from_user_id"]
        
        if other_user_id not in conversations:
            other_user = await db.users.find_one({"user_id": other_user_id}, {"_id": 0})
            conversations[other_user_id] = {
                "user": other_user,
                "messages": [],
                "unread_count": 0
            }
        
        conversations[other_user_id]["messages"].append(msg)
        
        if msg["to_user_id"] == user.user_id and not msg.get("read", False):
            conversations[other_user_id]["unread_count"] += 1
    
    return list(conversations.values())

@api_router.get("/messages/{other_user_id}")
async def get_messages_with_user(other_user_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Get all messages with a specific user"""
    user = await get_current_user(authorization, request)
    
    messages = await db.messages.find(
        {"$or": [
            {"from_user_id": user.user_id, "to_user_id": other_user_id},
            {"from_user_id": other_user_id, "to_user_id": user.user_id}
        ]},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(10000)
    
    # Mark messages as read
    await db.messages.update_many(
        {"from_user_id": other_user_id, "to_user_id": user.user_id, "read": False},
        {"$set": {"read": True}}
    )
    
    return [Message(**m) for m in messages]

# ==================== ADMIN ROUTES ====================

@api_router.get("/admin/clients")
async def get_all_clients(authorization: Optional[str] = Header(None), request: Request = None):
    """Get all clients (admin only)"""
    user = await get_current_user(authorization, request)
    await require_admin(user)
    
    clients = await db.users.find(
        {"role": "client"},
        {"_id": 0}
    ).to_list(1000)
    
    return clients

@api_router.get("/admin/clients/{client_id}/data")
async def get_client_data(client_id: str, authorization: Optional[str] = Header(None), request: Request = None):
    """Get all data for a specific client (admin only)"""
    user = await get_current_user(authorization, request)
    await require_admin(user)
    
    client = await db.users.find_one({"user_id": client_id}, {"_id": 0})
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    
    products = await db.products.find({"user_id": client_id}, {"_id": 0}).to_list(1000)
    recipes = await db.recipes.find({"user_id": client_id}, {"_id": 0}).to_list(1000)
    transactions = await db.transactions.find({"user_id": client_id}, {"_id": 0}).to_list(1000)
    kpis = await db.kpis.find({"user_id": client_id}, {"_id": 0}).to_list(100)
    
    return {
        "client": client,
        "products": products,
        "recipes": recipes,
        "transactions": transactions,
        "kpis": kpis
    }

@api_router.put("/admin/clients/{client_id}/permissions")
async def update_client_permissions(client_id: str, permissions: dict, authorization: Optional[str] = Header(None), request: Request = None):
    """Update client permissions (admin only)"""
    user = await get_current_user(authorization, request)
    await require_admin(user)
    
    result = await db.users.update_one(
        {"user_id": client_id},
        {"$set": {"permissions": permissions}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Client not found")
    
    return {"message": "Permissions updated"}

@api_router.get("/admin/stats")
async def get_admin_stats(authorization: Optional[str] = Header(None), request: Request = None):
    """Get overall statistics (admin only)"""
    user = await get_current_user(authorization, request)
    await require_admin(user)
    
    total_clients = await db.users.count_documents({"role": "client"})
    total_products = await db.products.count_documents({})
    total_recipes = await db.recipes.count_documents({})
    total_transactions = await db.transactions.count_documents({})
    
    return {
        "total_clients": total_clients,
        "total_products": total_products,
        "total_recipes": total_recipes,
        "total_transactions": total_transactions
    }

# ==================== SOCKET.IO EVENTS ====================

@sio.event
async def connect(sid, environ):
    logger.info(f"Client connected: {sid}")

@sio.event
async def disconnect(sid):
    logger.info(f"Client disconnected: {sid}")

@sio.event
async def join_room(sid, data):
    room_id = data.get("room_id")
    if not room_id:
        logger.warning(f"join_room called without room_id for {sid}")
        return
    await sio.enter_room(sid, room_id)
    logger.info(f"Client {sid} joined room {room_id}")

@sio.event
async def send_chat_message(sid, data):
    """Handle real-time chat messages"""
    message = data.get("message")
    to_user_id = data.get("to_user_id")
    from_user_id = data.get("from_user_id")
    
    # Save to database
    msg = Message(
        from_user_id=from_user_id,
        to_user_id=to_user_id,
        message=message
    )
    await db.messages.insert_one(msg.dict())
    
    # Broadcast to recipient
    await sio.emit('new_message', msg.dict(), room=to_user_id)

# ==================== INCLUDE ROUTER ====================

fastapi_app.include_router(api_router)

# ==================== MIDDLEWARE ====================

fastapi_app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==================== LIFECYCLE ====================

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

@fastapi_app.on_event("startup")
async def startup():
    logger.info("Server starting")

@fastapi_app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
    logger.info("Server shutting down")

# Wrap FastAPI with Socket.IO
socket_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app, socketio_path='/api/socket.io')
app = socket_app
