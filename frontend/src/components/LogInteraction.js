import React, { useState } from 'react';

const LogInteraction = () => {
  // Get current time in HH:MM format
  const getCurrentTime = () => {
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  };

  // Get current date in YYYY-MM-DD format
  const getCurrentDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Form state
  const [formData, setFormData] = useState({
    hcpName: '',
    interactionType: 'Meeting',
    date: getCurrentDate(),
    time: getCurrentTime(),
    attendees: '',
    topics: '',
    voiceNote: '',
    materialsShared: [],
    samplesDistributed: [],
    sentiment: '',
    outcomes: '',
    followUpActions: '',
  });

  const [materialsInput, setMaterialsInput] = useState('');
  const [samplesInput, setSamplesInput] = useState('');
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState([
    { 
      sender: 'ai', 
      text: "Hello! I'm your AI assistant. Describe your HCP interaction and I'll auto-fill the form with current time and date.", 
      time: getCurrentTime() 
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [activeTool, setActiveTool] = useState('');

  const handleChatSend = async () => {
    if (!chatMessage.trim()) return;

    // Get current time for this interaction
    const currentTime = getCurrentTime();
    const currentDate = getCurrentDate();

    // Add user message to chat with current time
    const userMessage = {
      sender: 'user',
      text: chatMessage,
      time: currentTime
    };
    
    setChatHistory(prev => [...prev, userMessage]);
    setLoading(true);

    try {
      // Auto-fill form based on chat message
      const extractedData = extractFromChat(chatMessage);
      
      // Update form with extracted data and current time/date
      setFormData(prev => ({
        ...prev,
        hcpName: extractedData.hcpName || prev.hcpName,
        topics: extractedData.topics || prev.topics,
        outcomes: extractedData.outcomes || prev.outcomes,
        sentiment: extractedData.sentiment || prev.sentiment,
        attendees: extractedData.attendees || prev.attendees,
        followUpActions: extractedData.followUpActions || prev.followUpActions,
        // Auto-update time and date
        time: currentTime,
        date: currentDate
      }));

      // Add AI response with current time
      const aiResponse = {
        sender: 'ai',
        text: `✅ Form auto-filled with:
        • HCP: ${extractedData.hcpName || 'Updated'}
        • Time: ${currentTime} (auto-set)
        • Date: ${currentDate} (auto-set)
        • Topics: ${extractedData.topics ? extractedData.topics.substring(0, 50) + '...' : 'Added'}
        • Sentiment: ${extractedData.sentiment || 'Detected'}`,
        time: currentTime
      };
      
      setChatHistory(prev => [...prev, aiResponse]);
      
    } catch (error) {
      const errorMessage = {
        sender: 'ai',
        text: "⚠️ Error processing your message. Please try again.",
        time: getCurrentTime()
      };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setChatMessage('');
      setLoading(false);
    }
  };

  // Simple extraction logic
  const extractFromChat = (message) => {
    const extracted = {};
    
    // Extract HCP name (simple pattern: Dr. [Name])
    const hcpMatch = message.match(/Dr\.\s+(\w+)/i) || message.match(/(?:Dr|Doctor)\s+(\w+)/i);
    if (hcpMatch) {
      extracted.hcpName = `Dr. ${hcpMatch[1]}`;
    }
    
    // Extract sentiment
    if (message.toLowerCase().includes('positive') || message.includes('good') || message.includes('excellent') || message.includes('great')) {
      extracted.sentiment = 'Positive';
    } else if (message.toLowerCase().includes('negative') || message.includes('bad') || message.includes('poor') || message.includes('concerned')) {
      extracted.sentiment = 'Negative';
    } else {
      extracted.sentiment = 'Neutral';
    }
    
    // Extract attendees (simple pattern)
    if (message.toLowerCase().includes('with') && message.toLowerCase().includes('and')) {
      const withIndex = message.toLowerCase().indexOf('with');
      const andIndex = message.toLowerCase().indexOf('and');
      if (withIndex > -1 && andIndex > -1) {
        extracted.attendees = message.substring(withIndex + 4, andIndex).trim();
      }
    }
    
    // Extract duration and add to topics
    let topics = message;
    const durationMatch = message.match(/(\d+)\s*(?:minute|min|hour|hr)s?/i);
    if (durationMatch) {
      topics += ` | Duration: ${durationMatch[1]} minutes`;
    }
    
    // Use the message as topics and outcomes
    extracted.topics = topics;
    extracted.outcomes = `Discussed: ${message.substring(0, 100)}...`;
    
    // Generate follow-up actions based on content
    let followUp = '';
    if (message.toLowerCase().includes('follow up') || message.includes('next meeting')) {
      followUp += '• Schedule follow-up meeting\n';
    }
    if (message.toLowerCase().includes('trial') || message.includes('study') || message.includes('research')) {
      followUp += '• Send trial/research materials\n';
    }
    if (message.toLowerCase().includes('product') || message.includes('medication') || message.includes('drug')) {
      followUp += '• Provide product information\n';
    }
    if (message.toLowerCase().includes('sample') || message.includes('distribute')) {
      followUp += '• Arrange sample distribution\n';
    }
    
    extracted.followUpActions = followUp || '• Schedule follow-up in 2 weeks\n• Update CRM records\n• Send meeting summary';
    
    return extracted;
  };

  // AI Tools Functions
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
          input_text: formData.topics || 'HCP interaction details'
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Update chat with tool execution
        addToChat(`🔧 Running ${toolName}...`, currentTime);
        
        // Update form based on tool
        switch(toolName) {
          case 'Log Interaction':
            // Save current form
            await handleFormSubmit();
            break;
            
          case 'Edit Interaction':
            // Update time when editing
            setFormData(prev => ({
              ...prev,
              time: currentTime
            }));
            addToChat(`✏️ Edit mode activated. Time updated to ${currentTime}. Describe what you want to change.`, currentTime);
            break;
            
          case 'Summarize':
            if (data.result) {
              const summary = typeof data.result === 'string' ? data.result : JSON.stringify(data.result, null, 2);
              setFormData(prev => ({
                ...prev,
                outcomes: `Summary (${currentTime}): ${summary}`,
                time: currentTime
              }));
              addToChat(`✅ AI summary added to Outcomes. Time updated to ${currentTime}.`, currentTime);
            }
            break;
            
          case 'Extract Entities':
            if (data.result && typeof data.result === 'object') {
              const extracted = data.result;
              setFormData(prev => ({
                ...prev,
                hcpName: extracted.HCP || prev.hcpName,
                attendees: extracted.HCP ? `${extracted.HCP}, ${prev.attendees}`.trim() : prev.attendees,
                sentiment: extracted.Sentiment || prev.sentiment,
                time: currentTime
              }));
              addToChat(`✅ Extracted entities. HCP: ${extracted.HCP || 'N/A'}, Sentiment: ${extracted.Sentiment || 'N/A'}. Time: ${currentTime}`, currentTime);
            }
            break;
            
          case 'Suggest Action':
            if (data.result) {
              const actions = typeof data.result === 'string' ? data.result : JSON.stringify(data.result, null, 2);
              setFormData(prev => ({
                ...prev,
                followUpActions: `Suggested actions (${currentTime}):\n${actions}`,
                time: currentTime
              }));
              addToChat(`✅ AI suggested follow-up actions added. Time updated to ${currentTime}.`, currentTime);
            }
            break;
        }
        
        // Add success message from backend
        setTimeout(() => {
          addToChat(`✅ ${toolName} completed successfully!`, getCurrentTime());
        }, 500);
        
      }
    } catch (error) {
      addToChat(`⚠️ ${toolName} failed: ${error.message}`, getCurrentTime());
    } finally {
      setLoading(false);
      setActiveTool('');
    }
  };

  const addToChat = (text, time = null) => {
    const message = {
      sender: 'ai',
      text: text,
      time: time || getCurrentTime()
    };
    setChatHistory(prev => [...prev, message]);
  };

  const handleFormSubmit = async () => {
    if (!formData.hcpName.trim()) {
      alert('Please enter HCP Name');
      return;
    }

    const currentTime = getCurrentTime();
    setLoading(true);
    
    try {
      const response = await fetch('http://localhost:8000/api/interactions/form', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          hcp_name: formData.hcpName,
          notes: formData.outcomes || formData.topics,
          duration: 30,
          interaction_type: formData.interactionType,
          date: formData.date,
          time: formData.time,
          topics: formData.topics,
          sentiment: formData.sentiment,
          follow_up_actions: formData.followUpActions
        })
      });

      if (response.ok) {
        const data = await response.json();
        addToChat(`✅ Interaction saved to database at ${currentTime}! ID: ${data.id}`, currentTime);
        
        // Auto-update time after saving
        setFormData(prev => ({
          ...prev,
          time: currentTime
        }));
      }
    } catch (error) {
      addToChat(`⚠️ Error saving: ${error.message}`, currentTime);
    } finally {
      setLoading(false);
    }
  };

  const addMaterial = () => {
    if (materialsInput.trim()) {
      setFormData({
        ...formData,
        materialsShared: [...formData.materialsShared, materialsInput]
      });
      setMaterialsInput('');
    }
  };

  const addSample = () => {
    if (samplesInput.trim()) {
      setFormData({
        ...formData,
        samplesDistributed: [...formData.samplesDistributed, samplesInput]
      });
      setSamplesInput('');
    }
  };

  const removeMaterial = (index) => {
    const newMaterials = formData.materialsShared.filter((_, i) => i !== index);
    setFormData({ ...formData, materialsShared: newMaterials });
  };

  const removeSample = (index) => {
    const newSamples = formData.samplesDistributed.filter((_, i) => i !== index);
    setFormData({ ...formData, samplesDistributed: newSamples });
  };

  const aiTools = [
    { name: 'Log Interaction', icon: '📝', color: '#3b82f6', description: 'Save to database with current time' },
    { name: 'Edit Interaction', icon: '✏️', color: '#10b981', description: 'Edit and update time' },
    { name: 'Summarize', icon: '📋', color: '#8b5cf6', description: 'Create AI summary' },
    { name: 'Extract Entities', icon: '🔍', color: '#f59e0b', description: 'Extract HCP, sentiment' },
    { name: 'Suggest Action', icon: '💡', color: '#ef4444', description: 'Generate follow-ups' }
  ];

  const chatSuggestions = [
    "Met Dr. Sharma for 45 minutes about diabetes medication trial",
    "Discussion with Dr. Patel regarding patient enrollment criteria",
    "Follow-up meeting with Dr. Kumar about clinical trial results",
    "Product demo for Dr. Singh, positive feedback received"
  ];

  return (
    <div className="interaction-container">
      <div className="interaction-header">
        <h2>Log HCP Interaction</h2>
        {/* <p>Chat auto-fills form with current time: <strong>{getCurrentTime()}</strong></p> */}
      </div>

      <div className="interaction-content">
        {/* Left Side: Form */}
        <div className="form-section">
          <div className="form-card">
            <h3>Interaction Details</h3>
            
            <div className="form-group">
              <label>HCP Name *</label>
              <input
                type="text"
                placeholder="Search or select HCP..."
                value={formData.hcpName}
                onChange={(e) => setFormData({...formData, hcpName: e.target.value})}
                className="hcp-input"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Interaction Type</label>
                <select 
                  value={formData.interactionType}
                  onChange={(e) => setFormData({...formData, interactionType: e.target.value})}
                >
                  <option>Meeting</option>
                  <option>Call</option>
                  <option>Email</option>
                  <option>Conference</option>
                </select>
              </div>
              
              <div className="form-group">
                <label>Date</label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({...formData, date: e.target.value})}
                  title="Auto-set from chat"
                />
                <div className="field-hint">Auto-set from chat</div>
              </div>
              
              <div className="form-group">
                <label>Time</label>
                <input
                  type="time"
                  value={formData.time}
                  onChange={(e) => setFormData({...formData, time: e.target.value})}
                  title="Auto-updates from chat and AI tools"
                />
                <div className="field-hint">Auto-updates from chat</div>
              </div>
            </div>

            <div className="form-group">
              <label>Attendees</label>
              <input
                type="text"
                placeholder="Enter names or search..."
                value={formData.attendees}
                onChange={(e) => setFormData({...formData, attendees: e.target.value})}
              />
            </div>

            <div className="form-group">
              <label>Topics Discussed</label>
              <textarea
                placeholder="Enter key discussion points..."
                value={formData.topics}
                onChange={(e) => setFormData({...formData, topics: e.target.value})}
                rows="3"
              />
            </div>

            <div className="form-group">
              <label>Summarize  (Requires Consent)</label>
              <textarea
                placeholder="Paste voice transcription..."
                value={formData.voiceNote}
                onChange={(e) => setFormData({...formData, voiceNote: e.target.value})}
                rows="2"
              />
            </div>

            <div className="materials-section">
              <div className="form-group">
                <label>Materials Shared</label>
                <div className="materials-input">
                  <input
                    type="text"
                    placeholder="Search/Add"
                    value={materialsInput}
                    onChange={(e) => setMaterialsInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addMaterial()}
                  />
                  <button onClick={addMaterial} className="add-btn">+</button>
                </div>
                <div className="materials-list">
                  {formData.materialsShared.map((material, index) => (
                    <div key={index} className="material-item">
                      {material}
                      <button onClick={() => removeMaterial(index)} className="remove-btn">×</button>
                    </div>
                  ))}
                  {formData.materialsShared.length === 0 && (
                    <div className="empty-state">No materials added.</div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label>Samples Distributed</label>
                <div className="materials-input">
                  <input
                    type="text"
                    placeholder="Add Sample"
                    value={samplesInput}
                    onChange={(e) => setSamplesInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && addSample()}
                  />
                  <button onClick={addSample} className="add-btn">+</button>
                </div>
                <div className="materials-list">
                  {formData.samplesDistributed.map((sample, index) => (
                    <div key={index} className="material-item">
                      {sample}
                      <button onClick={() => removeSample(index)} className="remove-btn">×</button>
                    </div>
                  ))}
                  {formData.samplesDistributed.length === 0 && (
                    <div className="empty-state">No samples added.</div>
                  )}
                </div>
              </div>
            </div>

            <div className="form-group">
              <label>Observed/Inferred HCP Sentiment</label>
              <div className="sentiment-options">
                <label className="sentiment-option">
                  <input
                    type="radio"
                    name="sentiment"
                    checked={formData.sentiment === 'Positive'}
                    onChange={() => setFormData({...formData, sentiment: 'Positive'})}
                  />
                  <span className="sentiment-label positive">Positive</span>
                </label>
                <label className="sentiment-option">
                  <input
                    type="radio"
                    name="sentiment"
                    checked={formData.sentiment === 'Neutral'}
                    onChange={() => setFormData({...formData, sentiment: 'Neutral'})}
                />
                  <span className="sentiment-label neutral">Neutral</span>
                </label>
                <label className="sentiment-option">
                  <input
                    type="radio"
                    name="sentiment"
                    checked={formData.sentiment === 'Negative'}
                    onChange={() => setFormData({...formData, sentiment: 'Negative'})}
                  />
                  <span className="sentiment-label negative">Negative</span>
                </label>
              </div>
            </div>

            <div className="form-group">
              <label>Outcomes</label>
              <textarea
                placeholder="Key outcomes or agreements..."
                value={formData.outcomes}
                onChange={(e) => setFormData({...formData, outcomes: e.target.value})}
                rows="3"
              />
            </div>

            <div className="form-group">
              <label>Follow-up Actions</label>
              <textarea
                placeholder="Enter next steps or tasks..."
                value={formData.followUpActions}
                onChange={(e) => setFormData({...formData, followUpActions: e.target.value})}
                rows="3"
              />
            </div>

            <div className="time-display">
              <div className="current-time">
                <span className="time-label">Current Form Time:</span>
                <span className="time-value">{formData.time}</span>
              </div>
              <div className="current-date">
                <span className="date-label">Date:</span>
                <span className="date-value">{formData.date}</span>
              </div>
            </div>

            <div className="form-actions">
              <button 
                onClick={handleFormSubmit} 
                disabled={loading || !formData.hcpName.trim()}
                className="save-btn"
              >
                {loading ? 'Saving...' : `Save Interaction (${getCurrentTime()})`}
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: AI Tools & Chat */}
        <div className="tools-section">
          {/* AI Tools */}
          <div className="tools-card">
            <h3>AI Tools</h3>
            <p>Each tool auto-updates time to: <strong>{getCurrentTime()}</strong></p>
            
            <div className="tools-grid">
              {aiTools.map((tool) => (
                <button
                  key={tool.name}
                  onClick={() => executeAITool(tool.name)}
                  disabled={loading}
                  className="tool-btn"
                  style={{ borderColor: tool.color }}
                  title={tool.description}
                >
                  <span className="tool-icon">{tool.icon}</span>
                  <div className="tool-info">
                    <span className="tool-name">{tool.name}</span>
                    <span className="tool-desc">{tool.description}</span>
                  </div>
                  {activeTool === tool.name && <span className="tool-loading">...</span>}
                </button>
              ))}
            </div>
          </div>

          {/* AI Chat */}
          <div className="chat-card">
            <div className="chat-header">
              <div className="time-indicator">
                <h3>AI Assistant</h3>
                <div className="live-time">🕒 {getCurrentTime()}</div>
              </div>
              <p>Chat auto-fills form & updates time automatically</p>
            </div>

            <div className="chat-history">
              {chatHistory.map((msg, index) => (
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
                    Auto-filling form... Time: {getCurrentTime()}
                  </div>
                </div>
              )}
            </div>

            <div className="chat-suggestions">
              <p>Try these examples (auto-sets time):</p>
              <div className="suggestion-chips">
                {chatSuggestions.map((suggestion, index) => (
                  <button
                    key={index}
                    className="suggestion-chip"
                    onClick={() => setChatMessage(suggestion)}
                  >
                    "{suggestion.substring(0, 40)}..."
                  </button>
                ))}
              </div>
            </div>

            <div className="chat-input-area">
              <input
                type="text"
                placeholder={`Describe interaction (e.g., 'Met Dr. Smith at ${getCurrentTime()} about trial')`}
                value={chatMessage}
                onChange={(e) => setChatMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !loading && handleChatSend()}
                disabled={loading}
              />
              <button 
                onClick={handleChatSend} 
                disabled={loading || !chatMessage.trim()}
                className="send-btn"
                title={`Send & auto-fill with time: ${getCurrentTime()}`}
              >
                {loading ? '...' : `Send `}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LogInteraction;