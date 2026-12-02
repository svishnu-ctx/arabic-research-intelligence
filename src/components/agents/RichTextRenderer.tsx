'use client';

import React from 'react';

function renderInlineBold(text: string): React.ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, idx) =>
    /^\*\*[^*]+\*\*$/.test(part) ? (
      <strong key={idx} className="font-bold text-slate-900 dark:text-white">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

/**
 * Renders prose with **bold** formatting and Markdown pipe tables (| A | B |)
 * as clean styled HTML tables.
 */
export function RichTextRenderer({ content }: { content: string }) {
  const lines = (content || '').split('\n');
  const blocks: Array<{ type: 'text'; lines: string[] } | { type: 'table'; rows: string[][] }> = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableRows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        const rowLine = lines[i].trim();
        // Skip separator row like |---|---|
        if (!/^\|[\s:-]+\|/.test(rowLine)) {
          const cells = rowLine
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim());
          tableRows.push(cells);
        }
        i++;
      }
      if (tableRows.length > 0) {
        blocks.push({ type: 'table', rows: tableRows });
      }
    } else {
      const last = blocks[blocks.length - 1];
      if (last && last.type === 'text') {
        last.lines.push(lines[i]);
      } else {
        blocks.push({ type: 'text', lines: [lines[i]] });
      }
      i++;
    }
  }

  return (
    <div className="space-y-3">
      {blocks.map((block, bIdx) => {
        if (block.type === 'table') {
          const [header, ...body] = block.rows;
          return (
            <div key={bIdx} className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold">
                  <tr>
                    {header.map((cell, cIdx) => (
                      <th key={cIdx} className="px-3 py-2 border-b border-slate-200 dark:border-slate-700">
                        {renderInlineBold(cell)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {body.map((row, rIdx) => (
                    <tr key={rIdx} className="bg-white dark:bg-slate-900/60">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-slate-700 dark:text-slate-300">
                          {renderInlineBold(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        const textBlock = block.lines.join('\n').trim();
        if (!textBlock) return null;
        return (
          <div key={bIdx} className="whitespace-pre-wrap leading-relaxed">
            {renderInlineBold(textBlock)}
          </div>
        );
      })}
    </div>
  );
}
