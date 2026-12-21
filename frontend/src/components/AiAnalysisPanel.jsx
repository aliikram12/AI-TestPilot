import {
  BrainCircuit,
  ShieldAlert,
  Layers,
  CheckSquare,
  Lightbulb,
  Target,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

function BulletListCard({ icon: Icon, title, items, accent = 'blue' }) {
  if (!items || items.length === 0) return null;

  const iconStyles = {
    blue: 'bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
    emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400',
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3 flex items-center gap-2.5">
        <div className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconStyles[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
        <h4 className="text-sm font-semibold text-slate-900 dark:text-white">{title}</h4>
      </div>
      <ul className="space-y-2">
        {items.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-slate-500" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AiAnalysisPanel({ analysis, qaAssessment, summary, hasLiveExecution = false }) {
  if (!analysis && !summary) return null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
        <div className="flex items-start gap-3">
          <BrainCircuit className="mt-0.5 h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" />
          <div>
            <p className="text-sm font-semibold text-blue-950 dark:text-blue-100">
              AI Software Analysis Engine (Senior QA Assessment)
            </p>
            <p className="mt-0.5 text-xs text-blue-800/80 dark:text-blue-300/80">
              {hasLiveExecution
                ? 'Combined with verified execution evidence.'
                : 'Generated strictly from your supplied requirements and URL metadata. Live browser or API execution has not been performed for these findings yet.'}
            </p>
          </div>
        </div>
        {qaAssessment?.riskLevel && (
          <span className="rounded-full border border-blue-300 bg-white px-3 py-1 text-xs font-semibold text-blue-700 dark:border-blue-700 dark:bg-slate-900 dark:text-blue-300">
            Estimated Risk: {qaAssessment.riskLevel}
          </span>
        )}
      </div>

      {(summary || analysis?.applicationOverview) && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">Application Understanding & Summary</h4>
          {summary && <p className="mt-2 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{summary}</p>}
          {analysis?.applicationOverview && analysis.applicationOverview !== summary && (
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {analysis.applicationOverview}
            </p>
          )}
          {qaAssessment?.readinessNote && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/70 dark:text-slate-300">
              <span className="font-semibold text-slate-800 dark:text-slate-100">QA Readiness Note: </span>
              {qaAssessment.readinessNote}
            </div>
          )}
        </div>
      )}

      {analysis && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BulletListCard icon={Layers} title="Identified Important Features" items={analysis.keyFeatures} accent="blue" />
          <BulletListCard icon={ShieldAlert} title="Potential Weak Points" items={analysis.weakPoints} accent="amber" />
          <BulletListCard icon={AlertCircle} title="Missing Validation Risks" items={analysis.missingValidations} accent="rose" />
          <BulletListCard
            icon={Target}
            title="Possible Functional Issues"
            items={analysis.possibleFunctionalIssues}
            accent="rose"
          />
          <BulletListCard icon={CheckSquare} title="Recommended Testing Strategies" items={analysis.testingStrategies} accent="blue" />
          <BulletListCard icon={Sparkles} title="Recommended Test Coverage" items={analysis.recommendedCoverage} accent="emerald" />
          <div className="lg:col-span-2">
            <BulletListCard
              icon={Lightbulb}
              title="Suggested Engineering Improvements"
              items={analysis.suggestedImprovements}
              accent="emerald"
            />
          </div>
        </div>
      )}
    </div>
  );
}
