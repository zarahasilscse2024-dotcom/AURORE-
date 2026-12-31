// Secure frontend API client: NO API keys are read, stored, or sent by the browser.
// All Gemini requests are handled by the Express backend using server environment variables.

async function parseResponse(response) {
  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error('Could not reach the AURORE server. Please make sure the backend is running (npm start or npm run dev).');
  }
  if (!response.ok) {
    throw new Error(data?.error || `Request failed with status ${response.status}. Please try again.`);
  }
  return data;
}

export async function apiPost(endpoint, body, timeoutMs = 90000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return await parseResponse(response);
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Request took too long. Please check your connection and try again.');
    }
    if (err instanceof TypeError) {
      throw new Error('Network error — could not connect to the AURORE backend server.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function uploadNotesFile(file, timeoutMs = 60000) {
  const formData = new FormData();
  formData.append('file', file);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch('/api/upload', { method: 'POST', body: formData, signal: controller.signal });
    return await parseResponse(response);
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('File upload timed out. Try a smaller PDF under 10 MB.');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchHealth() {
  const response = await fetch('/api/health');
  return parseResponse(response);
}

export async function testAiConnection() {
  return apiPost('test-connection', {}, 95000);
}
