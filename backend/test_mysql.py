import sqlalchemy as db

print("Testing MySQL connection...")

# Your MySQL URL
DATABASE_URL = "mysql+pymysql://ai_user:password123@localhost:3306/ai_crm"

try:
    # Create engine
    engine = db.create_engine(DATABASE_URL)
    
    # Test connection
    connection = engine.connect()
    print("✅ Connection SUCCESS!")
    
    # Check database
    result = connection.execute(db.text("SELECT DATABASE()"))
    db_name = result.fetchone()[0]
    print(f"Database: {db_name}")
    
    # Show tables
    result = connection.execute(db.text("SHOW TABLES"))
    tables = result.fetchall()
    print(f"Tables in database: {len(tables)}")
    
    for table in tables:
        print(f"  - {table[0]}")
    
    connection.close()
    print("\n🎉 MySQL is working perfectly!")
    
except Exception as e:
    print(f"❌ ERROR: {e}")
    print("\nQuick fix: Use SQLite for now with:")
    print("DATABASE_URL=sqlite:///./crm.db")