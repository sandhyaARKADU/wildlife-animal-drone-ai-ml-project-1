import React from 'react';
import type { BulkUploadStep } from '../../store/useAppStore';
import {
  UploadIcon,
  SpinnerIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  TargetIcon,
} from '../icons/Icons';

interface StepConfig {
  id: BulkUploadStep;
  label: string;
  description: string;
}

const STEPS: StepConfig[] = [
  { id: 'configure', label: 'Configure', description: 'Select files & options' },
  { id: 'processing', label: 'Processing', description: 'Analyzing files' },
  { id: 'results', label: 'Results', description: 'View detections' },
];

const STEP_ORDER: BulkUploadStep[] = ['configure', 'processing', 'results'];

function getStepIndex(step: BulkUploadStep): number {
  return STEP_ORDER.indexOf(step);
}

interface BulkUploadStepperProps {
  currentStep: BulkUploadStep;
  hasError?: boolean;
  onStepClick?: (step: BulkUploadStep) => void;
  children: React.ReactNode;
}

function StepIcon({
  step,
  currentStep,
  hasError,
}: {
  step: StepConfig;
  currentStep: BulkUploadStep;
  hasError?: boolean;
}) {
  const currentIdx = getStepIndex(currentStep);
  const stepIdx = getStepIndex(step.id);
  const isActive = step.id === currentStep;
  const isCompleted = stepIdx < currentIdx;

  if (isActive && hasError) {
    return <AlertCircleIcon size={20} className="text-red-400" />;
  }
  if (isActive && step.id === 'processing') {
    return <SpinnerIcon size={20} className="text-blue-400" />;
  }
  if (isCompleted) {
    return <CheckCircleIcon size={20} className="text-emerald-400" />;
  }
  if (isActive) {
    if (step.id === 'configure') return <UploadIcon size={20} className="text-emerald-400" />;
    return <TargetIcon size={20} className="text-emerald-400" />;
  }
  // Pending
  if (step.id === 'configure') return <UploadIcon size={20} className="text-slate-500" />;
  if (step.id === 'processing') return <SpinnerIcon size={20} className="text-slate-500" />;
  return <TargetIcon size={20} className="text-slate-500" />;
}

const BulkUploadStepper: React.FC<BulkUploadStepperProps> = ({
  currentStep,
  hasError = false,
  onStepClick,
  children,
}) => {
  const currentIdx = getStepIndex(currentStep);

  return (
    <div className="space-y-6">
      {/* Stepper bar */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex items-center justify-between">
          {STEPS.map((step, idx) => {
            const stepIdx = getStepIndex(step.id);
            const isActive = step.id === currentStep;
            const isCompleted = stepIdx < currentIdx;
            const isClickable = isCompleted && onStepClick;

            return (
              <React.Fragment key={step.id}>
                {/* Step node */}
                <button
                  type="button"
                  onClick={() => isClickable && onStepClick(step.id)}
                  disabled={!isClickable}
                  className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all ${
                    isActive
                      ? 'bg-emerald-500/10 border border-emerald-500/30'
                      : isCompleted
                        ? 'bg-slate-800/60 border border-slate-700/50 hover:bg-slate-700/60 cursor-pointer'
                        : 'bg-slate-800/30 border border-slate-700/20'
                  } ${!isClickable ? 'cursor-default' : ''}`}
                  aria-current={isActive ? 'step' : undefined}
                >
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      isActive
                        ? 'bg-emerald-500/20'
                        : isCompleted
                          ? 'bg-emerald-500/10'
                          : 'bg-slate-700/30'
                    }`}
                  >
                    <StepIcon step={step} currentStep={currentStep} hasError={hasError} />
                  </div>
                  <div className="text-left hidden sm:block">
                    <p
                      className={`text-sm font-semibold ${
                        isActive ? 'text-white' : isCompleted ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {step.label}
                    </p>
                    <p
                      className={`text-[11px] ${
                        isActive ? 'text-emerald-400' : isCompleted ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {step.description}
                    </p>
                  </div>
                </button>

                {/* Connector line */}
                {idx < STEPS.length - 1 && (
                  <div className="flex-1 mx-2 sm:mx-4">
                    <div className="h-0.5 rounded-full overflow-hidden bg-slate-700/40">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                          stepIdx < currentIdx
                            ? 'bg-gradient-to-r from-emerald-500 to-emerald-400 w-full'
                            : isActive && step.id === 'configure'
                              ? 'bg-emerald-500/40 w-1/2'
                              : 'w-0'
                        }`}
                        style={
                          stepIdx < currentIdx
                            ? { width: '100%' }
                            : isActive && step.id === 'configure'
                              ? { width: '50%' }
                              : { width: '0%' }
                        }
                      />
                    </div>
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Active step content */}
      {children}
    </div>
  );
};

export default BulkUploadStepper;
