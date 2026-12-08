import { CurriculumModule } from '../types/ebos';
import { CURRICULUM_PART_1 } from './curriculumPart1';
import { CURRICULUM_PART_2 } from './curriculumPart2';
import { CURRICULUM_PART_3 } from './curriculumPart3';

export const CURRICULUM_MODULES: CurriculumModule[] = [
  ...CURRICULUM_PART_1,
  ...CURRICULUM_PART_2,
  ...CURRICULUM_PART_3,
];
