/**
 * Basic Example - Simple RAG with Knowcore
 * 
 * This shows the simplest way to use AgentBrain to retrieve context
 * and inject it into your agent's prompt.
 */

import { AgentBrain } from '@knowcore/agentbrain';

async function main() {
  // 1. Initialize with your API key
  const brain = new AgentBrain('kc_live_your_api_key_here');
  
  // 2. Test connection
  const health = await brain.healthCheck();
  console.log('Connected:', health.ok);
  
  // 3. Retrieve context
  const result = await brain.retrieve('customer preferences', {
    topK: 3,
    minScore: 0.4
  });
  
  console.log(`Found ${result.chunks.length} relevant chunks`);
  
  // 4. Build context for your agent
  const context = result.chunks
    .map(chunk => `[${chunk.metadata.title}]: ${chunk.text}`)
    .join('\n\n');
  
  // 5. Create prompt with context
  const userMessage = 'What should I offer this customer?';
  const prompt = `Relevant context:\n${context}\n\nUser: ${userMessage}\nAssistant:`;
  
  console.log('Prompt with context:');
  console.log(prompt);
  
  // 6. Send to your LLM
  // const response = await yourLLM.generate(prompt);
}

main().catch(console.error);
