import { describe, expect, it } from 'vitest';
import { ALL_LESSONS, ALL_UNITS, COURSES } from '../data/curriculum';
import { ALL_VOCAB_BANK_ITEMS, VOCAB_CATEGORIES } from '../data/vocabBank';
import { ERROR_DETECTIVE_ITEMS } from '../data/errorDetective';
import { TUTOR_SESSIONS } from '../data/tutorSessions';
import { LEVEL_EXAMS } from '../data/exams';
import { CLASSIFIER_BANK, CORE_STRUCTURES, RADICAL_BANK } from '../data/hanziLab';
import { MINIMAL_PAIR_SETS, TONE_GUIDE } from '../data/phonetics';
import { ALL_SKILL_EXAMS_COUNT } from '../data/skillExams';

describe('NihaoES curriculum integrity', () => {
  it('has 4 courses, 16 units, and 32 lessons', () => {
    expect(COURSES).toHaveLength(4);
    expect(ALL_UNITS).toHaveLength(16);
    expect(ALL_LESSONS).toHaveLength(32);

    const ids = ALL_LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(32);
  });

  it('every lesson has vocab, grammar, dialogue, and 8 exercises with valid answer bounds', () => {
    for (const lesson of ALL_LESSONS) {
      expect(lesson.vocab.length).toBeGreaterThanOrEqual(8);
      expect(lesson.grammar.length).toBeGreaterThanOrEqual(1);
      expect(lesson.dialogue.lines.length).toBeGreaterThanOrEqual(3);
      expect(lesson.exercises.length).toBeGreaterThanOrEqual(8);
      for (const ex of lesson.exercises) {
        if (ex.type === 'multiple-choice' || ex.type === 'listening-choice' || ex.type === 'dialogue-complete') {
          expect(ex.correctIndex).toBeGreaterThanOrEqual(0);
          expect(ex.correctIndex).toBeLessThan(ex.options.length);
        }
      }
    }
  });

  it('has complete vocab bank, error detective, tutor sessions, hanzi lab, phonetics, and exams', () => {
    expect(VOCAB_CATEGORIES).toHaveLength(16);
    expect(ALL_VOCAB_BANK_ITEMS).toHaveLength(480);
    expect(ERROR_DETECTIVE_ITEMS).toHaveLength(40);
    expect(TUTOR_SESSIONS).toHaveLength(16);
    expect(LEVEL_EXAMS).toHaveLength(4);
    expect(ALL_SKILL_EXAMS_COUNT).toBe(32);
    expect(RADICAL_BANK).toHaveLength(24);
    expect(CLASSIFIER_BANK).toHaveLength(16);
    expect(CORE_STRUCTURES).toHaveLength(8);
    expect(TONE_GUIDE).toHaveLength(5);
    expect(MINIMAL_PAIR_SETS).toHaveLength(8);

    for (const ed of ERROR_DETECTIVE_ITEMS) {
      expect(ed.errorIndex).toBeGreaterThanOrEqual(0);
      expect(ed.errorIndex).toBeLessThan(ed.wrongTokens.length);
      expect(ed.correctOptionIndex).toBeGreaterThanOrEqual(0);
      expect(ed.correctOptionIndex).toBeLessThan(ed.options.length);
    }
  });
});
