#!/usr/bin/env python3
"""
SATIS Inventory Management Backend API Testing Suite
Tests all API endpoints comprehensively
"""

import requests
import json
import asyncio
import pymongo
from pymongo import MongoClient
from datetime import datetime, timedelta
import uuid
import socketio
import os

# Configuration
BASE_URL = "https://resto-analytics-20.preview.emergentagent.com"
API_BASE = f"{BASE_URL}/api"
MONGO_URL = "mongodb://localhost:27017"
DB_NAME = "test_database"

class SATISAPITester:
    def __init__(self):
        self.session_token = None
        self.test_user_id = None
        self.test_products = []
        self.test_recipes = []
        self.test_transactions = []
        self.mongo_client = MongoClient(MONGO_URL)
        self.db = self.mongo_client[DB_NAME]
        
    def setup_test_data(self):
        """Create test user and session in MongoDB"""
        print("🔧 Setting up test data...")
        
        # Create test user
        self.test_user_id = f'test-user-{int(datetime.now().timestamp())}'
        self.session_token = f'test_session_{int(datetime.now().timestamp())}'
        
        test_user = {
            "user_id": self.test_user_id,
            "email": f"test.user.{int(datetime.now().timestamp())}@satis.com",
            "name": "SATIS Test User",
            "picture": "https://via.placeholder.com/150",
            "role": "client",
            "company_name": "SATIS Test Restaurant",
            "created_at": datetime.now(),
            "permissions": {
                "inventory": True,
                "recipes": True,
                "kpis": True,
                "chat": True
            }
        }
        
        # Insert test user
        result = self.db.users.insert_one(test_user)
        print(f"✅ Created test user: {self.test_user_id}")
        
        # Create session
        session_doc = {
            "user_id": self.test_user_id,
            "session_token": self.session_token,
            "expires_at": datetime.now() + timedelta(days=7),
            "created_at": datetime.now()
        }
        
        self.db.user_sessions.insert_one(session_doc)
        print(f"✅ Created session token: {self.session_token}")
        
        # Create admin user for admin tests
        admin_user_id = f'admin-user-{int(datetime.now().timestamp())}'
        admin_session_token = f'admin_session_{int(datetime.now().timestamp())}'
        
        admin_user = {
            "user_id": admin_user_id,
            "email": f"admin.user.{int(datetime.now().timestamp())}@satis.com",
            "name": "SATIS Admin User",
            "picture": "https://via.placeholder.com/150",
            "role": "admin",
            "created_at": datetime.now(),
            "permissions": {
                "inventory": True,
                "recipes": True,
                "kpis": True,
                "chat": True
            }
        }
        
        self.db.users.insert_one(admin_user)
        
        admin_session_doc = {
            "user_id": admin_user_id,
            "session_token": admin_session_token,
            "expires_at": datetime.now() + timedelta(days=7),
            "created_at": datetime.now()
        }
        
        self.db.user_sessions.insert_one(admin_session_doc)
        self.admin_session_token = admin_session_token
        self.admin_user_id = admin_user_id
        
        print(f"✅ Created admin user: {admin_user_id}")
        
    def get_headers(self, admin=False):
        """Get request headers with authentication"""
        token = self.admin_session_token if admin else self.session_token
        return {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
    
    def test_api_root(self):
        """Test API root and health endpoints"""
        print("\n📡 Testing API Root & Health...")
        
        try:
            # Test root endpoint
            response = requests.get(f"{API_BASE}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Root endpoint: {data}")
            else:
                print(f"❌ Root endpoint failed: {response.status_code}")
                
            # Test health endpoint
            response = requests.get(f"{API_BASE}/health", timeout=10)
            if response.status_code == 200:
                data = response.json()
                print(f"✅ Health check: {data}")
            else:
                print(f"❌ Health check failed: {response.status_code}")
                
        except Exception as e:
            print(f"❌ API root test failed: {e}")
    
    def test_authentication(self):
        """Test authentication endpoints"""
        print("\n🔐 Testing Authentication...")
        
        try:
            # Test /api/auth/me endpoint with our test session
            response = requests.get(
                f"{API_BASE}/auth/me",
                headers=self.get_headers(),
                timeout=10
            )
            
            if response.status_code == 200:
                user_data = response.json()
                print(f"✅ Auth /me endpoint working: {user_data['name']}")
                print(f"   User ID: {user_data['user_id']}")
                print(f"   Role: {user_data['role']}")
                return True
            else:
                print(f"❌ Auth /me failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Authentication test failed: {e}")
            return False
    
    def test_products_api(self):
        """Test Products/Inventory Management API"""
        print("\n📦 Testing Products API...")
        
        try:
            # Test creating a product
            product_data = {
                "name": "Premium Vodka",
                "barcode": "1234567890123",
                "category": "Spirits",
                "quantity": 25.5,
                "unit": "L",
                "purchase_price": 45.99,
                "sale_price": 89.99,
                "expiration_date": (datetime.now() + timedelta(days=365)).isoformat(),
                "min_stock_level": 5.0,
                "supplier": "Premium Distributors"
            }
            
            response = requests.post(
                f"{API_BASE}/products",
                headers=self.get_headers(),
                json=product_data,
                timeout=10
            )
            
            if response.status_code == 200:
                product = response.json()
                self.test_products.append(product)
                print(f"✅ Product created: {product['name']} (ID: {product['product_id']})")
                
                # Test getting all products
                response = requests.get(
                    f"{API_BASE}/products",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    products = response.json()
                    print(f"✅ Products list retrieved: {len(products)} products")
                else:
                    print(f"❌ Products list failed: {response.status_code}")
                
                # Test getting product by ID
                product_id = product['product_id']
                response = requests.get(
                    f"{API_BASE}/products/{product_id}",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    print(f"✅ Product by ID retrieved successfully")
                else:
                    print(f"❌ Product by ID failed: {response.status_code}")
                
                # Test barcode lookup
                response = requests.get(
                    f"{API_BASE}/products/barcode/{product_data['barcode']}",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    print(f"✅ Barcode lookup successful")
                else:
                    print(f"❌ Barcode lookup failed: {response.status_code}")
                
                # Test low stock products
                response = requests.get(
                    f"{API_BASE}/products/low-stock",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    low_stock = response.json()
                    print(f"✅ Low stock products: {len(low_stock)} items")
                else:
                    print(f"❌ Low stock endpoint failed: {response.status_code}")
                
                # Test expiring soon products
                response = requests.get(
                    f"{API_BASE}/products/expiring/soon?days=30",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    expiring = response.json()
                    print(f"✅ Expiring products: {len(expiring)} items")
                else:
                    print(f"❌ Expiring products failed: {response.status_code}")
                
                return True
                
            else:
                print(f"❌ Product creation failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Products API test failed: {e}")
            return False
    
    def test_recipes_api(self):
        """Test Recipes Management API"""
        print("\n🍽️ Testing Recipes API...")
        
        if not self.test_products:
            print("⚠️ No test products available for recipe testing")
            return False
            
        try:
            # Create a recipe using the test product
            recipe_data = {
                "name": "Signature Vodka Martini",
                "description": "Our premium house martini with premium vodka",
                "category": "Cocktails",
                "ingredients": [
                    {
                        "product_id": self.test_products[0]['product_id'],
                        "quantity": 2.0,
                        "unit": "oz"
                    }
                ],
                "yield_quantity": 1,
                "yield_unit": "cocktail",
                "preparation_time": 3
            }
            
            response = requests.post(
                f"{API_BASE}/recipes",
                headers=self.get_headers(),
                json=recipe_data,
                timeout=10
            )
            
            if response.status_code == 200:
                recipe = response.json()
                self.test_recipes.append(recipe)
                print(f"✅ Recipe created: {recipe['name']} (ID: {recipe['recipe_id']})")
                
                # Test getting all recipes
                response = requests.get(
                    f"{API_BASE}/recipes",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    recipes = response.json()
                    print(f"✅ Recipes list retrieved: {len(recipes)} recipes")
                else:
                    print(f"❌ Recipes list failed: {response.status_code}")
                
                # Test recipe ingredient check
                recipe_id = recipe['recipe_id']
                response = requests.get(
                    f"{API_BASE}/recipes/{recipe_id}/check",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    check_result = response.json()
                    print(f"✅ Recipe ingredient check: Can make {check_result['max_batches']} batches")
                    print(f"   Recipe available: {check_result['can_make']}")
                else:
                    print(f"❌ Recipe check failed: {response.status_code}")
                
                return True
                
            else:
                print(f"❌ Recipe creation failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Recipes API test failed: {e}")
            return False
    
    def test_transactions_api(self):
        """Test Transactions Management API"""
        print("\n💰 Testing Transactions API...")
        
        if not self.test_products:
            print("⚠️ No test products available for transaction testing")
            return False
            
        try:
            # Create a purchase transaction
            transaction_data = {
                "type": "purchase",
                "product_id": self.test_products[0]['product_id'],
                "quantity": 10.0,
                "amount": 459.90,
                "notes": "Monthly inventory restock"
            }
            
            response = requests.post(
                f"{API_BASE}/transactions",
                headers=self.get_headers(),
                json=transaction_data,
                timeout=10
            )
            
            if response.status_code == 200:
                transaction = response.json()
                self.test_transactions.append(transaction)
                print(f"✅ Transaction created: {transaction['type']} - ${transaction['amount']}")
                
                # Test getting all transactions
                response = requests.get(
                    f"{API_BASE}/transactions",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    transactions = response.json()
                    print(f"✅ Transactions list retrieved: {len(transactions)} transactions")
                    return True
                else:
                    print(f"❌ Transactions list failed: {response.status_code}")
                    return False
                    
            else:
                print(f"❌ Transaction creation failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Transactions API test failed: {e}")
            return False
    
    def test_kpis_analytics(self):
        """Test KPIs & Analytics API"""
        print("\n📊 Testing KPIs & Analytics...")
        
        try:
            # Test KPI calculation
            kpi_data = {
                "period": "monthly",
                "start_date": (datetime.now() - timedelta(days=30)).isoformat(),
                "end_date": datetime.now().isoformat()
            }
            
            response = requests.post(
                f"{API_BASE}/kpis/calculate",
                headers=self.get_headers(),
                json=kpi_data,
                timeout=10
            )
            
            if response.status_code == 200:
                kpi = response.json()
                print(f"✅ KPI calculated: Revenue ${kpi['revenue']}, Profit margin {kpi['profit_margin']}%")
                
                # Test getting latest KPIs
                response = requests.get(
                    f"{API_BASE}/kpis/latest",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    kpis = response.json()
                    print(f"✅ Latest KPIs retrieved: {len(kpis)} KPI records")
                else:
                    print(f"❌ Latest KPIs failed: {response.status_code}")
                
                # Test AI insights (Gemini & Claude)
                print("🤖 Testing AI Insights...")
                insight_data = {
                    "kpi_data": {
                        "revenue": kpi['revenue'],
                        "costs": kpi['costs'],
                        "profit_margin": kpi['profit_margin'],
                        "average_ticket": kpi['average_ticket'],
                        "total_transactions": kpi['total_transactions']
                    }
                }
                
                response = requests.post(
                    f"{API_BASE}/kpis/insights",
                    headers=self.get_headers(),
                    json=insight_data,
                    timeout=30  # AI calls may take longer
                )
                
                if response.status_code == 200:
                    insights = response.json()
                    gemini_available = "gemini" in insights and "Unable" not in str(insights["gemini"])
                    claude_available = "claude" in insights and "Unable" not in str(insights["claude"])
                    
                    print(f"✅ AI Insights generated:")
                    print(f"   Gemini: {'✅ Available' if gemini_available else '❌ Not available'}")
                    print(f"   Claude: {'✅ Available' if claude_available else '❌ Not available'}")
                    
                    if gemini_available or claude_available:
                        print("✅ AI Integration working")
                    else:
                        print("⚠️ AI Integration may have issues")
                else:
                    print(f"❌ AI Insights failed: {response.status_code}")
                
                # Test dashboard summary
                response = requests.get(
                    f"{API_BASE}/dashboard/summary",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    summary = response.json()
                    print(f"✅ Dashboard summary: {summary['products_count']} products, {summary['recipes_count']} recipes")
                    return True
                else:
                    print(f"❌ Dashboard summary failed: {response.status_code}")
                    return False
                    
            else:
                print(f"❌ KPI calculation failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ KPIs API test failed: {e}")
            return False
    
    def test_purchase_recommendations(self):
        """Test Purchase Recommendations API"""
        print("\n🛒 Testing Purchase Recommendations...")
        
        try:
            response = requests.get(
                f"{API_BASE}/purchases/recommendations",
                headers=self.get_headers(),
                timeout=10
            )
            
            if response.status_code == 200:
                recommendations = response.json()
                urgent_count = len(recommendations.get("urgent", []))
                recommended_count = len(recommendations.get("recommended", []))
                optional_count = len(recommendations.get("optional", []))
                
                print(f"✅ Purchase recommendations retrieved:")
                print(f"   Urgent: {urgent_count} items")
                print(f"   Recommended: {recommended_count} items")
                print(f"   Optional: {optional_count} items")
                return True
            else:
                print(f"❌ Purchase recommendations failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Purchase recommendations test failed: {e}")
            return False
    
    def test_messages_chat(self):
        """Test Messages & Chat API"""
        print("\n💬 Testing Messages & Chat...")
        
        try:
            # Send a message to admin
            message_data = {
                "to_user_id": self.admin_user_id,
                "message": "Hello from SATIS test user! This is a test message to verify chat functionality."
            }
            
            response = requests.post(
                f"{API_BASE}/messages",
                headers=self.get_headers(),
                json=message_data,
                timeout=10
            )
            
            if response.status_code == 200:
                message = response.json()
                print(f"✅ Message sent: {message['message_id']}")
                
                # Test getting conversations
                response = requests.get(
                    f"{API_BASE}/messages/conversations",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    conversations = response.json()
                    print(f"✅ Conversations retrieved: {len(conversations)} conversations")
                else:
                    print(f"❌ Conversations failed: {response.status_code}")
                
                # Test getting messages with specific user
                response = requests.get(
                    f"{API_BASE}/messages/{self.admin_user_id}",
                    headers=self.get_headers(),
                    timeout=10
                )
                
                if response.status_code == 200:
                    messages = response.json()
                    print(f"✅ Messages with user retrieved: {len(messages)} messages")
                    return True
                else:
                    print(f"❌ Messages with user failed: {response.status_code}")
                    return False
                    
            else:
                print(f"❌ Message sending failed: {response.status_code} - {response.text}")
                return False
                
        except Exception as e:
            print(f"❌ Messages API test failed: {e}")
            return False
    
    def test_admin_api(self):
        """Test Admin API endpoints"""
        print("\n👨‍💼 Testing Admin API...")
        
        try:
            # Test getting all clients (admin endpoint)
            response = requests.get(
                f"{API_BASE}/admin/clients",
                headers=self.get_headers(admin=True),
                timeout=10
            )
            
            if response.status_code == 200:
                clients = response.json()
                print(f"✅ Admin clients list: {len(clients)} clients")
                
                # Test getting client data
                if clients:
                    client_id = clients[0]['user_id']
                    response = requests.get(
                        f"{API_BASE}/admin/clients/{client_id}/data",
                        headers=self.get_headers(admin=True),
                        timeout=10
                    )
                    
                    if response.status_code == 200:
                        client_data = response.json()
                        print(f"✅ Client data retrieved: {len(client_data['products'])} products")
                    else:
                        print(f"❌ Client data failed: {response.status_code}")
                
                # Test admin stats
                response = requests.get(
                    f"{API_BASE}/admin/stats",
                    headers=self.get_headers(admin=True),
                    timeout=10
                )
                
                if response.status_code == 200:
                    stats = response.json()
                    print(f"✅ Admin stats: {stats['total_clients']} clients, {stats['total_products']} products")
                    return True
                else:
                    print(f"❌ Admin stats failed: {response.status_code}")
                    return False
                    
            else:
                print(f"❌ Admin clients failed: {response.status_code}")
                return False
                
        except Exception as e:
            print(f"❌ Admin API test failed: {e}")
            return False
    
    def test_socketio_connection(self):
        """Test Socket.IO real-time functionality"""
        print("\n🔌 Testing Socket.IO Connection...")
        
        try:
            # Create Socket.IO client
            sio_client = socketio.SimpleClient()
            
            # Connect to Socket.IO server
            sio_client.connect(BASE_URL, socketio_path='/api/socket.io')
            print("✅ Socket.IO connected successfully")
            
            # Test joining a room
            room_data = {"room_id": f"test_room_{self.test_user_id}"}
            sio_client.emit('join_room', room_data)
            print("✅ Joined Socket.IO room")
            
            # Test sending a chat message
            message_data = {
                "from_user_id": self.test_user_id,
                "to_user_id": self.admin_user_id,
                "message": "Socket.IO test message from SATIS backend test"
            }
            sio_client.emit('send_chat_message', message_data)
            print("✅ Socket.IO message sent")
            
            # Disconnect
            sio_client.disconnect()
            print("✅ Socket.IO disconnected successfully")
            
            return True
            
        except Exception as e:
            print(f"❌ Socket.IO test failed: {e}")
            return False
    
    def cleanup_test_data(self):
        """Clean up test data from database"""
        print("\n🧹 Cleaning up test data...")
        
        try:
            # Remove test users
            self.db.users.delete_many({"email": {"$regex": "test.*@satis.com"}})
            self.db.users.delete_many({"email": {"$regex": "admin.*@satis.com"}})
            
            # Remove test sessions
            self.db.user_sessions.delete_many({"user_id": {"$regex": "test-user-.*"}})
            self.db.user_sessions.delete_many({"user_id": {"$regex": "admin-user-.*"}})
            
            # Remove test products, recipes, transactions, messages, kpis
            self.db.products.delete_many({"user_id": {"$regex": "test-user-.*"}})
            self.db.recipes.delete_many({"user_id": {"$regex": "test-user-.*"}})
            self.db.transactions.delete_many({"user_id": {"$regex": "test-user-.*"}})
            self.db.messages.delete_many({"from_user_id": {"$regex": "test-user-.*"}})
            self.db.kpis.delete_many({"user_id": {"$regex": "test-user-.*"}})
            
            print("✅ Test data cleaned up")
            
        except Exception as e:
            print(f"⚠️ Cleanup failed: {e}")
    
    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting SATIS Backend API Testing Suite")
        print("=" * 50)
        
        test_results = {}
        
        # Setup
        self.setup_test_data()
        
        # Test each API endpoint group
        test_results['api_root'] = self.test_api_root()
        test_results['authentication'] = self.test_authentication()
        test_results['products'] = self.test_products_api()
        test_results['recipes'] = self.test_recipes_api()
        test_results['transactions'] = self.test_transactions_api()
        test_results['kpis_analytics'] = self.test_kpis_analytics()
        test_results['purchase_recommendations'] = self.test_purchase_recommendations()
        test_results['messages_chat'] = self.test_messages_chat()
        test_results['admin'] = self.test_admin_api()
        test_results['socketio'] = self.test_socketio_connection()
        
        # Summary
        print("\n" + "=" * 50)
        print("📋 TEST SUMMARY")
        print("=" * 50)
        
        passed = sum(1 for result in test_results.values() if result)
        total = len(test_results)
        
        for test_name, result in test_results.items():
            status = "✅ PASS" if result else "❌ FAIL"
            print(f"{test_name.upper().replace('_', ' ')}: {status}")
        
        print(f"\nOverall: {passed}/{total} tests passed")
        
        if passed == total:
            print("🎉 All tests passed! SATIS backend is working correctly.")
        else:
            print(f"⚠️ {total - passed} tests failed. Check the details above.")
        
        # Cleanup
        self.cleanup_test_data()
        
        return test_results

def main():
    """Main test function"""
    tester = SATISAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    main()