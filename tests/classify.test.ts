import { describe, expect, it } from 'vitest';
import { classifyReply, extractDiet, extractPlusOnes } from '../lib/classify';

describe('classifyReply', () => {
  it.each([
    ['Yes, I will be there', 'ATTEND'],
    ["Count me in!", 'ATTEND'],
    ["I'll come", 'ATTEND'],
    ['No, sorry, I cannot make it', 'DECLINE'],
    ["Can't come this time", 'DECLINE'],
    ["I'm not coming", 'DECLINE'],
    ['maybe, let me check', 'UNCLEAR'],
    ['Not sure yet', 'UNCLEAR'],
    ['', 'UNCLEAR'],
    ['hello', 'UNCLEAR'],
    ['Please stop emailing me', 'OPT_OUT'],
    ['unsubscribe', 'OPT_OUT'],
  ])('%j -> %s', (text, kind) => {
    expect(classifyReply(text).kind).toBe(kind);
  });

  it('keeps plus-ones and diet for an attending reply', () => {
    const intent = classifyReply('Yes, I will bring my wife. We are both vegetarian.');
    expect(intent).toEqual({ kind: 'ATTEND', plusOnes: 1, diet: ['vegetarian'] });
  });

  it('treats contradictory wording as unclear', () => {
    expect(classifyReply('yes and no').kind).toBe('UNCLEAR');
  });

  it('does not read "not vegetarian" as a decline', () => {
    expect(classifyReply('Yes, I am coming, and I am not vegetarian').kind).toBe('ATTEND');
  });
});

describe('extractPlusOnes', () => {
  it.each([
    ['will bring my wife', 1],
    ['bringing 2 guests', 2],
    ['with 3 others', 3],
    ['+1', 1],
    ['plus two', 2],
    ['bring my wife and my son', 2],
    ['just me', 0],
    ['I am coming alone', 0],
    ['no plus ones', 0],
    ['no text at all', 0],
  ])('%j -> %i', (text, n) => {
    expect(extractPlusOnes(text)).toBe(n);
  });

  it('caps absurd counts at 10', () => {
    expect(extractPlusOnes('bringing 99 people')).toBe(10);
  });
});

describe('extractDiet', () => {
  it('finds multiple categories without duplicating vegan as vegetarian', () => {
    expect(extractDiet('vegan, gluten free and nut allergy')).toEqual(['vegan', 'gluten-free', 'nut allergy']);
  });

  it('returns nothing when there is no requirement', () => {
    expect(extractDiet('Yes, see you there')).toEqual([]);
  });
});
