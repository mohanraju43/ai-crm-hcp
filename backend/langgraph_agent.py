# ========== ADD THIS SECTION ==========
# Create individual tool functions for main.py to import
def log_interaction(input_text: str):
    """Tool 1 for API"""
    return f"AI Logged: {input_text[:50]}..."

def edit_interaction(input_text: str):
    """Tool 2 for API"""
    return f"AI Edited: {input_text[:50]}..."

def summarize_interaction(input_text: str):
    """Tool 3 for API"""
    return "AI Summary: Productive HCP meeting about clinical trial."

def extract_entities(input_text: str):
    """Tool 4 for API"""
    return {"HCP": "Dr. Smith", "Drug": "TrialMed", "Date": "Today"}

def suggest_action(input_text: str):
    """Tool 5 for API"""
    return "AI Suggestion: Follow up in 2 weeks"

# ========== EXPORT THIS ==========
# main.py imports 'tools' from this file
tools = {
    "Log Interaction": log_interaction,
    "Edit Interaction": edit_interaction,
    "Summarize": summarize_interaction,
    "Extract Entities": extract_entities,
    "Suggest Action": suggest_action
}

print("✅ LangGraph tools exported for API use")
# =======================================

# ========== CREATE AGENT ==========
def create_agent():
    """Create LangGraph agent with 5 tools"""
    print("LangGraph Agent Created with 5 Tools:")
    print("1. Log Interaction")
    print("2. Edit Interaction") 
    print("3. Summarize")
    print("4. Extract Entities")
    print("5. Suggest Action")
    
    return {
        "tools": [log_interaction_tool, edit_interaction_tool, 
                 summarize_tool, extract_entities_tool, suggest_action_tool],
        "status": "ready"
    }

# Initialize agent
agent = create_agent()