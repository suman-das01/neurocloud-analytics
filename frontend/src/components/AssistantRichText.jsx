import { Fragment, memo } from 'react';

const CODE_BLOCK_PATTERN = /```([\w-]*)\n?([\s\S]*?)```/g;

const renderTextWithBreaks = (value, keyPrefix) =>
  value.split('\n').map((line, index, array) => (
    <Fragment key={`${keyPrefix}-line-${index}`}>
      {line}
      {index < array.length - 1 ? <br /> : null}
    </Fragment>
  ));

const renderInlineFragments = (value, keyPrefix) =>
  value.split(/(`[^`]+`)/g).map((part, index) => {
    if (/^`[^`]+`$/.test(part)) {
      return (
        <code
          key={`${keyPrefix}-code-${index}`}
          className="rounded-lg border border-white/10 bg-app-base/70 px-1.5 py-0.5 font-mono text-[12px] text-app-mint"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    return part.split(/(\*\*[^*]+\*\*)/g).map((segment, segmentIndex) => {
      if (/^\*\*[^*]+\*\*$/.test(segment)) {
        return (
          <strong
            key={`${keyPrefix}-strong-${index}-${segmentIndex}`}
            className="font-semibold text-app-text"
          >
            {segment.slice(2, -2)}
          </strong>
        );
      }

      return (
        <Fragment key={`${keyPrefix}-text-${index}-${segmentIndex}`}>
          {renderTextWithBreaks(segment, `${keyPrefix}-${index}-${segmentIndex}`)}
        </Fragment>
      );
    });
  });

const renderTextBlock = (block, keyPrefix) => {
  const trimmedBlock = block.trim();

  if (!trimmedBlock) {
    return null;
  }

  const sectionMatch = trimmedBlock.match(
    /^(SUMMARY|KEY INSIGHT|RISK|OPPORTUNITY|RECOMMENDED ACTION|NEXT STEP|FOLLOW-UP):\s*([\s\S]*)$/i
  );

  if (sectionMatch) {
    return (
      <div key={`${keyPrefix}-section`} className="space-y-2">
        <p className="text-[11px] uppercase tracking-[0.32em] text-app-glow">
          {sectionMatch[1]}
        </p>
        <p className="text-sm leading-7 text-app-text/95">
          {renderInlineFragments(sectionMatch[2].trim(), `${keyPrefix}-section-body`)}
        </p>
      </div>
    );
  }

  const lines = trimmedBlock.split('\n').filter(Boolean);

  if (lines.every((line) => /^[-*]\s+/.test(line))) {
    return (
      <ul
        key={`${keyPrefix}-list`}
        className="space-y-2 pl-5 text-sm leading-7 text-app-text/95 marker:text-app-glow"
      >
        {lines.map((line, index) => (
          <li key={`${keyPrefix}-item-${index}`}>
            {renderInlineFragments(line.replace(/^[-*]\s+/, ''), `${keyPrefix}-item-${index}`)}
          </li>
        ))}
      </ul>
    );
  }

  if (lines.every((line) => /^\d+\.\s+/.test(line))) {
    return (
      <ol
        key={`${keyPrefix}-ordered`}
        className="space-y-2 pl-5 text-sm leading-7 text-app-text/95 marker:text-app-glow"
      >
        {lines.map((line, index) => (
          <li key={`${keyPrefix}-ordered-item-${index}`}>
            {renderInlineFragments(
              line.replace(/^\d+\.\s+/, ''),
              `${keyPrefix}-ordered-item-${index}`
            )}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <p key={`${keyPrefix}-paragraph`} className="text-sm leading-7 text-app-text/95">
      {renderInlineFragments(trimmedBlock, `${keyPrefix}-paragraph`)}
    </p>
  );
};

function AssistantRichText({ content }) {
  const tokens = [];
  let lastIndex = 0;
  let match;

  CODE_BLOCK_PATTERN.lastIndex = 0;

  while ((match = CODE_BLOCK_PATTERN.exec(content)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        type: 'text',
        value: content.slice(lastIndex, match.index)
      });
    }

    tokens.push({
      type: 'code',
      language: match[1] || '',
      value: match[2].trimEnd()
    });

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    tokens.push({
      type: 'text',
      value: content.slice(lastIndex)
    });
  }

  if (!tokens.length) {
    tokens.push({
      type: 'text',
      value: content
    });
  }

  return (
    <div className="space-y-4">
      {tokens.map((token, index) => {
        if (token.type === 'code') {
          return (
            <div
              key={`code-${index}`}
              className="overflow-hidden rounded-2xl border border-white/10 bg-app-base/75"
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                <span className="text-[10px] uppercase tracking-[0.28em] text-app-mint">
                  {token.language || 'Code'}
                </span>
              </div>
              <pre className="overflow-x-auto px-4 py-4 text-xs leading-6 text-app-text/90">
                <code>{token.value}</code>
              </pre>
            </div>
          );
        }

        return (
          <div key={`text-${index}`} className="space-y-4">
            {token.value
              .split(/\n{2,}/)
              .filter(Boolean)
              .map((block, blockIndex) => renderTextBlock(block, `block-${index}-${blockIndex}`))}
          </div>
        );
      })}
    </div>
  );
}

export default memo(AssistantRichText);
