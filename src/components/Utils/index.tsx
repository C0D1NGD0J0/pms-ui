import { Tooltip } from "../FormElements";

export const renderTruncatedText = (
  text: string,
  maxWidth: string = "200px",
  onClick?: (data: unknown) => void,
  cursorPointer: boolean = false
) => {
  if (!text) return "N/A";

  return (
    <Tooltip content={text} placement="bottom">
      <span
        className="truncated-text"
        style={{ maxWidth, cursor: cursorPointer ? "pointer" : "default" }}
        onClick={onClick ? (data) => onClick(data) : undefined}
      >
        {text}
      </span>
    </Tooltip>
  );
};
