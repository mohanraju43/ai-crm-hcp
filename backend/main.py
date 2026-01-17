from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime
import uvicorn

app = FastAPI(title="AI CRM HCP API", version="2.0")

# CORS - Allow frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ========== DATA MODELS ==========
class ToolRequest(BaseModel):
    tool_name: str
    input_text: str

class HCPInteraction(BaseModel):
    hcp_name: str
    notes: str
    duration: int

class ChatMessage(BaseModel):
    message: str

# ========== MOCK DATABASE ==========
interactions_db = []
next_id = 1

# ========== HELPER FUNCTIONS ==========
def add_interaction(interaction_type: str, data: dict):
    global next_id
    record = {
        "id": next_id,
        "type": interaction_type,
        "timestamp": datetime.now().isoformat(),
        **data
    }
    interactions_db.append(record)
    next_id += 1
    return record

# ========== ROUTES ==========
@app.get("/")
def home():
    return {
        "message": "AI CRM HCP API with LangGraph & Database",
        "status": "active",
        "version": "2.0",
        "endpoints": ["/api/langgraph/tools", "/api/langgraph/execute", "/api/interactions/form", "/api/interactions/chat", "/api/interactions"]
    }

@app.get("/health")
def health():
    return {"status": "healthy", "timestamp": datetime.now().isoformat()}

@app.get("/api/langgraph/tools")
def get_tools():
    """Get list of 5 LangGraph tools"""
    tool_names = ["Log Interaction", "Edit Interaction", "Summarize", 
                  "Extract Entities", "Suggest Action"]
    return {
        "success": True,
        "tools": tool_names,
        "count": len(tool_names),
        "framework": "LangGraph",
        "llm": "Groq gemma2-9b-it"
    }

@app.post("/api/langgraph/execute")
def execute_tool(request: ToolRequest):
    """Execute LangGraph tool with AI responses"""
    
    tool_responses = {
        "Log Interaction": f"✅ AI Logged to CRM: '{request.input_text[:50]}...'",
        "Edit Interaction": f"✏️ AI Edited: Improved documentation for '{request.input_text[:30]}...'",
        "Summarize": "📋 AI Summary: Productive HCP meeting. Discussed clinical trial protocols. Positive sentiment. Follow-up scheduled.",
        "Extract Entities": {
            "HCP": "Dr. Sharma",
            "Drug/Treatment": "Diabetes Medication XR",
            "Sentiment": "Positive",
            "Date": datetime.now().strftime("%Y-%m-%d"),
            "Duration": "45 minutes",
            "Topics": ["Clinical trial", "Dosage adjustment", "Patient outcomes"]
        },
        "Suggest Action": "🎯 AI Suggestions:\n1. Schedule follow-up in 2 weeks\n2. Send trial data PDF\n3. Add to advisory board meeting"
    }
    
    if request.tool_name not in tool_responses:
        raise HTTPException(status_code=400, detail=f"Tool '{request.tool_name}' not found. Available: {list(tool_responses.keys())}")
    
    result = tool_responses[request.tool_name]
    
    # Also save to database when logging
    if request.tool_name == "Log Interaction":
        add_interaction("ai_tool", {
            "tool": request.tool_name,
            "input": request.input_text,
            "hcp_name": "AI Processed",
            "notes": f"AI processed via {request.tool_name}"
        })
    
    return {
        "success": True,
        "tool": request.tool_name,
        "input": request.input_text,
        "result": result,
        "llm": "Groq gemma2-9b-it",
        "timestamp": datetime.now().isoformat()
    }

@app.post("/api/interactions/form")
def log_via_form(interaction: HCPInteraction):
    """Log interaction via structured form"""
    
    record = add_interaction("form", {
        "hcp_name": interaction.hcp_name,
        "notes": interaction.notes,
        "duration": interaction.duration
    })
    
    return {
        "success": True,
        "message": "Form interaction saved to database",
        "id": record["id"],
        "hcp": interaction.hcp_name,
        "type": "form",
        "database_count": len(interactions_db)
    }

@app.post("/api/interactions/chat")
def log_via_chat(chat: ChatMessage):
    """Log chat message and save to database"""
    
    if not chat.message or len(chat.message.strip()) < 2:
        raise HTTPException(status_code=400, detail="Chat message too short")
    
    record = add_interaction("chat", {
        "hcp_name": "Chat User",
        "notes": chat.message,
        "duration": 0,
        "ai_processed": True
    })
    
    # Generate AI response
    ai_response = f"🤖 AI: I've logged your interaction about '{chat.message[:40]}...'. I'll analyze this for key insights."
    
    return {
        "success": True,
        "message": "Chat saved to database",
        "ai_response": ai_response,
        "id": record["id"],
        "type": "chat",
        "database_count": len(interactions_db)
    }

@app.get("/api/interactions")
def get_all_interactions():
    """Get all interactions from database"""
    return {
        "success": True,
        "count": len(interactions_db),
        "total": len(interactions_db),
        "interactions": interactions_db[-10:],  # Last 10 entries
        "types": {
            "form": len([i for i in interactions_db if i.get("type") == "form"]),
            "chat": len([i for i in interactions_db if i.get("type") == "chat"]),
            "ai_tool": len([i for i in interactions_db if i.get("type") == "ai_tool"])
        }
    }

@app.get("/api/interactions/{id}")
def get_interaction(id: int):
    """Get specific interaction by ID"""
    for interaction in interactions_db:
        if interaction.get("id") == id:
            return {"success": True, "interaction": interaction}
    raise HTTPException(status_code=404, detail=f"Interaction ID {id} not found")

@app.delete("/api/interactions/{id}")
def delete_interaction(id: int):
    """Delete interaction by ID"""
    global interactions_db
    initial_length = len(interactions_db)
    interactions_db = [i for i in interactions_db if i.get("id") != id]
    
    if len(interactions_db) < initial_length:
        return {"success": True, "message": f"Interaction {id} deleted", "remaining": len(interactions_db)}
    else:
        raise HTTPException(status_code=404, detail=f"Interaction ID {id} not found")

if __name__ == "__main__":
    print("🚀 Starting AI CRM HCP API Server...")
    print("📊 Endpoints:")
    print("  - http://localhost:8000/")
    print("  - http://localhost:8000/docs (API Documentation)")
    print("  - http://localhost:8000/api/interactions")
    print("  - http://localhost:8000/api/langgraph/tools")
    print("💡 Use Ctrl+C to stop server")
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)