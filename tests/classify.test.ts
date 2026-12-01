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

describe('Hindi / Hinglish replies', () => {
  it.each([
    // Yes
    ['haan', 'ATTEND'],
    ['Haa ji', 'ATTEND'],
    ['haanji, zaroor', 'ATTEND'],
    ['Ji haan, bilkul', 'ATTEND'],
    ['pakka', 'ATTEND'],
    ['main aa raha hoon', 'ATTEND'],
    ['Main aa rahi hoon!', 'ATTEND'],
    ['aaungi', 'ATTEND'],
    ['hum aayenge', 'ATTEND'],
    ['हाँ', 'ATTEND'],
    ['हां जी', 'ATTEND'],
    ['जी हाँ, ज़रूर आऊँगा', 'ATTEND'],
    ['बिल्कुल', 'ATTEND'],
    ['मैं आऊंगी', 'ATTEND'],
    ['हम आएंगे', 'ATTEND'],
    // No
    ['nahi', 'DECLINE'],
    ['Nahin, sorry', 'DECLINE'],
    ['nahi aa paunga', 'DECLINE'],
    ['Sorry, nahi aa paungi', 'DECLINE'],
    ['hum nahi aa payenge', 'DECLINE'],
    ['main nahi aa sakta', 'DECLINE'],
    ['nahi aa sakti, maaf kijiye', 'DECLINE'],
    ['maaf kijiye', 'DECLINE'],
    ['nahi aaunga', 'DECLINE'],
    ['main aa nahi paunga', 'DECLINE'],
    ['bilkul nahi', 'DECLINE'],
    ['इस बार नहीं।', 'DECLINE'],
    ['नहीं', 'DECLINE'],
    ['नहीं आ पाऊँगा', 'DECLINE'],
    ['हम नहीं आ पाएंगे', 'DECLINE'],
    ['मैं नहीं आऊँगा', 'DECLINE'],
    // Unclear
    ['shayad', 'UNCLEAR'],
    ['pata nahi abhi', 'UNCLEAR'],
    ['sochke batata hoon', 'UNCLEAR'],
    ['soch ke batati hoon', 'UNCLEAR'],
    ['dekhte hain', 'UNCLEAR'],
    ['pakka nahi', 'UNCLEAR'],
    ['abhi pakka nahi hai', 'UNCLEAR'],
    ['शायद आऊँगा', 'UNCLEAR'],
    ['पता नहीं', 'UNCLEAR'],
    ['haan nahi', 'UNCLEAR'],
    // Opt-out
    ['mujhe email mat bhejo', 'OPT_OUT'],
    ['kripya mat bhejiye', 'OPT_OUT'],
    ['band karo emails', 'OPT_OUT'],
    ['मुझे ईमेल मत भेजो', 'OPT_OUT'],
  ])('%j -> %s', (text, kind) => {
    expect(classifyReply(text).kind).toBe(kind);
  });

  it('reads "haan, main aur meri biwi, dono shakahari" as attending with one vegetarian plus-one', () => {
    expect(classifyReply('haan, main aur meri biwi, dono shakahari')).toEqual({
      kind: 'ATTEND',
      plusOnes: 1,
      diet: ['vegetarian'],
    });
  });

  it('counts "do log aayenge" like "2 people"', () => {
    expect(classifyReply('do log aayenge')).toEqual({ kind: 'ATTEND', plusOnes: 2, diet: [] });
  });

  it('handles Devanagari companions and diet', () => {
    expect(classifyReply('हाँ, मैं और मेरी पत्नी आएंगे, हम शाकाहारी हैं')).toEqual({
      kind: 'ATTEND',
      plusOnes: 1,
      diet: ['vegetarian'],
    });
  });

  it('does not read "anda nahi" or "koi aur nahi" as a decline', () => {
    expect(classifyReply('haan aaunga, anda nahi khata')).toEqual({ kind: 'ATTEND', plusOnes: 0, diet: ['egg-free'] });
    expect(classifyReply('haan aaunga, koi aur nahi')).toEqual({ kind: 'ATTEND', plusOnes: 0, diet: [] });
  });

  describe('mixed English and Hinglish', () => {
    it.each([
      ['Yes, hum aa rahe hain', 'ATTEND'],
      ["Sorry yaar, can't come, nahi aa paunga", 'DECLINE'],
      ['maybe, pakka nahi', 'UNCLEAR'],
      ['please mujhe emails mat bhejiye', 'OPT_OUT'],
      ['Count me in, zaroor aaunga', 'ATTEND'],
    ])('%j -> %s', (text, kind) => {
      expect(classifyReply(text).kind).toBe(kind);
    });

    it('reads "Yes, wife aur bachche bhi aa rahe hain, all veg" as two plus-ones', () => {
      expect(classifyReply('Yes, wife aur bachche bhi aa rahe hain, all veg')).toEqual({
        kind: 'ATTEND',
        plusOnes: 2,
        diet: ['vegetarian'],
      });
    });
  });
});

describe('extractPlusOnes (Hindi / Hinglish)', () => {
  it.each([
    ['meri biwi ke saath', 1],
    ['patni aur beta', 2],
    ['pati aur beti', 2],
    ['bachche bhi aayenge', 1],
    ['ek dost', 1],
    ['poora parivaar', 1],
    ['parivar aur family', 1],
    ['do log aur', 2],
    ['saath mein do log', 2],
    ['plus teen', 3],
    ['chaar guests', 4],
    ['paanch log', 5],
    ['saath mein तीन', 3],
    ['मेरी पत्नी और बच्चे', 2],
    ['मेरे पति', 1],
    ['दो लोग', 2],
    ['sirf main', 0],
    ['main akela aaunga', 0],
    ['अकेली आऊँगी', 0],
    // "do" as the English verb is not a count.
    ['Yes, do let me know the venue', 0],
    ['I do', 0],
  ])('%j -> %i', (text, n) => {
    expect(extractPlusOnes(text)).toBe(n);
  });
});

describe('extractDiet (Hindi / Hinglish)', () => {
  it.each([
    ['hum shakahari hain', ['vegetarian']],
    ['शाकाहारी', ['vegetarian']],
    ['jain khana', ['jain']],
    ['जैन भोजन', ['jain']],
    ['anda nahi khate', ['egg-free']],
    ['egg nahi', ['egg-free']],
    ['अंडा नहीं', ['egg-free']],
    ['non-veg chalega', []],
    ['non veg', []],
    ['anda chalega', []],
  ])('%j -> %j', (text, diet) => {
    expect(extractDiet(text)).toEqual(diet);
  });
});
