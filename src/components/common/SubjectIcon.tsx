import React from 'react';
import {
  Atom,
  BookOpen,
  Calculator,
  Cpu,
  Dna,
  FlaskConical,
  Globe2,
  PenTool,
} from 'lucide-react';
import { SubjectIconId } from '../../types/study';

interface SubjectIconProps {
  iconId: SubjectIconId;
  className?: string;
}

export const SubjectIcon: React.FC<SubjectIconProps> = ({ iconId, className = 'w-5 h-5' }) => {
  switch (iconId) {
    case 'calculator':
      return <Calculator className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'dna':
      return <Dna className={className} />;
    case 'flask':
      return <FlaskConical className={className} />;
    case 'globe':
      return <Globe2 className={className} />;
    case 'pen':
      return <PenTool className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'book':
    default:
      return <BookOpen className={className} />;
  }
};
