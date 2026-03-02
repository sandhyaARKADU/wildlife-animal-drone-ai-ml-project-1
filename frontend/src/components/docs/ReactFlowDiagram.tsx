import React, { useCallback } from 'react';
import {
  ReactFlow,
  Controls,
  MiniMap,
  Background,
  BackgroundVariant,
  type Node,
  type Edge,
  type NodeTypes,
  type FitViewOptions,
  Handle,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

const fitViewOptions: FitViewOptions = { padding: 0.2, maxZoom: 1.4 };

const BORDER_COLORS: Record<string, string> = {
  blue: '#3b82f6',
  emerald: '#10b981',
  purple: '#a855f7',
  cyan: '#06b6d4',
  orange: '#f97316',
  yellow: '#eab308',
  pink: '#ec4899',
  red: '#ef4444',
  green: '#22c55e',
  amber: '#f59e0b',
  slate: '#64748b',
};

const BG_COLORS: Record<string, string> = {
  blue: 'rgba(59,130,246,0.12)',
  emerald: 'rgba(16,185,129,0.12)',
  purple: 'rgba(168,85,247,0.12)',
  cyan: 'rgba(6,182,212,0.12)',
  orange: 'rgba(249,115,22,0.12)',
  yellow: 'rgba(234,179,8,0.12)',
  pink: 'rgba(236,72,153,0.12)',
  red: 'rgba(239,68,68,0.12)',
  green: 'rgba(34,197,94,0.12)',
  amber: 'rgba(245,158,11,0.12)',
  slate: 'rgba(100,116,139,0.12)',
};

interface CustomNodeData {
  label: string;
  description?: string;
  color?: string;
  icon?: string;
  [key: string]: unknown;
}

function FlowNode({ data }: { data: CustomNodeData }) {
  const color = data.color || 'emerald';
  const borderColor = BORDER_COLORS[color] || BORDER_COLORS.emerald;
  const bgColor = BG_COLORS[color] || BG_COLORS.emerald;

  return (
    <>
      <Handle type="target" position={Position.Top} style={{ background: borderColor, border: 'none', width: 8, height: 8 }} />
      <div
        style={{
          background: bgColor,
          border: `1.5px solid ${borderColor}`,
          borderRadius: 12,
          padding: '12px 20px',
          minWidth: 120,
          textAlign: 'center',
        }}
      >
        {data.icon && <div style={{ fontSize: 22, marginBottom: 4 }}>{data.icon}</div>}
        <div style={{ color: '#fff', fontWeight: 700, fontSize: 13 }}>{data.label}</div>
        {data.description && (
          <div style={{ color: '#94a3b8', fontSize: 11, marginTop: 3 }}>{data.description}</div>
        )}
      </div>
      <Handle type="source" position={Position.Bottom} style={{ background: borderColor, border: 'none', width: 8, height: 8 }} />
    </>
  );
}

function GroupNode({ data }: { data: CustomNodeData }) {
  const color = data.color || 'slate';
  const borderColor = BORDER_COLORS[color] || BORDER_COLORS.slate;

  return (
    <div
      style={{
        background: 'rgba(15,23,42,0.5)',
        border: `1px dashed ${borderColor}`,
        borderRadius: 16,
        width: '100%',
        height: '100%',
        padding: '8px 12px',
      }}
    >
      <div style={{ color: borderColor, fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {data.label}
      </div>
    </div>
  );
}

const nodeTypes: NodeTypes = {
  custom: FlowNode,
  group: GroupNode,
};

interface ReactFlowDiagramProps {
  nodes: Node[];
  edges: Edge[];
  height?: number;
  className?: string;
}

const ReactFlowDiagram: React.FC<ReactFlowDiagramProps> = ({
  nodes,
  edges,
  height = 480,
  className = '',
}) => {
  const onInit = useCallback(() => {}, []);

  return (
    <div
      className={`rounded-xl border border-slate-700/50 overflow-hidden ${className}`}
      style={{ height, background: '#0f172a' }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onInit={onInit}
        fitView
        fitViewOptions={fitViewOptions}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        panOnDrag
        zoomOnScroll
        minZoom={0.3}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: '#475569', strokeWidth: 1.5 },
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#1e293b" />
        <Controls
          showInteractive={false}
          style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
        />
        <MiniMap
          nodeStrokeColor="#475569"
          nodeColor="#1e293b"
          maskColor="rgba(15,23,42,0.85)"
          style={{ background: '#0f172a', border: '1px solid #334155', borderRadius: 8 }}
        />
      </ReactFlow>
    </div>
  );
};

export default ReactFlowDiagram;
export type { CustomNodeData };
