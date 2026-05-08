const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
const submitButton = form.querySelector('button[type="submit"]'); // Lebih spesifik untuk tombol submit

// Maintain the conversation history to send in each request
// This is crucial for the AI model to understand context.
let conversation = [];

form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) {
    // Optionally, provide feedback to the user if the message is empty
    input.focus();
    return;
  }

  // 1. Add user message to UI and local history
  appendMessage('user', userMessage);
  conversation.push({ role: 'user', text: userMessage });
  input.value = '';

  // Disable UI components to prevent duplicate submissions and provide feedback
  input.disabled = true;
  if (submitButton) {
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...'; // Optional: change button text
  }

  // 2. Show temporary "Thinking..." Bot message
  const botMessageElement = appendMessage('bot', 'Gemini is thinking...');

  try {
    // 3. Send the entire conversation to the backend
    // The 'conversation' array ensures the AI has full context.
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ conversation }),
    });

    // Check if the HTTP response itself was successful (e.g., 200 OK)
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown server error' }));
      throw new Error(errorData.error || `Server responded with status ${response.status}`);
    }

    const data = await response.json();

    if (data.result) {
      // 4. Success: Replace "Thinking..." with the actual AI result
      botMessageElement.textContent = data.result;
      conversation.push({ role: 'model', text: data.result });
    } else {
      // Handle cases where response.ok is true but data.result is missing
      botMessageElement.textContent = data.error || 'Failed to get response from server.';
    }
  } catch (error) {
    console.error('Fetch error:', error);
    // Provide a user-friendly error message in the chat box
    botMessageElement.textContent = `Error: ${error.message || 'Sorry, no response received.'}`;
  } finally {
    // Re-enable UI components
    input.disabled = false;
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = 'Send'; // Restore button text
    }
    input.focus();
    // For very long conversations, consider truncating the 'conversation' array
    // to prevent excessively large request bodies and memory usage.
    // Example: if (conversation.length > 20) conversation = conversation.slice(-20);
  }
});

function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text; // Using textContent to prevent XSS
  chatBox.appendChild(msg);
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg; // Return the element so we can modify it later
}
