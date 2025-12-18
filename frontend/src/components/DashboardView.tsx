import React from 'react';
import VideoAnalyzer from './VideoAnalyzer';
import GoogleLocationMap from './GoogleLocationMap';
import StatsPanel from './StatsPanel';
import DetectionList from './DetectionList';
import type { WildlifeDetection } from '../types';

interface DashboardViewProps {
  detections: WildlifeDetection[];
  onDetection: (detection: WildlifeDetection) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ detections, onDetection }) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 h-full min-h-0">
      {/* Left Column: Video Feed & Stats */}
      <div className="lg:col-span-8 flex flex-col gap-4 md:gap-6 min-h-0 h-full overflow-auto">
        <div className="flex-shrink-0 min-h-[400px] lg:min-h-[500px]">
          <VideoAnalyzer onDetection={onDetection} />
        </div>
        <div className="flex-shrink-0 min-h-[280px] max-h-[400px]">
          <StatsPanel detections={detections} />
        </div>
      </div>

      {/* Right Column: Map & List */}
      <div className="lg:col-span-4 flex flex-col gap-4 md:gap-6 min-h-0 h-full overflow-auto">
        <div className="flex-shrink-0 h-[320px] lg:h-[400px]">
          <GoogleLocationMap detections={detections} />
        </div>
        <div className="flex-1 min-h-[300px]">
          <DetectionList detections={detections} />
        </div>
      </div>
    </div>
  );
};

export default DashboardView;