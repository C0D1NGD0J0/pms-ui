import React from "react";
import { render } from "@tests/utils/test-utils";
import { fireEvent, screen } from "@testing-library/react";

// ---------------------------------------------------------------------------
// Mock react-simple-wysiwyg BEFORE importing RichTextArea so that all
// dynamic() calls resolve to these mocks.
// ---------------------------------------------------------------------------

// A simple contentEditable div that forwards value/onChange/onFocus/onBlur
// exactly as the real Editor does.
const MockEditor = ({
  value,
  onChange,
  onFocus,
  onBlur,
  placeholder,
  disabled,
  children,
  containerProps,
}: any) => (
  <div data-testid="mock-editor-container" {...containerProps}>
    {children}
    <div
      role="textbox"
      contentEditable={!disabled}
      suppressContentEditableWarning
      data-testid="mock-editor"
      data-placeholder={placeholder}
      aria-disabled={disabled}
      onFocus={onFocus}
      onBlur={onBlur}
      onInput={(e: React.FormEvent<HTMLDivElement>) => {
        if (onChange) {
          onChange({
            target: { value: (e.target as HTMLDivElement).innerHTML },
          });
        }
      }}
      dangerouslySetInnerHTML={{ __html: value ?? "" }}
    />
  </div>
);

MockEditor.displayName = "MockEditor";

const MockToolbarButton = () => <span />;
const MockSeparator = () => <hr />;
const MockToolbar = ({ children }: any) => (
  <div data-testid="toolbar">{children}</div>
);

jest.mock("react-simple-wysiwyg", () => ({
  __esModule: true,
  default: MockEditor,
  Toolbar: MockToolbar,
  BtnUndo: MockToolbarButton,
  BtnRedo: MockToolbarButton,
  BtnBold: MockToolbarButton,
  BtnItalic: MockToolbarButton,
  BtnUnderline: MockToolbarButton,
  BtnStrikeThrough: MockToolbarButton,
  BtnBulletList: MockToolbarButton,
  BtnNumberedList: MockToolbarButton,
  BtnLink: MockToolbarButton,
  BtnClearFormatting: MockToolbarButton,
  BtnStyles: MockToolbarButton,
  Separator: MockSeparator,
}));

// Mock next/dynamic to resolve the loader synchronously and return the
// component directly — no lazy loading in tests.
jest.mock("next/dynamic", () => ({
  __esModule: true,
  default: (loader: () => Promise<any>) => {
    // We need a component that, when called, invokes the loader synchronously.
    // Because jest.mock hoists and our react-simple-wysiwyg mock is registered
    // first, require() inside here will return the mocked module.
    //
    // We do this at definition time so every dynamic() call immediately
    // captures which module/export it refers to via the loader string path.
    // The trick: run the loader once synchronously using a fake "require"
    // that consults the mocked registry.
    let ResolvedComponent: React.ComponentType<any> | null = null;

    // Attempt sync resolution by running the loader and catching the promise.
    // Since jest mocks make require() synchronous, Promise.resolve resolves
    // micro-task immediately in the same tick for simple cases.
    // We capture it via .then which is synchronous with a resolved promise.
    loader().then((mod) => {
      ResolvedComponent = mod.default ?? mod;
    });

    const DynamicComponent = (props: any) => {
      if (!ResolvedComponent) {
        return <div>Loading editor...</div>;
      }
      return <ResolvedComponent {...props} />;
    };

    DynamicComponent.displayName = "DynamicComponent";
    return DynamicComponent;
  },
}));

// Import AFTER mocks are registered
import { RichTextArea } from "@components/FormElements/RichTextArea";

// ---------------------------------------------------------------------------
// Helper — simulate the Editor's onInput by setting innerHTML on the real DOM
// node and then firing the input event.  The MockEditor's onInput handler
// reads e.target.innerHTML, which is the actual DOM property after assignment.
// ---------------------------------------------------------------------------
function typeIntoEditor(editor: HTMLElement, html: string) {
  editor.innerHTML = html;
  fireEvent.input(editor);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("RichTextArea", () => {
  const defaultProps = {
    name: "notes",
    value: "",
    onChange: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ── 1. Renders without crashing ──────────────────────────────────────────

  it("renders without crashing", () => {
    render(<RichTextArea {...defaultProps} />);
    expect(screen.getByTestId("mock-editor")).toBeInTheDocument();
  });

  it("renders the toolbar", () => {
    render(<RichTextArea {...defaultProps} />);
    expect(screen.getByTestId("toolbar")).toBeInTheDocument();
  });

  it("renders inside form-input-wrapper", () => {
    const { container } = render(<RichTextArea {...defaultProps} />);
    expect(container.querySelector(".form-input-wrapper")).toBeInTheDocument();
  });

  // ── 2. onChange fires with synthetic event containing the HTML value ──────

  it("calls onChange with a synthetic textarea event when the editor value changes", () => {
    const onChange = jest.fn();
    render(<RichTextArea {...defaultProps} onChange={onChange} value="" />);

    const editor = screen.getByTestId("mock-editor");
    typeIntoEditor(editor, "<p>Hello</p>");

    expect(onChange).toHaveBeenCalledTimes(1);
    const syntheticEvent = onChange.mock.calls[0][0];
    expect(syntheticEvent.target.name).toBe("notes");
    expect(syntheticEvent.target.value).toBe("<p>Hello</p>");
  });

  // ── 3. localValue syncs when parent value changes while NOT focused ───────

  it("updates localValue when parent value prop changes while not focused", () => {
    const { rerender } = render(
      <RichTextArea {...defaultProps} value="initial" />
    );

    const editor = screen.getByTestId("mock-editor");
    expect(editor.innerHTML).toBe("initial");

    rerender(<RichTextArea {...defaultProps} value="updated" />);
    expect(editor.innerHTML).toBe("updated");
  });

  // ── 4. External value prop changes are ignored while focused ─────────────

  it("does not overwrite localValue with parent value while the editor is focused", () => {
    const onChange = jest.fn();
    const { rerender } = render(
      <RichTextArea {...defaultProps} onChange={onChange} value="original" />
    );

    const editor = screen.getByTestId("mock-editor");

    // Focus the editor — sets isFocusedRef = true
    fireEvent.focus(editor);

    // Simulate typing: set innerHTML then fire input event
    typeIntoEditor(editor, "user typed this");

    // Parent sends a new value while we are still focused — should be ignored
    rerender(
      <RichTextArea
        {...defaultProps}
        onChange={onChange}
        value="parent override"
      />
    );

    // The editor should still show what the user typed, not the parent override
    expect(editor.innerHTML).toBe("user typed this");
  });

  // ── 5. On blur, localValue syncs back to parent value ────────────────────

  it("calls onBlur with a synthetic focus event containing the current localValue", () => {
    const onBlur = jest.fn();
    render(
      <RichTextArea {...defaultProps} value="some text" onBlur={onBlur} />
    );

    const editor = screen.getByTestId("mock-editor");
    fireEvent.focus(editor);
    fireEvent.blur(editor);

    expect(onBlur).toHaveBeenCalledTimes(1);
    const syntheticEvent = onBlur.mock.calls[0][0];
    expect(syntheticEvent.target.name).toBe("notes");
  });

  it("resets localValue to parent value on blur", () => {
    const onChange = jest.fn();
    render(
      <RichTextArea
        {...defaultProps}
        onChange={onChange}
        value="parent value"
      />
    );

    const editor = screen.getByTestId("mock-editor");

    // Focus → type something to change localValue
    fireEvent.focus(editor);
    typeIntoEditor(editor, "typed while focused");

    // Blur — should reset localValue back to the parent's current value prop
    fireEvent.blur(editor);

    // The parent prop hasn't changed so localValue resets to "parent value"
    expect(editor.innerHTML).toBe("parent value");
  });

  it("does not call onBlur when the prop is not provided", () => {
    render(<RichTextArea {...defaultProps} />);
    const editor = screen.getByTestId("mock-editor");
    expect(() => {
      fireEvent.focus(editor);
      fireEvent.blur(editor);
    }).not.toThrow();
  });

  // ── 6. Character count displays when maxLength is provided ───────────────

  it("shows character count when maxLength is provided", () => {
    render(<RichTextArea {...defaultProps} value="Hello" maxLength={100} />);
    expect(screen.getByText("5 / 100 characters")).toBeInTheDocument();
  });

  it("does not show character count when maxLength is not provided", () => {
    render(<RichTextArea {...defaultProps} value="Hello" />);
    expect(screen.queryByText(/characters/)).not.toBeInTheDocument();
  });

  it("shows 0 / maxLength when value is empty and maxLength is provided", () => {
    render(<RichTextArea {...defaultProps} value="" maxLength={200} />);
    expect(screen.getByText("0 / 200 characters")).toBeInTheDocument();
  });

  it("updates character count as the editor value changes", () => {
    const onChange = jest.fn();
    render(
      <RichTextArea
        {...defaultProps}
        onChange={onChange}
        value=""
        maxLength={50}
      />
    );

    expect(screen.getByText("0 / 50 characters")).toBeInTheDocument();

    const editor = screen.getByTestId("mock-editor");
    typeIntoEditor(editor, "abc");

    expect(screen.getByText("3 / 50 characters")).toBeInTheDocument();
  });

  // ── 7. Disabled state shows lock icon ────────────────────────────────────

  it("renders the lock icon when disabled", () => {
    const { container } = render(<RichTextArea {...defaultProps} disabled />);
    expect(container.querySelector(".form-textarea-lock")).toBeInTheDocument();
  });

  it("does not render the lock icon when not disabled", () => {
    const { container } = render(<RichTextArea {...defaultProps} />);
    expect(
      container.querySelector(".form-textarea-lock")
    ).not.toBeInTheDocument();
  });

  it("passes disabled to the editor so it becomes non-editable", () => {
    render(<RichTextArea {...defaultProps} disabled />);
    const editor = screen.getByTestId("mock-editor");
    expect(editor).toHaveAttribute("aria-disabled", "true");
    // contentEditable is "false" as a string on DOM nodes when set via JSX false
    expect(editor.getAttribute("contenteditable")).toBe("false");
  });

  // ── 8. Label and required indicator ──────────────────────────────────────

  it("renders a label when the label prop is provided", () => {
    render(<RichTextArea {...defaultProps} label="Description" />);
    expect(screen.getByText("Description")).toBeInTheDocument();
  });

  it("renders a required asterisk when required and label are both set", () => {
    render(<RichTextArea {...defaultProps} label="Description" required />);
    expect(screen.getByText("*")).toBeInTheDocument();
  });

  it("does not render a label element when label prop is omitted", () => {
    const { container } = render(<RichTextArea {...defaultProps} />);
    expect(container.querySelector(".form-label")).not.toBeInTheDocument();
  });

  // ── 9. Touched / untouched CSS class ────────────────────────────────────

  it("applies untouched class before any interaction", () => {
    const { container } = render(<RichTextArea {...defaultProps} />);
    expect(container.querySelector(".rich-text-editor")).toHaveClass(
      "untouched"
    );
  });

  it("applies touched class after blur", () => {
    const { container } = render(<RichTextArea {...defaultProps} />);
    const editor = screen.getByTestId("mock-editor");
    fireEvent.blur(editor);
    expect(container.querySelector(".rich-text-editor")).toHaveClass("touched");
  });

  // ── 10. Disabled CSS class ───────────────────────────────────────────────

  it("applies editor-disabled class when disabled", () => {
    const { container } = render(<RichTextArea {...defaultProps} disabled />);
    expect(container.querySelector(".rich-text-editor")).toHaveClass(
      "editor-disabled"
    );
  });

  // ── 11. Custom className ─────────────────────────────────────────────────

  it("appends custom className to the editor wrapper", () => {
    const { container } = render(
      <RichTextArea {...defaultProps} className="my-custom-class" />
    );
    expect(container.querySelector(".rich-text-editor")).toHaveClass(
      "my-custom-class"
    );
  });
});
