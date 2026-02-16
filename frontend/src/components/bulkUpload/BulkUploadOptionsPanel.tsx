/**
 * Collapsible analysis options panel for bulk upload (sensitivity, frame interval, etc.)
 */
import React from 'react';
import { SettingsIcon } from '../icons/Icons';

export type SensitivityOption = 'low' | 'medium' | 'high';

interface BulkUploadOptionsPanelProps {
  showOptions: boolean;
  onToggle: () => void;
  sensitivity: SensitivityOption;
  onSensitivityChange: (v: SensitivityOption) => void;
  frameInterval: number;
  onFrameIntervalChange: (v: number) => void;
  maxFrames: number;
  onMaxFramesChange: (v: number) => void;
  maxFiles: number;
  onMaxFilesChange: (v: number) => void;
  recursive: boolean;
  onRecursiveChange: (v: boolean) => void;
  sourceType: 'local' | 's3' | 'gdrive';
}

const BulkUploadOptionsPanel: React.FC<BulkUploadOptionsPanelProps> = ({
  showOptions,
  onToggle,
  sensitivity,
  onSensitivityChange,
  frameInterval,
  onFrameIntervalChange,
  maxFrames,
  onMaxFramesChange,
  maxFiles,
  onMaxFilesChange,
  recursive,
  onRecursiveChange,
  sourceType,
}) => (
  <>
    <div className="flex items-center justify-between">
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors"
      >
        <SettingsIcon size={16} />
        {showOptions ? 'Hide Options' : 'Show Options'}
      </button>
    </div>
    {showOptions && (
      <div className="bg-gray-800/50 rounded-lg p-4 space-y-4">
        <h4 className="text-sm font-semibold text-gray-300">Analysis Options</h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-gray-400 mb-1">Sensitivity</label>
            <select
              value={sensitivity}
              onChange={(e) => onSensitivityChange(e.target.value as SensitivityOption)}
              className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Frame Interval (sec)</label>
            <input
              type="number"
              value={frameInterval}
              onChange={(e) => onFrameIntervalChange(parseFloat(e.target.value) || 1.0)}
              min={0.1}
              max={10}
              step={0.1}
              className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Max Frames/Video</label>
            <input
              type="number"
              value={maxFrames}
              onChange={(e) => onMaxFramesChange(parseInt(e.target.value, 10) || 30)}
              min={1}
              max={100}
              className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          {(sourceType === 's3' || sourceType === 'gdrive') && (
            <div>
              <label className="block text-xs text-gray-400 mb-1">Max Files</label>
              <input
                type="number"
                value={maxFiles}
                onChange={(e) => onMaxFilesChange(parseInt(e.target.value, 10) || 100)}
                min={1}
                max={1000}
                className="w-full bg-gray-700 text-white rounded-lg px-3 py-2 text-sm border border-gray-600 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          )}
        </div>
        {(sourceType === 's3' || sourceType === 'gdrive') && (
          <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={recursive}
              onChange={(e) => onRecursiveChange(e.target.checked)}
              className="rounded border-gray-600 text-emerald-500 focus:ring-emerald-500"
            />
            Import folders recursively
          </label>
        )}
      </div>
    )}
  </>
);

export default BulkUploadOptionsPanel;
