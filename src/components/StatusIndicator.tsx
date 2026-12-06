import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSearch,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type {
  HumanReviewStatusNormalized,
  PipelineStage,
} from '../types/intelligence';

export function getHumanStatusMeta(status: HumanReviewStatusNormalized) {
  switch (status) {
    case 'approved':
      return {
        label: 'Human Approved',
        textClass: 'text-emerald-700',
        Icon: CheckCircle2,
      };
    case 'rejected':
      return {
        label: 'Human Rejected',
        textClass: 'text-red-700',
        Icon: XCircle,
      };
    case 'revision_requested':
      return {
        label: 'Revision Requested',
        textClass: 'text-amber-700',
        Icon: RotateCcw,
      };
    case 'awaiting_review':
      return {
        label: 'Pending Review',
        textClass: 'text-blue-700',
        Icon: FileSearch,
      };
    case 'not_ready':
    default:
      return {
        label: 'Not Ready for Review',
        textClass: 'text-slate-500',
        Icon: Clock,
      };
  }
}

export function getPipelineStageMeta(stage: PipelineStage) {
  switch (stage) {
    case 'human_approved':
      return {
        label: 'Human Approved',
        textClass: 'text-emerald-700',
      };
    case 'revision_requested':
      return {
        label: 'Revision Requested',
        textClass: 'text-amber-700',
      };
    case 'human_rejected':
      return {
        label: 'Human Rejected',
        textClass: 'text-red-700',
      };
    case 'ai_review_complete':
      return {
        label: 'AI Review Complete',
        textClass: 'text-blue-700',
      };
    case 'strategy_complete':
      return {
        label: 'Strategy Complete',
        textClass: 'text-slate-700',
      };
    case 'research_complete':
      return {
        label: 'Research Complete',
        textClass: 'text-slate-700',
      };
    case 'pending_processing':
    default:
      return {
        label: 'Pending Processing',
        textClass: 'text-amber-700',
      };
  }
}

export function HumanStatusText({ status }: { status: HumanReviewStatusNormalized }) {
  const meta = getHumanStatusMeta(status);
  const Icon = meta.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium leading-snug ${meta.textClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export function RecordOriginText({
  isTestRecord,
  reason,
}: {
  isTestRecord: boolean;
  reason?: string | null;
}) {
  if (isTestRecord) {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 leading-snug"
        title={reason ?? 'Fictional or test record'}
      >
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Test Record</span>
      </span>
    );
  }
  return (
    <span className="text-xs font-medium text-slate-600 leading-snug">
      Business Intelligence
    </span>
  );
}
