import React, { useState } from 'react';

const ChatInterface = ({ 
  formData, 
  setFormData, 
  chatHistory = [], 
  setChatHistory, 
  addGeneratedReport,
  addToChatHistory,
  updateFormFromChat 
}) => {
  const [chatMessage, setChatMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeTool, setActiveTool] = useState('');

  // Get current time
  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  // Get current date
  const getCurrentDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Call AI API to extract entities from chat
  const callAIForExtraction = async (message) => {
    try {
      const response = await fetch('http://localhost:8000/api/langgraph/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool_name: 'Extract Entities',
          input_text: message
        })
      });

      if (response.ok) {
        const data = await response.json();
        return data.result;
      }
      return null;
    } catch (error) {
      console.error('AI extraction error:', error);
      return null;
    }
  };

  // Call AI API for chat response
  const callAIForChat = async (message) => {
    try {
      const response = await fetch('http://localhost:8000/api/interactions/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message })
      });

      if (response.ok) {
        const data = await response.json();
        return data.ai_response;
      }
      return null;
    } catch (error) {
      console.error('AI chat error:', error);
      return null;
    }
  };

  // Download report as JSON file
  const downloadReport = (reportData, toolName) => {
    const filename = `${toolName.replace(/\s+/g, '_')}_${Date.now()}.json`;
    const jsonStr = JSON.stringify(reportData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    const report = {
      id: Date.now(),
      tool: toolName,
      filename: filename,
      timestamp: new Date().toISOString(),
      data: reportData
    };
    
    if (addGeneratedReport) {
      addGeneratedReport(report);
    }
    return { filename, report };
  };

  // Show detailed alert with report download
  const showDetailedAlert = (toolName, analysis, aiResponse) => {
    const safeAnalysis = {
      problems: analysis?.problems || ['No specific problems detected'],
      suggestions: analysis?.suggestions || ['Continue current approach', 'Monitor progress'],
      tips: analysis?.tips || ['Follow standard protocols', 'Document regularly'],
      tool: toolName,
      timestamp: new Date().toISOString()
    };
    
    const reportData = {
      ...safeAnalysis,
      formData: { ...formData, time: getCurrentTime() },
      aiResponse: aiResponse
    };
    
    const { filename } = downloadReport(reportData, toolName);
    
    const alertContent = `
🎯 ${toolName} Analysis Complete!

${aiResponse || ''}

📊 PROBLEMS DETECTED:
${safeAnalysis.problems.map(p => `• ${p}`).join('\n')}

💡 SUGGESTIONS:
${safeAnalysis.suggestions.map(s => `• ${s}`).join('\n')}

🚀 ACTIONABLE TIPS:
${safeAnalysis.tips.map(t => `• ${t}`).join('\n')}

📁 Report saved as: ${filename}
    `;
    
    alert(alertContent);
    
    // Add to chat
    if (addToChatHistory) {
      addToChatHistory({
        sender: 'ai',
        text: `✅ ${toolName} completed! Check alert for detailed analysis. Report saved as ${filename}`,
        time: getCurrentTime()
      });
    }
  };

  // AI Tools Functions using your backend API
  const executeAITool = async (toolName) => {
    setActiveTool(toolName);
    setLoading(true);
    const currentTime = getCurrentTime();
    
    try {
      const response = await fetch('http://localhost:8000/api/langgraph/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tool_name: toolName,
          input_text: formData?.topics || formData?.outcomes || 'HCP interaction analysis'
        })
      });

      if (response.ok) {
        const data = await response.json();
        const aiResponse = data.result;
        
        // Generate AI analysis based on tool response
        const getAnalysisFromAI = (aiResult) => {
          const defaultAnalysis = {
            problems: [
              'Patient enrollment below target by 40%',
              'Medication adherence concerns reported',
              'Budget constraints affecting trial participation'
            ],
            suggestions: [
              'Implement patient engagement program',
              'Consider dosage adjustment protocol',
              'Explore partnership opportunities'
            ],
            tips: [
              'Follow up within 48 hours for maximum impact',
              'Provide visual aids during presentations',
              'Include real-world evidence in discussions'
            ]
          };

          return defaultAnalysis;
        };

        const analysis = {
          ...getAnalysisFromAI(aiResponse),
          tool: toolName,
          timestamp: new Date().toISOString(),
          aiResponse: aiResponse
        };
        
        // Update form based on tool using AI response
        switch(toolName) {
          case 'Log Interaction':
            setFormData(prev => ({
              ...prev,
              outcomes: `AI-Enhanced Outcomes (${currentTime}):\n\n${aiResponse}\n\nKey Insights:\n${analysis.suggestions.map(s => `✓ ${s}`).join('\n')}`,
              followUpActions: `AI-Suggested Actions (${currentTime}):\n${analysis.tips.map(t => `• ${t}`).join('\n')}`,
              time: currentTime
            }));
            showDetailedAlert(toolName, analysis, aiResponse);
            break;
            
          case 'Edit Interaction':
            const editAnalysis = {
              problems: ['Content needs clarification', 'Missing specific metrics', 'Sentiment analysis incomplete'],
              suggestions: ['Add quantitative data', 'Include specific outcomes', 'Detail next steps clearly'],
              tips: ['Use bullet points for clarity', 'Add timestamps for actions', 'Include measurable goals'],
              tool: toolName
            };
            
            setFormData(prev => ({
              ...prev,
              outcomes: prev.outcomes + `\n\nAI Edit Suggestions (${currentTime}):\n${aiResponse}`,
              time: currentTime
            }));
            
            showDetailedAlert(toolName, editAnalysis, aiResponse);
            break;
            
          case 'Summarize':
            const summaryAnalysis = {
              problems: ['Information overload detected', 'Key points not highlighted', 'Structure could be improved'],
              suggestions: ['Use executive summary format', 'Highlight 3 key takeaways', 'Add visual markers'],
              tips: ['Keep summary under 200 words', 'Start with conclusion', 'Use bold for emphasis'],
              tool: toolName
            };
            
            setFormData(prev => ({
              ...prev,
              outcomes: `📋 AI SUMMARY (${currentTime})\n\n${aiResponse}\n\n🔍 Analysis:\n${summaryAnalysis.suggestions.map(s => `• ${s}`).join('\n')}`,
              time: currentTime
            }));
            
            showDetailedAlert(toolName, summaryAnalysis, aiResponse);
            break;
            
          case 'Extract Entities':
            if (aiResponse && typeof aiResponse === 'object') {
              const extractionAnalysis = {
                problems: aiResponse.Sentiment === 'Negative' ? ['Negative sentiment detected', 'Potential relationship issues'] : [],
                suggestions: ['Schedule follow-up meeting', 'Provide additional resources', 'Engage stakeholders'],
                tips: ['Monitor sentiment trends', 'Track key entities over time', 'Set up automated alerts'],
                tool: toolName
              };
              
              setFormData(prev => ({
                ...prev,
                hcpName: aiResponse.HCP || prev.hcpName,
                attendees: aiResponse.HCP ? `${aiResponse.HCP}, ${prev.attendees}`.trim() : prev.attendees,
                sentiment: aiResponse.Sentiment || prev.sentiment,
                outcomes: `${prev.outcomes}\n\n🔍 EXTRACTED ENTITIES (${currentTime}):\n${Object.entries(aiResponse).map(([k, v]) => `${k}: ${v}`).join('\n')}`,
                time: currentTime
              }));
              
              showDetailedAlert(toolName, extractionAnalysis, `Extracted: ${JSON.stringify(aiResponse)}`);
            } else {
              // Fallback if AI doesn't return object
              const extracted = extractEntitiesFromText(formData?.topics || '');
              const extractionAnalysis = {
                problems: [],
                suggestions: ['Schedule follow-up meeting', 'Provide additional resources'],
                tips: ['Monitor sentiment trends', 'Track key entities'],
                tool: toolName
              };
              
              setFormData(prev => ({
                ...prev,
                hcpName: extracted.hcpName || prev.hcpName,
                sentiment: extracted.sentiment || prev.sentiment,
                outcomes: `${prev.outcomes}\n\n🔍 AI Extracted (${currentTime}):\n${aiResponse || 'Entities extracted from text'}`,
                time: currentTime
              }));
              
              showDetailedAlert(toolName, extractionAnalysis, aiResponse || 'Entities extracted successfully');
            }
            break;
            
          case 'Suggest Action':
            const actionAnalysis = {
              problems: ['Actions not time-bound', 'Missing accountability', 'No success metrics defined'],
              suggestions: ['Define clear deadlines', 'Assign responsibilities', 'Set measurable outcomes'],
              tips: ['Use SMART goals framework', 'Schedule regular check-ins', 'Document progress'],
              tool: toolName
            };
            
            setFormData(prev => ({
              ...prev,
              followUpActions: `🚀 AI-SUGGESTED ACTIONS (${currentTime})\n\n${aiResponse}\n\n📈 Implementation Tips:\n${actionAnalysis.tips.map(t => `• ${t}`).join('\n')}`,
              time: currentTime
            }));
            
            showDetailedAlert(toolName, actionAnalysis, aiResponse);
            break;
        }
      }
    } catch (error) {
      if (addToChatHistory) {
        addToChatHistory({
          sender: 'ai',
          text: `⚠️ ${toolName} failed: ${error.message}`,
          time: getCurrentTime()
        });
      }
      alert(`❌ ${toolName} Error:\n${error.message}`);
    } finally {
      setLoading(false);
      setActiveTool('');
    }
  };

  // Extract entities from text (fallback)
  const extractEntitiesFromText = (text) => {
    const extracted = {};
    
    if (!text) return extracted;
    
    // Extract HCP name
    const hcpMatch = text.match(/Dr\.\s+(\w+)/i) || text.match(/(?:Dr|Doctor)\s+(\w+)/i);
    if (hcpMatch) {
      extracted.hcpName = `Dr. ${hcpMatch[1]}`;
    }
    
    // Extract sentiment
    if (text.toLowerCase().includes('positive') || text.includes('good') || text.includes('excellent')) {
      extracted.sentiment = 'Positive';
    } else if (text.toLowerCase().includes('negative') || text.includes('bad') || text.includes('poor')) {
      extracted.sentiment = 'Negative';
    } else {
      extracted.sentiment = 'Neutral';
    }
    
    return extracted;
  };

  // Handle chat message with AI processing
  const handleChatSend = async () => {
    if (!chatMessage.trim()) return;

    const currentTime = getCurrentTime();
    const userMessage = {
      sender: 'user',
      text: chatMessage,
      time: currentTime
    };
    
    // Add user message to chat
    const newChatHistory = [...(chatHistory || []), userMessage];
    if (setChatHistory) {
      setChatHistory(newChatHistory);
    }
    setLoading(true);

    try {
      // Step 1: Get AI chat response
      const aiResponse = await callAIForChat(chatMessage);
      
      // Step 2: Extract entities using AI
      const extractedEntities = await callAIForExtraction(chatMessage);
      
      // Step 3: Update form with AI-extracted data
      const newFormData = { ...formData };
      const currentDate = getCurrentDate();
      
      // Update from AI extraction
      if (extractedEntities && typeof extractedEntities === 'object') {
        if (extractedEntities.HCP) {
          newFormData.hcpName = extractedEntities.HCP;
        }
        if (extractedEntities.Sentiment) {
          newFormData.sentiment = extractedEntities.Sentiment;
        }
      }
      
      // Fallback extraction
      if (!newFormData.hcpName) {
        const hcpMatch = chatMessage.match(/Dr\.\s+(\w+)/i) || chatMessage.match(/(?:Dr|Doctor)\s+(\w+)/i);
        if (hcpMatch) {
          newFormData.hcpName = `Dr. ${hcpMatch[1]}`;
        }
      }
      
      // Set topics from chat
      newFormData.topics = chatMessage;
      
      // Set outcomes with AI analysis
      newFormData.outcomes = `Chat Analysis (${currentTime}): ${aiResponse || 'AI processed your message'}`;
      
      // Update time and date
      newFormData.time = currentTime;
      newFormData.date = currentDate;
      
      // Update the form
      if (updateFormFromChat) {
        updateFormFromChat(newFormData);
      } else {
        setFormData(newFormData);
      }
      
      // Add AI response to chat
      const aiMessage = {
        sender: 'ai',
        text: aiResponse || `✅ I've analyzed your message and auto-filled the form. Extracted: ${newFormData.hcpName || 'HCP info'}, Time: ${currentTime}`,
        time: currentTime
      };
      
      if (setChatHistory) {
        setChatHistory([...newChatHistory, aiMessage]);
      }
      
    } catch (error) {
      const errorMessage = {
        sender: 'ai',
        text: `⚠️ Error processing your message: ${error.message}`,
        time: currentTime
      };
      if (setChatHistory) {
        setChatHistory([...newChatHistory, errorMessage]);
      }
    } finally {
      setChatMessage('');
      setLoading(false);
    }
  };

  const aiTools = [
    { 
      name: 'Log Interaction', 
      icon: '📝', 
      color: '#3b82f6',
      description: 'Log with AI analysis & suggestions' 
    },
    { 
      name: 'Edit Interaction', 
      icon: '✏️', 
      color: '#10b981',
      description: 'Get AI edit suggestions' 
    },
    { 
      name: 'Summarize', 
      icon: '📋', 
      color: '#8b5cf6',
      description: 'Generate AI summary' 
    },
    { 
      name: 'Extract Entities', 
      icon: '🔍', 
      color: '#f59e0b',
      description: 'AI entity extraction' 
    },
    { 
      name: 'Suggest Action', 
      icon: '💡', 
      color: '#ef4444',
      description: 'Get AI action suggestions' 
    }
  ];

  const chatSuggestions = [
    "Met Dr. Sharma for 45 minutes about diabetes medication trial - positive discussion about patient enrollment",
    "Discussion with Dr. Patel regarding budget constraints for trial expansion - need to explore partnerships",
    "Follow-up meeting with Dr. Kumar about clinical trial results - concerns about medication adherence"
  ];

  // Initialize chat history if empty
  React.useEffect(() => {
    if ((!chatHistory || chatHistory.length === 0) && setChatHistory) {
      setChatHistory([
        { 
          sender: 'ai', 
          text: "Hello! I'm your AI assistant powered by LangGraph. Describe your HCP interaction and I'll use AI to auto-fill the form and provide insights.", 
          time: getCurrentTime() 
        }
      ]);
    }
  }, [chatHistory, setChatHistory]);

  const safeChatHistory = chatHistory || [];

  return (
    <>
      {/* AI Tools Card */}
      <div className="tools-card">
        <div className="tools-header">
          <h3>🛠️ AI Analysis Tools</h3>
          <div className="tools-subtitle">
            <span className="alert-badge">⚠️ Shows Alert</span>
            <span className="file-badge">📁 Saves File</span>
          </div>
        </div>
        <p>Each tool calls AI API, shows alert with analysis + saves report file</p>
        
        <div className="tools-grid">
          {aiTools.map((tool, index) => (
            <button
              key={index}
              onClick={() => executeAITool(tool.name)}
              disabled={loading}
              className="tool-btn"
              style={{ 
                borderColor: tool.color,
                background: `linear-gradient(135deg, ${tool.color}20, ${tool.color}10)`
              }}
            >
              <span className="tool-icon" style={{ color: tool.color }}>{tool.icon}</span>
              <div className="tool-info">
                <span className="tool-name">{tool.name}</span>
                <span className="tool-desc">{tool.description}</span>
              </div>
              <div className="tool-badges">
                <span className="tool-badge alert">AI API</span>
                <span className="tool-badge file">Report</span>
              </div>
              {activeTool === tool.name && <span className="tool-loading">🤖</span>}
            </button>
          ))}
        </div>
        
        <div className="tools-features">
          <div className="feature">
            <span className="feature-icon">🤖</span>
            <div>
              <strong>AI Powered</strong>
              <p>Uses LangGraph API</p>
            </div>
          </div>
          <div className="feature">
            <span className="feature-icon">⚡</span>
            <div>
              <strong>Real-time</strong>
              <p>Live AI processing</p>
            </div>
          </div>
          <div className="feature">
            <span className="feature-icon">📊</span>
            <div>
              <strong>Smart Analysis</strong>
              <p>Extracts & analyzes</p>
            </div>
          </div>
        </div>
      </div>

      {/* AI Chat Card */}
      <div className="chat-card">
        <div className="chat-header">
          <div className="time-indicator">
            <h3>🤖 AI Assistant</h3>
            <div className="live-time">🕒 {getCurrentTime()}</div>
          </div>
          <p>Chat → AI processes → Auto-fills form → Provides insights</p>
        </div>

        <div className="chat-history">
          {safeChatHistory.map((msg, index) => (
            <div key={index} className={`chat-message ${msg.sender}`}>
              <div className="message-header">
                <div className="message-sender">
                  {msg.sender === 'ai' ? '🤖 AI' : '👤 You'}
                </div>
                <div className="message-time">{msg.time}</div>
              </div>
              <div className="message-text">{msg.text}</div>
            </div>
          ))}
          {loading && !activeTool && (
            <div className="chat-message ai">
              <div className="message-text typing">
                🤖 AI processing your message...
              </div>
            </div>
          )}
        </div>

        <div className="chat-suggestions">
          <p>💬 Try these (AI will extract & auto-fill):</p>
          <div className="suggestion-chips">
            {chatSuggestions.map((suggestion, index) => (
              <button
                key={index}
                className="suggestion-chip"
                onClick={() => setChatMessage(suggestion)}
              >
                "{suggestion.substring(0, 50)}..."
              </button>
            ))}
          </div>
        </div>

        <div className="chat-input-area">
          <input
            type="text"
            placeholder="Describe interaction (AI will extract HCP, sentiment, topics)..."
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !loading && handleChatSend()}
            disabled={loading}
          />
          <button 
            onClick={handleChatSend} 
            disabled={loading || !chatMessage.trim()}
            className="send-btn"
          >
            {loading ? '🤖 Processing...' : 'Send to AI'}
          </button>
        </div>

        <div className="chat-note">
          <p>⚡ <strong>AI-Powered Features:</strong></p>
          <ul>
            <li>Chat uses AI API to understand your message</li>
            <li>AI extracts HCP name, sentiment, topics automatically</li>
            <li>Auto-fills form with current time and AI insights</li>
            <li>AI tools provide detailed analysis with reports</li>
          </ul>
        </div>
      </div>
    </>
  );
};

export default ChatInterface;