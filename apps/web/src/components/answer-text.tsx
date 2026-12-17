import React from 'react';

/**
 * Draft answers come back from the model as light Markdown. Render the subset we
 * actually get — paragraphs, bullet and numbered lists, headings, bold, inline
 * code — so reviewers read prose instead of asterisks.
 */

function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code key={index} className="rounded-sm bg-muted px-1 py-0.5 text-[0.875em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export type AnswerBlock =
  | { type: 'paragraph'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'heading'; text: string };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;

export function parseAnswerMarkdown(markdown: string): AnswerBlock[] {
  const blocks: AnswerBlock[] = [];
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let afterBlank = true;

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      afterBlank = true;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push({ type: 'heading', text: heading[1] });
      afterBlank = false;
      continue;
    }

    const bullet = line.match(BULLET);
    if (bullet) {
      const last = blocks[blocks.length - 1];
      if (!afterBlank && last?.type === 'ul') last.items.push(bullet[1]);
      else blocks.push({ type: 'ul', items: [bullet[1]] });
      afterBlank = false;
      continue;
    }

    const numbered = line.match(NUMBERED);
    if (numbered) {
      const last = blocks[blocks.length - 1];
      if (!afterBlank && last?.type === 'ol') last.items.push(numbered[1]);
      else blocks.push({ type: 'ol', items: [numbered[1]] });
      afterBlank = false;
      continue;
    }

    const last = blocks[blocks.length - 1];
    if (!afterBlank && last?.type === 'paragraph') last.lines.push(line);
    else blocks.push({ type: 'paragraph', lines: [line] });
    afterBlank = false;
  }

  return blocks;
}

export function AnswerText({ value }: { value: string }) {
  const blocks = parseAnswerMarkdown(value);

  return (
    <div className="prose-answer text-foreground">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <p key={index} className="mb-2 mt-5 font-semibold text-ink first:mt-0">
              {renderInline(block.text)}
            </p>
          );
        }
        if (block.type === 'ul') {
          return (
            <ul key={index} className="my-3 list-disc space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={index} className="my-3 list-decimal space-y-1 pl-5">
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        return (
          <p key={index} className="my-3 first:mt-0 last:mb-0">
            {renderInline(block.lines.join(' '))}
          </p>
        );
      })}
    </div>
  );
}
