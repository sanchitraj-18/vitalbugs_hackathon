import React from 'react';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  HelpCircle,
  Radio,
  Ruler,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  XOctagon,
} from 'lucide-react';
import {
  ApprovalStatus,
  AvailabilityStatus,
  FitCheckResult,
  ReliabilityTier,
} from '../types/parkwise';

export function AvailabilityIndicator({
  status,
  estimatedFree,
  capacity,
}: {
  status: AvailabilityStatus;
  estimatedFree?: number | null;
  capacity?: number;
}) {
  const styles: Record<
    AvailabilityStatus,
    { bg: string; text: string; border: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    'LIKELY AVAILABLE': {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      Icon: CheckCircle2,
    },
    LIMITED: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      Icon: AlertCircle,
    },
    'REPORTED FULL': {
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-200',
      Icon: XCircle,
    },
    UNKNOWN: {
      bg: 'bg-stone-100',
      text: 'text-stone-700',
      border: 'border-stone-300',
      Icon: HelpCircle,
    },
  };

  const cfg = styles[status];
  const Icon = cfg.Icon;

  return (
    <div
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold tracking-tight whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
      {status !== 'UNKNOWN' && estimatedFree !== null && estimatedFree !== undefined && capacity ? (
        <span className="font-mono tabular-nums opacity-85">
          · ~{estimatedFree}/{capacity}
        </span>
      ) : null}
    </div>
  );
}

export function SensorReliabilityBadge({
  reliabilityTier,
  isSensorBacked,
  sensorId,
}: {
  reliabilityTier: ReliabilityTier;
  isSensorBacked: boolean;
  sensorId?: string;
}) {
  if (isSensorBacked && reliabilityTier === 'HIGHLY RELIABLE') {
    return (
      <span
        title={sensorId ? `Real-time occupancy sensor ${sensorId}` : 'Real-time occupancy sensor active'}
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-sky-200 bg-sky-50 text-sky-900 text-[11px] font-semibold whitespace-nowrap shrink-0"
      >
        <Radio className="w-3 h-3 text-sky-600 shrink-0" />
        <span>HIGHLY RELIABLE · LIVE SENSOR</span>
        {sensorId ? <span className="font-mono text-[10px] text-sky-700">({sensorId})</span> : null}
      </span>
    );
  }

  if (reliabilityTier === 'VERIFIED') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-stone-200 bg-stone-50 text-stone-700 text-[11px] font-medium whitespace-nowrap shrink-0">
        <Clock className="w-3 h-3 text-stone-500 shrink-0" />
        <span>Field Verified</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50/70 text-amber-800 text-[11px] font-medium whitespace-nowrap shrink-0">
      <ShieldAlert className="w-3 h-3 text-amber-600 shrink-0" />
      <span>Low Confidence</span>
    </span>
  );
}

export function CarFitBadge({ fit }: { fit: FitCheckResult }) {
  if (fit.status === '100% FIT') {
    return (
      <span
        title={fit.summary}
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-900 text-[11px] font-semibold whitespace-nowrap shrink-0"
      >
        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
        <span>100% FIT FOR YOUR CAR</span>
        <span className="font-mono tabular-nums text-[10px] text-emerald-700">
          +{fit.lengthMarginMm}L / +{fit.widthMarginMm}W mm
        </span>
      </span>
    );
  }

  if (fit.status === 'TIGHT FIT') {
    return (
      <span
        title={fit.summary}
        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-amber-200 bg-amber-50 text-amber-900 text-[11px] font-semibold whitespace-nowrap shrink-0"
      >
        <Ruler className="w-3 h-3 text-amber-600 shrink-0" />
        <span>TIGHT FIT</span>
        <span className="font-mono tabular-nums text-[10px] text-amber-700">
          +{fit.lengthMarginMm}L / +{fit.widthMarginMm}W mm
        </span>
      </span>
    );
  }

  return (
    <span
      title={fit.summary}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border border-rose-200 bg-rose-50 text-rose-900 text-[11px] font-semibold whitespace-nowrap shrink-0"
    >
      <XCircle className="w-3 h-3 text-rose-600 shrink-0" />
      <span>DOES NOT FIT</span>
    </span>
  );
}

export function ApprovalIndicator({ status }: { status: ApprovalStatus }) {
  const styles: Record<
    ApprovalStatus,
    { text: string; border: string; bg: string; label: string; Icon: React.ComponentType<{ className?: string }> }
  > = {
    APPROVED: {
      bg: 'bg-[#FFF1E5]',
      text: 'text-[#C95712]',
      border: 'border-[#F47A20]/30',
      label: 'APPROVED',
      Icon: ShieldCheck,
    },
    PENDING: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      label: 'PENDING VERIFICATION',
      Icon: Clock,
    },
    SUSPENDED: {
      bg: 'bg-rose-50',
      text: 'text-rose-800',
      border: 'border-rose-200',
      label: 'SUSPENDED',
      Icon: Ban,
    },
    REJECTED: {
      bg: 'bg-stone-100',
      text: 'text-stone-700',
      border: 'border-stone-300',
      label: 'REJECTED',
      Icon: XOctagon,
    },
  };

  const cfg = styles[status];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 ${cfg.bg} ${cfg.text} ${cfg.border}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}

export function DemoBadge({ isDemo }: { isDemo?: boolean }) {
  if (!isDemo) return null;
  return (
    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-stone-900 text-amber-300 tracking-wide whitespace-nowrap shrink-0">
      [DEMO]
    </span>
  );
}
