import { useState } from 'react';
import {
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Loader2,
  ShieldAlert,
  BookmarkPlus,
} from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import { analyzeFailureWithAi } from '../services/aiService';
import { ConfirmDialog } from '../components/Modal';
import { validateJsonString, validateUrl } from '../utils/validators';

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];
const DESTRUCTIVE_METHODS = ['DELETE', 'PUT', 'PATCH'];

export default function ApiTestingPage() {
  const { settings, recordLiveTestRun, addBugReport } = useApp();

  const [url, setUrl] = useState('https://jsonplaceholder.typicode.com/todos/1');
  const [method, setMethod] = useState('GET');
  const [expectedStatus, setExpectedStatus] = useState('200');
  const [headers, setHeaders] = useState([{ key: 'Accept', value: 'application/json' }]);
  const [queryParams, setQueryParams] = useState([{ key: '', value: '' }]);
  const [bodyText, setBodyText] = useState('{\n  "title": "Sample Payload"\n}');

  const [activeReqTab, setActiveReqTab] = useState('params');
  const [activeResTab, setActiveResTab] = useState('body');
  const [isSending, setIsSending] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState(null);

  const updateKeyValueList = (setter, idx, field, val) => {
    setter((prev) => prev.map((row, i) => (i === idx ? { ...row, [field]: val } : row)));
  };

  const removeRow = (setter, idx) => {
    setter((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : [{ key: '', value: '' }]));
  };

  const executeRequest = async () => {
    const urlCheck = validateUrl(url);
    if (!urlCheck.valid) {
      toast.error(urlCheck.error);
      return;
    }

    const canHaveBody = method !== 'GET' && method !== 'DELETE';
    if (canHaveBody && bodyText.trim()) {
      const jsonCheck = validateJsonString(bodyText);
      if (!jsonCheck.valid) {
        toast.error(`Invalid JSON request body: ${jsonCheck.error}`);
        return;
      }
    }

    // Build URL with query params
    const targetUrl = new URL(urlCheck.normalized);
    queryParams.forEach(({ key, value }) => {
      if (key.trim()) targetUrl.searchParams.set(key.trim(), value);
    });

    // Build headers
    const fetchHeaders = {};
    headers.forEach(({ key, value }) => {
      if (key.trim()) fetchHeaders[key.trim()] = value;
    });
    if (canHaveBody && !fetchHeaders['Content-Type']) {
      fetchHeaders['Content-Type'] = 'application/json';
    }

    setIsSending(true);
    setResult(null);
    const start = performance.now();

    try {
      const response = await fetch(targetUrl.toString(), {
        method,
        headers: fetchHeaders,
        body: canHaveBody && bodyText.trim() ? bodyText : undefined,
      });

      const elapsedMs = Math.round(performance.now() - start);
      const rawText = await response.text();
      let formattedBody = rawText;
      try {
        formattedBody = JSON.stringify(JSON.parse(rawText), null, 2);
      } catch {
        // Leave non-JSON response as plain text
      }

      const resHeaders = [];
      response.headers.forEach((v, k) => resHeaders.push({ key: k, value: v }));

      const expectedCode = Number(expectedStatus) || 200;
      const passed = response.status === expectedCode;

      setResult({
        ok: true,
        url: targetUrl.toString(),
        method,
        status: response.status,
        statusText: response.statusText,
        expectedStatus: expectedCode,
        passed,
        responseTimeMs: elapsedMs,
        headers: resHeaders,
        body: formattedBody,
        corsBlocked: false,
      });

      if (passed) {
        toast.success(`API Passed: HTTP ${response.status} in ${elapsedMs}ms`);
      } else {
        toast.warning(`Assertion Failed: Expected ${expectedCode}, got ${response.status}`);
      }
    } catch (err) {
      const elapsedMs = Math.round(performance.now() - start);
      setResult({
        ok: false,
        url: targetUrl.toString(),
        method,
        expectedStatus: Number(expectedStatus) || 200,
        passed: false,
        responseTimeMs: elapsedMs,
        corsBlocked: true,
        errorMessage: err.message || 'Browser network request blocked.',
      });
      toast.error('Request failed or blocked by browser CORS policy.');
    } finally {
      setIsSending(false);
    }
  };

  const handleSendClick = (e) => {
    e.preventDefault();
    if (DESTRUCTIVE_METHODS.includes(method) && (settings.confirmDestructiveApi || method === 'DELETE')) {
      setConfirmOpen(true);
      return;
    }
    executeRequest();
  };

  const handleSaveAsRun = () => {
    if (!result || result.corsBlocked) return;
    recordLiveTestRun({
      appName: `${result.method} ${new URL(result.url).pathname || '/'}`,
      websiteUrl: result.url,
      testingType: 'API Testing',
      summary: `Live browser API check: ${result.method} ${result.url} returned HTTP ${result.status} (expected ${result.expectedStatus}) in ${result.responseTimeMs}ms.`,
      testCase: {
        title: `Verify ${result.method} ${result.url}`,
        featureName: 'REST API Endpoint',
        category: 'API Testing',
        scenario: `Send ${result.method} request and assert HTTP ${result.expectedStatus}`,
        steps: [`Send ${result.method} to ${result.url}`, `Assert status code equals ${result.expectedStatus}`],
        testInput: method !== 'GET' ? bodyText : 'Query params only',
        expectedResult: `HTTP ${result.expectedStatus}`,
        actualResult: `HTTP ${result.status} (${result.responseTimeMs}ms)`,
        status: result.passed ? 'Passed' : 'Failed',
        severity: result.passed ? 'Low' : 'High',
      },
      bug: !result.passed
        ? {
            title: `API Status Mismatch on ${result.method} ${new URL(result.url).pathname}`,
            description: `Expected HTTP ${result.expectedStatus} but received HTTP ${result.status} ${result.statusText}.`,
            affectedFeature: result.url,
            stepsToReproduce: [`Send ${result.method} request to ${result.url}`],
            expectedResult: `HTTP ${result.expectedStatus}`,
            actualResult: `HTTP ${result.status} — ${result.body.slice(0, 300)}`,
            severity: result.status >= 500 ? 'Critical' : 'High',
            possibleRootCause: 'Endpoint validation, auth, routing, or server error.',
            recommendedSolution: 'Inspect API handler and response payload.',
            evidence: `Captured live in browser (${result.responseTimeMs}ms): HTTP ${result.status}`,
          }
        : null,
    });
    toast.success('Saved live API execution evidence to Test History.');
  };

  const handleAnalyzeWithAi = async () => {
    if (!result) return;
    setIsAnalyzing(true);
    try {
      const evidence = result.corsBlocked
        ? `Browser blocked request to ${result.url} (${result.method}): ${result.errorMessage}`
        : `${result.method} ${result.url}\nExpected Status: ${result.expectedStatus}\nActual Status: ${result.status} ${result.statusText}\nResponse Time: ${result.responseTimeMs}ms\nResponse Body:\n${(result.body || '').slice(0, 2000)}`;

      const aiRes = await analyzeFailureWithAi({
        context: `Live API Test (${result.method} ${result.url})`,
        evidence,
      });

      addBugReport({
        ...aiRes.data,
        appName: new URL(result.url).hostname,
        isConfirmed: !result.corsBlocked,
        evidence: `Live API response HTTP ${result.status || 'CORS Blocked'} (${result.responseTimeMs}ms)`,
      });

      toast.success('AI root cause analysis added to Bug Reports.');
    } catch (err) {
      toast.error(err.message || 'Failed to analyze API failure with AI.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">API Testing Interface</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Execute live browser Fetch requests, inspect headers and payloads, and record verified API evidence.
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Destructive methods require confirmation
          </div>
        </div>

        <form onSubmit={handleSendClick} className="mt-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white sm:w-32"
            >
              {HTTP_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://api.example.com/resource"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />

            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Expect</label>
              <input
                type="number"
                value={expectedStatus}
                onChange={(e) => setExpectedStatus(e.target.value)}
                min={100}
                max={599}
                className="w-20 rounded-xl border border-slate-300 px-3 py-2.5 text-center font-mono text-sm focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Send Request
            </button>
          </div>

          {/* Request Configuration Tabs */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex border-b border-slate-200 px-3 dark:border-slate-800">
              {['params', 'headers', 'body'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveReqTab(tab)}
                  className={`border-b-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide transition ${
                    activeReqTab === tab
                      ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400'
                  }`}
                >
                  {tab === 'params' ? 'Query Params' : tab === 'headers' ? 'Headers' : 'Request Body'}
                </button>
              ))}
            </div>

            <div className="p-4">
              {activeReqTab === 'params' && (
                <div className="space-y-2">
                  {queryParams.map((row, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Parameter key"
                        value={row.key}
                        onChange={(e) => updateKeyValueList(setQueryParams, idx, 'key', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="Value"
                        value={row.value}
                        onChange={(e) => updateKeyValueList(setQueryParams, idx, 'value', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(setQueryParams, idx)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setQueryParams((p) => [...p, { key: '', value: '' }])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Parameter
                  </button>
                </div>
              )}

              {activeReqTab === 'headers' && (
                <div className="space-y-2">
                  {headers.map((row, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Header name"
                        value={row.key}
                        onChange={(e) => updateKeyValueList(setHeaders, idx, 'key', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <input
                        type="text"
                        placeholder="Header value"
                        value={row.value}
                        onChange={(e) => updateKeyValueList(setHeaders, idx, 'value', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-mono dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeRow(setHeaders, idx)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setHeaders((p) => [...p, { key: '', value: '' }])}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Header
                  </button>
                </div>
              )}

              {activeReqTab === 'body' && (
                <div>
                  {method === 'GET' || method === 'DELETE' ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Request body is disabled for {method} requests. Switch to POST, PUT, or PATCH to send JSON payloads.
                    </p>
                  ) : (
                    <textarea
                      rows={6}
                      value={bodyText}
                      onChange={(e) => setBodyText(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 p-3 font-mono text-xs focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </form>
      </div>

      {/* Response Panel */}
      {result && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          {result.corsBlocked ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                    Browser CORS / Network Restriction Encountered
                  </h3>
                  <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">
                    The browser blocked the direct Fetch call to <code className="font-mono">{result.url}</code> ({result.errorMessage}).
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300">
                    Browsers enforce Cross-Origin Resource Sharing (CORS) and will block API responses from servers that do not include <code className="font-mono">Access-Control-Allow-Origin</code> headers. To test restricted external APIs without CORS headers, a dedicated server-side API execution service is required.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  {result.passed ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Test Passed
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                      <XCircle className="h-4 w-4" /> Test Failed (Expected {result.expectedStatus})
                    </span>
                  )}

                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                    HTTP {result.status} {result.statusText}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Response Time: <strong>{result.responseTimeMs} ms</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSaveAsRun}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Save to History
                  </button>
                  {!result.passed && (
                    <button
                      type="button"
                      onClick={handleAnalyzeWithAi}
                      disabled={isAnalyzing}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      {isAnalyzing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                      Analyze Failure with AI
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="flex border-b border-slate-200 px-3 dark:border-slate-800">
                  {['body', 'headers'].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveResTab(tab)}
                      className={`border-b-2 px-4 py-2 text-xs font-semibold uppercase ${
                        activeResTab === tab
                          ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                          : 'border-transparent text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tab === 'body' ? 'Response Body' : `Response Headers (${result.headers.length})`}
                    </button>
                  ))}
                </div>

                <div className="p-4">
                  {activeResTab === 'body' ? (
                    <pre className="max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 font-mono text-xs text-slate-100">
                      {result.body || '(Empty response body)'}
                    </pre>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {result.headers.map((h, i) => (
                            <tr key={i}>
                              <td className="py-2 pr-4 font-mono font-semibold text-slate-700 dark:text-slate-300">
                                {h.key}
                              </td>
                              <td className="py-2 font-mono text-slate-600 dark:text-slate-400">{h.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={executeRequest}
        title={`Confirm ${method} Request`}
        message={`You are about to execute a potentially state-modifying ${method} request against ${url}. Confirm you have authorization to run this operation.`}
        confirmLabel={`Send ${method} Request`}
        variant="warning"
      />
    </div>
  );
}
