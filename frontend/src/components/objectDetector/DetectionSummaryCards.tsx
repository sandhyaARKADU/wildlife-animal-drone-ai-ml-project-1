/**
 * Detection summary cards - scene overview, anomalies, what we found, primary objects, environment
 */
import React from 'react';
import {
  FileTextIcon,
  PawPrintIcon,
  UserIcon,
  TreeIcon,
  DropletIcon,
  SunIcon,
  MountainIcon,
  MapPinIcon,
  LeafIcon,
  TargetIcon,
} from '../icons/Icons';
import { sanitizeText } from '../../utils/sanitize';
import { getFriendlyName, groupDetections, formatTimeOfDay, generateObjectSummary } from '../../utils/nameMapper';
import type { BoundingBox } from '../../types/analysis';
import type { Detection } from './types';
import { formatSceneClassification } from './types';

interface DetectionSummaryCardsProps {
  detection: Detection | null;
}

const DetectionSummaryCards: React.FC<DetectionSummaryCardsProps> = ({ detection }) => {
  if (!detection) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-500 py-12">
        <FileTextIcon size={64} className="mb-4 opacity-40" />
        <p className="text-sm">No results yet</p>
        <p className="text-xs text-gray-600 mt-1">Results will appear here after analysis</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Scene Overview */}
      {(detection.scene_overview || detection.scene_brief) && (
        <div className="bg-gradient-to-r from-blue-900/40 to-purple-900/40 border border-blue-500/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-blue-400 mb-2 flex items-center gap-2">
            <FileTextIcon size={18} />
            Scene Overview
          </h4>
          <p className="text-white text-base leading-relaxed">
            {sanitizeText(detection.scene_overview || detection.scene_brief || '')}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {detection.scene_classification && (
              <span className="px-3 py-1 bg-purple-600/50 border border-purple-400/50 rounded-full text-sm text-purple-200">
                {formatSceneClassification(detection.scene_classification)}
              </span>
            )}
            {detection.time_of_day && detection.time_of_day !== 'unknown' && (
              <span className="px-3 py-1 bg-orange-600/50 border border-orange-400/50 rounded-full text-sm text-orange-200 flex items-center gap-1">
                <SunIcon size={14} />
                {formatTimeOfDay(detection.time_of_day)}
              </span>
            )}
            {detection.lighting_conditions && detection.lighting_conditions !== 'unknown' && (
              <span className="px-3 py-1 bg-yellow-600/40 border border-yellow-400/40 rounded-full text-sm text-yellow-200">
                {detection.lighting_conditions.replace(/_/g, ' ')}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Anomalies */}
      {detection.anomalies_detected && detection.anomalies_detected.length > 0 && (
        <div className="bg-gradient-to-r from-red-900/40 to-orange-900/40 border border-red-500/50 rounded-lg p-4">
          <h4 className="text-lg font-bold text-red-400 mb-3 flex items-center gap-2">
            <TargetIcon size={18} />
            Anomalies Detected ({detection.anomalies_detected.length})
          </h4>
          <div className="space-y-2">
            {detection.anomalies_detected.map((anomaly, idx) => (
              <div
                key={idx}
                className={`rounded-lg p-3 ${
                  anomaly.severity === 'critical' ? 'bg-red-900/50 border border-red-500' :
                  anomaly.severity === 'high' ? 'bg-orange-900/50 border border-orange-500' :
                  anomaly.severity === 'medium' ? 'bg-yellow-900/50 border border-yellow-500' :
                  'bg-blue-900/50 border border-blue-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-white capitalize">
                    {anomaly.type.replace(/_/g, ' ')}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${
                    anomaly.severity === 'critical' ? 'bg-red-600 text-white' :
                    anomaly.severity === 'high' ? 'bg-orange-600 text-white' :
                    anomaly.severity === 'medium' ? 'bg-yellow-600 text-black' :
                    'bg-blue-600 text-white'
                  }`}>
                    {anomaly.severity}
                  </span>
                </div>
                <p className="text-sm text-gray-300">{sanitizeText(anomaly.description || '')}</p>
                <div className="mt-2 flex items-center gap-3 text-xs text-gray-400">
                  <span>Location: {anomaly.location}</span>
                  <span>Confidence: {(anomaly.confidence * 100).toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* What We Found - detected_objects */}
      {detection.detected_objects && Object.keys(detection.detected_objects).length > 0 && (
        <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-emerald-400 mb-2 flex items-center gap-2">
            <TargetIcon size={16} />
            What We Found
          </h4>
          <p className="text-sm text-gray-300 mb-3">
            {generateObjectSummary(detection.detected_objects as Record<string, unknown>)}
          </p>
          <div className="space-y-3">
            {groupDetections(detection.detected_objects as Record<string, unknown>)
              .slice(0, 6)
              .map((group) => (
                <div key={group.group} className="bg-gray-800/40 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-bold text-white">{group.group}</span>
                    <span className="text-xs bg-emerald-600/50 px-2 py-0.5 rounded-full text-emerald-200">
                      {group.totalCount} total
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {group.items.slice(0, 6).map((item) => (
                      <div key={item.name} className="bg-gray-900/50 rounded px-2 py-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-white">{item.count}</span>
                          <span className="text-[10px] text-emerald-400">
                            {(item.confidence * 100).toFixed(0)}%
                          </span>
                        </div>
                        <div className="text-xs text-gray-300 font-medium">{item.displayName}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* What We Found - fallback from bounding_boxes */}
      {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) &&
       detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
        <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-emerald-400 mb-2 flex items-center gap-2">
            <TargetIcon size={16} />
            What We Found
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {Object.entries(
              detection.bounding_boxes.reduce(
                (acc: Record<string, { count: number; confidence: number }>, box: BoundingBox) => {
                  const label = box.label || 'object';
                  if (!acc[label]) acc[label] = { count: 0, confidence: box.confidence || 0 };
                  acc[label].count++;
                  acc[label].confidence = Math.max(acc[label].confidence, box.confidence || 0);
                  return acc;
                },
                {}
              )
            )
              .sort(([, a], [, b]) => b.count - a.count)
              .slice(0, 12)
              .map(([label, data]) => (
                <div key={label} className="bg-gray-800/60 rounded-lg p-2">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xl font-bold text-white">{data.count}</span>
                    <span className="text-xs text-emerald-400">
                      {(data.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="text-xs text-gray-300 font-medium">{getFriendlyName(label)}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* What We Found - high_confidence_counts fallback */}
      {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) &&
       detection.high_confidence_counts && Object.keys(detection.high_confidence_counts).length > 0 && (
        <div className="bg-gradient-to-r from-emerald-900/30 to-teal-900/30 border border-emerald-500/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-emerald-400 mb-3 flex items-center gap-2">
            <TargetIcon size={16} />
            What We Found
          </h4>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {Object.entries(detection.high_confidence_counts)
              .filter(([, count]) => count && count > 0)
              .sort(([, a], [, b]) => (b || 0) - (a || 0))
              .map(([name, count]) => (
                <div key={name} className="bg-gray-800/60 rounded-lg p-2 text-center">
                  <div className="text-2xl font-bold text-white">{count}</div>
                  <div className="text-xs text-gray-400">{getFriendlyName(name)}</div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* detected_categories tags */}
      {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) &&
       detection.detected_categories && detection.detected_categories.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {detection.detected_categories.slice(0, 8).map((cat, idx) => (
            <span key={idx} className="px-3 py-1 bg-emerald-900/40 border border-emerald-500/40 rounded-full text-xs text-emerald-300">
              {getFriendlyName(cat)}
            </span>
          ))}
        </div>
      )}

      {/* Scene Explanation */}
      <div className="bg-gradient-to-r from-gray-800/50 to-gray-900/50 border border-gray-700/50 rounded-lg p-4">
        <h4 className="text-lg font-bold text-gray-300 mb-2">Scene Explanation</h4>
        <p className="text-gray-300 text-sm leading-relaxed">
          {sanitizeText(detection.scene_explanation || detection.scene_summary || '')}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-400">
          <span>Confidence: <span className="text-white font-bold">{(detection.confidence * 100).toFixed(0)}%</span></span>
          <span>Objects: <span className="text-white font-bold">{detection.objects_count || 0}</span></span>
          {detection.image_complexity !== undefined && (
            <span>Complexity: <span className="text-white font-bold">{(detection.image_complexity * 100).toFixed(0)}%</span></span>
          )}
          {detection.analysis_mode && (
            <span>Mode: <span className="text-emerald-400 font-bold capitalize">{detection.analysis_mode}</span></span>
          )}
        </div>
      </div>

      {/* Primary Objects - Object Details */}
      {(!detection.detected_objects || Object.keys(detection.detected_objects).length === 0) &&
       detection.primary_objects &&
       ((detection.primary_objects.animals?.length ?? 0) > 0 ||
        (detection.primary_objects.people?.length ?? 0) > 0 ||
        (detection.primary_objects.trees?.total_count ?? 0) > 0) && (
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3">Object Details</h4>
          <div className="space-y-3">
            {detection.primary_objects?.animals && detection.primary_objects.animals.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-3">
                <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                  <PawPrintIcon size={16} /> Wildlife
                </div>
                {detection.primary_objects.animals.map((animal, idx) => (
                  <div key={idx} className="mb-2 last:mb-0 pl-4 border-l-2 border-emerald-500/30">
                    <div className="text-white font-medium text-sm">{getFriendlyName(animal.species)}</div>
                    <div className="text-xs text-gray-400">
                      Count: {animal.count} {animal.behavior && `• ${animal.behavior}`}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {detection.primary_objects?.people && detection.primary_objects.people.length > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-3">
                <div className="text-sm font-bold text-blue-400 mb-2 flex items-center gap-2">
                  <UserIcon size={16} /> People
                </div>
                {detection.primary_objects.people.map((person, idx) => (
                  <div key={idx} className="text-sm text-gray-300">
                    {person.count} {person.count === 1 ? 'person' : 'people'} {person.activity && `• ${person.activity}`}
                  </div>
                ))}
              </div>
            )}
            {detection.primary_objects?.trees && detection.primary_objects.trees.total_count > 0 && (
              <div className="bg-gray-900/50 rounded-lg p-3">
                <div className="text-sm font-bold text-emerald-400 mb-2 flex items-center gap-2">
                  <TreeIcon size={16} /> Vegetation
                </div>
                <div className="text-xl font-bold text-white mb-1">
                  {detection.primary_objects.trees.total_count} Trees
                </div>
                {detection.primary_objects.trees.density && (
                  <div className="text-xs text-gray-400 mb-2">
                    Density: <span className="text-white capitalize">{detection.primary_objects.trees.density}</span>
                  </div>
                )}
                {detection.primary_objects.trees.types?.slice(0, 3).map((tree, idx) => (
                  <div key={idx} className="text-xs text-gray-300 pl-2">
                    • {getFriendlyName(tree.tree_type)}: {tree.count}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Environment */}
      {(detection.environment?.scene_type || detection.environment?.terrain_type ||
        (detection.environment?.water_bodies?.length ?? 0) > 0) && (
        <div className="bg-gray-800/50 rounded-lg p-4">
          <h4 className="text-md font-bold text-white mb-3 flex items-center gap-2">
            <MapPinIcon size={16} />
            Environment
          </h4>
          <div className="flex flex-wrap gap-2">
            {detection.environment?.scene_type && (
              <span className="px-3 py-1 bg-emerald-900/40 border border-emerald-500/30 rounded-full text-sm text-emerald-300 capitalize">
                {getFriendlyName(detection.environment.scene_type)}
              </span>
            )}
            {detection.environment?.terrain_type && (
              <span className="px-3 py-1 bg-amber-900/40 border border-amber-500/30 rounded-full text-sm text-amber-300 capitalize flex items-center gap-1">
                <MountainIcon size={12} />
                {getFriendlyName(detection.environment.terrain_type)}
              </span>
            )}
            {detection.environment?.weather_visible && (
              <span className="px-3 py-1 bg-blue-900/40 border border-blue-500/30 rounded-full text-sm text-blue-300 capitalize flex items-center gap-1">
                <SunIcon size={12} />
                {detection.environment.weather_visible}
              </span>
            )}
            {detection.environment?.vegetation_coverage && (
              <span className="px-3 py-1 bg-green-900/40 border border-green-500/30 rounded-full text-sm text-green-300 capitalize flex items-center gap-1">
                <LeafIcon size={12} />
                {detection.environment.vegetation_coverage} vegetation
              </span>
            )}
          </div>
          {detection.environment?.water_bodies && detection.environment.water_bodies.length > 0 && (
            <div className="mt-3 flex items-center gap-2 text-sm text-blue-300">
              <DropletIcon size={14} />
              <span>
                Water: {detection.environment.water_bodies.map(w => `${w.type} (${w.size})`).join(', ')}
              </span>
            </div>
          )}
        </div>
      )}

      {/* Bounding boxes summary */}
      {detection.bounding_boxes && detection.bounding_boxes.length > 0 && (
        <div className="bg-gray-800/50 rounded-lg p-3 text-center flex items-center justify-center gap-2">
          <TargetIcon size={16} className="text-emerald-400" />
          <span className="text-sm text-gray-400">
            <span className="font-medium text-white">{detection.bounding_boxes.length}</span> objects located with bounding boxes
          </span>
        </div>
      )}
    </div>
  );
};

export default DetectionSummaryCards;
