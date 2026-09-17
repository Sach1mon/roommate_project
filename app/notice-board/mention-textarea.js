"use client";

import { useRef, useState } from "react";

import {
  findActiveMention,
  replaceActiveMention,
} from "@/lib/utils/mentions.js";

const maximumSuggestionCount = 5;

export default function MentionTextarea({
  id,
  maxLength,
  members,
  name,
  required,
  rows,
  suggestionsLabel,
}) {
  const textareaReference = useRef(null);
  const [activeMention, setActiveMention] = useState(null);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(0);
  const [value, setValue] = useState("");
  const suggestions = activeMention
    ? members
        .filter((member) =>
          member.username.startsWith(activeMention.query),
        )
        .slice(0, maximumSuggestionCount)
    : [];
  const suggestionsId = `${id}-mention-suggestions`;

  function updateActiveMention(textarea) {
    const mention =
      textarea.selectionStart === textarea.selectionEnd
        ? findActiveMention(textarea.value, textarea.selectionStart)
        : null;

    setActiveMention(mention);
    setSelectedSuggestionIndex(0);
  }

  function selectSuggestion(suggestion) {
    const replacement = replaceActiveMention(
      value,
      activeMention,
      suggestion.username,
    );

    if (!replacement) {
      return;
    }

    setValue(replacement.text);
    setActiveMention(null);

    requestAnimationFrame(() => {
      textareaReference.current?.focus();
      textareaReference.current?.setSelectionRange(
        replacement.cursorPosition,
        replacement.cursorPosition,
      );
    });
  }

  function handleKeyDown(event) {
    if (!suggestions.length) {
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedSuggestionIndex(
        (selectedSuggestionIndex + 1) % suggestions.length,
      );
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedSuggestionIndex(
        (selectedSuggestionIndex - 1 + suggestions.length) %
          suggestions.length,
      );
      return;
    }

    if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      selectSuggestion(suggestions[selectedSuggestionIndex]);
      return;
    }

    if (event.key === "Escape") {
      event.preventDefault();
      setActiveMention(null);
    }
  }

  return (
    <>
      <textarea
        aria-controls={suggestions.length ? suggestionsId : undefined}
        autoComplete="off"
        id={id}
        maxLength={maxLength}
        name={name}
        onChange={(event) => {
          setValue(event.currentTarget.value);
          updateActiveMention(event.currentTarget);
        }}
        onKeyDown={handleKeyDown}
        onSelect={(event) => updateActiveMention(event.currentTarget)}
        ref={textareaReference}
        required={required}
        rows={rows}
        value={value}
      />

      {suggestions.length ? (
        <div aria-label={suggestionsLabel} id={suggestionsId}>
          <small>{suggestionsLabel}</small>
          <p>
            {suggestions.map((suggestion, index) => (
              <button
                aria-current={
                  index === selectedSuggestionIndex ? "true" : undefined
                }
                key={suggestion.username}
                onClick={() => selectSuggestion(suggestion)}
                onMouseDown={(event) => event.preventDefault()}
                type="button"
              >
                {index === selectedSuggestionIndex ? "→ " : ""}
                {`@${suggestion.username} — ${suggestion.name}`}
              </button>
            ))}
          </p>
        </div>
      ) : null}
    </>
  );
}
