/**
 * Agent Memory Example - Session-Aware AI Agent
 * 
 * Shows how to build an agent that retrieves relevant context
 * from Knowcore before responding to user messages.
 */

import { AgentBrain } from '@knowcore/agentbrain';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

class MemoryAgent {
  private brain: AgentBrain;
  private session: Message[] = [];
  
  constructor(apiKey: string) {
    this.brain = new AgentBrain(apiKey);
  }
  
  async processMessage(userMessage: string): Promise<string> {
    // 1. Retrieve relevant context from Knowcore
    const memory = await this.brain.retrieve(userMessage, { 
      topK: 5,
      minScore: 0.35 
    });
    
    // 2. Build context sections
    const memoryContext = memory.chunks
      .map(c => `[From ${c.metadata.title}]: ${c.text.substring(0, 400)}`)
      .join('\n\n');
    
    const recentContext = this.session
      .slice(-3)
      .map(m => `${m.role}: ${m.content}`)
      .join('\n');
    
    // 3. Build full prompt
    const prompt = `
Relevant memory from knowledge base:
${memoryContext}

Recent conversation:
${recentContext}

User: ${userMessage}
Assistant:
`.trim();
    
    // 4. Generate response (replace with your LLM)
    console.log('Generated prompt with context:', prompt.substring(0, 200) + '...');
    const response = `This is where your LLM response would go.`;
    
    // 5. Store in session
    this.session.push(
      { role: 'user', content: userMessage, timestamp: new Date() },
      { role: 'assistant', content: response, timestamp: new Date() }
    );
    
    return response;
  }
}

// Usage
async function main() {
  const agent = new MemoryAgent('kc_live_your_api_key');
  
  const response = await agent.processMessage(
    'What do we know about the FishBrain project?'
  );
  
  console.log('Response:', response);
}

main().catch(console.error);
