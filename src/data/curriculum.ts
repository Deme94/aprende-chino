import type { Course, Lesson, Unit } from '../types/curriculum';
import { HSK0_COURSE } from './courses/hsk0';
import { HSK1_COURSE } from './courses/hsk1';
import { HSK2_COURSE } from './courses/hsk2';
import { HSK3_COURSE } from './courses/hsk3';

export const COURSES: Course[] = [HSK0_COURSE, HSK1_COURSE, HSK2_COURSE, HSK3_COURSE];

export const ALL_UNITS: Unit[] = COURSES.flatMap((c) => c.units);

export const ALL_LESSONS: Lesson[] = ALL_UNITS.flatMap((u) => u.lessons);

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getUnitById(id: string): Unit | undefined {
  return ALL_UNITS.find((u) => u.id === id);
}

export function getCourseForLesson(lessonId: string): Course | undefined {
  const lesson = getLessonById(lessonId);
  if (!lesson) return undefined;
  return COURSES.find((c) => c.level === lesson.level);
}

export function getNextLesson(lessonId: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx === -1 || idx + 1 >= ALL_LESSONS.length) return undefined;
  return ALL_LESSONS[idx + 1];
}
