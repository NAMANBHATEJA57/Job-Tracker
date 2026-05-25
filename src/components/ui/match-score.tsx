import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type MatchCategory = 'HIGH_MATCH' | 'MEDIUM_MATCH' | 'STRETCH_ROLE' | 'LOW_MATCH';

interface MatchScoreProps {
  score: number;
  category: MatchCategory;
  className?: string;
}

export function MatchScore({ score, category, className }: MatchScoreProps) {
  const getCategoryStyles = (cat: MatchCategory) => {
    switch (cat) {
      case 'HIGH_MATCH':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'MEDIUM_MATCH':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'STRETCH_ROLE':
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'LOW_MATCH':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getCategoryLabel = (cat: MatchCategory) => {
    switch (cat) {
      case 'HIGH_MATCH': return 'High Match';
      case 'MEDIUM_MATCH': return 'Medium Match';
      case 'STRETCH_ROLE': return 'Stretch Role';
      case 'LOW_MATCH': return 'Low Match';
      default: return 'Unknown';
    }
  };

  return (
    <div className={cn("flex flex-col gap-1 items-start", className)}>
      <div className="flex items-center gap-2">
        <span className="font-semibold text-lg">{score}%</span>
        <span className={cn("text-xs px-2 py-0.5 rounded-full border", getCategoryStyles(category))}>
          {getCategoryLabel(category)}
        </span>
      </div>
      <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
        <div 
          className="h-full rounded-full transition-all duration-500"
          style={{ 
            width: `${score}%`, 
            backgroundColor: category === 'HIGH_MATCH' ? '#22c55e' : category === 'MEDIUM_MATCH' ? '#3b82f6' : category === 'STRETCH_ROLE' ? '#eab308' : '#ef4444' 
          }}
        />
      </div>
    </div>
  );
}
