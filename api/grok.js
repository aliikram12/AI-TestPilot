import {
  checkRateLimit,
  readJsonBody,
  sanitizeText,
  setSecurityHeaders,
  validateHttpUrl,
} from './_security.js';

function resolveProviderConfig() {
  const groqKey = process.env.GROQ_API_KEY?.trim();
  const xaiKey = process.env.XAI_API_KEY?.trim();
  const apiKey = groqKey || xaiKey || '';

  if (!apiKey || apiKey === 'your_api_key_here' || apiKey === 'your_groq_api_key_here') {
    return { configured: false };
  }

  const isGroq = Boolean(groqKey) || apiKey.startsWith('gsk_');
  if (isGroq) {
    return {
      configured: true,
      provider: 'Groq',
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      model: process.env.AI_MODEL?.trim() || 'openai/gpt-oss-120b',
      fallbackModels: ['openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile'],
      apiKey,
    };
  }

  return {
    configured: true,
    provider: 'xAI Grok',
    endpoint: 'https://api.x.ai/v1/chat/completions',
    model: process.env.AI_MODEL?.trim() || 'grok-3-mini',
    fallbackModels: ['grok-2-latest'],
    apiKey,
  };
}

function buildSystemPrompt(action) {
  const baseRules = `You are a Principal Software QA Engineer and Security/Automation Architect inside AI TestPilot.
CRITICAL HONESTY RULE:
- You are analyzing supplied specifications and descriptions. You CANNOT browse live websites or execute code unless explicit execution evidence is provided in the prompt.
- NEVER claim that a website or API was physically executed, opened, or verified unless actual execution evidence was provided.
- Always label predicted problems as potential risks/hypotheses, not confirmed defects.
- Return ONLY valid JSON matching the exact schema requested. Do not wrap in markdown fences or add commentary outside JSON.`;

  if (action === 'analyze_failure') {
    return `${baseRules}
Respond with a JSON object matching this exact structure:
{
  "title": "Concise bug title",
  "description": "Clear technical description based strictly on the provided failure evidence",
  "affectedFeature": "Feature or endpoint name",
  "stepsToReproduce": ["Step 1", "Step 2"],
  "expectedResult": "Expected behavior",
  "actualResult": "Actual observed failure from evidence",
  "severity": "Critical | High | Medium | Low | Informational",
  "possibleRootCause": "Technical root cause hypothesis",
  "recommendedSolution": "Actionable remediation recommendation"
}`;
  }

  if (action === 'generate_ui_plan') {
    return `${baseRules}
Generate a comprehensive UI test plan (without claiming browser execution occurred).
Respond with a JSON object matching this exact structure:
{
  "summary": "Brief summary of UI testing strategy",
  "scenarios": [
    {
      "id": "UI-001",
      "title": "Scenario title",
      "checkType": "Homepage loading | Navigation checks | Button checks | Form validation | Input field validation | Broken link checks | Responsive layout checks | Error message checks",
      "targetElement": "Expected UI component or area",
      "steps": ["Step 1", "Step 2"],
      "expectedResult": "Expected UI behavior",
      "severity": "Critical | High | Medium | Low | Informational"
    }
  ],
  "uiRisks": ["Potential UI/UX or accessibility risk"],
  "recommendations": ["Actionable UI QA recommendation"]
}`;
  }

  return `${baseRules}
Generate a comprehensive software QA analysis and multi-category test suite covering:
A. Positive
B. Negative
C. Boundary Value
D. Edge Case
E. Functional
F. Input Validation
G. Error Handling

Respond with a JSON object matching this exact structure:
{
  "summary": "Concise executive QA planning summary (explicitly stating this is AI-generated test design pending execution)",
  "analysis": {
    "applicationOverview": "Clear summary of how the system works",
    "keyFeatures": ["Feature 1", "Feature 2"],
    "weakPoints": ["Potential architectural or UX weak point"],
    "testingStrategies": ["Recommended testing strategy"],
    "missingValidations": ["Potential missing input/state validation"],
    "possibleFunctionalIssues": ["Possible functional failure scenario to verify"],
    "recommendedCoverage": ["Coverage area and rationale"],
    "suggestedImprovements": ["Concrete engineering improvement"]
  },
  "testCases": [
    {
      "id": "TC-001",
      "title": "Concise test case title",
      "featureName": "Target module or feature",
      "category": "Positive | Negative | Boundary Value | Edge Case | Functional | Input Validation | Error Handling",
      "scenario": "What is being tested",
      "steps": ["Step 1", "Step 2", "Step 3"],
      "testInput": "Concrete test data or payload",
      "expectedResult": "Specific verifiable expected outcome",
      "severity": "Critical | High | Medium | Low | Informational"
    }
  ],
  "potentialIssues": [
    {
      "title": "Potential risk or issue title",
      "description": "Why this could fail based on requirements",
      "affectedFeature": "Feature name",
      "stepsToReproduce": ["Suggested verification step 1", "Step 2"],
      "expectedResult": "Expected safe behavior",
      "actualResult": "Not yet executed — AI hypothesis requiring verification",
      "severity": "Critical | High | Medium | Low | Informational",
      "possibleRootCause": "Potential underlying cause",
      "recommendedSolution": "Preventive fix or validation"
    }
  ],
  "qaAssessment": {
    "readinessNote": "Objective QA assessment noting which areas require live execution evidence",
    "riskLevel": "High | Medium | Low",
    "priorityFocus": ["Top priority area 1", "Top priority area 2"]
  }
}
Generate at least 10-14 high-value test cases spanning all 7 categories (Positive, Negative, Boundary Value, Edge Case, Functional, Input Validation, Error Handling) and 3-5 potentialIssues.`;
}

function buildUserPrompt(action, payload) {
  if (action === 'analyze_failure') {
    return `Analyze the following actual test failure evidence and produce a structured bug report:
Application / Context: ${sanitizeText(payload.context, 1500)}
Failure Evidence:
${sanitizeText(payload.evidence, 3500)}`;
  }

  if (action === 'generate_ui_plan') {
    const checks = Array.isArray(payload.checks) ? payload.checks.join(', ') : '';
    return `Create a structured UI testing plan for:
Website URL: ${sanitizeText(payload.websiteUrl, 500)}
Selected UI Check Categories: ${sanitizeText(checks, 500)}
Testing Instructions: ${sanitizeText(payload.instructions, 2000) || 'Perform thorough UI, layout, navigation, form, and error state verification.'}`;
  }

  return `Analyze this application and generate a full AI QA analysis and test case suite:
Application Name: ${sanitizeText(payload.appName, 200)}
Website URL: ${sanitizeText(payload.websiteUrl, 500)}
Application Type: ${sanitizeText(payload.appType, 100)}
Testing Type: ${sanitizeText(payload.testingType, 100)}
Application Description:
${sanitizeText(payload.description, 2500)}
Testing Instructions:
${sanitizeText(payload.instructions, 2000) || 'Perform comprehensive QA analysis according to testing type.'}
Optional API Base URL: ${sanitizeText(payload.apiBaseUrl, 500) || 'Not specified'}
Optional API Endpoints: ${sanitizeText(payload.apiEndpoints, 1500) || 'Not specified'}
Optional Expected Behavior: ${sanitizeText(payload.expectedBehavior, 1500) || 'Not specified'}
Focus Options: ${JSON.stringify(payload.config || {})}`;
}

function extractJsonFromText(rawText) {
  const trimmed = (rawText || '').trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      return JSON.parse(fenceMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('AI response did not contain valid JSON.');
  }
}

async function callAiWithRetry(providerConfig, messages) {
  const candidateModels = [
    providerConfig.model,
    ...(providerConfig.fallbackModels || []).filter((m) => m !== providerConfig.model),
  ];
  let lastError;

  for (const modelName of candidateModels) {
    const maxAttempts = 2;
    let useJsonFormat = true;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45_000);

      try {
        const requestBody = {
          model: modelName,
          temperature: 0.25,
          max_tokens: 4096,
          messages,
        };
        if (useJsonFormat) {
          requestBody.response_format = { type: 'json_object' };
        }

        const response = await fetch(providerConfig.endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${providerConfig.apiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.status === 429 || response.status >= 500) {
          const errBody = await response.text().catch(() => '');
          lastError = new Error(`Upstream AI service returned status ${response.status}. ${errBody.slice(0, 150)}`);
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
          throw lastError;
        }

        if (!response.ok) {
          const errJson = await response.json().catch(() => ({}));
          const msg = errJson?.error?.message || `AI provider rejected request with HTTP ${response.status}.`;

          // Retry without response_format if unsupported by model
          if (response.status === 400 && useJsonFormat && /response_format|json_object/i.test(msg)) {
            useJsonFormat = false;
            continue;
          }

          // Try next fallback model if current model is unavailable for this key
          if ((response.status === 400 || response.status === 404) && /model|does not exist|not found|access/i.test(msg)) {
            lastError = new Error(msg);
            break;
          }

          const err = new Error(msg);
          err.statusCode = response.status === 401 ? 502 : response.status;
          throw err;
        }

        const data = await response.json();
        const content = data?.choices?.[0]?.message?.content;
        if (!content) {
          throw new Error('Upstream AI service returned an empty completion.');
        }

        const parsed = extractJsonFromText(content);
        return {
          parsed,
          provider: providerConfig.provider,
          model: data?.model || modelName,
          usage: data?.usage || null,
        };
      } catch (err) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
          lastError = new Error('AI request timed out after 45 seconds. Please try again.');
          lastError.statusCode = 504;
        } else {
          lastError = err;
        }
        if (attempt >= maxAttempts || (err.statusCode && err.statusCode < 500 && err.statusCode !== 429)) {
          if (err.statusCode && err.statusCode < 500 && err.statusCode !== 429) {
            throw lastError;
          }
        }
      }
    }
  }

  throw lastError || new Error('Unable to complete AI request across configured models.');
}

export default async function handler(req, res) {
  setSecurityHeaders(req, res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const providerConfig = resolveProviderConfig();

  // Safe health check (never returns secrets)
  if (req.method === 'GET') {
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: true,
        configured: providerConfig.configured,
        provider: providerConfig.configured ? providerConfig.provider : null,
        model: providerConfig.configured ? providerConfig.model : null,
      })
    );
    return;
  }

  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
    return;
  }

  const rate = checkRateLimit(req, { limit: 25, windowMs: 60_000 });
  if (!rate.allowed) {
    res.statusCode = 429;
    res.setHeader('Retry-After', String(rate.retryAfterSec));
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: `Rate limit exceeded. Please wait ${rate.retryAfterSec}s before sending another AI test request.`,
      })
    );
    return;
  }

  if (!providerConfig.configured) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error:
          'Server-side AI API key is not configured. Set XAI_API_KEY (or GROQ_API_KEY) in your Vercel environment variables or .env.local.',
      })
    );
    return;
  }

  try {
    const body = await readJsonBody(req, 65_536);
    const action = body?.action || 'generate_test_suite';
    const allowedActions = ['generate_test_suite', 'analyze_failure', 'generate_ui_plan'];

    if (!allowedActions.includes(action)) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Unsupported action type.' }));
      return;
    }

    if (action === 'generate_test_suite') {
      if (!sanitizeText(body.appName, 200) || !sanitizeText(body.description, 2500)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Application Name and Application Description are required.' }));
        return;
      }
      const urlCheck = validateHttpUrl(body.websiteUrl);
      if (!urlCheck.valid) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: urlCheck.error }));
        return;
      }
      if (body.apiBaseUrl && sanitizeText(body.apiBaseUrl, 500)) {
        const apiUrlCheck = validateHttpUrl(body.apiBaseUrl);
        if (!apiUrlCheck.valid) {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: `API Base URL error: ${apiUrlCheck.error}` }));
          return;
        }
      }
    } else if (action === 'generate_ui_plan') {
      const urlCheck = validateHttpUrl(body.websiteUrl);
      if (!urlCheck.valid) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: urlCheck.error }));
        return;
      }
    } else if (action === 'analyze_failure') {
      if (!sanitizeText(body.evidence, 3500)) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: 'Failure evidence is required for AI root cause analysis.' }));
        return;
      }
    }

    const messages = [
      { role: 'system', content: buildSystemPrompt(action) },
      { role: 'user', content: buildUserPrompt(action, body) },
    ];

    const result = await callAiWithRetry(providerConfig, messages);

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        ok: true,
        action,
        provider: result.provider,
        model: result.model,
        usage: result.usage,
        data: result.parsed,
        generatedAt: new Date().toISOString(),
      })
    );
  } catch (err) {
    const status = err.statusCode || 500;
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err.message || 'Unexpected error communicating with AI service.',
      })
    );
  }
}
