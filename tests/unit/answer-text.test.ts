import { parseAnswerMarkdown } from '@/components/answer-text';

describe('parseAnswerMarkdown', () => {
  it('groups consecutive lines into one paragraph', () => {
    const blocks = parseAnswerMarkdown('First line.\nSecond line.');
    expect(blocks).toEqual([{ type: 'paragraph', lines: ['First line.', 'Second line.'] }]);
  });

  it('separates paragraphs on blank lines', () => {
    const blocks = parseAnswerMarkdown('One.\n\nTwo.');
    expect(blocks).toEqual([
      { type: 'paragraph', lines: ['One.'] },
      { type: 'paragraph', lines: ['Two.'] },
    ]);
  });

  it('collects bullet items into a single list', () => {
    const blocks = parseAnswerMarkdown('* alpha\n* beta\n- gamma');
    expect(blocks).toEqual([{ type: 'ul', items: ['alpha', 'beta', 'gamma'] }]);
  });

  it('collects numbered items into a single ordered list', () => {
    const blocks = parseAnswerMarkdown('1. first\n2. second');
    expect(blocks).toEqual([{ type: 'ol', items: ['first', 'second'] }]);
  });

  it('turns markdown headings into heading blocks', () => {
    const blocks = parseAnswerMarkdown('## Project Scope\n\nBody text.');
    expect(blocks).toEqual([
      { type: 'heading', text: 'Project Scope' },
      { type: 'paragraph', lines: ['Body text.'] },
    ]);
  });

  it('keeps bold markers in text for inline rendering', () => {
    const blocks = parseAnswerMarkdown('This is **important**.');
    expect(blocks).toEqual([{ type: 'paragraph', lines: ['This is **important**.'] }]);
  });

  it('does not treat a bold-only line as a bullet', () => {
    const blocks = parseAnswerMarkdown('**Project Scope:**');
    expect(blocks).toEqual([{ type: 'paragraph', lines: ['**Project Scope:**'] }]);
  });

  it('normalises CRLF input', () => {
    const blocks = parseAnswerMarkdown('One.\r\nTwo.');
    expect(blocks).toEqual([{ type: 'paragraph', lines: ['One.', 'Two.'] }]);
  });

  it('returns nothing for empty input', () => {
    expect(parseAnswerMarkdown('   \n\n  ')).toEqual([]);
  });
});
