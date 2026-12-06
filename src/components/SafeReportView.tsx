import React from 'react';

interface SafeReportViewProps {
  text: string;
  emptyMessage: string;
}

function renderInlineBold(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function SafeReportView({ text, emptyMessage }: SafeReportViewProps) {
  const trimmed = text.trim();
  if (!trimmed) {
    return (
      <div className="rounded-md border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const lines = trimmed.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keyPrefix: number) => {
    if (!listType || listItems.length === 0) return;
    if (listType === 'ul') {
      blocks.push(
        <ul key={`ul-${keyPrefix}`} className="my-3 space-y-1.5 pl-5 list-disc text-[15px] leading-relaxed text-slate-700">
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ul>,
      );
    } else {
      blocks.push(
        <ol key={`ol-${keyPrefix}`} className="my-3 space-y-1.5 pl-5 list-decimal text-[15px] leading-relaxed text-slate-700">
          {listItems.map((item, i) => (
            <li key={i}>{renderInlineBold(item)}</li>
          ))}
        </ol>,
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();

    if (!line) {
      flushList(index);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(index);
      blocks.push(
        <h5 key={`h5-${index}`} className="mt-5 mb-2 text-sm font-semibold text-slate-900">
          {renderInlineBold(line.slice(4))}
        </h5>,
      );
      return;
    }

    if (line.startsWith('## ')) {
      flushList(index);
      blocks.push(
        <h4 key={`h4-${index}`} className="mt-5 mb-2 text-base font-semibold text-slate-900">
          {renderInlineBold(line.slice(3))}
        </h4>,
      );
      return;
    }

    if (line.startsWith('# ')) {
      flushList(index);
      blocks.push(
        <h3 key={`h3-${index}`} className="mt-5 mb-2.5 text-lg font-semibold text-slate-900">
          {renderInlineBold(line.slice(2))}
        </h3>,
      );
      return;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.*)$/);
    if (bulletMatch) {
      if (listType === 'ol') flushList(index);
      listType = 'ul';
      listItems.push(bulletMatch[1]);
      return;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.*)$/);
    if (orderedMatch) {
      if (listType === 'ul') flushList(index);
      listType = 'ol';
      listItems.push(orderedMatch[1]);
      return;
    }

    flushList(index);
    blocks.push(
      <p key={`p-${index}`} className="my-2.5 text-[15px] leading-relaxed text-slate-700 max-w-[74ch]">
        {renderInlineBold(line)}
      </p>,
    );
  });

  flushList(lines.length);

  return <div className="space-y-1">{blocks}</div>;
}
