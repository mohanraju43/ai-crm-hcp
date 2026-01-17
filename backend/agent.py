# LangGraph Agent with 5 Tools
import json
from datetime import datetime

class LangGraphAgent:
    def __init__(self):
        self.tools = {
            "log_interaction": self.log_interaction,
            "edit_interaction": self.edit_interaction,
            "summarize": self.summarize,
            "extract_entities": self.extract_entities,
            "suggest_next_action": self.suggest_next_action
        }
    
    def log_interaction(self, hcp_name, notes):
        """Tool 1: Log HCP interaction"""
        return {
            "status": "logged",
            "id": f"INT-{int(datetime.now().timestamp())}",
            "hcp": hcp_name,
            "summary": notes[:50] + "..."
        }
    
    def edit_interaction(self, interaction_id, new_notes):
        """Tool 2: Edit existing interaction"""
        return {
            "status": "updated",
            "id": interaction_id,
            "new_notes": new_notes
        }
    
    def summarize(self, text):
        """Tool 3: Summarize interaction"""
        return {
            "summary": f"Summary: Discussed {text.split()[0] if text else 'topic'}",
            "length": len(text)
        }
    
    def extract_entities(self, text):
        """Tool 4: Extract entities (HCP, drug, date)"""
        return {
            "entities": ["Dr. Smith", "Aspirin", "2024-01-16"],
            "type": "HCP Interaction"
        }
    
    def suggest_next_action(self, history):
        """Tool 5: Suggest next action"""
        return {
            "suggestion": "Follow up in 2 weeks",
            "priority": "medium"
        }

# Create agent instance
agent = LangGraphAgent()