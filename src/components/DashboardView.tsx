import React from 'react';
import VideoAnalyzer from './VideoAnalyzer';
import RadarMap from './RadarMap';
import StatsPanel from './StatsPanel';
import DetectionList from './DetectionList';
import type { WildlifeDetection } from '../types';

interface DashboardViewProps {
  detections: WildlifeDetection[];
  onDetection: (detection: WildlifeDetection) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ detections, onDetection }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full min-h-0">
      {/* Left Column: Video Feed */}
      <div className="lg:col-span-8 flex flex-col gap-6 min-h-0 h-full">
        <div className="flex-1 min-h-0">
          <VideoAnalyzer onDetection={onDetection} />
        </div>
        <div className="h-64 lg:h-72 flex-shrink-0">
          <StatsPanel detections={detections} />
        </div>
      </div>

      {/* Right Column: Radar & List */}
      <div className="lg:col-span-4 flex flex-col gap-6 min-h-0 h-full">
        <div className="h-80 lg:h-96 flex-shrink-0">
          <RadarMap detections={detections} />
        </div>
        <div className="flex-1 min-h-0">
          <DetectionList detections={detections} />
        </div>
      </div>
    </div>
  );
};

export default DashboardView;