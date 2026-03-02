import React, { useState } from 'react';
import storageService from '../../services/storageService';
import { useInvalidateStorageConfigs } from '../../api/hooks';
import {
  XIcon,
  SpinnerIcon,
  CheckCircleIcon,
  AlertCircleIcon,
  CloudIcon,
  FolderIcon,
  HardDriveIcon,
} from '../icons/Icons';

type ProviderType = 's3' | 'google_drive' | 'azure' | 'gcs';

interface StorageConfigDialogProps {
  provider: ProviderType;
  open: boolean;
  onClose: () => void;
  onCreated?: (configId: string) => void;
}

interface FieldDef {
  key: string;
  label: string;
  placeholder: string;
  required: boolean;
  type?: 'text' | 'password';
}

const PROVIDER_META: Record<ProviderType, {
  label: string;
  icon: React.ReactNode;
  color: string;
  fields: FieldDef[];
}> = {
  s3: {
    label: 'AWS S3',
    icon: <HardDriveIcon size={20} />,
    color: 'orange',
    fields: [
      { key: 'bucket', label: 'Bucket Name', placeholder: 'my-analysis-bucket', required: true },
      { key: 'region', label: 'Region', placeholder: 'us-east-1', required: true },
      { key: 'access_key_id', label: 'Access Key ID', placeholder: 'AKIA...', required: true },
      { key: 'secret_access_key', label: 'Secret Access Key', placeholder: 'wJal...', required: true, type: 'password' },
    ],
  },
  google_drive: {
    label: 'Google Drive',
    icon: <FolderIcon size={20} />,
    color: 'green',
    fields: [
      { key: 'client_id', label: 'Client ID', placeholder: 'xxxx.apps.googleusercontent.com', required: true },
      { key: 'client_secret', label: 'Client Secret', placeholder: 'GOCSPX-...', required: true, type: 'password' },
      { key: 'folder_id', label: 'Default Folder ID (optional)', placeholder: '1AbC_dEfGhI...', required: false },
    ],
  },
  azure: {
    label: 'Azure Blob Storage',
    icon: <CloudIcon size={20} />,
    color: 'blue',
    fields: [
      { key: 'container_name', label: 'Container Name', placeholder: 'my-container', required: true },
      { key: 'connection_string', label: 'Connection String', placeholder: 'DefaultEndpointsProtocol=https;...', required: true, type: 'password' },
    ],
  },
  gcs: {
    label: 'Google Cloud Storage',
    icon: <CloudIcon size={20} />,
    color: 'red',
    fields: [
      { key: 'bucket_name', label: 'Bucket Name', placeholder: 'my-gcs-bucket', required: true },
      { key: 'credentials_file', label: 'Service Account JSON Path', placeholder: '/path/to/credentials.json', required: false },
    ],
  },
};

const COLOR_MAP: Record<string, { border: string; bg: string; text: string; btnBg: string; btnHover: string }> = {
  orange: { border: 'border-orange-500/30', bg: 'bg-orange-500/10', text: 'text-orange-400', btnBg: 'bg-orange-600', btnHover: 'hover:bg-orange-500' },
  green: { border: 'border-green-500/30', bg: 'bg-green-500/10', text: 'text-green-400', btnBg: 'bg-green-600', btnHover: 'hover:bg-green-500' },
  blue: { border: 'border-blue-500/30', bg: 'bg-blue-500/10', text: 'text-blue-400', btnBg: 'bg-blue-600', btnHover: 'hover:bg-blue-500' },
  red: { border: 'border-red-500/30', bg: 'bg-red-500/10', text: 'text-red-400', btnBg: 'bg-red-600', btnHover: 'hover:bg-red-500' },
};

const StorageConfigDialog: React.FC<StorageConfigDialogProps> = ({
  provider,
  open,
  onClose,
  onCreated,
}) => {
  const meta = PROVIDER_META[provider];
  const colors = COLOR_MAP[meta.color];
  const invalidateConfigs = useInvalidateStorageConfigs();

  const [name, setName] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const setField = (key: string, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setName('');
    setFields({});
    setError(null);
    setSuccess(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Configuration name is required');
      return;
    }

    for (const field of meta.fields) {
      if (field.required && !fields[field.key]?.trim()) {
        setError(`${field.label} is required`);
        return;
      }
    }

    setSaving(true);
    try {
      const config = await storageService.createConfig(provider, name.trim(), fields);
      invalidateConfigs();
      setSuccess(true);
      onCreated?.(config.id);
      setTimeout(() => {
        resetForm();
        onClose();
      }, 800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create configuration');
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className={`bg-slate-900 border ${colors.border} rounded-2xl w-full max-w-lg shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between px-6 py-4 border-b border-slate-700/50`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${colors.bg} flex items-center justify-center ${colors.text}`}>
              {meta.icon}
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Connect {meta.label}</h3>
              <p className="text-xs text-slate-400">Add storage configuration for analysis</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => { resetForm(); onClose(); }}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Config name */}
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1.5">Configuration Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={`My ${meta.label} config`}
              className="w-full bg-slate-800 text-white rounded-lg px-4 py-2.5 border border-slate-600 focus:border-emerald-500 focus:outline-none text-sm"
              autoFocus
            />
          </div>

          {/* Provider-specific fields */}
          {meta.fields.map((field) => (
            <div key={field.key}>
              <label className="block text-sm font-medium text-slate-300 mb-1.5">
                {field.label}
                {!field.required && <span className="text-slate-500 ml-1 font-normal">(optional)</span>}
              </label>
              <input
                type={field.type || 'text'}
                value={fields[field.key] || ''}
                onChange={(e) => setField(field.key, e.target.value)}
                placeholder={field.placeholder}
                className="w-full bg-slate-800 text-white rounded-lg px-4 py-2.5 border border-slate-600 focus:border-emerald-500 focus:outline-none text-sm"
              />
            </div>
          ))}

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 text-red-400 text-sm bg-red-900/20 border border-red-500/30 rounded-lg px-4 py-2.5">
              <AlertCircleIcon size={16} />
              {error}
            </div>
          )}

          {/* Success */}
          {success && (
            <div className="flex items-center gap-2 text-emerald-400 text-sm bg-emerald-900/20 border border-emerald-500/30 rounded-lg px-4 py-2.5">
              <CheckCircleIcon size={16} />
              Configuration created successfully
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => { resetForm(); onClose(); }}
              className="px-4 py-2.5 text-sm text-slate-400 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || success}
              className={`px-6 py-2.5 ${colors.btnBg} ${colors.btnHover} disabled:bg-slate-700 disabled:text-slate-400 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2`}
            >
              {saving ? (
                <><SpinnerIcon size={16} /> Saving...</>
              ) : success ? (
                <><CheckCircleIcon size={16} /> Connected</>
              ) : (
                'Save Configuration'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StorageConfigDialog;
