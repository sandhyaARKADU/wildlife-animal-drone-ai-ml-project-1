import React from 'react';
import type { Node, Edge } from '@xyflow/react';
import ReactFlowDiagram from '../../components/docs/ReactFlowDiagram';
import { BrainIcon, CpuIcon, CheckCircleIcon } from '../../components/icons/Icons';

const trainingNodes: Node[] = [
  { id: 't-dataset', position: { x: 0, y: 0 }, type: 'custom', data: { label: 'Create Dataset', description: 'Define classes', color: 'blue' } },
  { id: 't-samples', position: { x: 220, y: 0 }, type: 'custom', data: { label: 'Add Samples', description: 'Images + annotations', color: 'purple' } },
  { id: 't-validate', position: { x: 440, y: 0 }, type: 'custom', data: { label: 'Validate Dataset', description: 'Check stats', color: 'cyan' } },
  { id: 't-config', position: { x: 660, y: 0 }, type: 'custom', data: { label: 'Configure Training', description: 'Model + hyperparams', color: 'yellow' } },

  // Preset branches
  { id: 't-wildlife', position: { x: 520, y: 130 }, type: 'custom', data: { label: 'Wildlife Preset', description: '150 epochs, flip aug', color: 'green' } },
  { id: 't-security', position: { x: 720, y: 130 }, type: 'custom', data: { label: 'Security Preset', description: 'Lighting variations', color: 'orange' } },
  { id: 't-retail', position: { x: 920, y: 130 }, type: 'custom', data: { label: 'Retail Preset', description: 'Indoor products', color: 'pink' } },

  { id: 't-start', position: { x: 300, y: 270 }, type: 'custom', data: { label: 'Start Training', description: 'Background job', color: 'emerald' } },
  { id: 't-monitor', position: { x: 530, y: 270 }, type: 'custom', data: { label: 'Monitor Progress', description: 'Metrics in real-time', color: 'blue' } },
  { id: 't-eval', position: { x: 760, y: 270 }, type: 'custom', data: { label: 'Validation', description: 'mAP, precision, recall', color: 'cyan' } },

  // Export branches
  { id: 't-onnx', position: { x: 580, y: 400 }, type: 'custom', data: { label: 'ONNX', description: 'Cross-platform', color: 'purple' } },
  { id: 't-torchscript', position: { x: 780, y: 400 }, type: 'custom', data: { label: 'TorchScript', description: 'PyTorch native', color: 'orange' } },
  { id: 't-tflite', position: { x: 980, y: 400 }, type: 'custom', data: { label: 'TFLite', description: 'Edge devices', color: 'green' } },
];

const trainingEdges: Edge[] = [
  { id: 'e1', source: 't-dataset', target: 't-samples' },
  { id: 'e2', source: 't-samples', target: 't-validate' },
  { id: 'e3', source: 't-validate', target: 't-config' },
  { id: 'e4', source: 't-config', target: 't-wildlife', label: 'Preset' },
  { id: 'e5', source: 't-config', target: 't-security', label: 'Preset' },
  { id: 'e6', source: 't-config', target: 't-retail', label: 'Preset' },
  { id: 'e7', source: 't-wildlife', target: 't-start' },
  { id: 'e8', source: 't-security', target: 't-start' },
  { id: 'e9', source: 't-retail', target: 't-start' },
  { id: 'e10', source: 't-config', target: 't-start' },
  { id: 'e11', source: 't-start', target: 't-monitor' },
  { id: 'e12', source: 't-monitor', target: 't-eval' },
  { id: 'e13', source: 't-eval', target: 't-onnx', label: 'Export' },
  { id: 'e14', source: 't-eval', target: 't-torchscript', label: 'Export' },
  { id: 'e15', source: 't-eval', target: 't-tflite', label: 'Export' },
];

const baseModels = [
  { name: 'YOLO11n', params: '2.6M', speed: 'Fastest', map: '39.5', use: 'Edge / mobile' },
  { name: 'YOLO11s', params: '9.4M', speed: 'Fast', map: '47.0', use: 'Balanced' },
  { name: 'YOLO11m', params: '20.1M', speed: 'Medium', map: '51.5', use: 'Default' },
  { name: 'YOLO11l', params: '25.3M', speed: 'Slower', map: '53.4', use: 'Accuracy' },
  { name: 'YOLO11x', params: '56.9M', speed: 'Slowest', map: '54.7', use: 'Max accuracy' },
];

const trainingModes = [
  { mode: 'Fine-tune', description: 'Adapt pre-trained weights to your dataset. Recommended for most cases.', badge: 'Recommended' },
  { mode: 'Transfer Learning', description: 'Freeze backbone layers, train only the detection head. Fast with small datasets.', badge: 'Fast' },
  { mode: 'From Scratch', description: 'Train all weights from random initialization. Needs large dataset.', badge: 'Advanced' },
];

const presets = [
  { name: 'Wildlife', epochs: 150, batchSize: 16, imgSize: 640, lr: 0.01, augmentation: 'Flip + scale variation', color: 'emerald' },
  { name: 'Security', epochs: 100, batchSize: 16, imgSize: 640, lr: 0.01, augmentation: 'Lighting + no flip', color: 'orange' },
  { name: 'Retail', epochs: 80, batchSize: 8, imgSize: 640, lr: 0.005, augmentation: 'Indoor product focus', color: 'pink' },
  { name: 'Default', epochs: 100, batchSize: 16, imgSize: 640, lr: 0.01, augmentation: 'Standard', color: 'blue' },
];

const TrainingFlowPage: React.FC = () => {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-4 flex items-center gap-3">
          <BrainIcon size={32} className="text-purple-400" />
          Model Training Pipeline
        </h1>
        <p className="text-gray-300 leading-relaxed">
          End-to-end pipeline for training custom YOLO11 object detection models on your own data.
        </p>
      </div>

      {/* Training Pipeline Diagram */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">Training Pipeline Flow</h2>
        <ReactFlowDiagram nodes={trainingNodes} edges={trainingEdges} height={520} />
      </div>

      {/* Base Models */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <CpuIcon size={24} className="text-purple-400" />
          Supported Base Models
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700">
                <th className="text-left py-2 px-3 text-emerald-400">Model</th>
                <th className="text-left py-2 px-3 text-emerald-400">Parameters</th>
                <th className="text-left py-2 px-3 text-emerald-400">Speed</th>
                <th className="text-left py-2 px-3 text-emerald-400">mAP@0.5</th>
                <th className="text-left py-2 px-3 text-emerald-400">Best For</th>
              </tr>
            </thead>
            <tbody className="text-gray-300">
              {baseModels.map((m) => (
                <tr key={m.name} className="border-b border-slate-800">
                  <td className="py-2 px-3 font-medium text-white">{m.name}</td>
                  <td className="py-2 px-3">{m.params}</td>
                  <td className="py-2 px-3">{m.speed}</td>
                  <td className="py-2 px-3 text-cyan-400 font-medium">{m.map}%</td>
                  <td className="py-2 px-3">{m.use}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Training Modes */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">Training Modes</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {trainingModes.map((tm) => (
            <div key={tm.mode} className="bg-slate-900/50 border border-slate-700/50 rounded-lg p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-white">{tm.mode}</h3>
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                  tm.badge === 'Recommended' ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/30'
                    : tm.badge === 'Fast' ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                      : 'bg-orange-600/20 text-orange-400 border border-orange-500/30'
                }`}>
                  {tm.badge}
                </span>
              </div>
              <p className="text-sm text-gray-400">{tm.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Use Case Presets */}
      <div className="bg-slate-800/30 border border-slate-700/50 rounded-xl p-6">
        <h2 className="text-xl font-bold text-white mb-4">Use Case Presets</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {presets.map((p) => {
            const colorMap: Record<string, string> = {
              emerald: 'border-emerald-500/30 bg-emerald-900/10',
              orange: 'border-orange-500/30 bg-orange-900/10',
              pink: 'border-pink-500/30 bg-pink-900/10',
              blue: 'border-blue-500/30 bg-blue-900/10',
            };
            return (
              <div key={p.name} className={`${colorMap[p.color]} border rounded-lg p-4`}>
                <h3 className="font-bold text-white mb-3">{p.name}</h3>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-gray-500">Epochs:</span> <span className="text-white">{p.epochs}</span></div>
                  <div><span className="text-gray-500">Batch:</span> <span className="text-white">{p.batchSize}</span></div>
                  <div><span className="text-gray-500">Image:</span> <span className="text-white">{p.imgSize}px</span></div>
                  <div><span className="text-gray-500">LR:</span> <span className="text-white">{p.lr}</span></div>
                </div>
                <div className="mt-2 text-xs text-gray-400">
                  <CheckCircleIcon size={12} className="inline text-emerald-400 mr-1" />
                  {p.augmentation}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TrainingFlowPage;
