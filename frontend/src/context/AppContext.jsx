import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { generateId } from '../utils/validators';

const STORAGE_KEYS = {
  PROJECTS: 'aitestpilot_projects_v1',
  RUNS: 'aitestpilot_runs_v1',
  TEST_CASES: 'aitestpilot_testcases_v1',
  BUGS: 'aitestpilot_bugs_v1',
  SETTINGS: 'aitestpilot_settings_v1',
  NOTIFICATIONS: 'aitestpilot_notifications_v1',
};

const DEFAULT_SETTINGS = {
  workspaceName: 'QA Engineering Workspace',
  theme: 'light',
  defaultTestingType: 'Complete Testing',
  confirmDestructiveApi: true,
  autoSaveHistory: true,
  requestTimeoutMs: 50000,
};

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues safely
  }
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [projects, setProjects] = useState(() => readStorage(STORAGE_KEYS.PROJECTS, []));
  const [testRuns, setTestRuns] = useState(() => readStorage(STORAGE_KEYS.RUNS, []));
  const [testCases, setTestCases] = useState(() => readStorage(STORAGE_KEYS.TEST_CASES, []));
  const [bugReports, setBugReports] = useState(() => readStorage(STORAGE_KEYS.BUGS, []));
  const [settings, setSettings] = useState(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage(STORAGE_KEYS.SETTINGS, {}),
  }));
  const [notifications, setNotifications] = useState(() => readStorage(STORAGE_KEYS.NOTIFICATIONS, []));
  const [activeExecution, setActiveExecution] = useState(null);

  useEffect(() => writeStorage(STORAGE_KEYS.PROJECTS, projects), [projects]);
  useEffect(() => writeStorage(STORAGE_KEYS.RUNS, testRuns), [testRuns]);
  useEffect(() => writeStorage(STORAGE_KEYS.TEST_CASES, testCases), [testCases]);
  useEffect(() => writeStorage(STORAGE_KEYS.BUGS, bugReports), [bugReports]);
  useEffect(() => writeStorage(STORAGE_KEYS.SETTINGS, settings), [settings]);
  useEffect(() => writeStorage(STORAGE_KEYS.NOTIFICATIONS, notifications), [notifications]);

  // Apply light/dark mode class to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  const addNotification = useCallback((title, message, type = 'info') => {
    setNotifications((prev) => [
      {
        id: generateId('NTF'),
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
      },
      ...prev.slice(0, 29),
    ]);
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const toggleTheme = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  // Projects CRUD
  const addProject = useCallback((projectInput) => {
    const newProject = {
      id: generateId('PRJ'),
      name: projectInput.name.trim(),
      websiteUrl: projectInput.websiteUrl.trim(),
      description: projectInput.description.trim(),
      appType: projectInput.appType || 'Web Application',
      createdAt: new Date().toISOString(),
    };
    setProjects((prev) => [newProject, ...prev]);
    return newProject;
  }, []);

  const updateProject = useCallback((id, patch) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const deleteProject = useCallback((id) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Save a completed AI Test Run + generated Test Cases + AI Potential Issues
  const recordAiTestRun = useCallback(
    ({ formInput, aiResult }) => {
      const runId = generateId('RUN');
      const now = new Date().toISOString();
      const { data, provider, model } = aiResult;

      const normalizedCases = (data.testCases || []).map((tc, index) => ({
        id: generateId('TC'),
        testCaseId: tc.id || `TC-${String(index + 1).padStart(3, '0')}`,
        runId,
        projectId: formInput.projectId || null,
        appName: formInput.appName,
        title: tc.title || 'Untitled Test Case',
        featureName: tc.featureName || 'Core Module',
        category: tc.category || 'Functional',
        scenario: tc.scenario || '',
        steps: Array.isArray(tc.steps) ? tc.steps : tc.steps ? [String(tc.steps)] : [],
        testInput: typeof tc.testInput === 'object' ? JSON.stringify(tc.testInput) : String(tc.testInput || '—'),
        expectedResult: tc.expectedResult || '',
        actualResult: 'Not yet executed — awaiting live verification',
        status: 'Pending Execution',
        executionVerified: false,
        severity: tc.severity || 'Medium',
        createdAt: now,
      }));

      const normalizedIssues = (data.potentialIssues || []).map((issue) => ({
        id: generateId('BUG'),
        bugId: generateId('RISK'),
        runId,
        projectId: formInput.projectId || null,
        appName: formInput.appName,
        title: issue.title || 'Potential Issue Identified by AI',
        description: issue.description || '',
        affectedFeature: issue.affectedFeature || 'General',
        stepsToReproduce: Array.isArray(issue.stepsToReproduce) ? issue.stepsToReproduce : [],
        expectedResult: issue.expectedResult || '',
        actualResult: issue.actualResult || 'Pending verification (AI hypothesis)',
        severity: issue.severity || 'Medium',
        status: 'Open',
        isConfirmed: false,
        possibleRootCause: issue.possibleRootCause || '',
        recommendedSolution: issue.recommendedSolution || '',
        evidence: 'Generated by AI Software Analysis Engine from supplied requirements (not live execution).',
        createdAt: now,
      }));

      const newRun = {
        id: runId,
        projectId: formInput.projectId || null,
        appName: formInput.appName,
        websiteUrl: formInput.websiteUrl,
        appType: formInput.appType,
        testingType: formInput.testingType,
        description: formInput.description,
        instructions: formInput.instructions,
        provider: provider || 'AI Provider',
        model: model || 'Default',
        status: 'AI Plan Ready',
        hasLiveExecution: false,
        summary: data.summary,
        analysis: data.analysis,
        qaAssessment: data.qaAssessment,
        testCaseCount: normalizedCases.length,
        potentialIssueCount: normalizedIssues.length,
        createdAt: now,
      };

      if (settings.autoSaveHistory) {
        setTestRuns((prev) => [newRun, ...prev]);
        setTestCases((prev) => [...normalizedCases, ...prev]);
        setBugReports((prev) => [...normalizedIssues, ...prev]);
      }

      addNotification(
        'AI Test Plan Generated',
        `${formInput.appName}: ${normalizedCases.length} test cases & ${normalizedIssues.length} potential risks generated.`,
        'success'
      );

      return { run: newRun, generatedCases: normalizedCases, generatedIssues: normalizedIssues };
    },
    [settings.autoSaveHistory, addNotification]
  );

  // Record a real browser-executed API test or Playwright UI run
  const recordLiveTestRun = useCallback(
    ({ appName, websiteUrl, testingType, summary, testCase, bug }) => {
      const runId = generateId('RUN');
      const now = new Date().toISOString();

      const newRun = {
        id: runId,
        projectId: null,
        appName,
        websiteUrl,
        appType: testingType === 'API Testing' ? 'REST API' : 'Web Application',
        testingType,
        status: testCase?.status === 'Failed' ? 'Failed' : 'Completed',
        hasLiveExecution: true,
        summary,
        analysis: null,
        qaAssessment: null,
        testCaseCount: testCase ? 1 : 0,
        potentialIssueCount: bug ? 1 : 0,
        createdAt: now,
      };

      setTestRuns((prev) => [newRun, ...prev]);
      if (testCase) {
        setTestCases((prev) => [
          {
            ...testCase,
            id: generateId('TC'),
            testCaseId: testCase.testCaseId || generateId('EXEC'),
            runId,
            executionVerified: true,
            createdAt: now,
          },
          ...prev,
        ]);
      }
      if (bug) {
        setBugReports((prev) => [
          {
            ...bug,
            id: generateId('BUG'),
            bugId: generateId('DEF'),
            runId,
            isConfirmed: true,
            status: 'Open',
            createdAt: now,
          },
          ...prev,
        ]);
      }

      return newRun;
    },
    []
  );

  // Test Cases CRUD
  const addTestCase = useCallback((tcInput) => {
    const item = {
      id: generateId('TC'),
      testCaseId: tcInput.testCaseId || generateId('CASE'),
      runId: tcInput.runId || null,
      appName: tcInput.appName || 'Manual Entry',
      title: tcInput.title,
      featureName: tcInput.featureName || 'General',
      category: tcInput.category || 'Functional',
      scenario: tcInput.scenario || '',
      steps: Array.isArray(tcInput.steps) ? tcInput.steps : [],
      testInput: tcInput.testInput || '—',
      expectedResult: tcInput.expectedResult || '',
      actualResult: tcInput.actualResult || 'Not yet executed',
      status: tcInput.status || 'Pending Execution',
      executionVerified: tcInput.status === 'Passed' || tcInput.status === 'Failed' || tcInput.status === 'Blocked',
      severity: tcInput.severity || 'Medium',
      createdAt: new Date().toISOString(),
    };
    setTestCases((prev) => [item, ...prev]);
    return item;
  }, []);

  const updateTestCase = useCallback((id, patch) => {
    setTestCases((prev) =>
      prev.map((tc) => {
        if (tc.id !== id) return tc;
        const nextStatus = patch.status ?? tc.status;
        const verified =
          nextStatus === 'Passed' || nextStatus === 'Failed' || nextStatus === 'Blocked'
            ? true
            : patch.executionVerified ?? tc.executionVerified;
        return { ...tc, ...patch, executionVerified: verified };
      })
    );
  }, []);

  const deleteTestCase = useCallback((id) => {
    setTestCases((prev) => prev.filter((tc) => tc.id !== id));
  }, []);

  // Bug Reports CRUD
  const addBugReport = useCallback((bugInput) => {
    const newBug = {
      id: generateId('BUG'),
      bugId: bugInput.bugId || generateId(bugInput.isConfirmed ? 'DEF' : 'RISK'),
      runId: bugInput.runId || null,
      appName: bugInput.appName || 'Workspace',
      title: bugInput.title,
      description: bugInput.description || '',
      affectedFeature: bugInput.affectedFeature || 'General',
      stepsToReproduce: Array.isArray(bugInput.stepsToReproduce) ? bugInput.stepsToReproduce : [],
      expectedResult: bugInput.expectedResult || '',
      actualResult: bugInput.actualResult || '',
      severity: bugInput.severity || 'Medium',
      status: bugInput.status || 'Open',
      isConfirmed: Boolean(bugInput.isConfirmed),
      possibleRootCause: bugInput.possibleRootCause || '',
      recommendedSolution: bugInput.recommendedSolution || '',
      evidence: bugInput.evidence || '',
      createdAt: new Date().toISOString(),
    };
    setBugReports((prev) => [newBug, ...prev]);
    return newBug;
  }, []);

  const updateBugReport = useCallback((id, patch) => {
    setBugReports((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }, []);

  const deleteBugReport = useCallback((id) => {
    setBugReports((prev) => prev.filter((b) => b.id !== id));
  }, []);

  // History management
  const deleteTestRun = useCallback((runId) => {
    setTestRuns((prev) => prev.filter((r) => r.id !== runId));
    setTestCases((prev) => prev.filter((tc) => tc.runId !== runId));
    setBugReports((prev) => prev.filter((b) => b.runId !== runId));
  }, []);

  const clearAllHistory = useCallback(() => {
    setTestRuns([]);
    setTestCases([]);
    setBugReports([]);
    addNotification('Local History Cleared', 'All locally stored test runs, test cases, and bugs were removed.', 'info');
  }, [addNotification]);

  const clearEverything = useCallback(() => {
    setProjects([]);
    setTestRuns([]);
    setTestCases([]);
    setBugReports([]);
    setNotifications([]);
  }, []);

  // Real metrics derived strictly from actual application state
  const metrics = useMemo(() => {
    const passedTests = testCases.filter((tc) => tc.status === 'Passed').length;
    const failedTests = testCases.filter((tc) => tc.status === 'Failed').length;
    const blockedTests = testCases.filter((tc) => tc.status === 'Blocked').length;
    const pendingTests = testCases.filter((tc) => tc.status === 'Pending Execution').length;
    const detectedBugs = bugReports.length;
    const confirmedBugs = bugReports.filter((b) => b.isConfirmed).length;
    const criticalBugs = bugReports.filter((b) => b.severity === 'Critical').length;

    return {
      totalProjects: projects.length,
      totalTestRuns: testRuns.length,
      passedTests,
      failedTests,
      blockedTests,
      pendingTests,
      detectedBugs,
      confirmedBugs,
      criticalBugs,
    };
  }, [projects, testRuns, testCases, bugReports]);

  const value = {
    projects,
    testRuns,
    testCases,
    bugReports,
    settings,
    notifications,
    activeExecution,
    metrics,
    setActiveExecution,
    addProject,
    updateProject,
    deleteProject,
    recordAiTestRun,
    recordLiveTestRun,
    addTestCase,
    updateTestCase,
    deleteTestCase,
    addBugReport,
    updateBugReport,
    deleteBugReport,
    deleteTestRun,
    clearAllHistory,
    clearEverything,
    toggleTheme,
    updateSettings,
    resetSettings,
    addNotification,
    markAllNotificationsRead,
    clearNotifications,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
