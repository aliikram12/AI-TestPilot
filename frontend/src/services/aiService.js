import axios from 'axios';

const DEFAULT_TIMEOUT_MS = 50000;

function validateTestSuiteResponse(data) {
  if (!data || typeof data !== 'object') {
    throw new Error('AI returned an invalid response structure.');
  }
  if (!Array.isArray(data.testCases)) {
    throw new Error('AI response is missing the testCases array.');
  }
  return {
    summary: data.summary || 'AI QA test plan generated. Pending actual execution.',
    analysis: {
      applicationOverview: data.analysis?.applicationOverview || '',
      keyFeatures: Array.isArray(data.analysis?.keyFeatures) ? data.analysis.keyFeatures : [],
      weakPoints: Array.isArray(data.analysis?.weakPoints) ? data.analysis.weakPoints : [],
      testingStrategies: Array.isArray(data.analysis?.testingStrategies) ? data.analysis.testingStrategies : [],
      missingValidations: Array.isArray(data.analysis?.missingValidations) ? data.analysis.missingValidations : [],
      possibleFunctionalIssues: Array.isArray(data.analysis?.possibleFunctionalIssues)
        ? data.analysis.possibleFunctionalIssues
        : [],
      recommendedCoverage: Array.isArray(data.analysis?.recommendedCoverage) ? data.analysis.recommendedCoverage : [],
      suggestedImprovements: Array.isArray(data.analysis?.suggestedImprovements)
        ? data.analysis.suggestedImprovements
        : [],
    },
    testCases: data.testCases,
    potentialIssues: Array.isArray(data.potentialIssues) ? data.potentialIssues : [],
    qaAssessment: {
      readinessNote:
        data.qaAssessment?.readinessNote ||
        'AI-generated test plan completed. Execute test cases against a live environment to confirm results.',
      riskLevel: data.qaAssessment?.riskLevel || 'Medium',
      priorityFocus: Array.isArray(data.qaAssessment?.priorityFocus) ? data.qaAssessment.priorityFocus : [],
    },
  };
}

async function postToGrokProxy(payload, { signal, timeoutMs = DEFAULT_TIMEOUT_MS } = {}) {
  const maxRetries = 1;
  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const response = await axios.post('/api/grok', payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: timeoutMs,
        signal,
      });

      if (!response.data?.ok || !response.data?.data) {
        throw new Error(response.data?.error || 'Invalid response received from AI proxy.');
      }

      return response.data;
    } catch (err) {
      if (axios.isCancel(err) || err.name === 'CanceledError') {
        const cancelErr = new Error('Test generation was cancelled by the user.');
        cancelErr.isCancelled = true;
        throw cancelErr;
      }

      const status = err.response?.status;
      const serverMsg = err.response?.data?.error;

      if (err.code === 'ECONNABORTED') {
        lastError = new Error('The AI request timed out. Please simplify the description or try again.');
      } else if (status === 429) {
        lastError = new Error(serverMsg || 'Rate limit reached. Please wait a moment before retrying.');
      } else if (status === 503) {
        lastError = new Error(
          serverMsg || 'Serverless AI proxy is not configured. Check XAI_API_KEY in server environment.'
        );
      } else if (status && status >= 400 && status < 500) {
        throw new Error(serverMsg || `Request validation error (HTTP ${status}).`);
      } else {
        lastError = new Error(serverMsg || err.message || 'Failed to communicate with AI proxy.');
      }

      if (attempt < maxRetries && (!status || status >= 500 || status === 429)) {
        await new Promise((r) => setTimeout(r, 1000));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}

export async function generateAiTestSuite(formPayload, options = {}) {
  const res = await postToGrokProxy(
    {
      action: 'generate_test_suite',
      ...formPayload,
    },
    options
  );
  return {
    ...res,
    data: validateTestSuiteResponse(res.data),
  };
}

export async function analyzeFailureWithAi({ context, evidence }, options = {}) {
  const res = await postToGrokProxy(
    {
      action: 'analyze_failure',
      context,
      evidence,
    },
    options
  );
  if (!res.data?.title || !res.data?.possibleRootCause) {
    throw new Error('AI failure analysis returned incomplete bug details.');
  }
  return res;
}

export async function generateUiTestPlan({ websiteUrl, instructions, checks }, options = {}) {
  const res = await postToGrokProxy(
    {
      action: 'generate_ui_plan',
      websiteUrl,
      instructions,
      checks,
    },
    options
  );
  if (!Array.isArray(res.data?.scenarios)) {
    throw new Error('AI UI test plan did not return a valid scenarios list.');
  }
  return res;
}

export async function checkAiProxyHealth() {
  try {
    const res = await axios.get('/api/grok', { timeout: 6000 });
    return res.data;
  } catch {
    return { ok: false, configured: false, provider: null };
  }
}

export async function checkPlaywrightStatus() {
  try {
    const res = await axios.get('/api/playwright', { timeout: 5000 });
    return res.data;
  } catch {
    return { ok: false, configured: false };
  }
}

export async function runPlaywrightExecution({ websiteUrl, instructions, checks, authorizedConfirmed }) {
  try {
    const res = await axios.post(
      '/api/playwright',
      { websiteUrl, instructions, checks, authorizedConfirmed },
      { timeout: 60000 }
    );
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.error || err.message || 'Playwright service unavailable.';
    const error = new Error(msg);
    error.configured = err.response?.data?.configured;
    throw error;
  }
}
